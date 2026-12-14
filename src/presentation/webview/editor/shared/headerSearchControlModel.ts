import {
  normalizeDefinitionSearchQuery,
  type DefinitionSearchResult,
} from "../../../../application/viewer-search/searchDefinitionUnits";
import type { AdvancedSearchQuery } from "../../../../application/viewer-search/advancedSearchQuery";
import {
  formatUnitInformationMessage,
  unitInformationMessage,
} from "../unitInformationLocalization";
import type { ViewerRegexStatus } from "./viewerRegexSearchClient";

export type HeaderSearchDirection = "previous" | "next";

export type HeaderSearchResultPosition = {
  current: number;
  total: number;
};

export type HeaderSearchHelperTextLabels = {
  noResults: string;
  matched: string;
  idle: string;
};

export type HeaderSearchNavigationLabels = {
  resultAriaLabel: (position: HeaderSearchResultPosition) => string;
  previousTooltip: string;
  previousAriaLabel: string;
  nextTooltip: string;
  nextAriaLabel: string;
};

export type HeaderSearchControlLabels = {
  helperText: HeaderSearchHelperTextLabels;
  navigation: HeaderSearchNavigationLabels;
};

export const getHeaderSearchNavigationLabels = (
  language: string,
): HeaderSearchNavigationLabels => {
  const previous = unitInformationMessage("a11y.search.previous", language);
  const next = unitInformationMessage("a11y.search.next", language);
  return {
    resultAriaLabel: ({ current, total }) => `${current} / ${total}`,
    previousTooltip: previous,
    previousAriaLabel: previous,
    nextTooltip: next,
    nextAriaLabel: next,
  };
};

export type ViewerSearchControls = Pick<
  HeaderSearchControlProps,
  | "matchedTargetId"
  | "resultPosition"
  | "unavailable"
  | "patternMode"
  | "onSearchModeChange"
  | "onSearchDraftChange"
  | "onSearchNavigate"
  | "onSearchSubmit"
  | "onSearchClear"
>;

export const getViewerSearchLabels = (
  language: string,
): HeaderSearchControlLabels => ({
  helperText: {
    noResults: unitInformationMessage("a11y.search.noResults", language),
    matched: unitInformationMessage("a11y.search.matched", language),
    idle: unitInformationMessage("a11y.search.idle", language),
  },
  navigation: getHeaderSearchNavigationLabels(language),
});

type AdvancedSearchStatus =
  | "advancedPending"
  | "advancedInvalid"
  | "advancedLimit";
type SearchStatus = ViewerRegexStatus | AdvancedSearchStatus;

export type HeaderSearchControlProps<
  TDirection extends HeaderSearchDirection = HeaderSearchDirection,
> = {
  matchedTargetId?: string;
  resultPosition?: HeaderSearchResultPosition;
  placeholderLabel?: string;
  labels?: HeaderSearchControlLabels;
  unavailable?: "documentUnavailable" | "targetUnavailable" | SearchStatus;
  patternMode?: boolean;
  onSearchModeChange?: VoidFunction;
  onSearchDraftChange?: VoidFunction;
  onSearchNavigate: (query: string, direction: TDirection) => void;
  onSearchSubmit: (query: string) => void;
  onSearchClear: () => void;
  active?: boolean;
};

export type HeaderSearchControlStateParams<
  TDirection extends HeaderSearchDirection = HeaderSearchDirection,
> = Pick<
  HeaderSearchControlProps<TDirection>,
  | "onSearchClear"
  | "onSearchNavigate"
  | "onSearchSubmit"
  | "onSearchDraftChange"
>;

type SearchShortcutEvent = Pick<
  globalThis.KeyboardEvent,
  "ctrlKey" | "key" | "metaKey"
>;

export type HeaderSearchInputRef = {
  current: { focus: () => void } | null;
};

export const isHeaderSearchShortcut = (
  event: SearchShortcutEvent,
  isMac: boolean,
): boolean => (isMac ? event.metaKey : event.ctrlKey) && event.key === "f";

export const isMacBrowserPlatform = (platform: string | undefined): boolean =>
  platform?.toLowerCase().startsWith("mac") ?? false;

export const formatHeaderSearchPlaceholder = (
  label: string,
  isMac: boolean,
): string => `${label}...(${isMac ? "\u2318" : "CTRL+"}F)`;

export const focusHeaderSearchFromShortcut = (
  event: globalThis.KeyboardEvent,
  isMac: boolean,
  inputRef: HeaderSearchInputRef,
): boolean => {
  if (!isHeaderSearchShortcut(event, isMac)) {
    return false;
  }
  event.preventDefault();
  inputRef.current?.focus();
  return true;
};

export const resolveHeaderSearchHelperText = (
  matchedTargetId: string | undefined,
  resultPosition: HeaderSearchResultPosition | undefined,
  labels: HeaderSearchHelperTextLabels,
): string => {
  if (resultPosition?.total === 0) {
    return labels.noResults;
  }
  return matchedTargetId ? labels.matched : labels.idle;
};

