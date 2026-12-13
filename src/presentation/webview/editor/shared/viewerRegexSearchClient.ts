import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import {
  definitionSearchFields,
  type DefinitionSearchResult,
  type DefinitionSearchField,
} from "../../../../application/viewer-search/searchDefinitionUnits";

export const viewerRegexLimits = {
  pattern: 4_096,
  field: 1_048_576,
  batchFields: 64,
  batchText: 65_536,
  deadline: 10_000,
} as const;

type RegexField = Readonly<{ token: number; text: string }>;

export type RegexWorkerRequest =
  | Readonly<{ type: "start"; source: string }>
  | Readonly<{ type: "batch"; fields: readonly RegexField[] }>;

export type RegexWorkerResponse =
  | Readonly<{ type: "ready" | "invalid" }>
  | Readonly<{ type: "matches"; tokens: readonly number[] }>;

export type ViewerRegexStatus =
  | "regexPending"
  | "regexInvalid"
  | "regexLimit"
  | "regexUnavailable";

type RegexJobFailure = Exclude<ViewerRegexStatus, "regexPending"> | "cancelled";
export type ViewerRegexResult =
  | Readonly<{
      status: "complete";
      results: readonly DefinitionSearchResult[];
      indexByPath: ReadonlyMap<string, number>;
    }>
  | Readonly<{ status: RegexJobFailure }>;

export type ViewerRegexJob = Readonly<{
  result: Promise<ViewerRegexResult>;
  cancel: VoidFunction;
}>;

type RegexWorker = Pick<
  Worker,
  "addEventListener" | "removeEventListener" | "postMessage" | "terminate"
>;

export type ViewerRegexRuntime = Readonly<{
  readSource: (signal: AbortSignal) => Promise<Blob>;
  createURL: (source: Blob) => string;
  revokeURL: (url: string) => void;
  createWorker: (url: string) => RegexWorker;
  now: () => number;
  setTimer: (callback: VoidFunction, delay: number) => number;
  clearTimer: (id: number) => void;
}>;

const browserRuntime: ViewerRegexRuntime = {
  async readSource(signal) {
    const uri = document.getElementById("root")?.dataset.viewerRegexWorker;
    if (!uri) throw new Error("Missing viewer search worker resource");
    const response = await fetch(uri, { signal, redirect: "error" });
    if (!response.ok) throw new Error("Unable to load viewer search worker");
    return new Blob([await response.arrayBuffer()], {
      type: "text/javascript",
    });
  },
  createURL: (blob) => URL.createObjectURL(blob),
  revokeURL: (url) => URL.revokeObjectURL(url),
  createWorker: (url) => new Worker(url),
  now: () => performance.now(),
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: (id) => window.clearTimeout(id),
};

const exchangeWithWorker = (
  worker: RegexWorker,
  request: RegexWorkerRequest,
  signal: AbortSignal,
): Promise<RegexWorkerResponse> =>
  new Promise((resolve, reject) => {
    const cleanup = () => {
      worker.removeEventListener("message", receive);
      signal.removeEventListener("abort", abort);
    };
    const receive = (event: MessageEvent<RegexWorkerResponse>) => {
      cleanup();
      resolve(event.data);
    };
    const abort = () => {
      cleanup();
      reject(signal.reason);
    };
    worker.addEventListener("message", receive);
    signal.addEventListener("abort", abort, { once: true });
    try {
      worker.postMessage(request);
    } catch (error) {
      cleanup();
      reject(error);
    }
  });

const yieldToViewer = (
  runtime: ViewerRegexRuntime,
  signal: AbortSignal,
): Promise<void> =>
  new Promise((resolve, reject) => {
    const abort = () => {
      runtime.clearTimer(timer);
      reject(signal.reason);
    };
    const timer = runtime.setTimer(() => {
      signal.removeEventListener("abort", abort);
      resolve();
    }, 0);
    signal.addEventListener("abort", abort, { once: true });
  });

class RegexJobLifetime {
  private readonly controller = new AbortController();
  private readonly expires: number;
  private readonly timer: number;
  private worker?: RegexWorker;
  private url?: string;
  private disposed = false;
  failure: RegexJobFailure = "regexUnavailable";

  constructor(private readonly runtime: ViewerRegexRuntime) {
    this.expires = runtime.now() + viewerRegexLimits.deadline;
    this.timer = runtime.setTimer(this.expire, viewerRegexLimits.deadline);
  }

  readonly stop = (failure: RegexJobFailure): void => {
    if (this.controller.signal.aborted) return;
    this.failure = failure;
    this.controller.abort();
    this.dispose();
  };

  private readonly expire = (): void => this.stop("regexLimit");
  private readonly fail = (): void => this.stop("regexUnavailable");

