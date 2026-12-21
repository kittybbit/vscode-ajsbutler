import type {
  FlowGraphUnitDto,
  ValidatedFlowGraphDocument,
} from "../../../../application/flow-graph/flowGraphDocument";
import { resolveNextCurrentUnitId } from "./useFlowViewerEffects";
import {
  collectExpandableNestedUnitIds,
  isNestedJobnetUnit,
} from "./nestedExpansion";
import { isUnitInCurrentFlowScope } from "./flowTreeSelection";
import type { FlowNavigationTargetDto } from "../../../../application/navigation/resolveNavigationTarget";
import type {
  FlowGraphFocusRequest,
  FlowViewportFocusRequest,
} from "./flowViewportFocus";
import type { UnitTreeFocusRequest } from "../shared/UnitTreeSelector";

export type FlowInteractionState = {
  currentUnitId?: string;
  expandedUnitIds: string[];
  revealFocusRequest: FlowViewportFocusRequest;
  selectedUnitId?: string;
  graphFocusRequest: FlowGraphFocusRequest;
  detailFocusRequestRevision: number;
  selectorFocusRequest: UnitTreeFocusRequest;
  savedGraphFocusUnitId?: string;
  selectionFocusRequest: FlowViewportFocusRequest;
};

type FlowPathRevealAction = {
  type: "pathReveal";
  target: FlowNavigationTargetDto;
  unitById: ReadonlyMap<string, FlowGraphUnitDto>;
  source: "search" | "navigation";
  preserveFocus?: boolean;
};

export type FlowInteractionAction =
  | FlowPathRevealAction
  | { type: "scopeChanged"; currentUnitId?: string }
  | {
      type: "scopeTransitionRequested";
      targetScopeUnitId: string;
      focusUnitId: string;
    }
  | { type: "expandedUnitIdsChanged"; expandedUnitIds: string[] }
  | { type: "selectionChanged"; unitId: string }
  | { type: "keyboardNavigationRequested"; unitId: string }
  | { type: "selectionCleared" }
  | { type: "contextChanged" }
  | {
      type: "treeSelectionChanged";
      selectedUnitId: string;
      expandedNestedUnitIds: string[];
    }
  | {
      type: "graphFocusRequested";
      targetUnitId?: string;
      expectedScopeUnitId?: string;
      selectTarget?: boolean;
    }
  | { type: "detailFocusRequested"; unitId: string }
  | { type: "detailFocusHandled"; revision: number }
  | {
      type: "selectorFocusRequested";
      targetUnitId?: string;
      savedGraphFocusUnitId?: string;
    }
  | { type: "selectorEscape" }
  | { type: "externalReveal"; target: FlowNavigationTargetDto };

export const createInitialFlowInteractionState = (): FlowInteractionState => ({
  currentUnitId: undefined,
  expandedUnitIds: [],
  revealFocusRequest: { version: 0 },
  graphFocusRequest: { revision: 0 },
  detailFocusRequestRevision: 0,
  selectorFocusRequest: { revision: 0 },
  selectionFocusRequest: { version: 0 },
});

const nextGraphFocusRequest = (
  state: FlowInteractionState,
  request: Omit<FlowGraphFocusRequest, "revision">,
): FlowInteractionState => ({
  ...state,
  graphFocusRequest: {
    ...request,
    revision: state.graphFocusRequest.revision + 1,
  },
});

const mergeExpandedUnitIds = (
  currentUnitIds: readonly string[],
  requiredUnitIds: readonly string[],
): string[] => [...new Set([...currentUnitIds, ...requiredUnitIds])];

type FlowInteractionReducers = {
  readonly [Action in FlowInteractionAction as Action["type"]]: (
    state: FlowInteractionState,
    action: Action,
  ) => FlowInteractionState;
};

