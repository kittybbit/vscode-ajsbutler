import React, { FC, memo, useCallback, useMemo, useRef, useState } from "react";
import GlobalStyles from "@mui/material/GlobalStyles";
import Stack from "@mui/material/Stack";
import { ThemeProvider, type Theme } from "@mui/material/styles";
import { useMyAppContext } from "../MyContexts";
import { type Edge, ReactFlowProvider } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import UnitDefinitionDialog from "../UnitDefinitionDialog";
import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import Header from "./Header";
import FlowSelector from "./FlowSelector";
import FlowNodeDetailPanel from "./FlowNodeDetailPanel";
import {
  FlowGraphPanel,
  useFlowAnnouncementActions,
  useFlowAnnouncementEffects,
  type SemanticDiffRelationDuplicateGroup,
} from "./FlowGraphCanvas";
import {
  useFlowControllerDocument,
  useFlowViewerController,
  type FlowControllerDocument,
} from "./useFlowViewerController";
import { useViewerSearch, type ViewerSearch } from "../shared/useViewerSearch";
import { HeaderSearchControl } from "../shared/HeaderSearchControl";
import {
  useFlowViewportAdapter,
  type FlowRendererReady,
  type FlowViewportInstanceRef,
} from "./useFlowViewportAdapter";
import type { UnitTreeFocusRequest } from "../shared/UnitTreeSelector";
import { viewerGlobalStyles } from "../../shared/viewerTheme";
import { useViewerToolbarTheme } from "../shared/ViewerToolbar";
import {
  ViewerModeBodyLayout,
  ViewerRegionPortal,
} from "../UnifiedViewerLayout";
import {
  useEmbeddedSelection,
  isEmbeddedViewerActive,
  type EmbeddedViewer,
} from "../shared/embeddedViewer";
import { navigateToTable } from "./nodes/Utils";
import { type FlowMiniMapColors } from "./flowMiniMap";
import type { CurrentUnitIdStateType } from "./flowViewerStateTypes";
import { type FlowGraphFocusRequest } from "./flowViewportFocus";
import { resolveFlowSelectorFocusTarget } from "./FlowSelector";
import type { FlowKeyboardNavigationMovement } from "./flowKeyboardNavigation";
import {
  ViewerAnnouncementHost,
  type ViewerAnnouncementHostHandle,
} from "../shared/viewerAnnouncements";
import { unitInformationMessage } from "../unitInformationLocalization";
import { useFlowDisplayAcknowledgement } from "./useFlowViewerEffects";
import { isPanelBoundsNode } from "./flowSvgExport";
import {
  copyFlowPng,
  copyFlowSvg,
  reportFlowPngExportFailure,
  saveFlowPng,
  saveFlowSvg,
} from "./flowImageExportActions";

export type { SemanticDiffRelationDuplicateGroup } from "./FlowGraphCanvas";

type HighlightedRelation = Readonly<{
  key: string;
  sourceUnitId: string;
  targetUnitId: string;
  relationType: "seq" | "con";
}>;

const highlightedRelation = (edge: Edge): HighlightedRelation | undefined => {
  const data = edge.data as
    | {
        flowRelationType?: "seq" | "con";
        semanticDiffHighlight?: unknown;
      }
    | undefined;
  if (!data?.semanticDiffHighlight || !data.flowRelationType) return undefined;
  return {
    key: `${edge.source}\u0000${edge.target}\u0000${data.flowRelationType}`,
    sourceUnitId: edge.source,
    targetUnitId: edge.target,
    relationType: data.flowRelationType,
  };
};

const compareFlowIds = (left: string, right: string): number =>
  Number(left > right) - Number(left < right);

const compareDuplicateGroups = (
  left: SemanticDiffRelationDuplicateGroup,
  right: SemanticDiffRelationDuplicateGroup,
): number =>
  compareFlowIds(left.sourceUnitId, right.sourceUnitId) ||
  compareFlowIds(left.targetUnitId, right.targetUnitId) ||
  compareFlowIds(left.relationType, right.relationType);

