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
import { normalizeAdvancedSearchProfileDraft } from "../../../../application/viewer-search/advancedSearchProfiles";
import { captureAdvancedSearchCsvResults } from "../../../../application/viewer-search/exportAdvancedSearchCsv";
import type { AdvancedSearchQuery } from "../../../../application/viewer-search/advancedSearchQuery";
import {
  searchDefinitionUnits,
  type DefinitionSearchResult,
} from "../../../../application/viewer-search/searchDefinitionUnits";
import {
  announcementForTransition,
  firstMatchingPath,
  nextMatchingPath,
  resolveSearchCommand,
  searchNotice,
  type HeaderSearchDirection,
  type SearchNotice,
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
import { startAdvancedViewerSearch } from "./runAdvancedViewerSearch";
import { startViewerRegexSearch } from "./viewerRegexSearchClient";

export type ViewerSearchProjection = Readonly<{
  matchedPaths: ReadonlyMap<string, number>;
  currentPath?: string;
}>;

type SearchReveal = (
  path?: string,
  options?: Pick<ViewerPathReveal, "preserveFocus">,
) => void;

type SearchInput = {
  rootUnits?: readonly FlowGraphUnitDto[];
  revision: number;
  mode: "table" | "flow";
  language: string;
  announcement: RefObject<ViewerAnnouncementHostHandle | null>;
  onReveal?: SearchReveal;
  isAcceptedRevision?: (revision: number) => boolean;
  viewEpoch?: RefObject<number>;
};

export type ViewerSearch = {
  controls: ViewerSearchControls;
  advanced: Readonly<{
    clear: VoidFunction;
    submit: (query: AdvancedSearchQuery) => void;
    navigate: (direction: HeaderSearchDirection) => void;
    complete: boolean;
    captureResults: () => readonly DefinitionSearchResult[] | undefined;
    lastCompleted?: { query: AdvancedSearchQuery };
  }>;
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
  options?: Pick<ViewerPathReveal, "preserveFocus">,
): ViewerPathReveal | undefined =>
  absolutePath
    ? { absolutePath, source: "search", revision, ...options }
    : undefined;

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
  const forwardReveal: SearchReveal =
    onReveal ??
    ((path, options) => queueReveal(toSearchReveal(revision, path, options)));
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
  const requestReveal: SearchReveal = (absolutePath, options) => {
    setFailure(undefined);
    forwardReveal(absolutePath, options);
  };
  return { reveal, failure, requestReveal, reportReveal, cancelReveal };
};

type SearchDocument = Pick<SearchInput, "rootUnits" | "revision">;
type SearchStorage = {
  pending: RefObject<{ cancel: VoidFunction } | undefined>;
  accepted: RefObject<SearchDocument>;
  latest: RefObject<ViewerSearchSession>;
};
type SearchUpdate = (session: ViewerSearchSession) => void;
type SearchUpdateContext = SearchStorage & {
  update: SearchUpdate;
  reveal: SearchReveal;
  input: SearchInput;
  onAdvancedComplete?: VoidFunction;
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
  revealResult: SearchReveal;
  onComplete?: VoidFunction;
};

const publishMatches = (
  { submission, update, revealResult, onComplete }: SearchPublication,
  matches: ViewerSearchMatches,
): void => {
  const path = firstMatchingPath(matches, submission.path);
  update({ ...submission, path, matches });
  onComplete?.();
  if (path) revealResult(path);
};

type PendingPublication = SearchPublication & {
  isCurrent: () => boolean;
  pending: SearchStorage["pending"];
};

type SearchResult = Awaited<
  | ReturnType<typeof startAdvancedViewerSearch>["result"]
  | ReturnType<typeof startViewerRegexSearch>["result"]
>;

const publishSearchResult = (
  { isCurrent, pending, ...publication }: PendingPublication,
  result: SearchResult,
): void => {
  if (!isCurrent()) return;
  pending.current = undefined;
  applySearchResult(publication, result);
};

const applySearchResult = (
  publication: SearchPublication,
  result: SearchResult,
): void => {
  if (result.status === "cancelled") return;
  if (result.status === "complete") {
    publishMatches(publication, result);
    return;
  }
  publication.update({
    ...publication.submission,
    path: undefined,
    status: result.status,
  });
};

const ignoreReveal = (): void => {};

const asyncSearchJob = (
  { advanced, query }: ViewerSearchSession,
  roots: readonly FlowGraphUnitDto[],
) =>
  advanced
    ? {
        job: startAdvancedViewerSearch(roots, advanced),
        status: "advancedPending" as const,
      }
    : {
        job: startViewerRegexSearch(roots, query),
        status: "regexPending" as const,
      };

