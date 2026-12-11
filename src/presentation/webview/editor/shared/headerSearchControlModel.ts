import { unitInformationMessage } from "../unitInformationLocalization";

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

export type HeaderSearchControlProps<
  TDirection extends HeaderSearchDirection = HeaderSearchDirection,
> = {
  matchedTargetId?: string;
  resultPosition?: HeaderSearchResultPosition;
  placeholderLabel?: string;
  labels?: HeaderSearchControlLabels;
  unavailable?: "documentUnavailable" | "targetUnavailable";
  onSearchNavigate: (query: string, direction: TDirection) => void;
  onSearchSubmit: (query: string) => void;
  onSearchClear: () => void;
  active?: boolean;
  embedded?: boolean;
};

export type HeaderSearchControlStateParams<
  TDirection extends HeaderSearchDirection = HeaderSearchDirection,
> = Pick<
  HeaderSearchControlProps<TDirection>,
  "onSearchClear" | "onSearchNavigate" | "onSearchSubmit"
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
  };
};