  check(): void {
    if (this.runtime.now() >= this.expires) this.expire();
    this.controller.signal.throwIfAborted();
  }

  async start(): Promise<void> {
    const blob = await this.runtime.readSource(this.controller.signal);
    this.check();
    this.url = this.runtime.createURL(blob);
    this.worker = this.runtime.createWorker(this.url);
    this.worker.addEventListener("error", this.fail);
    this.worker.addEventListener("messageerror", this.fail);
  }

  async exchange(request: RegexWorkerRequest): Promise<RegexWorkerResponse> {
    this.check();
    const response = await exchangeWithWorker(
      this.worker!,
      request,
      this.controller.signal,
    );
    this.check();
    return response;
  }

  async pause(): Promise<void> {
    this.check();
    await yieldToViewer(this.runtime, this.controller.signal);
    this.check();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.runtime.clearTimer(this.timer);
    this.worker?.removeEventListener("error", this.fail);
    this.worker?.removeEventListener("messageerror", this.fail);
    this.worker?.terminate();
    if (this.url !== undefined) this.runtime.revokeURL(this.url);
  }
}

class RegexBatch {
  private fields: RegexField[] = [];
  private units = new Map<number, DefinitionSearchResult>();
  private textLength = 0;
  private steps = 0;
  private results: DefinitionSearchResult[] = [];
  private indexByPath = new Map<string, number>();

  constructor(private readonly job: RegexJobLifetime) {}

  private accepts(text: string): boolean {
    return (
      this.fields.length === 0 ||
      (this.fields.length < viewerRegexLimits.batchFields &&
        this.textLength + text.length <= viewerRegexLimits.batchText)
    );
  }

  private async checkpoint(): Promise<void> {
    if (++this.steps !== viewerRegexLimits.batchFields) return;
    this.steps = 0;
    await this.job.pause();
  }

  async add(entry: DefinitionSearchField | undefined): Promise<void> {
    await this.checkpoint();
    if (!entry) return;
    const { token, text, unit } = entry;
    if (text.length > viewerRegexLimits.field) this.job.stop("regexLimit");
    this.job.check();
    if (!this.accepts(text)) await this.flush();
    this.fields.push({ token, text });
    this.units.set(token, unit);
    this.textLength += text.length;
  }

  private record(token: number): void {
    const unit = this.units.get(token);
    if (!unit) throw new Error("Unknown viewer search result");
    if (this.indexByPath.has(unit.absolutePath)) return;
    this.indexByPath.set(unit.absolutePath, this.results.length);
    this.results.push(unit);
  }

  private recordResponse(response: RegexWorkerResponse): void {
    if (response.type !== "matches")
      throw new Error("Unexpected viewer search response");
    for (const token of response.tokens) this.record(token);
  }

  private async flush(): Promise<void> {
    if (this.fields.length === 0) return;
    this.recordResponse(
      await this.job.exchange({ type: "batch", fields: this.fields }),
    );
    this.fields = [];
    this.units.clear();
    this.textLength = 0;
  }

  async complete(): Promise<ViewerRegexResult> {
    await this.flush();
    this.job.check();
    return {
      status: "complete",
      results: this.results,
      indexByPath: this.indexByPath,
    };
  }
}

const evaluateFields = async (
  roots: readonly FlowGraphUnitDto[],
  job: RegexJobLifetime,
): Promise<ViewerRegexResult> => {
  const batch = new RegexBatch(job);
  for (const entry of definitionSearchFields(roots)) await batch.add(entry);
  return batch.complete();
};

const compiledPattern = (response: RegexWorkerResponse): boolean => {
  if (response.type === "matches")
    throw new Error("Unable to start viewer search");
  return response.type === "ready";
};

const askWorkerToCompile = async (
  job: RegexJobLifetime,
  source: string,
): Promise<boolean> => {
  if (source.length > viewerRegexLimits.pattern) job.stop("regexLimit");
  job.check();
  await job.start();
  return compiledPattern(await job.exchange({ type: "start", source }));
};

const evaluatePattern = async (
  roots: readonly FlowGraphUnitDto[],
  source: string,
  job: RegexJobLifetime,
): Promise<ViewerRegexResult> => {
  try {
    return (await askWorkerToCompile(job, source))
      ? await evaluateFields(roots, job)
      : { status: "regexInvalid" };
  } catch {
    return { status: job.failure };
  } finally {
    job.dispose();
  }
};

export const startViewerRegexSearch = (
  roots: readonly FlowGraphUnitDto[],
  source: string,
  runtime: ViewerRegexRuntime = browserRuntime,
): ViewerRegexJob => {
  const job = new RegexJobLifetime(runtime);
  return {
    result: evaluatePattern(roots, source, job),
    cancel: () => job.stop("cancelled"),
  };
};
