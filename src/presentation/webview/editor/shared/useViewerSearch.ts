import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type RefObject,
} from "react";
import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import { searchDefinitionUnits } from "../../../../application/viewer-search/searchDefinitionUnits";
import {
  formatUnitInformationMessage,
  unitInformationMessage,
} from "../unitInformationLocalization";
import {
  firstMatchingPath,
  nextMatchingPath,
  resolveSearchCommand,
  searchNotice,
  type HeaderSearchDirection,
  type ViewerSearchControls,
  type ViewerSearchMatches,
  type ViewerSearchSession,
} from "./headerSearchControlModel";
import type {
  ViewerPathReveal,
  ViewerRevealCompletion,
} from "./embeddedViewer";
import type { ViewerAnnouncementHostHandle } from "./viewerAnnouncements";
import { postViewerSearchEvent } from "./viewerSearchTelemetry";
import {
  startViewerRegexSearch,
  type ViewerRegexJob,
  type ViewerRegexResult,
} from "./viewerRegexSearchClient";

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
  isAcceptedRevision?: (revision: number) => boolean;
  viewEpoch?: RefObject<number>;
};

export type ViewerSearch = {
  controls: ViewerSearchControls;
  projection: ViewerSearchProjection;
  reveal?: ViewerPathReveal;
  reportReveal: ViewerRevealCompletion;
  cancelReveal: VoidFunction;
};