/** Count every highlighted formal relation in a concrete graph pair. */
export const collectSemanticDiffRelationDuplicateGroups = (
  edges: readonly Edge[],
): SemanticDiffRelationDuplicateGroup[] => {
  const counts = new Map<string, SemanticDiffRelationDuplicateGroup>();
  edges.forEach((edge) => {
    const relation = highlightedRelation(edge);
    if (!relation) return;
    const previous = counts.get(relation.key);
    counts.set(relation.key, {
      sourceUnitId: relation.sourceUnitId,
      targetUnitId: relation.targetUnitId,
      relationType: relation.relationType,
      count: (previous?.count ?? 0) + 1,
    });
  });
  return [...counts.values()]
    .filter((group) => group.count > 1)
    .sort(compareDuplicateGroups);
};

type FlowViewerController = ReturnType<typeof useFlowViewerController>;

const isExportableFlowNode = (
  node: FlowViewerController["nodes"][number],
): boolean => node.data.unitId === node.id && !isPanelBoundsNode(node);

type FlowViewerBodyProps = Pick<
  FlowViewerController,
  | "clearGraphHoveredUnit"
  | "clearTreeHoveredUnit"
  | "currentUnitIdState"
  | "dialogData"
  | "edges"
  | "flowDocumentDto"
  | "focusModeEnabled"
  | "graphHoveredUnit"
  | "hoveredUnitId"
  | "nodes"
  | "openSelectedNodeDefinition"
  | "openSelectedNodeScope"
  | "selectedNodeDetail"
  | "selectedUnitId"
  | "selectFlowNode"
  | "selectTreeUnit"
  | "setDialogData"
  | "showMiniMap"
  | "toggleExpandedFlowNodeFromKeyboard"
  | "toggleFocusMode"
  | "treeHoveredUnit"
  | "unitById"
> & {
  detailFocusRequestRevision: number;
  focusGraphRequest: FlowGraphFocusRequest;
  focusSelectorRequest: UnitTreeFocusRequest;
  miniMapColors: FlowMiniMapColors;
  onCloseDetail: (unitId: string) => void;
  onDetailFocusRequestHandled: (revision: number) => void;
  onFocusDetail: (unitId: string) => void;
  onFocusSelector: (unitId?: string) => void;
  onKeyboardNavigation: (unitId: string) => void;
  onEnterFlowTreeUnit: (unitId: string) => void;
  onNestedExpansion?: (unitId: string, expanded: boolean) => void;
  onNodeSelected?: (unitId: string) => void;
  onSpatialMove?: (
    unitId: string,
    direction: FlowKeyboardNavigationMovement,
  ) => void;
  onOpenFlowScope: (unitId: string) => void;
  onRendererReady: FlowRendererReady;
  reactFlowInstanceRef: FlowViewportInstanceRef;
  onScopeChange: (targetScopeUnitId: string) => void;
  onReturnFromDetail: (unitId: string) => void;
  onSelectorEscape: VoidFunction;
  openSelectedNodeUnitList: () => void;
  language: string;
  theme: Theme;
  embedding?: EmbeddedViewer;
};