export const resolveViewerSearchCopy = (
  {
    placeholderLabel,
    labels,
    unavailable,
    matchedTargetId,
    resultPosition,
  }: Pick<
    HeaderSearchControlProps,
    | "placeholderLabel"
    | "labels"
    | "unavailable"
    | "matchedTargetId"
    | "resultPosition"
  >,
  language: string,
) => {
  const localized = labels ?? getViewerSearchLabels(language);
  return {
    placeholder:
      placeholderLabel ??
      unitInformationMessage("a11y.search.placeholder", language),
    helperText: unavailable
      ? unitInformationMessage(`a11y.search.${unavailable}`, language)
      : resolveHeaderSearchHelperText(
          matchedTargetId,
          resultPosition,
          localized.helperText,
        ),
    navigation: localized.navigation,
    patternMode: unitInformationMessage("a11y.search.regexMode", language),
  };
};

export type ViewerSearchMatches = Readonly<{
  results: readonly DefinitionSearchResult[];
  indexByPath: ReadonlyMap<string, number>;
}>;

export type ViewerSearchSession = Readonly<{
  patternMode: boolean;
  query: string;
  path?: string;
  matches?: ViewerSearchMatches;
  status?: SearchStatus;
  advanced?: AdvancedSearchQuery;
}>;

type SearchCommand =
  | Readonly<{ type: "run"; query: string; report: boolean }>
  | Readonly<{ type: "navigate"; direction: HeaderSearchDirection }>
  | Readonly<{ type: "none" }>;

const retrySearchCommand = (
  status: SearchStatus | undefined,
  query: string,
): SearchCommand =>
  status && status !== "regexPending"
    ? { type: "run", query, report: false }
    : { type: "none" };

const repeatedSearchCommand = (
  { matches, status, query }: ViewerSearchSession,
  direction?: HeaderSearchDirection,
): SearchCommand => {
  if (!direction) return { type: "none" };
  return matches
    ? { type: "navigate", direction }
    : retrySearchCommand(status, query);
};

export const resolveSearchCommand = (
  session: ViewerSearchSession,
  value: string,
  direction?: HeaderSearchDirection,
): SearchCommand => {
  const query = session.patternMode
    ? value
    : normalizeDefinitionSearchQuery(value);
  if (query === session.query) return repeatedSearchCommand(session, direction);
  return { type: "run", query, report: Boolean(query) };
};

export const firstMatchingPath = (
  matches: ViewerSearchMatches,
  preferredPath?: string,
): string | undefined =>
  matches.results[matches.indexByPath.get(preferredPath ?? "") ?? 0]
    ?.absolutePath;

const directionSteps = { next: 1, previous: -1 };
export const nextMatchingPath = (
  { matches, path }: ViewerSearchSession,
  direction: HeaderSearchDirection,
): string | undefined => {
  if (!matches?.results.length) return undefined;
  const { results, indexByPath } = matches;
  const index = indexByPath.get(path ?? "") ?? 0;
  const count = results.length;
  return results[(index + directionSteps[direction] + count) % count]
    .absolutePath;
};

const emptyMatches: ViewerSearchMatches = {
  results: [],
  indexByPath: new Map(),
};
export const searchNotice = (
  { query, path, matches, advanced }: ViewerSearchSession,
  unavailable?: HeaderSearchControlProps["unavailable"],
) => {
  const { results, indexByPath } = matches ?? emptyMatches;
  const index = indexByPath.get(path ?? "") ?? -1;
  const resultPosition = matches && {
    current: index + 1,
    total: results.length,
  };
  return {
    query,
    submitted: Boolean(query || advanced),
    name: results[index]?.name,
    current: resultPosition?.current,
    total: resultPosition?.total,
    projection: {
      currentPath: results[index]?.absolutePath,
      matchedPaths: indexByPath,
    },
    resultPosition,
    unavailable,
  };
};

export type SearchNotice = {
  query: string;
  submitted: boolean;
  name?: string;
  current?: number;
  total?: number;
  unavailable?: HeaderSearchControlProps["unavailable"];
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

export const announcementForTransition = (
  notice: SearchNotice,
  { language, wasSearching }: { language: string; wasSearching: boolean },
): string => {
  if (notice.submitted) return searchAnnouncement(notice, language);
  return wasSearching
    ? unitInformationMessage("a11y.announce.searchCleared", language)
    : "";
};

export const matchingRows = <Row extends { absolutePath: string }>(
  rows: Row[] | undefined,
  filterPaths: ReadonlyMap<string, number> | undefined,
): Row[] | undefined =>
  filterPaths
    ? rows?.filter(({ absolutePath }) => filterPaths.has(absolutePath))
    : rows;
