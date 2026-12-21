import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import {
  normalizeAdvancedSearchQuery,
  type AdvancedSearchQuery,
} from "../../../../application/viewer-search/advancedSearchQuery";
import {
  advancedDefinitionMatches,
  definitionParameterKeys,
} from "../../../../application/viewer-search/searchAdvancedDefinitionUnits";
import type { DefinitionSearchResult } from "../../../../application/viewer-search/searchDefinitionUnits";
import type { ViewerSearchMatches } from "./headerSearchControlModel";

const stepsPerTurn = 128;
const millisecondsPerTurn = 8;
const searchDeadline = 10_000;
const resultLimit = 20_000;

export type AdvancedSearchRuntime = Readonly<{
  now: () => number;
  setTimer: (callback: VoidFunction) => number;
  clearTimer: (id: number) => void;
}>;

const browserRuntime: AdvancedSearchRuntime = {
  now: () => performance.now(),
  setTimer: (callback) => window.setTimeout(callback, 0),
  clearTimer: (id) => window.clearTimeout(id),
};

type ScanFailure = Readonly<{ status: "cancelled" | "advancedLimit" }>;
type ScanJob<T> = Readonly<{
  result: Promise<T | ScanFailure>;
  cancel: VoidFunction;
}>;

const scanLimit = { status: "advancedLimit" } as const;

class IncrementalScan<T> implements ScanJob<T> {
  readonly result: Promise<T | ScanFailure>;
  private finish!: (result: T | ScanFailure) => void;
  private timer: number;
  private readonly expires: number;

  constructor(
    private readonly scan: Generator<undefined, T>,
    private readonly runtime: AdvancedSearchRuntime,
  ) {
    this.expires = runtime.now() + searchDeadline;
    this.result = new Promise((resolve) => {
      this.finish = resolve;
    });
    this.timer = runtime.setTimer(this.turn);
  }

  readonly cancel = (): void => {
    this.runtime.clearTimer(this.timer);
    this.finish({ status: "cancelled" });
  };

  private expired(): boolean {
    return this.runtime.now() >= this.expires;
  }

  private next(): IteratorResult<undefined, T | ScanFailure> {
    return this.expired() ? { done: true, value: scanLimit } : this.scan.next();
  }

  private readonly turn = (): void => {
    const start = this.runtime.now();
    for (let index = 0; index < stepsPerTurn; index += 1) {
      const step = this.next();
      if (step.done) {
        this.finish(this.expired() ? scanLimit : step.value);
        return;
      }
      if (this.runtime.now() - start >= millisecondsPerTurn) break;
    }
    this.timer = this.runtime.setTimer(this.turn);
  };
}

type SearchCompletion =
  | (ViewerSearchMatches & Readonly<{ status: "complete" }>)
  | Readonly<{ status: "advancedLimit" }>;

type CollectedMatches = {
  results: DefinitionSearchResult[];
  indexByPath: Map<string, number>;
};

const appendMatch = (
  target: CollectedMatches,
  match: DefinitionSearchResult,
): boolean => {
  if (target.results.length === resultLimit) return false;
  target.indexByPath.set(match.absolutePath, target.results.length);
  target.results.push(match);
  return true;
};

const collectMatch = (
  target: CollectedMatches,
  match: DefinitionSearchResult | "fieldLimit" | undefined,
): boolean => {
  if (match === "fieldLimit") return false;
  return match ? appendMatch(target, match) : true;
};

function* collectMatches(
  roots: readonly FlowGraphUnitDto[],
  query: AdvancedSearchQuery,
): Generator<undefined, SearchCompletion> {
  const matches: CollectedMatches = { results: [], indexByPath: new Map() };
  for (const match of advancedDefinitionMatches(roots, query)) {
    if (!collectMatch(matches, match)) return scanLimit;
    yield undefined;
  }
  return { status: "complete", ...matches };
}

type SearchResult = SearchCompletion | Readonly<{ status: "advancedInvalid" }>;

export const startAdvancedViewerSearch = (
  roots: readonly FlowGraphUnitDto[],
  draft: AdvancedSearchQuery,
  runtime: AdvancedSearchRuntime = browserRuntime,
): ScanJob<SearchResult> => {
  const query = normalizeAdvancedSearchQuery(draft);
  return query
    ? new IncrementalScan(collectMatches(roots, query), runtime)
    : {
        result: Promise.resolve({ status: "advancedInvalid" }),
        cancel: () => {},
      };
};

type ParameterSuggestions = Readonly<{
  status: "complete";
  keys: readonly string[];
}>;

function* collectSuggestions(
  roots: readonly FlowGraphUnitDto[],
): Generator<undefined, ParameterSuggestions> {
  const keys: string[] = [];
  for (const key of definitionParameterKeys(roots)) {
    if (key) keys.push(key);
    yield undefined;
  }
  return { status: "complete", keys };
}

export const startAdvancedSearchSuggestions = (
  roots: readonly FlowGraphUnitDto[],
  runtime: AdvancedSearchRuntime = browserRuntime,
): ScanJob<ParameterSuggestions> =>
  new IncrementalScan(collectSuggestions(roots), runtime);