const FlowViewerBody: FC<FlowViewerBodyProps> = ({
  flowDocumentDto,
  embedding,
  clearGraphHoveredUnit,
  clearTreeHoveredUnit,
  dialogData,
  detailFocusRequestRevision,
  edges,
  focusGraphRequest,
  focusSelectorRequest,
  focusModeEnabled,
  graphHoveredUnit,
  hoveredUnitId,
  miniMapColors,
  nodes,
  onCloseDetail,
  onDetailFocusRequestHandled,
  onFocusDetail,
  onFocusSelector,
  onKeyboardNavigation,
  onEnterFlowTreeUnit,
  onNestedExpansion,
  onNodeSelected,
  onSpatialMove,
  onOpenFlowScope,
  onRendererReady,
  onScopeChange,
  onReturnFromDetail,
  onSelectorEscape,
  openSelectedNodeDefinition,
  openSelectedNodeScope,
  openSelectedNodeUnitList,
  language,
  reactFlowInstanceRef,
  selectedNodeDetail,
  selectedUnitId,
  selectFlowNode,
  selectTreeUnit,
  setDialogData,
  showMiniMap,
  theme,
  toggleExpandedFlowNodeFromKeyboard,
  toggleFocusMode,
  treeHoveredUnit,
  unitById,
  currentUnitIdState,
}) => {
  const regions = embedding?.regions;
  const tree = (
    <FlowSelector
      rootUnits={flowDocumentDto?.rootUnits ?? []}
      unitById={unitById}
      currentUnitId={currentUnitIdState.currentUnitId}
      focusRequest={focusSelectorRequest}
      hoveredUnitId={hoveredUnitId}
      selectedUnitId={selectedUnitId}
      onHoverUnit={treeHoveredUnit}
      onLeaveUnit={clearTreeHoveredUnit}
      onEscape={onSelectorEscape}
      onEnterUnit={onEnterFlowTreeUnit}
      onOpenScope={onOpenFlowScope}
      onSelectUnit={selectTreeUnit}
      ariaLabel={unitInformationMessage("a11y.flow.selector", language)}
      collapsedAriaLabel={unitInformationMessage(
        "a11y.flow.selector.collapsed",
        language,
      )}
      title={unitInformationMessage("a11y.tree.title", language)}
    />
  );
  const graph = (
    <FlowGraphPanel
      clearGraphHoveredUnit={clearGraphHoveredUnit}
      currentUnitIdState={currentUnitIdState}
      edges={edges}
      focusRequest={focusGraphRequest}
      graphHoveredUnit={graphHoveredUnit}
      miniMapColors={miniMapColors}
      nodes={nodes}
      onFocusDetail={onFocusDetail}
      onFocusSelector={onFocusSelector}
      onKeyboardNavigation={onKeyboardNavigation}
      onRendererReady={onRendererReady}
      onNestedExpansion={onNestedExpansion}
      onNodeSelected={onNodeSelected}
      onSpatialMove={onSpatialMove}
      language={language}
      graphAriaLabel={unitInformationMessage("a11y.flow.graph", language)}
      reactFlowInstanceRef={reactFlowInstanceRef}
      onScopeChange={onScopeChange}
      selectFlowNode={selectFlowNode}
      selectedUnitId={selectedUnitId}
      showMiniMap={showMiniMap}
      theme={theme}
      toggleExpandedFlowNodeFromKeyboard={toggleExpandedFlowNodeFromKeyboard}
      unitById={unitById}
    />
  );
  const detail = selectedNodeDetail && (
    <FlowNodeDetailPanel
      detail={selectedNodeDetail}
      onClose={() => onCloseDetail(selectedNodeDetail.unitId)}
      onOpenDefinition={
        embedding
          ? () => embedding.onOpenDefinition(selectedNodeDetail.absolutePath)
          : openSelectedNodeDefinition
      }
      showUnavailableDefinition={Boolean(embedding)}
      onOpenScope={openSelectedNodeScope}
      onOpenUnitList={openSelectedNodeUnitList}
      onReturnFocus={() => onReturnFromDetail(selectedNodeDetail.unitId)}
      focusRequestRevision={detailFocusRequestRevision}
      onFocusRequestHandled={onDetailFocusRequestHandled}
      focusModeEnabled={focusModeEnabled}
      onToggleFocusMode={toggleFocusMode}
    />
  );

  return (
    <>
      <ViewerModeBodyLayout
        embedded={Boolean(regions)}
        tree={tree}
        content={graph}
        detail={detail}
      />
      <ViewerRegionPortal target={regions?.tree}>{tree}</ViewerRegionPortal>
      <ViewerRegionPortal target={regions?.detail}>{detail}</ViewerRegionPortal>
      {!embedding && dialogData && (
        <UnitDefinitionDialog
          dialogData={dialogData}
          onClose={() => setDialogData(undefined)}
        />
      )}
    </>
  );
};

const useSelectedNodeUnitListAction = (
  selectedNodeDetail: FlowViewerController["selectedNodeDetail"],
  embedding?: EmbeddedViewer,
) => {
  const openCounterpart = embedding?.onOpenCounterpart ?? navigateToTable;
  return useMemo(
    () =>
      selectedNodeDetail
        ? () => openCounterpart(selectedNodeDetail.absolutePath)
        : () => undefined,
    [openCounterpart, selectedNodeDetail],
  );
};

const useReportFlowSelection = (
  embedding: EmbeddedViewer | undefined,
  selectedUnitId: string | undefined,
  unitById: FlowViewerController["unitById"],
): void => {
  const selectedUnit = selectedUnitId
    ? unitById.get(selectedUnitId)
    : undefined;
  useEmbeddedSelection(embedding, selectedUnit?.absolutePath);
};

