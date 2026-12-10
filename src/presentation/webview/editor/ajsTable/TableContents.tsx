import React, {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import CssBaseline from "@mui/material/CssBaseline";
import GlobalStyles from "@mui/material/GlobalStyles";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import { ThemeProvider, type Theme } from "@mui/material/styles";
import { type Table as ReactTable } from "@tanstack/react-table";
import { Row, SortingState, VisibilityState } from "@tanstack/table-core";
import { UnitDefinitionDialogDto } from "../../../../application/unit-definition/buildUnitDefinition";
import { isRootJobnetUnit } from "../shared/unitTreeSelection";
import { useMyAppContext } from "../MyContexts";
import { ParameterSearchValuesByPath } from "./globalFilter";
import Header from "./Header";
import VirtualizedTable from "./VirtualizedTable";
import UnitDefinitionDialog from "../UnitDefinitionDialog";
import { CHANGE_DOCUMENT, REVEAL_UNIT } from "../../viewerHostMessages";
import {
  createViewerDisplayAcknowledgementRequest,
  createViewerReadyRequest,
} from "../../viewerRequestMessages";
import UnitTreeSelector, {
  type UnitTreeFocusRequest,
} from "../shared/UnitTreeSelector";
import {
  navigateToFlow,
  openUnitTreeUnitInFlow,
  reduceTableRowSelection,
  selectUnitTreeUnitInTable,
} from "./navigation";
import type { TableGridFocusRequest } from "./tableNavigationModel";
import type {
  TableSearchDirection,
  TableSearchState,
} from "./tableSearchState";
import { getTableSearchResultPosition } from "./tableSearchState";
import UnitListDetailPanel from "./UnitListDetailPanel";
import {
  createUnitListDetailResolver,
  resolveUnitListDetail,
} from "./unitListDetail";
import {
  findRowIndexByIdentity,
  useTableRowRevealState,
  useTableSelectionActions,
} from "./tableRowReveal";
import {
  useTableSearchAnnouncement,
  useTableSearchController,
} from "./tableSearchController";
import { useTableModelSetup } from "./tableModel";
import {
  createTableViewerData,
  findSelectedUnitId,
  parseTableViewerData,
  type TableRowView,
  type TableUnitMetadata,
  type TableViewerData,
} from "./tableViewerData";
import {
  ViewerAnnouncementHost,
  type ViewerAnnouncementHostHandle,
} from "../shared/viewerAnnouncements";
import { viewerGlobalStyles } from "../../shared/viewerTheme";
import { useViewerToolbarTheme } from "../shared/ViewerToolbar";
import {
  ViewerModeBodyLayout,
  ViewerRegionPortal,
} from "../UnifiedViewerLayout";
import {
  formatUnitInformationMessage,
  unitInformationMessage,
} from "../unitInformationLocalization";
import {
  useEmbeddedReveal,
  useEmbeddedSelection,
  isEmbeddedViewerActive,
  type EmbeddedViewer,
} from "../shared/embeddedViewer";
import type { TableGridFocus } from "./tableNavigationModel";

export type AjsTableSearchState = {
  query: string;
  parameterSearchValuesByPath: ParameterSearchValuesByPath;
};

type TableDocumentState = {
  viewerData: TableViewerData;
  changeDocument: (type: string, data: unknown) => void;
  documentRevision: number;
  displayResult: "success" | "failed";
};

type TableViewerShellProps = {
  embedding?: EmbeddedViewer;
  openCounterpart: (path: string) => void;
  theme: Theme;
  table: ReactTable<TableRowView>;
  rows: Row<TableRowView>[];
  totalRowCount: number;
  searchQuery: string;
  searchState: TableSearchState;
  onSearchNavigate: (query: string, direction: TableSearchDirection) => void;
  onSearchSubmit: (query: string) => void;
  onSearchClear: () => void;
  rowIndex: number | undefined;
  columnVisibility: VisibilityState;
  parameterSearchValuesByPath: ParameterSearchValuesByPath;
  closeDetailPane: VoidFunction;
  detailFocusRequestRevision: number;
  dialogData: UnitDefinitionDialogDto | undefined;
  setDialogData: React.Dispatch<
    React.SetStateAction<UnitDefinitionDialogDto | undefined>
  >;
  selectedAbsolutePath: string | undefined;
  selectedDetail: ReturnType<typeof resolveUnitListDetail>;
  selectedUnitId: string | undefined;
  selectRow: (absolutePath: string) => void;
  commitFocusedRow: (absolutePath?: string) => string | undefined;
  openDetailPane: (absolutePath: string) => void;
  handleDetailFocusRequest: (revision: number) => void;
  returnToGrid: VoidFunction;
  restoreGridFocusRequest: TableGridFocusRequest;
  focusTreeRequest: UnitTreeFocusRequest;
  rootUnits: TableViewerData["rootUnits"];
  unitById: ReadonlyMap<string, TableUnitMetadata>;
  selectTreeUnit: (unitId: string) => void;
  focusUnitTree: (absolutePath?: string) => void;
  onGridFocusChange: (focus: TableGridFocus) => void;
  documentRevision: number;
  openTreeUnitScope: (unitId: string) => void;
  onCopied: () => void;
  announcementHostRef: React.RefObject<ViewerAnnouncementHostHandle | null>;
  gridAriaLabel: string;
};

type ParsedTableDocumentState = {
  tableData: TableViewerData["tableData"];
  unitDefinitionByPath: ReadonlyMap<string, UnitDefinitionDialogDto>;
  viewerData: TableViewerData;
};

export const parseTableDocumentState = (
  data: unknown,
): ParsedTableDocumentState => {
  const viewerData = parseTableViewerData(data);
  return {
    tableData: viewerData.tableData,
    unitDefinitionByPath: viewerData.unitDefinitionByPath,
    viewerData,
  };
};

const useChangeDocument = (): TableDocumentState => {
  const [viewerData, setViewerData] = useState<TableViewerData>(() =>
    createTableViewerData(undefined, new Map()),
  );
  const [documentRevision, setDocumentRevision] = useState(0);
  const [displayResult, setDisplayResult] = useState<"success" | "failed">(
    "failed",
  );
  const changeDocument = useCallback((type: string, data: unknown) => {
    try {
      const nextState = parseTableDocumentState(data);
      setViewerData(() => nextState.viewerData);
      setDisplayResult("success");
    } catch (error) {
      console.error("Failed to parse data:", error);
      setViewerData(() => createTableViewerData(undefined, new Map()));
      setDisplayResult("failed");
    }
    setDocumentRevision((revision) => revision + 1);
  }, []);
  return { viewerData, changeDocument, documentRevision, displayResult };
};

type TableDetailPaneProps = Pick<
  TableViewerShellProps,
  | "closeDetailPane"
  | "detailFocusRequestRevision"
  | "handleDetailFocusRequest"
  | "openCounterpart"
  | "returnToGrid"
  | "selectedDetail"
  | "setDialogData"
  | "embedding"
>;

const TableDetailPane = ({
  embedding,
  closeDetailPane,
  detailFocusRequestRevision,
  handleDetailFocusRequest,
  openCounterpart,
  returnToGrid,
  selectedDetail,
  setDialogData,
}: TableDetailPaneProps) => {
  if (!selectedDetail) return null;
  const openDefinition = embedding
    ? () => embedding.onOpenDefinition(selectedDetail.row.absolutePath)
    : () => setDialogData(selectedDetail.definition);
  return (
    <UnitListDetailPanel
      detail={selectedDetail}
      focusRequestRevision={detailFocusRequestRevision}
      onClose={closeDetailPane}
      onFocusRequestHandled={handleDetailFocusRequest}
      onOpenDefinition={openDefinition}
      onOpenFlow={() => openCounterpart(selectedDetail.row.absolutePath)}
      onReturnFocus={returnToGrid}
    />
  );
};

const TableViewerShell = ({
  embedding,
  openCounterpart,
  theme,
  table,
  rows,
  totalRowCount,
  searchQuery,
  searchState,
  onSearchNavigate,
  onSearchSubmit,
  onSearchClear,
  rowIndex,
  columnVisibility,
  parameterSearchValuesByPath,
  closeDetailPane,
  detailFocusRequestRevision,
  dialogData,
  setDialogData,
  selectedAbsolutePath,
  selectedDetail,
  selectRow,
  commitFocusedRow,
  openDetailPane,
  handleDetailFocusRequest,
  returnToGrid,
  restoreGridFocusRequest,
  focusTreeRequest,
  selectedUnitId,
  rootUnits,
  unitById,
  selectTreeUnit,
  focusUnitTree,
  onGridFocusChange,
  documentRevision,
  openTreeUnitScope,
  onCopied,
  announcementHostRef,
  gridAriaLabel,
}: TableViewerShellProps) => {
  const regions = embedding?.regions;
  const { toolbar, tree: treeTarget, detail: detailTarget } = regions ?? {};
  const header = (
    <Header
      embedded={!!embedding}
      active={isEmbeddedViewerActive(embedding)}
      table={table}
      columnVisibility={columnVisibility}
      searchedAbsolutePath={searchState.searchedAbsolutePath}
      searchResultPosition={getTableSearchResultPosition(searchState)}
      onSearchNavigate={onSearchNavigate}
      onSearchSubmit={onSearchSubmit}
      onSearchClear={onSearchClear}
      onCopied={onCopied}
      visibleRowCount={rows.length}
      totalRowCount={totalRowCount}
    />
  );
  const tree = (
    <UnitTreeSelector
      rootUnits={rootUnits}
      unitById={unitById}
      selectedUnitId={selectedUnitId}
      focusRequest={focusTreeRequest}
      autoScrollSelectedUnit={false}
      canOpenScopeUnit={isRootJobnetUnit}
      onOpenScope={openTreeUnitScope}
      onSelectUnit={selectTreeUnit}
    />
  );
  const grid = (
    <VirtualizedTable
      embedded={!!embedding}
      headerGroups={table.getHeaderGroups()}
      rows={rows}
      rowIndex={rowIndex}
      columnVisibility={columnVisibility}
      searchQuery={searchQuery}
      parameterSearchValuesByPath={parameterSearchValuesByPath}
      selectedAbsolutePath={selectedAbsolutePath}
      selectRow={selectRow}
      commitFocusedRow={commitFocusedRow}
      focusUnitTree={focusUnitTree}
      openDetailPane={openDetailPane}
      restoreFocusRequest={restoreGridFocusRequest}
      documentRevision={documentRevision}
      onGridFocusChange={onGridFocusChange}
      gridAriaLabel={gridAriaLabel}
    />
  );
  const detail = (
    <TableDetailPane
      embedding={embedding}
      selectedDetail={selectedDetail}
      detailFocusRequestRevision={detailFocusRequestRevision}
      closeDetailPane={closeDetailPane}
      handleDetailFocusRequest={handleDetailFocusRequest}
      openCounterpart={openCounterpart}
      returnToGrid={returnToGrid}
      setDialogData={setDialogData}
    />
  );

  return (
    <>
      <ThemeProvider theme={theme}>
        <ViewerAnnouncementHost
          key={documentRevision}
          ref={announcementHostRef}
        />
        <CssBaseline />
        <GlobalStyles styles={viewerGlobalStyles(theme)} />
        <Stack
          direction="column"
          spacing={0}
          sx={{
            width: "100%",
            minWidth: 0,
            height: embedding ? "100%" : "100vh",
            overflow: "hidden",
          }}
        >
          <ViewerRegionPortal target={toolbar} fallback={header}>
            {header}
          </ViewerRegionPortal>
          <ViewerModeBodyLayout
            embedded={Boolean(regions)}
            tree={tree}
            content={grid}
            detail={detail}
          />
        </Stack>
        <ViewerRegionPortal target={treeTarget}>{tree}</ViewerRegionPortal>
        <ViewerRegionPortal target={detailTarget}>{detail}</ViewerRegionPortal>
        {!embedding && (
          <UnitDefinitionDialog
            dialogData={dialogData}
            onClose={() => setDialogData(undefined)}
          />
        )}
      </ThemeProvider>
      {DEVELOPMENT && (
        <Accordion>
          <AccordionSummary>[DEV] TABLE STATE</AccordionSummary>
          <AccordionDetails>
            <Typography>{JSON.stringify(table.getState(), null, 2)}</Typography>
          </AccordionDetails>
        </Accordion>
      )}
    </>
  );
};

type TableAnnouncementInput = Readonly<{
  announceTable: (eventKey: string, message: string) => void;
  getTableUnitName: (absolutePath: string) => string;
  lang: string;
}>;

const applySelectedTableAnnouncement = ({
  announceTable,
  getTableUnitName,
  lang,
  previousSelectedPathRef,
  hasObservedSelectedPathRef,
  selectedAbsolutePath,
}: TableAnnouncementInput & {
  previousSelectedPathRef: React.MutableRefObject<string | undefined>;
  hasObservedSelectedPathRef: React.MutableRefObject<boolean>;
  selectedAbsolutePath: string | undefined;
}): void => {
  if (!hasObservedSelectedPathRef.current) {
    hasObservedSelectedPathRef.current = true;
    previousSelectedPathRef.current = selectedAbsolutePath;
    return;
  }
  if (selectedAbsolutePath) {
    announceTable(
      `table:selected:${selectedAbsolutePath}`,
      formatUnitInformationMessage("a11y.announce.selected", lang, {
        unit: getTableUnitName(selectedAbsolutePath),
      }),
    );
  }
  previousSelectedPathRef.current = selectedAbsolutePath;
};

const applyTableSortingAnnouncement = ({
  announceTable,
  lang,
  previousSortingSignatureRef,
  hasObservedSortingRef,
  sorting,
}: Pick<TableAnnouncementInput, "announceTable" | "lang"> & {
  previousSortingSignatureRef: React.MutableRefObject<string | undefined>;
  hasObservedSortingRef: React.MutableRefObject<boolean>;
  sorting: SortingState;
}): void => {
  const sort = sorting[0];
  const signature = tableSortSignature(sort);
  if (!hasObservedSortingRef.current) {
    hasObservedSortingRef.current = true;
    previousSortingSignatureRef.current = signature;
    return;
  }
  const announcement = tableSortAnnouncement(sort, signature, lang);
  announceTable(announcement.eventKey, announcement.message);
  previousSortingSignatureRef.current = signature;
};

const tableSortSignature = (
  sort: SortingState[number] | undefined,
): string | undefined => {
  if (!sort) return undefined;
  return `${sort.id}:${sort.desc ? "desc" : "asc"}`;
};

const tableSortAnnouncement = (
  sort: SortingState[number] | undefined,
  signature: string | undefined,
  lang: string,
): { eventKey: string; message: string } => {
  const directionKey = tableSortDirectionKey(sort);
  return {
    eventKey: `table:sort:${signature ?? "none"}`,
    message: formatUnitInformationMessage("a11y.announce.sorted", lang, {
      direction: unitInformationMessage(directionKey, lang),
    }),
  };
};

const tableSortDirectionKey = (
  sort: SortingState[number] | undefined,
): string => {
  if (!sort) return "a11y.sort.none";
  return sort.desc ? "a11y.sort.descending" : "a11y.sort.ascending";
};

const useTableAnnouncements = ({
  getTableUnitName,
  lang,
  searchState,
  selectedAbsolutePath,
  sorting,
}: {
  getTableUnitName: (absolutePath: string) => string;
  lang: string;
  searchState: TableSearchState;
  selectedAbsolutePath: string | undefined;
  sorting: SortingState;
}) => {
  const announcementHostRef = useRef<ViewerAnnouncementHostHandle>(null);
  const announceTable = useCallback((eventKey: string, message: string) => {
    announcementHostRef.current?.announce({ eventKey, message });
  }, []);
  const previousSelectedPathRef = useRef<string | undefined>(undefined);
  const hasObservedSelectedPathRef = useRef(false);
  useEffect(() => {
    applySelectedTableAnnouncement({
      announceTable,
      getTableUnitName,
      lang,
      previousSelectedPathRef,
      hasObservedSelectedPathRef,
      selectedAbsolutePath,
    });
  }, [announceTable, getTableUnitName, lang, selectedAbsolutePath]);
  useTableSearchAnnouncement({
    announceTable,
    getTableUnitName,
    lang,
    searchState,
  });
  const previousSortingSignatureRef = useRef<string | undefined>(undefined);
  const hasObservedSortingRef = useRef(false);
  useEffect(() => {
    applyTableSortingAnnouncement({
      announceTable,
      lang,
      previousSortingSignatureRef,
      hasObservedSortingRef,
      sorting,
    });
  }, [announceTable, lang, sorting]);
  const copiedAnnouncementRevisionRef = useRef(0);
  const handleCopied = useCallback(() => {
    copiedAnnouncementRevisionRef.current += 1;
    announceTable(
      `table:copied:${copiedAnnouncementRevisionRef.current}`,
      unitInformationMessage("a11y.announce.csvCopied", lang),
    );
  }, [announceTable, lang]);
  return { announcementHostRef, handleCopied };
};

const useTableTreeActions = ({
  committedAbsolutePathRef,
  revealPath,
  selectedUnitId,
  setFocusTreeRequest,
  unitByAbsolutePath,
  unitById,
  openCounterpart,
}: {
  openCounterpart: (path: string) => void;
  committedAbsolutePathRef: React.MutableRefObject<string | undefined>;
  revealPath: (absolutePath: string) => void;
  selectedUnitId: string | undefined;
  setFocusTreeRequest: React.Dispatch<
    React.SetStateAction<UnitTreeFocusRequest>
  >;
  unitByAbsolutePath: ReadonlyMap<string, TableUnitMetadata>;
  unitById: ReadonlyMap<string, TableUnitMetadata>;
}) => {
  const selectTreeUnit = useCallback(
    (unitId: string) => selectUnitTreeUnitInTable(unitId, unitById, revealPath),
    [revealPath, unitById],
  );
  const openTreeUnitScope = useCallback(
    (unitId: string) =>
      openUnitTreeUnitInFlow(unitId, unitById, openCounterpart),
    [openCounterpart, unitById],
  );
  const focusUnitTree = useCallback(
    (absolutePath?: string) => {
      const targetPath = absolutePath ?? committedAbsolutePathRef.current;
      const targetUnitId = targetPath
        ? unitByAbsolutePath.get(targetPath)?.id
        : selectedUnitId;
      setFocusTreeRequest((request) => ({
        revision: request.revision + 1,
        targetUnitId,
      }));
    },
    [
      committedAbsolutePathRef,
      selectedUnitId,
      setFocusTreeRequest,
      unitByAbsolutePath,
    ],
  );
  return { focusUnitTree, openTreeUnitScope, selectTreeUnit };
};

const postTableDisplayAcknowledgement = (
  displayResult: "success" | "failed",
): void => {
  try {
    window.vscode.postMessage(
      createViewerDisplayAcknowledgementRequest(displayResult),
    );
  } catch {
    // The host resolves an absent acknowledgement at panel disposal.
  }
};

const useTableDisplayAcknowledgement = (
  documentRevision: number,
  displayResult: "success" | "failed",
): void => {
  const acknowledgedRef = useRef(false);
  useEffect(() => {
    if (documentRevision === 0 || acknowledgedRef.current) return;
    acknowledgedRef.current = true;
    postTableDisplayAcknowledgement(displayResult);
  }, [documentRevision, displayResult]);
};

type TableViewerLifecycle = {
  embedded: boolean;
  changeDocument: (type: string, data: unknown) => void;
  dispatchRowSelection: React.Dispatch<
    Parameters<typeof reduceTableRowSelection>[1]
  >;
  documentRevision: number;
  displayResult: "success" | "failed";
  resetSearch: () => void;
  revealUnit: (data: unknown) => boolean;
  tableData: TableViewerData["tableData"];
};

const subscribeStandaloneTable = ({
  changeDocument,
  resetSearch,
  revealUnit,
}: Pick<
  TableViewerLifecycle,
  "changeDocument" | "resetSearch" | "revealUnit"
>): VoidFunction => {
  window.EventBridge.addCallback(CHANGE_DOCUMENT, changeDocument);
  const revealUnitFn = (_type: string, data: unknown): void => {
    if (revealUnit(data)) resetSearch();
  };
  window.EventBridge.addCallback(REVEAL_UNIT, revealUnitFn);
  window.vscode.postMessage(createViewerReadyRequest());
  return () => {
    window.EventBridge.removeCallback(CHANGE_DOCUMENT, changeDocument);
    window.EventBridge.removeCallback(REVEAL_UNIT, revealUnitFn);
  };
};

const useStandaloneTableReset = ({
  dispatchRowSelection,
  embedded,
  resetSearch,
  tableData,
}: Pick<
  TableViewerLifecycle,
  "dispatchRowSelection" | "embedded" | "resetSearch" | "tableData"
>): void => {
  useEffect(() => {
    if (embedded) return;
    dispatchRowSelection({ type: "documentChanged" });
    resetSearch();
  }, [dispatchRowSelection, embedded, resetSearch, tableData]);
};

const useStandaloneTableSubscription = ({
  changeDocument,
  embedded,
  resetSearch,
  revealUnit,
}: Pick<
  TableViewerLifecycle,
  "changeDocument" | "embedded" | "resetSearch" | "revealUnit"
>): void => {
  useEffect(() => {
    if (embedded) return undefined;
    return subscribeStandaloneTable({
      changeDocument,
      resetSearch,
      revealUnit,
    });
  }, [changeDocument, embedded, resetSearch, revealUnit]);
};

const useTableViewerLifecycle = ({
  changeDocument,
  dispatchRowSelection,
  documentRevision,
  displayResult,
  resetSearch,
  revealUnit,
  tableData,
  embedded,
}: TableViewerLifecycle): void => {
  useTableDisplayAcknowledgement(
    embedded ? 0 : documentRevision,
    displayResult,
  );

  useStandaloneTableReset({
    dispatchRowSelection,
    embedded,
    resetSearch,
    tableData,
  });

  useStandaloneTableSubscription({
    changeDocument,
    embedded,
    resetSearch,
    revealUnit,
  });
};

const getEmbeddedTableViewerData = (
  document: EmbeddedViewer["document"],
): TableViewerData => {
  if (!document) return createTableViewerData(undefined, new Map());
  try {
    return parseTableDocumentState(document).viewerData;
  } catch {
    return createTableViewerData(undefined, new Map());
  }
};

const useTableContentInputs = (embedding?: EmbeddedViewer) => {
  const standalone = useChangeDocument();
  const embeddedDocument = embedding?.document;
  const embeddedViewerData = useMemo(
    () => getEmbeddedTableViewerData(embeddedDocument),
    [embeddedDocument],
  );
  if (embedding) {
    return {
      standalone,
      viewerData: embeddedViewerData,
      documentRevision: embedding.revision,
      openCounterpart: embedding.onOpenCounterpart,
      rowsByPath: embeddedViewerData.rowViewByPath,
    };
  }
  return {
    standalone,
    viewerData: standalone.viewerData,
    documentRevision: standalone.documentRevision,
    openCounterpart: navigateToFlow,
    rowsByPath: undefined,
  };
};

const TableContents = ({ embedding }: { embedding?: EmbeddedViewer }) => {
  console.log("render TableContents.");
  const { isDarkMode, lang } = useMyAppContext();
  const [dialogData, setDialogData] = useState<
    UnitDefinitionDialogDto | undefined
  >();
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnVisibility, setColumnVisibility] = useState<VisibilityState>({});
  const {
    standalone,
    viewerData,
    documentRevision,
    openCounterpart,
    rowsByPath,
  } = useTableContentInputs(embedding);
  const {
    closeDetailPane,
    commitFocusedRow,
    committedAbsolutePathRef,
    detailFocusRequestRevision,
    detailPaneClosed,
    dispatchRowSelection,
    focusTreeRequest,
    focusedGridFocusRef,
    handleDetailFocusRequest,
    openDetailPane,
    requestGridFocus,
    restoreGridFocusRequest,
    returnToGrid,
    selectRow,
    selectedAbsolutePath,
    setFocusTreeRequest,
  } = useTableSelectionActions({ documentRevision, rowsByPath });
  useEmbeddedSelection(embedding, selectedAbsolutePath);
  const { tableData } = viewerData;
  const rowViews = tableData?.rows;
  const rowsRef = useRef<ReadonlyArray<Row<TableRowView>>>([]);
  const { handleJump, revealPath, revealUnit } = useTableRowRevealState(
    selectRow,
    rowsRef,
    requestGridFocus,
  );

  const { table, parameterSearchValuesByPath } = useTableModelSetup({
    rowViews,
    parameterSearchValuesByPath: viewerData.parameterSearchValuesByPath,
    lang,
    handleJump,
    rowViewByPath: viewerData.rowViewByPath,
    sorting,
    setSorting,
    columnVisibility,
    setColumnVisibility,
  });

  const rows = table.getRowModel().rows;
  rowsRef.current = rows;
  const rowIndex = findRowIndexByIdentity(rows, selectedAbsolutePath);
  const selectedUnitId = findSelectedUnitId(
    selectedAbsolutePath,
    viewerData.unitByAbsolutePath,
  );
  const { focusUnitTree, openTreeUnitScope, selectTreeUnit } =
    useTableTreeActions({
      committedAbsolutePathRef,
      revealPath,
      selectedUnitId,
      setFocusTreeRequest,
      unitByAbsolutePath: viewerData.unitByAbsolutePath,
      unitById: viewerData.unitById,
      openCounterpart,
    });
  const onGridFocusChange = useCallback((focus: TableGridFocus): void => {
    focusedGridFocusRef.current = focus;
  }, []);
  const resolveSelectedDetail = useMemo(
    () =>
      createUnitListDetailResolver(
        viewerData.rowViewByPath,
        viewerData.unitDefinitionByPath,
      ),
    [viewerData.rowViewByPath, viewerData.unitDefinitionByPath],
  );
  const selectedDetail = useMemo(
    () =>
      resolveSelectedDetail(
        detailPaneClosed ? undefined : selectedAbsolutePath,
      ),
    [detailPaneClosed, resolveSelectedDetail, selectedAbsolutePath],
  );

  const getTableUnitName = useCallback(
    (absolutePath: string): string =>
      viewerData.unitByAbsolutePath.get(absolutePath)?.name ?? absolutePath,
    [viewerData.unitByAbsolutePath],
  );

  const {
    searchQuery,
    searchState,
    navigateSearch,
    submitSearch,
    resetSearch,
  } = useTableSearchController({
    rows,
    parameterSearchValuesByPath,
    revealPath,
    refreshRevision: embedding?.revision,
  });

  const { announcementHostRef, handleCopied } = useTableAnnouncements({
    getTableUnitName,
    lang,
    searchState,
    selectedAbsolutePath,
    sorting,
  });

  useTableViewerLifecycle({
    changeDocument: standalone.changeDocument,
    dispatchRowSelection,
    documentRevision,
    displayResult: standalone.displayResult,
    embedded: !!embedding,
    resetSearch,
    revealUnit,
    tableData,
  });

  useEmbeddedReveal(embedding, revealUnit);
  const theme = useViewerToolbarTheme(isDarkMode, embedding?.regions);

  return (
    <TableViewerShell
      embedding={embedding}
      openCounterpart={openCounterpart}
      theme={theme}
      table={table}
      rows={rows}
      totalRowCount={rowViews?.length ?? 0}
      searchQuery={searchQuery}
      searchState={searchState}
      onSearchNavigate={navigateSearch}
      onSearchSubmit={submitSearch}
      onSearchClear={resetSearch}
      rowIndex={rowIndex}
      columnVisibility={columnVisibility}
      parameterSearchValuesByPath={parameterSearchValuesByPath}
      closeDetailPane={closeDetailPane}
      detailFocusRequestRevision={detailFocusRequestRevision}
      dialogData={dialogData}
      setDialogData={setDialogData}
      selectedAbsolutePath={selectedAbsolutePath}
      selectedDetail={selectedDetail}
      selectedUnitId={selectedUnitId}
      selectRow={selectRow}
      commitFocusedRow={commitFocusedRow}
      openDetailPane={openDetailPane}
      handleDetailFocusRequest={handleDetailFocusRequest}
      returnToGrid={returnToGrid}
      restoreGridFocusRequest={restoreGridFocusRequest}
      focusTreeRequest={focusTreeRequest}
      rootUnits={viewerData.rootUnits}
      unitById={viewerData.unitById}
      selectTreeUnit={selectTreeUnit}
      focusUnitTree={focusUnitTree}
      onGridFocusChange={onGridFocusChange}
      documentRevision={documentRevision}
      openTreeUnitScope={openTreeUnitScope}
      onCopied={handleCopied}
      announcementHostRef={announcementHostRef}
      gridAriaLabel={unitInformationMessage("a11y.table.grid", lang)}
    />
  );
};
export default memo(TableContents);