const keepSearchFocus = (reveal: SearchPublication["revealResult"]) => {
  const opener = document.activeElement;
  return (path?: string): void => {
    if (document.activeElement === opener)
      reveal(path, { preserveFocus: true });
  };
};

const revealInCurrentView = (
  viewEpoch: SearchInput["viewEpoch"],
  reveal: SearchPublication["revealResult"],
): SearchPublication["revealResult"] => {
  const epoch = viewEpoch?.current;
  return (path, options) => {
    if (viewEpoch?.current === epoch) reveal(path, options);
  };
};

const isCurrentJob = (
  { accepted, pending, input }: SearchUpdateContext,
  searchDocument: SearchDocument,
  job: NonNullable<SearchStorage["pending"]["current"]>,
): boolean =>
  pending.current === job &&
  accepted.current === searchDocument &&
  input.isAcceptedRevision?.(input.revision) !== false;

const runAsyncSearch = (
  context: SearchUpdateContext,
  publication: SearchPublication,
  roots: readonly FlowGraphUnitDto[],
): void => {
  const { accepted, pending, update, input } = context;
  const { submission, revealResult } = publication;
  const searchDocument = accepted.current;
  const { job, status } = asyncSearchJob(submission, roots);
  const reveal = submission.advanced
    ? keepSearchFocus(revealResult)
    : revealResult;
  pending.current = job;
  update({ ...submission, status });
  void job.result.then(
    publishSearchResult.bind(undefined, {
      ...publication,
      pending,
      isCurrent: isCurrentJob.bind(undefined, context, searchDocument, job),
      revealResult: revealInCurrentView(input.viewEpoch, reveal),
    }),
  );
};

const runInDefinition = (
  context: SearchUpdateContext,
  publication: SearchPublication,
  roots: readonly FlowGraphUnitDto[],
): void => {
  const { submission } = publication;
  if (submission.patternMode || submission.advanced)
    runAsyncSearch(context, publication, roots);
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
  if (!rootUnits || !(submission.query || submission.advanced)) {
    update(submission);
    return;
  }
  runInDefinition(
    context,
    {
      submission,
      update,
      revealResult,
      onComplete: context.onAdvancedComplete,
    },
    rootUnits,
  );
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
  const { patternMode, query, path, advanced } = latest.current;
  runSearch(context, { patternMode, query, path, advanced });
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
  const [lastCompleted, setLastCompleted] = useState<{
    query: AdvancedSearchQuery;
  }>();
  const latest = useRef(session);
  const pending = useRef<SearchStorage["pending"]["current"]>(undefined);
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
    lastCompleted,
    captureResults: () =>
      captureAdvancedSearchCsvResults({
        displayed: session.matches?.results,
        latest: latest.current.matches?.results,
        advanced: Boolean(latest.current.advanced),
        revision: input.revision,
        acceptedRevision: accepted.current.revision,
        revisionCurrent: input.isAcceptedRevision?.(input.revision) !== false,
      }),
    submitAdvanced: (advanced: AdvancedSearchQuery) => {
      const query = normalizeAdvancedSearchProfileDraft(advanced);
      runSearch(
        {
          ...context,
          onAdvancedComplete: query
            ? () => setLastCompleted({ query })
            : undefined,
        },
        { ...createSearchSession(latest.current.patternMode), advanced },
        reveal,
      );
    },
    navigate: (direction: HeaderSearchDirection) =>
      navigateSearch(context, latest.current, direction),
  };
};

const useSearchAnnouncement = (
  notice: SearchNotice,
  { announcement, language }: Pick<SearchInput, "announcement" | "language">,
): void => {
  const previouslySubmitted = useRef(false);
  const sequence = useRef(0);
  const { query, submitted, name, unavailable, current, total } = notice;
  useEffect(() => {
    const wasSearching = previouslySubmitted.current;
    previouslySubmitted.current = submitted;
    const message = announcementForTransition(
      { query, submitted, name, unavailable, current, total },
      { language, wasSearching },
    );
    announcement.current?.announce({
      eventKey: `search:${++sequence.current}`,
      message,
    });
  }, [
    announcement,
    current,
    language,
    name,
    query,
    submitted,
    total,
    unavailable,
  ]);
};

export const useViewerSearch = (input: SearchInput): ViewerSearch => {
  const { failure, requestReveal, ...revealState } = useSearchReveal(input);
  const actions = useSearchSession(input, requestReveal);
  const { session, submit, clear, toggle, draftChanged } = actions;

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
    advanced: {
      clear,
      submit: actions.submitAdvanced,
      navigate: actions.navigate,
      complete: Boolean(input.rootUnits && session.advanced && session.matches),
      lastCompleted: actions.lastCompleted,
      captureResults: actions.captureResults,
    },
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
