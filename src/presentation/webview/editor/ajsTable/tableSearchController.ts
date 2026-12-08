import { useCallback, useEffect, useRef, useState } from "react";
import type { Row } from "@tanstack/table-core";
import type { TableRowView } from "./tableViewerData";
import { postViewerSearchEvent } from "../shared/viewerSearchTelemetry";
import type { ParameterSearchValuesByPath } from "./globalFilter";
import {
  formatUnitInformationMessage,
  unitInformationMessage,
} from "../unitInformationLocalization";
import {
  createEmptyTableSearchState,
  createSubmittedTableSearchState,
  findTableSearchMatchingAbsolutePaths,
  getTableSearchResultPosition,
  isActiveTableSearchQuery,
  moveTableSearchResult,
  TableSearchDirection,
  TableSearchState,
} from "./tableSearchState";

export type TableSearchController = {
  searchQuery: string;
  searchState: TableSearchState;
  navigateSearch: (query: string, direction: TableSearchDirection) => void;
  submitSearch: (query: string) => void;
  resetSearch: VoidFunction;
};

type TableSearchControllerContext = {
  rows: ReadonlyArray<Row<TableRowView>>;
  parameterSearchValuesByPath: ParameterSearchValuesByPath;
  revealPath: (absolutePath: string) => void;
  refreshRevision?: number;
};

const revealSearchedPath = (
  state: TableSearchState,
  revealPath: (absolutePath: string) => void,
): void => {
  if (state.searchedAbsolutePath) {
    revealPath(state.searchedAbsolutePath);
  }
};

const refreshTableSearchState = (
  previous: TableSearchState,
  rows: TableSearchControllerContext["rows"],
  parameterSearchValuesByPath: ParameterSearchValuesByPath,
): TableSearchState => {
  const { query, searchedAbsolutePath } = previous;
  if (query === undefined) return previous;
  const matches = findTableSearchMatchingAbsolutePaths(
    rows,
    parameterSearchValuesByPath,
    query,
  );
  const next = createSubmittedTableSearchState(query, matches);
  const retainedPath = matches.find((path) => path === searchedAbsolutePath);
  if (retainedPath) next.searchedAbsolutePath = retainedPath;
  return next;
};

const useRefreshTableSearch = ({
  parameterSearchValuesByPath,
  refreshRevision,
  rows,
  searchStateRef,
  setSearchState,
}: Omit<TableSearchControllerContext, "revealPath"> & {
  searchStateRef: { current: TableSearchState };
  setSearchState: (state: TableSearchState) => void;
}): void => {
  const observedRevision = useRef(refreshRevision);
  useEffect(() => {
    if (observedRevision.current === refreshRevision) return;
    observedRevision.current = refreshRevision;
    setSearchState(
      refreshTableSearchState(
        searchStateRef.current,
        rows,
        parameterSearchValuesByPath,
      ),
    );
  }, [
    parameterSearchValuesByPath,
    refreshRevision,
    rows,
    searchStateRef,
    setSearchState,
  ]);
};