const flowInteractionReducers: FlowInteractionReducers = {
  scopeChanged: (state, action) => changeFlowScope(state, action.currentUnitId),
  scopeTransitionRequested: (state, action) =>
    nextGraphFocusRequest(
      {
        ...changeFlowScope(state, action.targetScopeUnitId),
        selectedUnitId: undefined,
      },
      {
        expectedScopeUnitId: action.targetScopeUnitId,
        selectTarget: true,
        targetUnitId: action.focusUnitId,
      },
    ),
  expandedUnitIdsChanged: (state, action) => ({
    ...state,
    expandedUnitIds: action.expandedUnitIds,
  }),
  selectionChanged: (state, action) => ({
    ...state,
    selectedUnitId: action.unitId,
  }),
  keyboardNavigationRequested: (state, action) => ({
    ...state,
    selectedUnitId: action.unitId,
    selectionFocusRequest: {
      targetUnitId: action.unitId,
      version: state.selectionFocusRequest.version + 1,
    },
  }),
  selectionCleared: (state) => ({ ...state, selectedUnitId: undefined }),
  contextChanged: (state) => ({
    ...clearPendingFocus(state),
    expandedUnitIds: [],
    selectedUnitId: undefined,
  }),
  treeSelectionChanged: (state, action) => ({
    ...state,
    expandedUnitIds: mergeExpandedUnitIds(
      state.expandedUnitIds,
      action.expandedNestedUnitIds,
    ),
    selectedUnitId: action.selectedUnitId,
    selectionFocusRequest: {
      targetUnitId: action.selectedUnitId,
      version: state.selectionFocusRequest.version + 1,
    },
  }),
  graphFocusRequested: (state, action) =>
    nextGraphFocusRequest(state, {
      expectedScopeUnitId: action.expectedScopeUnitId,
      selectTarget: action.selectTarget,
      targetUnitId: action.targetUnitId,
    }),
  detailFocusRequested: (state, action) => ({
    ...state,
    detailFocusRequestRevision: state.detailFocusRequestRevision + 1,
    savedGraphFocusUnitId: action.unitId,
    selectedUnitId: action.unitId,
  }),
  detailFocusHandled: (state, action) => ({
    ...state,
    detailFocusRequestRevision:
      state.detailFocusRequestRevision === action.revision
        ? 0
        : state.detailFocusRequestRevision,
  }),
  selectorFocusRequested: (state, action) => ({
    ...state,
    savedGraphFocusUnitId: action.savedGraphFocusUnitId,
    selectorFocusRequest: {
      revision: state.selectorFocusRequest.revision + 1,
      targetUnitId: action.targetUnitId,
    },
  }),
  selectorEscape: (state) =>
    nextGraphFocusRequest(state, {
      targetUnitId: state.savedGraphFocusUnitId,
    }),
  externalReveal: (state, action) =>
    revealExternalFlowTarget(state, action.target),
  pathReveal: (state, action) => applyFlowPathReveal(state, action),
};

export const reduceFlowInteractionState = (
  state: FlowInteractionState,
  action: FlowInteractionAction,
): FlowInteractionState => {
  const reduce = flowInteractionReducers[action.type] as (
    current: FlowInteractionState,
    input: FlowInteractionAction,
  ) => FlowInteractionState;
  return reduce(state, action);
};

type EmbeddedFlowAction =
  | { type: "embeddedDocumentChanged"; document?: ValidatedFlowGraphDocument }
  | { type: "embeddedDeactivated" };

export type FlowViewerAction = FlowInteractionAction | EmbeddedFlowAction;

const clearPendingFocus = (
  state: FlowInteractionState,
): FlowInteractionState => ({
  ...state,
  graphFocusRequest: { revision: state.graphFocusRequest.revision },
  selectorFocusRequest: { revision: state.selectorFocusRequest.revision },
  selectionFocusRequest: { version: state.selectionFocusRequest.version },
  revealFocusRequest: { version: state.revealFocusRequest.version },
  detailFocusRequestRevision: 0,
  savedGraphFocusUnitId: undefined,
});

const changeFlowScope = (
  state: FlowInteractionState,
  currentUnitId?: string,
): FlowInteractionState =>
  state.currentUnitId === currentUnitId
    ? state
    : {
        ...clearPendingFocus(state),
        currentUnitId,
        expandedUnitIds: [],
        selectedUnitId: undefined,
      };

const nextRevealFocusRequest = (
  state: FlowInteractionState,
  targetUnitId?: string,
): FlowViewportFocusRequest => ({
  targetUnitId,
  version: state.revealFocusRequest.version + 1,
});

const revealExternalFlowTarget = (
  state: FlowInteractionState,
  target: FlowNavigationTargetDto,
): FlowInteractionState => ({
  ...changeFlowScope(state, target.activeFlowScopeUnitId),
  expandedUnitIds: [...target.requiredExpandedAncestorUnitIds],
  revealFocusRequest: nextRevealFocusRequest(state, target.revealedUnitId),
});

const retainFlowExpansion = (
  expanded: string[],
  scope?: FlowGraphUnitDto,
): string[] => {
  const expandable = new Set(collectExpandableNestedUnitIds(scope));
  const retained = expanded.filter((id) => expandable.has(id));
  return retained.length === expanded.length ? expanded : retained;
};

const isEmbeddedScope = (unit: FlowGraphUnitDto): boolean =>
  unit.unitType === "rc" || isNestedJobnetUnit(unit);

const retainEmbeddedScope = (
  scope: FlowGraphUnitDto | undefined,
  document: ValidatedFlowGraphDocument | undefined,
): string | undefined => {
  if (scope && isEmbeddedScope(scope)) return scope.id;
  return resolveNextCurrentUnitId(document, undefined);
};

const retainEmbeddedSelection = (
  selection: FlowGraphUnitDto | undefined,
  scope: FlowGraphUnitDto | undefined,
  unitById: ReadonlyMap<string, FlowGraphUnitDto>,
): string | undefined => {
  if (selection && isUnitInCurrentFlowScope(selection, scope, unitById))
    return selection.id;
  return undefined;
};

