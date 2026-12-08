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
import {
  findFlowSearchResult,
  mergeExpandedAncestorUnitIds,
  type FlowSearchResult,
} from "./flowSearch";
import {
  createEmptyFlowSearchState,
  createRevealedFlowSearchState,
  createSubmittedFlowSearchState,
  moveFlowSearchResult,
  type FlowSearchDirection,
  type FlowSearchState,
} from "./flowSearchState";
import type {
  FlowGraphFocusRequest,
  FlowViewportFocusRequest,
} from "./flowViewportFocus";
import type { UnitTreeFocusRequest } from "../shared/UnitTreeSelector";

export type FlowInteractionState = {
  currentUnitId?: string;
  expandedUnitIds: string[];
  searchState: FlowSearchState;
  preserveSearchOnNextScopeChange: boolean;
  selectedUnitId?: string;
  graphFocusRequest: FlowGraphFocusRequest;
  detailFocusRequestRevision: number;
  selectorFocusRequest: UnitTreeFocusRequest;
  savedGraphFocusUnitId?: string;
  selectionFocusRequest: FlowViewportFocusRequest;
};

export type FlowInteractionAction =
  | { type: "scopeChanged"; currentUnitId?: string }
  | { type: "scopeReset" }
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
  | { type: "searchCleared" }
  | {
      type: "searchNavigated";
      direction: FlowSearchDirection;
    }
  | {
      type: "searchSubmitted";
      query: string;
      result?: FlowSearchResult;
    }
  | { type: "externalReveal"; target: FlowNavigationTargetDto };

