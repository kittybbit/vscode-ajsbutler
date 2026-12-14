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
import {
  resolveFlowNavigationTarget,
  type FlowNavigationTargetDto,
  type NavigationRequestDto,
} from "../../../../application/navigation/resolveNavigationTarget";
import type {
  CurrentUnitIdStateType,
  DialogDataStateType,
} from "./flowViewerStateTypes";
import type { FlowNodeData } from "./flowNodePresentationModel";
import { useFlowGraphState } from "./useFlowGraphState";
import {
  resolveFlowDocumentChange,
  useFlowDocumentSubscription,
  useFlowViewerOverflow,
  useRevealUnitSubscription,
} from "./useFlowViewerEffects";
import {
  createInitialFlowInteractionState,
  reduceFlowViewerInteraction,
  type FlowViewerAction,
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
import {
  useFlowFocusModeState,
  useFlowRelationshipFocus,
  type PrepareFlowPathFocus,
} from "./useFlowFocusModeState";
import {
  useViewerPathReveal,
  isEmbeddedViewerActive,
  type ViewerPathReveal,
  type ViewerRevealHandler,
  type EmbeddedViewer,
} from "../shared/embeddedViewer";
import type {
  ViewerSearch,
  ViewerSearchProjection,
} from "../shared/useViewerSearch";
import { useFlowMiniMapState } from "./useFlowMiniMapState";

type UseFlowViewerControllerParams = {
  theme: Theme;
  embedding?: EmbeddedViewer;
  source: FlowControllerDocument;
  standaloneSearch?: ViewerSearch;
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

type FlowDefinitionRequest = {
  revision: number;
  data: UnitDefinitionDialogDto | undefined;
};

type FlowDefinitionUpdate = SetStateAction<UnitDefinitionDialogDto | undefined>;

const definitionForRevision = (
  request: FlowDefinitionRequest | undefined,
  revision: number,
): UnitDefinitionDialogDto | undefined =>
  request?.revision === revision ? request.data : undefined;

const resolveDefinitionUpdate = (
  next: FlowDefinitionUpdate,
  previous: UnitDefinitionDialogDto | undefined,
): UnitDefinitionDialogDto | undefined =>
  typeof next === "function" ? next(previous) : next;

const useFlowViewerUiState = (revision: number) => {
  const [request, setRequest] = useState<FlowDefinitionRequest>();
  const dialogData = definitionForRevision(request, revision);
  const setDialogData = useCallback<Dispatch<FlowDefinitionUpdate>>(
    (next) => {
      setRequest((current) => ({
        revision,
        data: resolveDefinitionUpdate(
          next,
          definitionForRevision(current, revision),
        ),
      }));
    },
    [revision],
  );
  const dialogDataState = useMemo<DialogDataStateType>(
    () => ({
      dialogData,
      setDialogData,
    }),
    [dialogData, setDialogData],
  );

  return { dialogData, dialogDataState, setDialogData };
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
  onDocumentChange: VoidFunction;
  handleRevealUnit: (request: NavigationRequestDto) => void;
  previousUnitIdRef: ReturnType<typeof useFlowViewerRefs>["previousUnitIdRef"];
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
  onDocumentChange,
  handleRevealUnit,
  previousUnitIdRef,
  setFlowDocument,
  setCurrentUnitId,
  setUnitDefinitionByPath,
}: FlowViewerLifecycleParams) => {
  useFlowDocumentSubscription({
    enabled: !embedded,
    onDocumentChange,
    previousUnitIdRef,
    setFlowDocument,
    setCurrentUnitId,
    setUnitDefinitionByPath,
  });
  useRevealUnitSubscription({ enabled: !embedded, handleRevealUnit });
  useFlowViewerOverflow(!embedded);
};

export type FlowControllerDocument = {
  revision: number;
  flowDocument?: ValidatedFlowGraphDocument;
  unitDefinitionByPath: ReadonlyMap<string, UnitDefinitionDialogDto>;
  setFlowDocument: FlowViewerLifecycleParams["setFlowDocument"];
  setUnitDefinitionByPath: FlowViewerLifecycleParams["setUnitDefinitionByPath"];
  onDocumentChange: VoidFunction;
};

export const useFlowControllerDocument = (
  embedding?: EmbeddedViewer,
): FlowControllerDocument => {
  const [revision, setRevision] = useState(0);
  const onDocumentChange = useCallback(
    () => setRevision((current) => current + 1),
    [],
  );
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
  return {
    ...content,
    revision: embedding?.revision ?? revision,
    setFlowDocument,
    setUnitDefinitionByPath,
    onDocumentChange,
  };
};

const flowDocumentInteraction = (
  flowDocument: ValidatedFlowGraphDocument | undefined,
  embedded: boolean,
): FlowViewerAction =>
  embedded
    ? { type: "embeddedDocumentChanged", document: flowDocument }
    : { type: "contextChanged" };

const useFlowInteractionDocument = (
  source: FlowControllerDocument,
  embedded: boolean,
  dispatch: Dispatch<FlowViewerAction>,
): void => {
  const { flowDocument, revision } = source;
  const observedRevision = useRef<number | undefined>(undefined);
  useEffect(() => {
    if (observedRevision.current === revision) return;
    observedRevision.current = revision;
    dispatch(flowDocumentInteraction(flowDocument, embedded));
  }, [dispatch, embedded, flowDocument, revision]);
};

const useResetHiddenFlowFocus = (
  active: boolean | undefined,
  dispatch: Dispatch<FlowViewerAction>,
): void => {
  useEffect(() => {
    if (active === false) dispatch({ type: "embeddedDeactivated" });
  }, [active, dispatch]);
};

const useFlowScopeActions = (
  currentUnitId: string | undefined,
  dispatch: Dispatch<FlowViewerAction>,
) => {
  const setCurrentUnitId = useCallback(
    (next: SetStateAction<string | undefined>) => {
      const scope = typeof next === "function" ? next(currentUnitId) : next;
      dispatch({ type: "scopeChanged", currentUnitId: scope });
    },
    [currentUnitId, dispatch],
  );
  const requestScopeTransition = useCallback(
    (targetScopeUnitId: string, focusUnitId: string) =>
      dispatch({
        type: "scopeTransitionRequested",
        focusUnitId,
        targetScopeUnitId,
      }),
    [dispatch],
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

type FlowPathRevealContext = {
  flowDocument?: ValidatedFlowGraphDocument;
  dispatch: Dispatch<FlowViewerAction>;
  preparePathFocus: PrepareFlowPathFocus;
};

const revealFlowPath = (
  { flowDocument, dispatch, preparePathFocus }: FlowPathRevealContext,
  request: ViewerPathReveal,
): ReturnType<ViewerRevealHandler> => {
  if (!flowDocument) return false;
  const result = resolveFlowNavigationTarget(flowDocument, request);
  return result.status === "available"
    ? dispatchFlowPathReveal(
        { flowDocument, dispatch, preparePathFocus },
        { request, target: result.target },
      )
    : false;
};

const dispatchFlowPathReveal = (
  {
    flowDocument,
    dispatch,
    preparePathFocus,
  }: FlowPathRevealContext & {
    flowDocument: ValidatedFlowGraphDocument;
  },
  path: { request: ViewerPathReveal; target: FlowNavigationTargetDto },
): ReturnType<ViewerRevealHandler> => {
  const focus = preparePathFocus(flowDocument, path);
  if (focus) {
    dispatch({
      type: "pathReveal",
      source: path.request.source,
      preserveFocus: path.request.preserveFocus,
      target: path.target,
      unitById: flowDocument.index.unitById,
    });
  }
  return focus;
};

const useFlowPathReveals = ({
  embedding,
  standaloneSearch,
  revision,
  flowDocument,
  dispatch,
  preparePathFocus,
}: FlowPathRevealContext &
  Pick<UseFlowViewerControllerParams, "embedding" | "standaloneSearch"> & {
    revision: number;
  }) => {
  const pathSource = embedding ?? standaloneSearch;
  const search = embedding?.search ?? standaloneSearch?.projection;
  const cancelSearch = standaloneSearch?.cancelReveal;
  useViewerPathReveal({
    active: isEmbeddedViewerActive(embedding),
    revision,
    reveal: pathSource?.reveal,
    onRevealHandled:
      embedding?.onRevealHandled ?? standaloneSearch?.reportReveal,
    revealUnit: (request) =>
      revealCurrentFlowPath(
        { flowDocument, dispatch, preparePathFocus },
        request,
        search?.currentPath,
      ),
  });
  return useCallback(
    (request: NavigationRequestDto) => {
      cancelSearch?.();
      const result =
        flowDocument && resolveFlowNavigationTarget(flowDocument, request);
      if (result?.status === "available")
        dispatch({ type: "externalReveal", target: result.target });
    },
    [cancelSearch, dispatch, flowDocument],
  );
};

const revealCurrentFlowPath = (
  context: FlowPathRevealContext,
  request: ViewerPathReveal,
  currentPath?: string,
): ReturnType<ViewerRevealHandler> =>
  request.source === "navigation" || request.absolutePath === currentPath
    ? revealFlowPath(context, request)
    : false;

const useFlowSearchDecoration = (
  embedding: EmbeddedViewer | undefined,
  standaloneSearch: ViewerSearch | undefined,
  flowDocument: ValidatedFlowGraphDocument | undefined,
) => {
  const search = embedding?.search ?? standaloneSearch?.projection;
  const matchedPaths = search?.matchedPaths;
  const searchMatchedUnitIds = useMemo(
    () => matchedFlowUnitIds(matchedPaths, flowDocument),
    [flowDocument, matchedPaths],
  );
  const currentPath = search?.currentPath;
  const searchedUnitId = currentPath
    ? flowDocument?.index.unitByAbsolutePath.get(currentPath)?.id
    : undefined;
  return { searchedUnitId, searchMatchedUnitIds };
};

const matchedFlowUnitIds = (
  paths: ViewerSearchProjection["matchedPaths"] | undefined,
  document: ValidatedFlowGraphDocument | undefined,
): string[] => {
  const ids: string[] = [];
  paths?.forEach((_, path) => {
    const unit = document?.index.unitByAbsolutePath.get(path);
    if (unit) ids.push(unit.id);
  });
  return ids;
};

export const useFlowViewerController = ({
  theme,
  embedding,
  source,
  standaloneSearch,
}: UseFlowViewerControllerParams) => {
  const {
    flowDocument,
    setFlowDocument,
    unitDefinitionByPath: documentUnitDefinitionByPath,
    setUnitDefinitionByPath,
    revision,
    onDocumentChange,
  } = source;
  const flowDocumentDto = flowDocument?.document;
  const [interactionState, dispatch] = useReducer(
    reduceFlowViewerInteraction,
    undefined,
    createInitialFlowInteractionState,
  );
  const { currentUnitId, expandedUnitIds } = interactionState;
  const embedded = !!embedding;
  useFlowInteractionDocument(source, embedded, dispatch);
  useResetHiddenFlowFocus(embedding?.active, dispatch);
  const { requestScopeTransition, setCurrentUnitId } = useFlowScopeActions(
    currentUnitId,
    dispatch,
  );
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
  const { dialogData, dialogDataState, setDialogData } =
    useFlowViewerUiState(revision);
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
  const {
    canEnableFocusMode,
    enableFocusMode,
    focusModeEnabled,
    toggleFocusMode,
  } = useFlowFocusModeState(flowDocument, currentUnitId, selectedUnitId);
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
  const { searchedUnitId, searchMatchedUnitIds } = useFlowSearchDecoration(
    embedding,
    standaloneSearch,
    flowDocument,
  );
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
  const preparePathFocus = useFlowRelationshipFocus({
    currentUnitId,
    embedding,
    enableFocusMode,
    nodes,
    selectedUnitId,
  });
  const handleRevealUnit = useFlowPathReveals({
    embedding,
    standaloneSearch,
    revision,
    flowDocument,
    dispatch,
    preparePathFocus,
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
    onDocumentChange,
    handleRevealUnit,
    previousUnitIdRef,
    setFlowDocument,
    setCurrentUnitId,
    setUnitDefinitionByPath,
  });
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
    revealFocusRequest: interactionState.revealFocusRequest,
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