const useFlowMiniMapColors = (theme: Theme): FlowMiniMapColors =>
  useMemo(
    () => ({
      added: theme.palette.success.main,
      both: theme.palette.warning.main,
      changed: theme.palette.info.main,
      confirmationRequired: theme.palette.warning.main,
      currentSearchResult: theme.palette.success.dark,
      downstream: theme.palette.success.main,
      hidden: "transparent",
      normal: theme.palette.action.disabled,
      removed: theme.palette.error.main,
      searchMatch: theme.palette.success.light,
      selected: theme.palette.secondary.main,
      selectedFocus: theme.palette.primary.main,
      unrelated: theme.palette.action.disabledBackground,
      upstream: theme.palette.info.main,
    }),
    [theme],
  );

const openSelectedDefinition = (
  canOpenDefinition: boolean | undefined,
  openDefinition: () => void,
): void => {
  if (!canOpenDefinition) return;
  openDefinition();
};

const withPngExportLock =
  (beginPngExport: () => boolean, action: VoidFunction): VoidFunction =>
  () => {
    if (!beginPngExport()) return;
    action();
  };

const tryBeginFlowPngExport = (
  inProgress: { current: boolean },
  setExporting: (value: boolean) => void,
): boolean => {
  if (inProgress.current) return false;
  inProgress.current = true;
  setExporting(true);
  return true;
};

type FlowViewerActionsInput = Readonly<{
  currentUnitIdState: CurrentUnitIdStateType;
  flowDocumentDto: FlowViewerController["flowDocumentDto"];
  openSelectedNodeDefinition: () => void;
  openSelectedNodeScope: () => void;
  requestDetailFocus: (unitId: string) => void;
  requestGraphFocus: (unitId: string) => void;
  requestScopeTransition: (unitId: string, focusUnitId: string) => void;
  requestSelectorFocus: (targetUnitId: string, sourceUnitId?: string) => void;
  selectFlowNode: (unitId: string) => void;
  selectTreeUnit: (unitId: string) => void;
  selectedNodeCanOpenDefinition: boolean | undefined;
  toggleExpandAllNestedUnits: () => void;
  toggleExpandedFlowNodeFromKeyboard: (unitId: string) => void;
  toggleFocusMode: () => void;
  toggleMiniMap: () => void;
  unitById: ReadonlyMap<string, FlowGraphUnitDto>;
}>;

const useFlowViewerActions = ({
  currentUnitIdState,
  flowDocumentDto,
  openSelectedNodeDefinition,
  openSelectedNodeScope,
  requestDetailFocus,
  requestGraphFocus,
  requestScopeTransition,
  requestSelectorFocus,
  selectFlowNode,
  selectTreeUnit,
  selectedNodeCanOpenDefinition,
  toggleExpandAllNestedUnits,
  toggleExpandedFlowNodeFromKeyboard,
  toggleFocusMode,
  toggleMiniMap,
  unitById,
}: FlowViewerActionsInput) => {
  const selectFlowNodeAction = useCallback(
    (unitId: string) => selectFlowNode(unitId),
    [selectFlowNode],
  );
  const selectTreeUnitAction = useCallback(
    (unitId: string) => selectTreeUnit(unitId),
    [selectTreeUnit],
  );
  const handleEnterFlowTreeUnit = useCallback(
    (unitId: string) => requestGraphFocus(unitId),
    [requestGraphFocus],
  );
  const handleFocusDetail = useCallback(
    (unitId: string) => requestDetailFocus(unitId),
    [requestDetailFocus],
  );
  const handleFocusSelector = useCallback(
    (unitId?: string) =>
      requestSelectorFocus(
        resolveFlowSelectorFocusTarget(
          currentUnitIdState.currentUnitId,
          flowDocumentDto?.rootUnits ?? [],
          unitById,
        ),
        unitId,
      ),
    [
      currentUnitIdState,
      flowDocumentDto?.rootUnits,
      requestSelectorFocus,
      unitById,
    ],
  );
  const handleOpenFlowScope = useCallback(
    (unitId: string) => requestScopeTransition(unitId, unitId),
    [requestScopeTransition],
  );
  const openSelectedNodeDefinitionAction = useCallback(
    () =>
      openSelectedDefinition(
        selectedNodeCanOpenDefinition,
        openSelectedNodeDefinition,
      ),
    [openSelectedNodeDefinition, selectedNodeCanOpenDefinition],
  );
  const openSelectedNodeScopeAction = useCallback(
    () => openSelectedNodeScope(),
    [openSelectedNodeScope],
  );
  const toggleExpandAllNestedUnitsAction = useCallback(
    () => toggleExpandAllNestedUnits(),
    [toggleExpandAllNestedUnits],
  );
  const toggleExpandedFlowNodeFromKeyboardAction = useCallback(
    (unitId: string) => toggleExpandedFlowNodeFromKeyboard(unitId),
    [toggleExpandedFlowNodeFromKeyboard],
  );
  const toggleFocusModeAction = useCallback(
    () => toggleFocusMode(),
    [toggleFocusMode],
  );
  const toggleMiniMapAction = useCallback(
    () => toggleMiniMap(),
    [toggleMiniMap],
  );
  return {
    handleEnterFlowTreeUnit,
    handleFocusDetail,
    handleFocusSelector,
    handleOpenFlowScope,
    openSelectedNodeDefinitionAction,
    openSelectedNodeScopeAction,
    selectFlowNodeAction,
    selectTreeUnitAction,
    toggleExpandAllNestedUnitsAction,
    toggleExpandedFlowNodeFromKeyboardAction,
    toggleFocusModeAction,
    toggleMiniMapAction,
  };
};