export const createInitialFlowInteractionState = (): FlowInteractionState => ({
  currentUnitId: undefined,
  expandedUnitIds: [],
  searchState: createEmptyFlowSearchState(),
  preserveSearchOnNextScopeChange: false,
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

const reduceSearchSubmission = (
  state: FlowInteractionState,
  query: string,
  result: FlowSearchResult | undefined,
): FlowInteractionState => ({
  ...state,
  expandedUnitIds: result
    ? mergeExpandedAncestorUnitIds(state.expandedUnitIds, result)
    : state.expandedUnitIds,
  searchState: result
    ? createSubmittedFlowSearchState(
        query,
        result,
        state.searchState.focusRequestVersion + 1,
      )
    : createSubmittedFlowSearchState(
        query,
        undefined,
        state.searchState.focusRequestVersion,
      ),
});

const mergeExpandedUnitIds = (
  currentUnitIds: readonly string[],
  requiredUnitIds: readonly string[],
): string[] => [...new Set([...currentUnitIds, ...requiredUnitIds])];

export const reduceFlowInteractionState = (
  state: FlowInteractionState,
  action: FlowInteractionAction,
): FlowInteractionState => {
  switch (action.type) {
    case "scopeChanged":
      return {
        ...state,
        currentUnitId: action.currentUnitId,
        preserveSearchOnNextScopeChange: false,
        selectedUnitId:
          action.currentUnitId === state.currentUnitId
            ? state.selectedUnitId
            : undefined,
      };
    case "scopeTransitionRequested":
      return nextGraphFocusRequest(
        {
          ...state,
          currentUnitId: action.targetScopeUnitId,
          preserveSearchOnNextScopeChange: false,
          selectedUnitId: undefined,
        },
        {
          expectedScopeUnitId: action.targetScopeUnitId,
          selectTarget: true,
          targetUnitId: action.focusUnitId,
        },
      );
    case "scopeReset":
      if (state.preserveSearchOnNextScopeChange) {
        return {
          ...state,
          preserveSearchOnNextScopeChange: false,
        };
      }
      return {
        ...state,
        expandedUnitIds: [],
        preserveSearchOnNextScopeChange: false,
        searchState: createEmptyFlowSearchState(
          state.searchState.focusRequestVersion,
        ),
      };
    case "expandedUnitIdsChanged":
      return {
        ...state,
        expandedUnitIds: action.expandedUnitIds,
      };
    case "selectionChanged":
      return { ...state, selectedUnitId: action.unitId };
    case "keyboardNavigationRequested":
      return {
        ...state,
        selectedUnitId: action.unitId,
        selectionFocusRequest: {
          targetUnitId: action.unitId,
          version: state.selectionFocusRequest.version + 1,
        },
      };
    case "selectionCleared":
      return { ...state, selectedUnitId: undefined };
    case "contextChanged":
      return { ...state, selectedUnitId: undefined };
    case "treeSelectionChanged":
      return {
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
      };
    case "graphFocusRequested":
      return nextGraphFocusRequest(state, {
        expectedScopeUnitId: action.expectedScopeUnitId,
        selectTarget: action.selectTarget,
        targetUnitId: action.targetUnitId,
      });
    case "detailFocusRequested":
      return {
        ...state,
        detailFocusRequestRevision: state.detailFocusRequestRevision + 1,
        savedGraphFocusUnitId: action.unitId,
        selectedUnitId: action.unitId,
      };
    case "detailFocusHandled":
      return {
        ...state,
        detailFocusRequestRevision:
          state.detailFocusRequestRevision === action.revision
            ? 0
            : state.detailFocusRequestRevision,
      };
    case "selectorFocusRequested":
      return {
        ...state,
        savedGraphFocusUnitId: action.savedGraphFocusUnitId,
        selectorFocusRequest: {
          revision: state.selectorFocusRequest.revision + 1,
          targetUnitId: action.targetUnitId,
        },
      };
    case "selectorEscape":
      return nextGraphFocusRequest(state, {
        targetUnitId: state.savedGraphFocusUnitId,
      });
    case "searchCleared":
      return {
        ...state,
        searchState: createEmptyFlowSearchState(
          state.searchState.focusRequestVersion,
        ),
      };
    case "searchNavigated":
      return {
        ...state,
        searchState: moveFlowSearchResult(state.searchState, action.direction),
      };
    case "searchSubmitted":
      return reduceSearchSubmission(state, action.query, action.result);
    case "externalReveal": {
      const preserveSearchOnNextScopeChange =
        action.target.activeFlowScopeUnitId !== state.currentUnitId;
      return {
        ...state,
        currentUnitId: action.target.activeFlowScopeUnitId,
        expandedUnitIds: [...action.target.requiredExpandedAncestorUnitIds],
        preserveSearchOnNextScopeChange,
        selectedUnitId:
          action.target.activeFlowScopeUnitId === state.currentUnitId
            ? state.selectedUnitId
            : undefined,
        searchState: createRevealedFlowSearchState(
          action.target.revealedUnitId,
          state.searchState.focusRequestVersion + 1,
        ),
      };
    }
  }
};

type EmbeddedFlowAction =
  | { type: "embeddedDocumentChanged"; document?: ValidatedFlowGraphDocument }
  | { type: "embeddedDeactivated" }
  | {
      type: "embeddedReveal";
      target: FlowNavigationTargetDto;
      unitById: ReadonlyMap<string, FlowGraphUnitDto>;
    };

export type FlowViewerAction = FlowInteractionAction | EmbeddedFlowAction;

const clearPendingFocus = (
  state: FlowInteractionState,
): FlowInteractionState => ({
  ...state,
  graphFocusRequest: { revision: state.graphFocusRequest.revision },
  selectorFocusRequest: { revision: state.selectorFocusRequest.revision },
  selectionFocusRequest: { version: state.selectionFocusRequest.version },
  detailFocusRequestRevision: 0,
  savedGraphFocusUnitId: undefined,
});

const refreshFlowSearch = (
  state: FlowSearchState,
  scope: FlowGraphUnitDto | undefined,
  unitById: ReadonlyMap<string, FlowGraphUnitDto>,
): FlowSearchState => {
  if (state.query === undefined)
    return createEmptyFlowSearchState(state.focusRequestVersion);
  const result = findFlowSearchResult(scope, state.query, unitById);
  const updated = createSubmittedFlowSearchState(
    state.query,
    result,
    state.focusRequestVersion,
  );
  const retainedMatch = updated.matchedUnitIds.find(
    (id) => id === state.searchedUnitId,
  );
  if (retainedMatch) updated.searchedUnitId = retainedMatch;
  return updated;
};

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
    searchState: refreshFlowSearch(state.searchState, scope, unitById),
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
  focusInTree: boolean,
): FlowInteractionState => {
  if (focusInTree) {
    return {
      ...state,
      selectorFocusRequest: {
        revision: state.selectorFocusRequest.revision + 1,
        targetUnitId: revealedUnitId,
      },
    };
  }
  return nextGraphFocusRequest(state, {
    expectedScopeUnitId: activeFlowScopeUnitId,
    targetUnitId: revealedUnitId,
    selectTarget: true,
  });
};

const embeddedRevealScopeContext = (
  state: FlowInteractionState,
  {
    activeFlowScopeUnitId,
    requiredExpandedAncestorUnitIds,
  }: FlowNavigationTargetDto,
  unitById: ReadonlyMap<string, FlowGraphUnitDto>,
): Pick<FlowInteractionState, "expandedUnitIds" | "searchState"> => {
  if (state.currentUnitId === activeFlowScopeUnitId) {
    return {
      expandedUnitIds: expandForReveal(
        state.expandedUnitIds,
        requiredExpandedAncestorUnitIds,
      ),
      searchState: state.searchState,
    };
  }
  const scope = unitById.get(activeFlowScopeUnitId);
  return {
    expandedUnitIds: expandForReveal(
      retainFlowExpansion(state.expandedUnitIds, scope),
      requiredExpandedAncestorUnitIds,
    ),
    searchState: refreshFlowSearch(state.searchState, scope, unitById),
  };
};

const applyEmbeddedReveal = (
  state: FlowInteractionState,
  { target, unitById }: Extract<EmbeddedFlowAction, { type: "embeddedReveal" }>,
): FlowInteractionState => {
  const { activeFlowScopeUnitId, revealedUnitId } = target;
  const focusInTree = unitById.get(revealedUnitId)?.unitType === "g";
  const nextState: FlowInteractionState = {
    ...state,
    currentUnitId: activeFlowScopeUnitId,
    preserveSearchOnNextScopeChange: false,
    ...embeddedRevealScopeContext(state, target, unitById),
    selectedUnitId: revealedUnitId,
    selectionFocusRequest: {
      version: state.selectionFocusRequest.version + 1,
      targetUnitId: focusInTree ? undefined : revealedUnitId,
    },
  };
  return focusEmbeddedReveal(nextState, target, focusInTree);
};

const isEmbeddedFlowAction = (
  action: FlowViewerAction,
): action is EmbeddedFlowAction =>
  action.type === "embeddedDocumentChanged" ||
  action.type === "embeddedDeactivated" ||
  action.type === "embeddedReveal";

const reduceEmbeddedFlowInteraction = (
  state: FlowInteractionState,
  action: EmbeddedFlowAction,
): FlowInteractionState => {
  switch (action.type) {
    case "embeddedDocumentChanged":
      return refreshEmbeddedFlow(state, action.document);
    case "embeddedDeactivated":
      return clearPendingFocus(state);
    case "embeddedReveal":
      return applyEmbeddedReveal(state, action);
  }
};

export const reduceFlowViewerInteraction = (
  state: FlowInteractionState,
  action: FlowViewerAction,
): FlowInteractionState =>
  isEmbeddedFlowAction(action)
    ? reduceEmbeddedFlowInteraction(state, action)
    : reduceFlowInteractionState(state, action);
