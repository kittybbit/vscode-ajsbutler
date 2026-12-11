import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import {
  normalizeDefinitionSearchQuery,
  searchDefinitionUnits,
  type DefinitionSearchResult,
} from "../../../../application/viewer-search/searchDefinitionUnits";
import {
  formatUnitInformationMessage,
  unitInformationMessage,
} from "../unitInformationLocalization";
import type {
  HeaderSearchDirection,
  HeaderSearchResultPosition,
  ViewerSearchControls,
} from "./headerSearchControlModel";
import type {
  ViewerPathReveal,
  ViewerRevealCompletion,
} from "./embeddedViewer";
import type { ViewerAnnouncementHostHandle } from "./viewerAnnouncements";
import { postViewerSearchEvent } from "./viewerSearchTelemetry";

export type ViewerSearchProjection = Readonly<{
  matchedPaths: ReadonlyMap<string, number>;
  currentPath?: string;
}>;

type SearchInput = {
  rootUnits?: readonly FlowGraphUnitDto[];
  revision: number;
  mode: "table" | "flow";
  language: string;
  announcement: RefObject<ViewerAnnouncementHostHandle | null>;
  onReveal?: (path?: string) => void;
};

export type ViewerSearch = {
  controls: ViewerSearchControls;
  projection: ViewerSearchProjection;
  reveal?: ViewerPathReveal;
  reportReveal: ViewerRevealCompletion;
  cancelReveal: VoidFunction;
};

type SearchMatches = {
  results: readonly DefinitionSearchResult[];
  indexByPath: ReadonlyMap<string, number>;
};

const searchMatches = (
  roots: SearchInput["rootUnits"],
  query: string,
): SearchMatches => {
  const results = searchDefinitionUnits(roots ?? [], query);
  return {
    results,
    indexByPath: new Map(
      results.map(({ absolutePath }, index) => [absolutePath, index]),
    ),
  };
};

const cachedSearch = (roots: SearchInput["rootUnits"]) => {
  let previousQuery = "";
  let matches = searchMatches(roots, previousQuery);
  return (query: string): SearchMatches => {
    if (query !== previousQuery) {
      matches = searchMatches(roots, query);
      previousQuery = query;
    }
    return matches;
  };
};

type SearchCursor = {
  query: string;
  path?: string;
};

type SearchSnapshot = {
  matches: SearchMatches;
  index: number;
  result?: DefinitionSearchResult;
  position?: HeaderSearchResultPosition;
};

const resolveSearchSnapshot = (
  cursor: SearchCursor,
  matches: SearchMatches,
  available: boolean,
): SearchSnapshot => {
  const index = matches.indexByPath.get(cursor.path ?? "") ?? 0;
  const result = matches.results[index];
  const position =
    available && Boolean(cursor.query)
      ? {
          current: Math.min(index + 1, matches.results.length),
          total: matches.results.length,
        }
      : undefined;
  return { matches, index, result, position };
};

const useSearchCursor = ({
  rootUnits,
  revision,
}: Pick<SearchInput, "rootUnits" | "revision">) => {
  const [cursor, setCursor] = useState<SearchCursor>({ query: "" });
  const search = useMemo(() => cachedSearch(rootUnits), [rootUnits, revision]);
  const snapshot = resolveSearchSnapshot(
    cursor,
    search(cursor.query),
    rootUnits !== undefined,
  );
  const currentPath = snapshot.result?.absolutePath;
  const matchedPaths = snapshot.matches.indexByPath;
  const projection = useMemo(
    () => ({ currentPath, matchedPaths }),
    [currentPath, matchedPaths],
  );

  // Refresh the cursor without moving focus.
  useEffect(() => {
    setCursor((previous) =>
      previous.path === currentPath
        ? previous
        : { ...previous, path: currentPath },
    );
  }, [currentPath]);

  return { cursor, setCursor, search, snapshot, projection };
};

type UnavailableReveal = {
  path: string;
  revision: number;
};

type SearchUnavailable = ViewerSearchControls["unavailable"];

const targetUnavailable = (
  failure: UnavailableReveal | undefined,
  path: string | undefined,
  revision: number,
): SearchUnavailable =>
  failure?.revision === revision && failure.path === path
    ? "targetUnavailable"
    : undefined;

const isLatestReveal = (
  request: ViewerPathReveal,
  {
    latest,
    forwarded,
    revision,
  }: {
    latest?: ViewerPathReveal;
    forwarded: boolean;
    revision: number;
  },
): boolean =>
  request.revision === revision && (forwarded || latest === request);

const toSearchReveal = (
  revision: number,
  absolutePath?: string,
): ViewerPathReveal | undefined =>
  absolutePath ? { absolutePath, source: "search", revision } : undefined;

const getRevealFailure = (
  request: ViewerPathReveal,
  available: boolean,
): UnavailableReveal | undefined =>
  available
    ? undefined
    : { path: request.absolutePath, revision: request.revision };