type FlowContentsBodyProps = {
  embedding?: EmbeddedViewer;
  source: FlowControllerDocument;
  standaloneSearch?: ViewerSearch;
  searchControl?: React.ReactNode;
  announcementHostRef: React.RefObject<ViewerAnnouncementHostHandle | null>;
};

const FlowContentsBody = ({
  embedding,
  source,
  standaloneSearch,
  searchControl,
  announcementHostRef,
}: FlowContentsBodyProps) => {
  const { regions, active = true } = embedding ?? {};
  console.log("render FlowContents.");

  const { flowSaveMode, isDarkMode, lang = "en" } = useMyAppContext();
  const theme = useViewerToolbarTheme(isDarkMode, regions);
  const [exportStatus, setExportStatus] = useState("");
  const [isPngExporting, setIsPngExporting] = useState(false);
  const pngExportInProgressRef = useRef(false);
  const beginPngExport = useCallback(
    () => tryBeginFlowPngExport(pngExportInProgressRef, setIsPngExporting),
    [],
  );
  const finishPngExport = useCallback((): void => {
    pngExportInProgressRef.current = false;
    setIsPngExporting(false);
  }, []);

  const {
    flowDocumentDto,
    canEnableFocusMode,
    currentUnit,
    currentUnitIdState,
    changeScope,
    clearGraphHoveredUnit,
    clearTreeHoveredUnit,
    closeDetail,
    dialogData,
    detailFocusRequestRevision,
    edges,
    expandableNestedUnitIds,
    focusGraphRequest,
    focusSelectorRequest,
    focusModeEnabled,
    revealFocusRequest,
    hasExpandedAllNestedUnits,
    hoveredUnitId,
    graphHoveredUnit,
    nodes,
    openSelectedNodeDefinition,
    openSelectedNodeScope,
    handleDetailFocusRequestHandled,
    handleSelectorEscape,
    requestDetailFocus,
    requestGraphFocus,
    requestKeyboardNavigation,
    requestScopeTransition,
    requestSelectorFocus,
    layoutRequestIdentity,
    preserveViewportRequestVersion,
    selectedUnitId,
    selectedNodeDetail,
    showMiniMap,
    selectFlowNode,
    selectTreeUnit,
    setDialogData,
    toggleExpandAllNestedUnits,
    toggleExpandedFlowNodeFromKeyboard,
    toggleFocusMode,
    toggleMiniMap,
    treeHoveredUnit,
    unitById,
    returnFromDetail,
    selectionFocusRequest,
  } = useFlowViewerController({ theme, embedding, source, standaloneSearch });
  useReportFlowSelection(embedding, selectedUnitId, unitById);
  const embedded = !!embedding;
  const hasExportableGraph = nodes.some(isExportableFlowNode);
  const handleSaveSvg = useCallback(
    () =>
      saveFlowSvg({
        nodes,
        edges,
        mode: flowSaveMode,
        embedded,
        language: lang,
        setExportStatus,
      }),
    [edges, embedded, flowSaveMode, lang, nodes],
  );
  const handleCopySvg = useCallback(
    () => copyFlowSvg({ nodes, edges, language: lang, setExportStatus }),
    [edges, lang, nodes],
  );
  const handleSavePng = useCallback(
    withPngExportLock(beginPngExport, () => {
      void saveFlowPng({
        nodes,
        edges,
        mode: flowSaveMode,
        language: lang,
        setExportStatus,
      })
        .catch(() =>
          reportFlowPngExportFailure({
            language: lang,
            setExportStatus,
          }),
        )
        .finally(finishPngExport);
    }),
    [beginPngExport, edges, finishPngExport, flowSaveMode, lang, nodes],
  );
  const handleCopyPng = useCallback(
    withPngExportLock(beginPngExport, () =>
      copyFlowPng(
        { nodes, edges, language: lang, setExportStatus },
        finishPngExport,
      ),
    ),
    [beginPngExport, edges, finishPngExport, lang, nodes],
  );
  useFlowDisplayAcknowledgement(!embedded);
  const { onRendererReady, reactFlowInstanceRef } = useFlowViewportAdapter({
    active,
    edges,
    focusRequestVersion: revealFocusRequest.version,
    layoutRequestIdentity,
    nodes,
    preserveViewportRequestVersion,
    searchedUnitId: revealFocusRequest.targetUnitId,
    selectionFocusRequestVersion: selectionFocusRequest.version,
    selectionFocusTargetUnitId:
      selectionFocusRequest.targetUnitId === selectedUnitId
        ? selectionFocusRequest.targetUnitId
        : undefined,
  });
  const openSelectedNodeUnitList = useSelectedNodeUnitListAction(
    selectedNodeDetail,
    embedding,
  );
  const miniMapColors = useFlowMiniMapColors(theme);
  const viewerActions = useFlowViewerActions({
    currentUnitIdState,
    flowDocumentDto,
    openSelectedNodeDefinition,
    openSelectedNodeScope,
    requestDetailFocus,
    requestGraphFocus,
    requestScopeTransition,
    requestSelectorFocus,
    selectFlowNode,
    selectTreeUnit,
    selectedNodeCanOpenDefinition: selectedNodeDetail?.canOpenDefinition,
    toggleExpandAllNestedUnits,
    toggleExpandedFlowNodeFromKeyboard,
    toggleFocusMode,
    toggleMiniMap,
    unitById,
  });
  const {
    handleEnterFlowTreeUnit,
    handleFocusDetail,
    handleFocusSelector,
    handleOpenFlowScope,
    openSelectedNodeDefinitionAction,
    openSelectedNodeScopeAction,
    selectFlowNodeAction,
    selectTreeUnitAction,
    toggleExpandAllNestedUnitsAction,
    toggleExpandedFlowNodeFromKeyboardAction,
    toggleFocusModeAction,
    toggleMiniMapAction,
  } = viewerActions;
  const {
    announceFlow,
    announceFlowNestedExpansion,
    announceFlowSelection,
    announceFlowSpatialMove,
    getFlowUnitName,
  } = useFlowAnnouncementActions({
    announcementHostRef,
    language: lang,
    unitById,
  });
  const semanticDiffRelationDuplicateGroups = useMemo(
    () => collectSemanticDiffRelationDuplicateGroups(edges),
    [edges],
  );
  const selectTreeUnitWithAnnouncement = useCallback(
    (unitId: string) => {
      selectTreeUnitAction(unitId);
      announceFlowSelection(unitId);
    },
    [announceFlowSelection, selectTreeUnitAction],
  );
  useFlowAnnouncementEffects({
    announceFlow,
    currentScopeUnitId: currentUnit?.id,
    duplicateGroups: semanticDiffRelationDuplicateGroups,
    focusModeEnabled,
    getFlowUnitName,
    language: lang,
  });

  const header = (
    <Header
      embedded={embedded}
      active={isEmbeddedViewerActive(embedding)}
      currentUnit={currentUnit}
      language={lang}
      canToggleExpandAllNestedUnits={expandableNestedUnitIds.length > 0}
      hasExpandedAllNestedUnits={hasExpandedAllNestedUnits}
      toggleExpandAllNestedUnits={toggleExpandAllNestedUnitsAction}
      canEnableFocusMode={canEnableFocusMode}
      focusModeEnabled={focusModeEnabled}
      toggleFocusMode={toggleFocusModeAction}
      showMiniMap={showMiniMap}
      toggleMiniMap={toggleMiniMapAction}
      searchControl={searchControl}
      hasExportableGraph={hasExportableGraph}
      flowSaveMode={flowSaveMode}
      exportStatus={exportStatus}
      isPngExporting={isPngExporting}
      onSaveSvg={handleSaveSvg}
      onCopySvg={handleCopySvg}
      onSavePng={handleSavePng}
      onCopyPng={handleCopyPng}
    />
  );

  return (
    <ThemeProvider theme={theme}>
      <ViewerAnnouncementHost ref={announcementHostRef} />
      <GlobalStyles
        styles={{
          ...viewerGlobalStyles(theme),
          ".ajs-flow-minimap .react-flow__minimap-node": {
            vectorEffect: "non-scaling-stroke",
            strokeLinejoin: "round",
          },
        }}
      />
      <ReactFlowProvider>
        <Stack
          direction="column"
          spacing={0}
          sx={{
            width: "100%",
            height: embedded ? "100%" : "100vh",
            overflow: "hidden",
          }}
        >
          <ViewerRegionPortal target={regions?.toolbar} fallback={header}>
            {header}
          </ViewerRegionPortal>
          <FlowViewerBody
            flowDocumentDto={flowDocumentDto}
            embedding={embedding}
            clearGraphHoveredUnit={clearGraphHoveredUnit}
            clearTreeHoveredUnit={clearTreeHoveredUnit}
            currentUnitIdState={currentUnitIdState}
            detailFocusRequestRevision={detailFocusRequestRevision}
            dialogData={dialogData}
            edges={edges}
            focusGraphRequest={focusGraphRequest}
            focusSelectorRequest={focusSelectorRequest}
            focusModeEnabled={focusModeEnabled}
            graphHoveredUnit={graphHoveredUnit}
            hoveredUnitId={hoveredUnitId}
            miniMapColors={miniMapColors}
            nodes={nodes}
            onCloseDetail={closeDetail}
            onDetailFocusRequestHandled={handleDetailFocusRequestHandled}
            onFocusDetail={handleFocusDetail}
            onFocusSelector={handleFocusSelector}
            onKeyboardNavigation={requestKeyboardNavigation}
            onEnterFlowTreeUnit={handleEnterFlowTreeUnit}
            onNestedExpansion={announceFlowNestedExpansion}
            onNodeSelected={announceFlowSelection}
            onSpatialMove={announceFlowSpatialMove}
            onOpenFlowScope={handleOpenFlowScope}
            onRendererReady={onRendererReady}
            onScopeChange={changeScope}
            onReturnFromDetail={returnFromDetail}
            onSelectorEscape={handleSelectorEscape}
            openSelectedNodeDefinition={openSelectedNodeDefinitionAction}
            openSelectedNodeScope={openSelectedNodeScopeAction}
            openSelectedNodeUnitList={openSelectedNodeUnitList}
            language={lang}
            reactFlowInstanceRef={reactFlowInstanceRef}
            selectedNodeDetail={selectedNodeDetail}
            selectedUnitId={selectedUnitId}
            selectFlowNode={selectFlowNodeAction}
            selectTreeUnit={selectTreeUnitWithAnnouncement}
            setDialogData={setDialogData}
            showMiniMap={showMiniMap}
            theme={theme}
            toggleExpandedFlowNodeFromKeyboard={
              toggleExpandedFlowNodeFromKeyboardAction
            }
            toggleFocusMode={toggleFocusModeAction}
            treeHoveredUnit={treeHoveredUnit}
            unitById={unitById}
          />
        </Stack>
      </ReactFlowProvider>
    </ThemeProvider>
  );
};
const StandaloneFlowContents = ({
  source,
  announcementHostRef,
}: Pick<FlowContentsBodyProps, "source" | "announcementHostRef">) => {
  const { lang = "en" } = useMyAppContext();
  const standaloneSearch = useViewerSearch({
    rootUnits: source.flowDocument?.document.rootUnits,
    revision: source.revision,
    mode: "flow",
    language: lang,
    announcement: announcementHostRef,
  });
  return (
    <FlowContentsBody
      source={source}
      standaloneSearch={standaloneSearch}
      searchControl={<HeaderSearchControl {...standaloneSearch.controls} />}
      announcementHostRef={announcementHostRef}
    />
  );
};

const FlowContents: FC<{ embedding?: EmbeddedViewer }> = ({ embedding }) => {
  const source = useFlowControllerDocument(embedding);
  const announcementHostRef = useRef<ViewerAnnouncementHostHandle>(null);
  return embedding ? (
    <FlowContentsBody
      embedding={embedding}
      source={source}
      announcementHostRef={announcementHostRef}
    />
  ) : (
    <StandaloneFlowContents
      source={source}
      announcementHostRef={announcementHostRef}
    />
  );
};

export default memo(FlowContents);
