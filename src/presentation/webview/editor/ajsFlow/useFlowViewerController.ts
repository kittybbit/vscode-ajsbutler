import {
  Dispatch,
  SetStateAction,
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { Theme } from "@mui/material/styles";
import type { Edge, Node } from "@xyflow/react";
import type {
  FlowGraphUnitDto,
  ValidatedFlowGraphDocument,
} from "../../../../application/flow-graph/flowGraphDocument";
import { type UnitDefinitionDialogDto } from "../../../../application/unit-definition/buildUnitDefinition";
import type { NavigationRequestDto } from "../../../../application/navigation/resolveNavigationTarget";
import type {
  CurrentUnitIdStateType,
  DialogDataStateType,
} from "./flowViewerStateTypes";
import type { FlowNodeData } from "./flowNodePresentationModel";
import { useFlowGraphState } from "./useFlowGraphState";
import {
  resolveFlowDocumentChange,
  useFlowDocumentSubscription,
  useFlowScopeReset,
  useFlowViewerOverflow,
  useRevealUnitSubscription,
} from "./useFlowViewerEffects";
import { useFlowSearchState } from "./useFlowSearchState";
import {
  createInitialFlowInteractionState,
  reduceFlowInteractionState,
  type FlowInteractionAction,
} from "./flowInteractionController";
import { useNestedExpansionState } from "./useNestedExpansionState";
import { buildFlowNodeDetail } from "./flowNodeDetail";
import { useHoveredFlowNodeState } from "./useHoveredFlowNodeState";
import {
  useFlowTreeSelectionState,
  type FlowTreeSelectionTarget,
} from "./flowTreeSelection";
import { applyHoveredUnitToFlowNodes } from "./flowGraphHover";
import { applyFlowRelationshipFocus } from "./flowRelationshipFocus";
import { useFlowFocusModeState } from "./useFlowFocusModeState";
import {
  useEmbeddedReveal,
  type EmbeddedViewer,
} from "../shared/embeddedViewer";
import { useFlowMiniMapState } from "./useFlowMiniMapState";

type UseFlowViewerControllerParams = {
  theme: Theme;
  embedding?: EmbeddedViewer;
};

const emptyFlowUnitById: ReadonlyMap<string, FlowGraphUnitDto> = new Map();

const useFlowViewerRefs = () => {
  const previousUnitIdRef = useRef<string | undefined>(undefined);

  return { previousUnitIdRef };
};

const useCurrentUnit = (
  currentUnitId: string | undefined,
  unitById: ReadonlyMap<string, FlowGraphUnitDto>,
) =>
  useMemo(
    () => (currentUnitId ? unitById.get(currentUnitId) : undefined),
    [currentUnitId, unitById],
  );

const useFlowDocumentState = (
  flowDocument: ValidatedFlowGraphDocument | undefined,
  currentUnitId: string | undefined,
  unitDefinitionByPath: ReadonlyMap<string, UnitDefinitionDialogDto>,
) => {
  const unitById = flowDocument?.index.unitById ?? emptyFlowUnitById;
  const currentUnit = useCurrentUnit(currentUnitId, unitById);

  return {
    currentUnit,
    unitById,
    unitDefinitionByPath,
  };
};

const useCurrentUnitIdState = (
  currentUnitId: string | undefined,
  setCurrentUnitId: Dispatch<SetStateAction<string | undefined>>,
) =>
  useMemo<CurrentUnitIdStateType>(
    () => ({
      currentUnitId,
      setCurrentUnitId,
    }),
    [currentUnitId, setCurrentUnitId],
  );

const useFlowViewerUiState = () => {
  const [dialogData, setDialogData] = useState<
    UnitDefinitionDialogDto | undefined
  >();
  const dialogDataState = useMemo<DialogDataStateType>(
    () => ({
      dialogData,
      setDialogData,
    }),
    [dialogData],
  );

  return {
    dialogData,
    dialogDataState,
    setDialogData,
  };
};

type FocusedFlowDataParams = {
  edges: Edge[];
  focusModeEnabled: boolean;
  nodes: Node<FlowNodeData>[];
  selectedUnitId?: string;
  theme: Theme;
  treeHoveredUnitId?: string;
};

const useFocusedFlowData = ({
  edges,
  focusModeEnabled,
  nodes,
  selectedUnitId,
  theme,
  treeHoveredUnitId,
}: FocusedFlowDataParams) => {
  const focusedFlowData = useMemo(
    () =>
      applyFlowRelationshipFocus(nodes, edges, {
        colors: {
          both: theme.palette.warning.main,
          downstream: theme.palette.success.main,
          upstream: theme.palette.info.main,
        },
        enabled: focusModeEnabled,
        selectedUnitId,
      }),
    [edges, focusModeEnabled, nodes, selectedUnitId, theme],
  );
  const renderedNodes = useMemo(
    () => applyHoveredUnitToFlowNodes(focusedFlowData.nodes, treeHoveredUnitId),
    [focusedFlowData.nodes, treeHoveredUnitId],
  );

  return { focusedFlowData, renderedNodes };
};

type SelectedFlowNodeDetailStateParams = {
  edges: Edge[];
  nodes: Node<FlowNodeData>[];
  selectedUnitId?: string;
  setCurrentUnitId: Dispatch<SetStateAction<string | undefined>>;
  setDialogData: Dispatch<SetStateAction<UnitDefinitionDialogDto | undefined>>;
  unitById: ReadonlyMap<string, FlowGraphUnitDto>;
};

const useSelectedFlowNode = (
  nodes: Node<FlowNodeData>[],
  selectedUnitId: string | undefined,
) =>
  useMemo(
    () => nodes.find((node) => node.id === selectedUnitId),
    [nodes, selectedUnitId],
  );

const useOpenSelectedNodeDefinition = (
  selectedNode: Node<FlowNodeData> | undefined,
  setDialogData: Dispatch<SetStateAction<UnitDefinitionDialogDto | undefined>>,
) =>
  useCallback(() => {
    if (selectedNode?.data.unitDefinition) {
      setDialogData(selectedNode.data.unitDefinition);
    }
  }, [selectedNode, setDialogData]);

const useOpenSelectedNodeScope = (
  selectedNodeDetail: ReturnType<typeof buildFlowNodeDetail>,
  selectedUnitId: string | undefined,
  setCurrentUnitId: Dispatch<SetStateAction<string | undefined>>,
) =>
  useCallback(() => {
    if (selectedUnitId && selectedNodeDetail?.canOpenAsScope) {
      setCurrentUnitId(selectedUnitId);
    }
  }, [selectedNodeDetail?.canOpenAsScope, selectedUnitId, setCurrentUnitId]);

const useSelectedFlowNodeDetailState = ({
  edges,
  nodes,
  selectedUnitId,
  setCurrentUnitId,
  setDialogData,
  unitById,
}: SelectedFlowNodeDetailStateParams) => {
  const selectedNode = useSelectedFlowNode(nodes, selectedUnitId);
  const selectedNodeDetail = useMemo(
    () => buildFlowNodeDetail(selectedNode, edges, unitById),
    [edges, selectedNode, unitById],
  );
  const openSelectedNodeDefinition = useOpenSelectedNodeDefinition(
    selectedNode,
    setDialogData,
  );
  const openSelectedNodeScope = useOpenSelectedNodeScope(
    selectedNodeDetail,
    selectedUnitId,
    setCurrentUnitId,
  );

  return {
    openSelectedNodeDefinition,
    openSelectedNodeScope,
    selectedNodeDetail,
  };
};

type FlowViewerLifecycleParams = {
  embedded: boolean;
  flowDocument?: ValidatedFlowGraphDocument;
  currentUnitId?: string;
  handleRevealUnit: (request: NavigationRequestDto) => void;
  previousUnitIdRef: ReturnType<typeof useFlowViewerRefs>["previousUnitIdRef"];
  resetScope: () => void;
  setFlowDocument: Dispatch<
    SetStateAction<ValidatedFlowGraphDocument | undefined>
  >;
  setCurrentUnitId: Dispatch<SetStateAction<string | undefined>>;
  setUnitDefinitionByPath: Dispatch<
    SetStateAction<ReadonlyMap<string, UnitDefinitionDialogDto>>
  >;
};

const useFlowViewerLifecycle = ({
  embedded,
  flowDocument,
  currentUnitId,
  handleRevealUnit,
  previousUnitIdRef,
  resetScope,
  setFlowDocument,
  setCurrentUnitId,
  setUnitDefinitionByPath,
}: FlowViewerLifecycleParams) => {
  useFlowScopeReset({
    enabled: !embedded,
    documentIdentity: flowDocument,
    currentUnitId,
    resetScope,
  });
  useFlowDocumentSubscription({
    enabled: !embedded,
    previousUnitIdRef,
    setFlowDocument,
    setCurrentUnitId,
    setUnitDefinitionByPath,
  });
  useRevealUnitSubscription({ enabled: !embedded, handleRevealUnit });
  useFlowViewerOverflow(!embedded);
};

const useFlowControllerDocument = (embedding?: EmbeddedViewer) => {
  const [standaloneDocument, setFlowDocument] =
    useState<ValidatedFlowGraphDocument>();
  const [standaloneDefinitions, setUnitDefinitionByPath] = useState<
    ReadonlyMap<string, UnitDefinitionDialogDto>
  >(new Map());
  const embeddedDocument = embedding?.document;
  const embeddedContent = useMemo(
    () => resolveFlowDocumentChange(embeddedDocument, undefined),
    [embeddedDocument],
  );
  const content = embedding
    ? embeddedContent
    : {
        flowDocument: standaloneDocument,
        unitDefinitionByPath: standaloneDefinitions,
      };
  return { ...content, setFlowDocument, setUnitDefinitionByPath };
};

const resolveFlowDocumentInteraction = (
  revision: number | undefined,
  lastRevision: number | undefined,
  document: ValidatedFlowGraphDocument | undefined,
): FlowInteractionAction | undefined => {
  if (revision === undefined) return { type: "contextChanged" };
  if (revision === lastRevision) return undefined;
  return { type: "embeddedDocumentChanged", document };
};

const useFlowInteractionDocument = (
  revision: number | undefined,
  flowDocument: ValidatedFlowGraphDocument | undefined,
  dispatch: Dispatch<FlowInteractionAction>,
): void => {
  const lastRevision = useRef<number | undefined>(undefined);
  useEffect(() => {
    const action = resolveFlowDocumentInteraction(
      revision,
      lastRevision.current,
      flowDocument,
    );
    lastRevision.current = revision;
    if (action) dispatch(action);
  }, [dispatch, flowDocument, revision]);
};

const useResetHiddenFlowFocus = (
  active: boolean | undefined,
  dispatch: Dispatch<FlowInteractionAction>,
): void => {
  useEffect(() => {
    if (active === false) dispatch({ type: "embeddedDeactivated" });
  }, [active, dispatch]);
};

type FlowScopeActionContext = {
  currentUnitId?: string;
  dispatch: Dispatch<FlowInteractionAction>;
  embedded: boolean;
};

const resetChangedEmbeddedScope = (
  { currentUnitId, dispatch, embedded }: FlowScopeActionContext,
  targetUnitId?: string,
): void => {
  if (embedded && targetUnitId !== currentUnitId)
    dispatch({ type: "scopeReset" });
};

const resolveNextScope = (
  next: SetStateAction<string | undefined>,
  current?: string,
): string | undefined => (typeof next === "function" ? next(current) : next);

const useFlowScopeActions = ({
  currentUnitId,
  dispatch,
  embedded,
}: FlowScopeActionContext) => {
  const setCurrentUnitId = useCallback(
    (next: SetStateAction<string | undefined>) => {
      const scope = resolveNextScope(next, currentUnitId);
      resetChangedEmbeddedScope({ currentUnitId, dispatch, embedded }, scope);
      dispatch({ type: "scopeChanged", currentUnitId: scope });
    },
    [currentUnitId, dispatch, embedded],
  );
  const requestScopeTransition = useCallback(
    (targetScopeUnitId: string, focusUnitId: string) => {
      resetChangedEmbeddedScope(
        { currentUnitId, dispatch, embedded },
        targetScopeUnitId,
      );
      dispatch({
        type: "scopeTransitionRequested",
        focusUnitId,
        targetScopeUnitId,
      });
    },
    [currentUnitId, dispatch, embedded],
  );
  return { setCurrentUnitId, requestScopeTransition };
};

const useFlowLayoutRequestIdentity = ({
  embedded,
  currentUnitId,
  expandedUnitIds,
  flowDocument,
  theme,
}: {
  embedded: boolean;
  currentUnitId?: string;
  expandedUnitIds: string[];
  flowDocument?: ValidatedFlowGraphDocument;
  theme: Theme;
}) => {
  const layoutDocument = embedded ? undefined : flowDocument;
  const layoutTheme = embedded ? undefined : theme;
  return useMemo(
    () => ({}),
    [layoutDocument, currentUnitId, expandedUnitIds, layoutTheme],
  );
};

export const useFlowViewerController = ({
  theme,
  embedding,
}: UseFlowViewerControllerParams) => {
  const {
    flowDocument,
    setFlowDocument,
    unitDefinitionByPath: documentUnitDefinitionByPath,
    setUnitDefinitionByPath,
  } = useFlowControllerDocument(embedding);
  const flowDocumentDto = flowDocument?.document;
  const [interactionState, dispatch] = useReducer(
    reduceFlowInteractionState,
    undefined,
    createInitialFlowInteractionState,
  );
  const { currentUnitId, expandedUnitIds } = interactionState;
  const embedded = !!embedding;
  useFlowInteractionDocument(embedding?.revision, flowDocument, dispatch);
  useResetHiddenFlowFocus(embedding?.active, dispatch);
  const { requestScopeTransition, setCurrentUnitId } = useFlowScopeActions({
    currentUnitId,
    dispatch,
    embedded,
  });
  const setExpandedUnitIds = useCallback(
    (next: SetStateAction<string[]>) => {
      dispatch({
        type: "expandedUnitIdsChanged",
        expandedUnitIds:
          typeof next === "function"
            ? next(interactionState.expandedUnitIds)
            : next,
      });
    },
    [interactionState.expandedUnitIds],
  );
  const [
    keyboardExpansionPreserveViewportVersion,
    setKeyboardExpansionPreserveViewportVersion,
  ] = useState(0);
  const { previousUnitIdRef } = useFlowViewerRefs();
  const { dialogData, dialogDataState, setDialogData } = useFlowViewerUiState();
  const { currentUnit, unitById, unitDefinitionByPath } = useFlowDocumentState(
    flowDocument,
    currentUnitId,
    documentUnitDefinitionByPath,
  );

  const {
    expandableNestedUnitIds,
    hasExpandedAllNestedUnits,
    nestedExpansionState,
    toggleExpandAllNestedUnits,
  } = useNestedExpansionState({
    currentUnit,
    expandedUnitIds,
    setExpandedUnitIds,
    unitById,
  });

  const currentUnitIdState = useCurrentUnitIdState(
    currentUnitId,
    setCurrentUnitId,
  );
  const selectedUnitId = interactionState.selectedUnitId;
  const selectionFocusRequest = interactionState.selectionFocusRequest;
  const selectUnit = useCallback(
    (unitId: string) => dispatch({ type: "selectionChanged", unitId }),
    [],
  );
  const requestKeyboardNavigation = useCallback(
    (unitId: string) =>
      dispatch({ type: "keyboardNavigationRequested", unitId }),
    [],
  );
  const clearSelection = useCallback(
    () => dispatch({ type: "selectionCleared" }),
    [],
  );
  const toggleExpandedFlowNodeFromKeyboard = useCallback(
    (unitId: string) => {
      selectUnit(unitId);
      setKeyboardExpansionPreserveViewportVersion((version) => version + 1);
      nestedExpansionState.toggleExpandedUnitId(unitId);
    },
    [nestedExpansionState, selectUnit],
  );
  const { canEnableFocusMode, focusModeEnabled, toggleFocusMode } =
    useFlowFocusModeState(flowDocument, currentUnitId, selectedUnitId);
  const { showMiniMap, toggleMiniMap } = useFlowMiniMapState();
  const {
    clearGraphHoveredUnit,
    clearTreeHoveredUnit,
    graphHoveredUnit,
    hoveredUnitId,
    treeHoveredUnit,
    treeHoveredUnitId,
  } = useHoveredFlowNodeState(flowDocument, currentUnitId);
  const selectTreeTarget = useCallback(
    (target: FlowTreeSelectionTarget) =>
      dispatch({
        type: "treeSelectionChanged",
        expandedNestedUnitIds: target.expandedNestedUnitIds,
        selectedUnitId: target.selectedUnitId,
      }),
    [],
  );
  const { selectTreeUnit } = useFlowTreeSelectionState({
    currentUnit,
    onSelectTarget: selectTreeTarget,
    unitById,
  });
  const {
    focusRequestVersion,
    handleRevealUnit,
    handleSearchClear,
    handleSearchNavigate,
    handleSearchSubmit,
    resetScope,
    searchedUnitId,
    searchMatchedUnitIds,
    searchResultPosition,
  } = useFlowSearchState({
    currentUnit,
    embedded,
    flowDocument,
    interactionState,
    dispatch,
    unitById,
  });
  const requestGraphFocus = useCallback(
    (
      targetUnitId: string | undefined,
      options: {
        expectedScopeUnitId?: string;
        selectTarget?: boolean;
      } = {},
    ) => {
      dispatch({ type: "graphFocusRequested", targetUnitId, ...options });
    },
    [],
  );
  const changeScope = useCallback(
    (targetScopeUnitId: string) => setCurrentUnitId(targetScopeUnitId),
    [setCurrentUnitId],
  );
  const requestDetailFocus = useCallback(
    (unitId: string) => dispatch({ type: "detailFocusRequested", unitId }),
    [],
  );
  const handleDetailFocusRequestHandled = useCallback(
    (revision: number) => dispatch({ type: "detailFocusHandled", revision }),
    [],
  );
  const requestSelectorFocus = useCallback(
    (targetUnitId: string | undefined, savedGraphFocusUnitId?: string) =>
      dispatch({
        type: "selectorFocusRequested",
        savedGraphFocusUnitId,
        targetUnitId,
      }),
    [],
  );
  const handleSelectorEscape = useCallback(
    () => dispatch({ type: "selectorEscape" }),
    [],
  );
  const returnFromDetail = useCallback(
    (unitId: string) => requestGraphFocus(unitId),
    [requestGraphFocus],
  );
  const closeDetail = useCallback(
    (unitId: string) => {
      clearSelection();
      requestGraphFocus(unitId);
    },
    [clearSelection, requestGraphFocus],
  );
  const { edges, nodes } = useFlowGraphState({
    flowDocument,
    currentUnitId,
    currentUnitIdState,
    dialogDataState,
    expandedUnitIds,
    nestedExpansionState,
    previousUnitIdRef,
    searchedUnitId,
    searchMatchedUnitIds,
    theme,
    unitById,
    unitDefinitionByPath,
  });
  const { focusedFlowData, renderedNodes } = useFocusedFlowData({
    edges,
    focusModeEnabled,
    nodes,
    selectedUnitId,
    theme,
    treeHoveredUnitId,
  });
  const {
    openSelectedNodeDefinition,
    openSelectedNodeScope,
    selectedNodeDetail,
  } = useSelectedFlowNodeDetailState({
    edges,
    nodes,
    selectedUnitId,
    setCurrentUnitId,
    setDialogData,
    unitById,
  });
  useFlowViewerLifecycle({
    embedded,
    flowDocument,
    currentUnitId,
    handleRevealUnit,
    previousUnitIdRef,
    resetScope,
    setFlowDocument,
    setCurrentUnitId,
    setUnitDefinitionByPath,
  });
  useEmbeddedReveal(embedding, handleRevealUnit);
  const layoutRequestIdentity = useFlowLayoutRequestIdentity({
    embedded,
    currentUnitId,
    expandedUnitIds,
    flowDocument,
    theme,
  });

  return {
    flowDocumentDto,
    canEnableFocusMode,
    currentUnit,
    currentUnitIdState,
    clearGraphHoveredUnit,
    clearTreeHoveredUnit,
    clearSelectedUnit: clearSelection,
    changeScope,
    closeDetail,
    dialogData,
    edges: focusedFlowData.edges,
    expandableNestedUnitIds,
    focusGraphRequest: interactionState.graphFocusRequest,
    focusSelectorRequest: interactionState.selectorFocusRequest,
    focusModeEnabled,
    detailFocusRequestRevision: interactionState.detailFocusRequestRevision,
    focusRequestVersion,
    handleSearchClear,
    handleSearchNavigate,
    handleSearchSubmit,
    hasExpandedAllNestedUnits,
    hoveredUnitId,
    graphHoveredUnit,
    nodes: renderedNodes,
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
    preserveViewportRequestVersion: keyboardExpansionPreserveViewportVersion,
    searchedUnitId,
    searchResultPosition,
    selectedUnitId,
    selectedNodeDetail,
    selectionFocusRequest,
    showMiniMap,
    selectFlowNode: selectUnit,
    selectTreeUnit,
    setDialogData,
    toggleExpandAllNestedUnits,
    toggleExpandedFlowNodeFromKeyboard,
    toggleFocusMode,
    toggleMiniMap,
    treeHoveredUnit,
    unitById,
    returnFromDetail,
  };
};