const useSearchReveal = ({
  revision,
  onReveal,
}: Pick<SearchInput, "revision" | "onReveal">) => {
  const [failure, setFailure] = useState<UnavailableReveal>();
  const [reveal, setReveal] = useState<ViewerPathReveal>();
  const latest = useRef<ViewerPathReveal | undefined>(undefined);
  const queueReveal = useCallback((request?: ViewerPathReveal) => {
    latest.current = request;
    setReveal(request);
  }, []);
  const cancelReveal = useCallback(() => queueReveal(), [queueReveal]);
  const forwardReveal =
    onReveal ?? ((path) => queueReveal(toSearchReveal(revision, path)));
  const reportReveal: ViewerRevealCompletion = (request, available) => {
    if (
      !isLatestReveal(request, {
        latest: latest.current,
        forwarded: Boolean(onReveal),
        revision,
      })
    )
      return;
    cancelReveal();
    setFailure(getRevealFailure(request, available));
  };
  const requestReveal = (absolutePath?: string): void => {
    setFailure(undefined);
    forwardReveal(absolutePath);
  };
  return { reveal, failure, requestReveal, reportReveal, cancelReveal };
};

type SearchSession = ReturnType<typeof useSearchCursor>;
type SearchCommandContext = {
  session: SearchSession;
  mode: SearchInput["mode"];
  requestReveal: (path?: string) => void;
};

const selectResult = (
  { session, requestReveal }: SearchCommandContext,
  query: string,
  match?: DefinitionSearchResult,
): void => {
  const path = match?.absolutePath;
  session.setCursor({ query, path });
  requestReveal(path);
};

const nextResult = (
  { matches, index }: SearchSnapshot,
  direction?: HeaderSearchDirection,
): DefinitionSearchResult | undefined => {
  if (!direction) return undefined;
  const count = matches.results.length;
  const step = direction === "next" ? 1 : -1;
  return matches.results[(index + step + count) % count];
};

const submitNewQuery = (context: SearchCommandContext, query: string): void => {
  if (query) postViewerSearchEvent(context.mode);
  selectResult(context, query, context.session.search(query).results[0]);
};

const navigateCurrentQuery = (
  context: SearchCommandContext,
  { query, direction }: { query: string; direction?: HeaderSearchDirection },
): void => {
  const result = nextResult(context.session.snapshot, direction);
  if (result) selectResult(context, query, result);
};

const submitSearch = (
  context: SearchCommandContext,
  value: string,
  direction?: HeaderSearchDirection,
): void => {
  const query = normalizeDefinitionSearchQuery(value);
  if (query !== context.session.cursor.query) submitNewQuery(context, query);
  else navigateCurrentQuery(context, { query, direction });
};

type SearchNotice = {
  query: string;
  name?: string;
  current?: number;
  total?: number;
  unavailable?: SearchUnavailable;
};

const matchedResultAnnouncement = (
  { current, total, name }: SearchNotice,
  language: string,
): string =>
  formatUnitInformationMessage("a11y.announce.searchResults", language, {
    count: total ?? 0,
    unit: name ?? "",
    current: current ?? 0,
    total: total ?? 0,
  });

const searchAnnouncement = (notice: SearchNotice, language: string): string => {
  if (notice.unavailable)
    return unitInformationMessage(
      `a11y.search.${notice.unavailable}`,
      language,
    );
  return notice.total
    ? matchedResultAnnouncement(notice, language)
    : unitInformationMessage("a11y.announce.searchNoResults", language);
};

const announcementForTransition = (
  notice: SearchNotice,
  { language, wasSearching }: { language: string; wasSearching: boolean },
): string => {
  if (notice.query) return searchAnnouncement(notice, language);
  return wasSearching
    ? unitInformationMessage("a11y.announce.searchCleared", language)
    : "";
};

const useSearchAnnouncement = (
  notice: SearchNotice,
  { announcement, language }: Pick<SearchInput, "announcement" | "language">,
): void => {
  const previousQuery = useRef("");
  const sequence = useRef(0);
  const { query, name, unavailable, current, total } = notice;
  useEffect(() => {
    const wasSearching = Boolean(previousQuery.current);
    previousQuery.current = query;
    const message = announcementForTransition(
      { query, name, unavailable, current, total },
      { language, wasSearching },
    );
    announcement.current?.announce({
      eventKey: `search:${++sequence.current}`,
      message,
    });
  }, [announcement, current, language, name, query, total, unavailable]);
};

export const useViewerSearch = (input: SearchInput): ViewerSearch => {
  const session = useSearchCursor(input);
  const { failure, requestReveal, ...revealState } = useSearchReveal(input);
  const { cursor, snapshot, projection } = session;
  const unavailable = input.rootUnits
    ? targetUnavailable(failure, projection.currentPath, input.revision)
    : "documentUnavailable";
  const submit = submitSearch.bind(undefined, {
    session,
    mode: input.mode,
    requestReveal,
  });
  const notice = {
    query: cursor.query,
    name: snapshot.result?.name,
    current: snapshot.position?.current,
    total: snapshot.position?.total,
    unavailable,
  };
  useSearchAnnouncement(notice, input);

  return {
    ...revealState,
    controls: {
      matchedTargetId: projection.currentPath,
      resultPosition: snapshot.position,
      unavailable,
      onSearchNavigate: submit,
      onSearchSubmit: submit,
      onSearchClear: () =>
        selectResult({ session, mode: input.mode, requestReveal }, ""),
    },
    projection,
  };
};