const searchMatches = (
  roots: SearchInput["rootUnits"],
  query: string,
): ViewerSearchMatches => {
  const results = searchDefinitionUnits(roots ?? [], query);
  return {
    results,
    indexByPath: new Map(
      results.map(({ absolutePath }, index) => [absolutePath, index]),
    ),
  };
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

type SearchDocument = Pick<SearchInput, "rootUnits" | "revision">;
type SearchStorage = {
  pending: RefObject<ViewerRegexJob | undefined>;
  accepted: RefObject<SearchDocument>;
  latest: RefObject<ViewerSearchSession>;
};
type SearchUpdate = (session: ViewerSearchSession) => void;
type SearchUpdateContext = SearchStorage & {
  update: SearchUpdate;
  reveal: (path?: string) => void;
  input: SearchInput;
};

const createSearchSession = (
  patternMode = false,
  query = "",
): ViewerSearchSession => ({ patternMode, query });

const cancelSearch = (pending: SearchStorage["pending"]): void => {
  const job = pending.current;
  pending.current = undefined;
  job?.cancel();
};

type SearchPublication = {
  submission: ViewerSearchSession;
  update: SearchUpdate;
  revealResult: (path?: string) => void;
};

const publishMatches = (
  { submission, update, revealResult }: SearchPublication,
  matches: ViewerSearchMatches,
): void => {
  const path = firstMatchingPath(matches, submission.path);
  update({ ...submission, path, matches });
  if (path) revealResult(path);
};

type RegexPublication = SearchPublication & {
  isCurrent: () => boolean;
  pending: SearchStorage["pending"];
};

const applyRegexResult = (
  publication: SearchPublication,
  result: ViewerRegexResult,
): void => {
  if (result.status === "cancelled") return;
  if (result.status === "complete") {
    publishMatches(publication, result);
    return;
  }
  const { submission, update } = publication;
  update({
    ...createSearchSession(submission.patternMode, submission.query),
    status: result.status,
  });
};

const publishRegex = (
  { isCurrent, pending, ...publication }: RegexPublication,
  result: ViewerRegexResult,
): void => {
  if (!isCurrent()) return;
  pending.current = undefined;
  applyRegexResult(publication, result);
};

const ignoreReveal = (): void => {};

const runRegex = (
  context: SearchUpdateContext,
  publication: SearchPublication,
  roots: readonly FlowGraphUnitDto[],
): void => {
  const {
    input: { revision, isAcceptedRevision, viewEpoch },
    accepted,
    pending,
    update,
  } = context;
  const { submission, revealResult } = publication;
  const document = accepted.current;
  const epoch = viewEpoch?.current;
  const job = startViewerRegexSearch(roots, submission.query);
  pending.current = job;
  update({ ...submission, status: "regexPending" });
  void job.result.then(
    publishRegex.bind(undefined, {
      ...publication,
      pending,
      isCurrent: () =>
        pending.current === job &&
        accepted.current === document &&
        isAcceptedRevision?.(revision) !== false,
      revealResult: (path) => {
        if (viewEpoch?.current === epoch) revealResult(path);
      },
    }),
  );
};

const runInDefinition = (
  context: SearchUpdateContext,
  publication: SearchPublication,
  roots: readonly FlowGraphUnitDto[],
): void => {
  const { submission } = publication;
  if (submission.patternMode) runRegex(context, publication, roots);
  else publishMatches(publication, searchMatches(roots, submission.query));
};

const runSearch = (
  context: SearchUpdateContext,
  submission: ViewerSearchSession,
  revealResult: SearchPublication["revealResult"] = ignoreReveal,
): void => {
  const {
    input: { rootUnits },
    pending,
    update,
    reveal,
  } = context;
  cancelSearch(pending);
  reveal();
  if (!rootUnits || !submission.query) {
    update(submission);
    return;
  }
  runInDefinition(context, { submission, update, revealResult }, rootUnits);
};

const refreshSearch = (context: SearchUpdateContext): void => {
  const {
    accepted,
    latest,
    input: { rootUnits, revision },
  } = context;
  if (
    rootUnits === accepted.current.rootUnits &&
    revision === accepted.current.revision
  )
    return;
  accepted.current = { rootUnits, revision };
  const { patternMode, query, path } = latest.current;
  runSearch(context, { ...createSearchSession(patternMode, query), path });
};

const navigateSearch = (
  { update, reveal }: SearchUpdateContext,
  current: ViewerSearchSession,
  direction: HeaderSearchDirection,
): void => {
  const path = nextMatchingPath(current, direction);
  if (!path) return;
  update({ ...current, path });
  reveal(path);
};

const runSubmittedQuery = (
  context: SearchUpdateContext,
  patternMode: boolean,
  { query, report }: Readonly<{ query: string; report: boolean }>,
): void => {
  if (report) postViewerSearchEvent(context.input.mode);
  runSearch(context, createSearchSession(patternMode, query), context.reveal);
};

const submitSearch = (
  context: SearchUpdateContext,
  value: string,
  direction?: HeaderSearchDirection,
): void => {
  const current = context.latest.current;
  const command = resolveSearchCommand(current, value, direction);
  if (command.type === "navigate")
    navigateSearch(context, current, command.direction);
  if (command.type === "run")
    runSubmittedQuery(context, current.patternMode, command);
};

const clearSearch = (context: SearchUpdateContext): void =>
  runSearch(context, createSearchSession(context.latest.current.patternMode));

const changeSearchMode = (context: SearchUpdateContext): void =>
  runSearch(context, createSearchSession(!context.latest.current.patternMode));

const editSearchDraft = (context: SearchUpdateContext): void => {
  if (context.pending.current) clearSearch(context);
};

const useSearchSession = (
  input: SearchInput,
  reveal: SearchUpdateContext["reveal"],
) => {
  const [session, setSession] = useState(createSearchSession);
  const latest = useRef(session);
  const pending = useRef<ViewerRegexJob | undefined>(undefined);
  const accepted = useRef<SearchDocument>(input);
  const context: SearchUpdateContext = {
    input,
    latest,
    pending,
    accepted,
    reveal,
    update(next) {
      latest.current = next;
      setSession(next);
    },
  };
  useLayoutEffect(refreshSearch.bind(undefined, context));
  useLayoutEffect(() => cancelSearch.bind(undefined, pending), [pending]);

  return {
    session,
    submit: submitSearch.bind(undefined, context),
    clear: clearSearch.bind(undefined, context),
    toggle: changeSearchMode.bind(undefined, context),
    draftChanged: editSearchDraft.bind(undefined, context),
  };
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
  const { failure, requestReveal, ...revealState } = useSearchReveal(input);
  const { session, submit, clear, toggle, draftChanged } = useSearchSession(
    input,
    requestReveal,
  );
  const unavailable = input.rootUnits
    ? (session.status ??
      targetUnavailable(failure, session.path, input.revision))
    : "documentUnavailable";
  const notice = searchNotice(session, unavailable);
  const { currentPath, matchedPaths } = notice.projection;
  const projection = useMemo(
    () => ({ currentPath, matchedPaths }),
    [currentPath, matchedPaths],
  );
  useSearchAnnouncement(notice, input);

  return {
    ...revealState,
    controls: {
      matchedTargetId: notice.projection.currentPath,
      resultPosition: notice.resultPosition,
      unavailable,
      patternMode: session.patternMode,
      onSearchModeChange: toggle,
      onSearchDraftChange: draftChanged,
      onSearchNavigate: submit,
      onSearchSubmit: submit,
      onSearchClear: clear,
    },
    projection,
  };
};