const lookupFlowUnit = (
  unitById: ReadonlyMap<string, FlowGraphUnitDto>,
  id: string | undefined,
): FlowGraphUnitDto | undefined =>
  id === undefined ? undefined : unitById.get(id);

const emptyFlowUnitById: ReadonlyMap<string, FlowGraphUnitDto> = new Map();

const refreshEmbeddedFlow = (
  state: FlowInteractionState,
  document: ValidatedFlowGraphDocument | undefined,
): FlowInteractionState => {
  const unitById = document?.index.unitById ?? emptyFlowUnitById;
  const savedScope = lookupFlowUnit(unitById, state.currentUnitId);
  const currentUnitId = retainEmbeddedScope(savedScope, document);
  const scope = lookupFlowUnit(unitById, currentUnitId);
  const selection = lookupFlowUnit(unitById, state.selectedUnitId);
  return {
    ...clearPendingFocus(state),
    currentUnitId,
    expandedUnitIds: retainFlowExpansion(state.expandedUnitIds, scope),
    selectedUnitId: retainEmbeddedSelection(selection, scope, unitById),
  };
};

const expandForReveal = (
  retained: string[],
  required: readonly string[],
): string[] =>
  required.every((id) => retained.includes(id))
    ? retained
    : mergeExpandedUnitIds(retained, required);

const focusEmbeddedReveal = (
  state: FlowInteractionState,
  { activeFlowScopeUnitId, revealedUnitId }: FlowNavigationTargetDto,
  {
    focusInTree,
    preserveFocus,
  }: { focusInTree: boolean; preserveFocus?: boolean },
): FlowInteractionState => {
  if (!focusInTree) {
    return nextGraphFocusRequest(state, {
      expectedScopeUnitId: activeFlowScopeUnitId,
      targetUnitId: revealedUnitId,
      selectTarget: true,
    });
  }
  if (preserveFocus) return state;
  return {
    ...state,
    selectorFocusRequest: {
      revision: state.selectorFocusRequest.revision + 1,
      targetUnitId: revealedUnitId,
    },
  };
};

const revealExpansion = (
  state: FlowInteractionState,
  target: FlowNavigationTargetDto,
  unitById: ReadonlyMap<string, FlowGraphUnitDto>,
): string[] => {
  const scope = unitById.get(target.activeFlowScopeUnitId);
  const retained =
    state.currentUnitId === target.activeFlowScopeUnitId
      ? state.expandedUnitIds
      : retainFlowExpansion(state.expandedUnitIds, scope);
  return expandForReveal(retained, target.requiredExpandedAncestorUnitIds);
};

const shouldCenterSearchResult = (
  source: FlowPathRevealAction["source"],
  focusInTree: boolean,
): boolean => source === "search" && !focusInTree;

const applyFlowPathReveal = (
  state: FlowInteractionState,
  { target, unitById, source, preserveFocus }: FlowPathRevealAction,
): FlowInteractionState => {
  const { activeFlowScopeUnitId, revealedUnitId } = target;
  const focusInTree = unitById.get(revealedUnitId)?.unitType === "g";
  const nextState: FlowInteractionState = {
    ...clearPendingFocus(state),
    currentUnitId: activeFlowScopeUnitId,
    expandedUnitIds: revealExpansion(state, target, unitById),
    selectedUnitId: revealedUnitId,
  };
  const viewportTarget = focusInTree ? undefined : revealedUnitId;
  if (shouldCenterSearchResult(source, focusInTree)) {
    return {
      ...nextState,
      revealFocusRequest: nextRevealFocusRequest(state, viewportTarget),
    };
  }
  return focusEmbeddedReveal(
    {
      ...nextState,
      selectionFocusRequest: {
        version: state.selectionFocusRequest.version + 1,
        targetUnitId: viewportTarget,
      },
    },
    target,
    { focusInTree, preserveFocus },
  );
};

const isEmbeddedFlowAction = (
  action: FlowViewerAction,
): action is EmbeddedFlowAction =>
  action.type === "embeddedDocumentChanged" ||
  action.type === "embeddedDeactivated";

const reduceEmbeddedFlowInteraction = (
  state: FlowInteractionState,
  action: EmbeddedFlowAction,
): FlowInteractionState => {
  switch (action.type) {
    case "embeddedDocumentChanged":
      return refreshEmbeddedFlow(state, action.document);
    case "embeddedDeactivated":
      return clearPendingFocus(state);
  }
};

export const reduceFlowViewerInteraction = (
  state: FlowInteractionState,
  action: FlowViewerAction,
): FlowInteractionState =>
  isEmbeddedFlowAction(action)
    ? reduceEmbeddedFlowInteraction(state, action)
    : reduceFlowInteractionState(state, action);