export const useTableSearchController = ({
  rows,
  parameterSearchValuesByPath,
  revealPath,
  refreshRevision,
}: TableSearchControllerContext): TableSearchController => {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchState, setSearchState] = useState<TableSearchState>(
    createEmptyTableSearchState,
  );
  const searchStateRef = useRef(searchState);
  searchStateRef.current = searchState;
  useRefreshTableSearch({
    parameterSearchValuesByPath,
    refreshRevision,
    rows,
    searchStateRef,
    setSearchState,
  });

  const resetSearch = useCallback(() => {
    setSearchQuery("");
    setSearchState(createEmptyTableSearchState());
  }, []);

  const submitSearch = useCallback(
    (query: string) => {
      if (query.trim().length === 0) {
        setSearchQuery(query);
        setSearchState(createEmptyTableSearchState());
        return;
      }

      const isNewSearch = !isActiveTableSearchQuery(
        searchStateRef.current,
        query,
      );
      const matchedAbsolutePaths = findTableSearchMatchingAbsolutePaths(
        rows,
        parameterSearchValuesByPath,
        query,
      );
      if (isNewSearch) postViewerSearchEvent("table");
      const nextState = createSubmittedTableSearchState(
        query,
        matchedAbsolutePaths,
      );
      setSearchQuery(query);
      setSearchState(nextState);
      revealSearchedPath(nextState, revealPath);
    },
    [parameterSearchValuesByPath, revealPath, rows],
  );

  const navigateSearch = useCallback(
    (query: string, direction: TableSearchDirection) => {
      if (!isActiveTableSearchQuery(searchState, query)) {
        submitSearch(query);
        return;
      }
      const nextState = moveTableSearchResult(searchState, direction);
      setSearchState(nextState);
      revealSearchedPath(nextState, revealPath);
    },
    [revealPath, searchState, submitSearch],
  );

  return {
    searchQuery,
    searchState,
    navigateSearch,
    submitSearch,
    resetSearch,
  };
};

const tableSearchSignature = (
  searchState: TableSearchState,
  position: ReturnType<typeof getTableSearchResultPosition>,
): string | undefined =>
  position
    ? `${searchState.searchedAbsolutePath ?? ""}:${position.current}:${position.total}`
    : undefined;

const announceTableSearchResult = ({
  announceTable,
  getTableUnitName,
  lang,
  position,
  searchState,
  signature,
}: {
  announceTable: (eventKey: string, message: string) => void;
  getTableUnitName: (absolutePath: string) => string;
  lang: string;
  position: ReturnType<typeof getTableSearchResultPosition>;
  searchState: TableSearchState;
  signature: string | undefined;
}): void => {
  const kind = tableSearchAnnouncementKind(
    position,
    searchState.searchedAbsolutePath,
  );
  const announcement = {
    cleared: () => ({
      eventKey: "table:search:cleared",
      message: unitInformationMessage("a11y.announce.searchCleared", lang),
    }),
    empty: () => ({
      eventKey: "table:search:no-results",
      message: unitInformationMessage("a11y.announce.searchNoResults", lang),
    }),
    results: () => ({
      eventKey: `table:search:${signature}`,
      message: formatUnitInformationMessage(
        "a11y.announce.searchResults",
        lang,
        {
          count: position?.total ?? 0,
          current: position?.current ?? 0,
          total: position?.total ?? 0,
          unit: getTableUnitName(searchState.searchedAbsolutePath ?? ""),
        },
      ),
    }),
    none: () => undefined,
  }[kind]();
  if (announcement) announceTable(announcement.eventKey, announcement.message);
};

type TableSearchAnnouncementKind = "cleared" | "empty" | "results" | "none";

const tableSearchAnnouncementKind = (
  position: ReturnType<typeof getTableSearchResultPosition>,
  searchedAbsolutePath: string | undefined,
): TableSearchAnnouncementKind => {
  const index =
    Number(position !== undefined) + Number((position?.total ?? 0) > 0);
  return [
    "cleared",
    "empty",
    searchedAbsolutePath === undefined ? "none" : "results",
  ][index] as TableSearchAnnouncementKind;
};

export const useTableSearchAnnouncement = ({
  announceTable,
  getTableUnitName,
  lang,
  searchState,
}: {
  announceTable: (eventKey: string, message: string) => void;
  getTableUnitName: (absolutePath: string) => string;
  lang: string;
  searchState: TableSearchState;
}): void => {
  const hasObservedSearch = useRef(false);
  useEffect(() => {
    if (!hasObservedSearch.current) {
      hasObservedSearch.current = true;
      return;
    }
    const position = getTableSearchResultPosition(searchState);
    announceTableSearchResult({
      announceTable,
      getTableUnitName,
      lang,
      position,
      searchState,
      signature: tableSearchSignature(searchState, position),
    });
  }, [announceTable, getTableUnitName, lang, searchState]);
};
