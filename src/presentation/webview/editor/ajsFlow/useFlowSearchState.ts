import { Dispatch, useCallback } from "react";
import type {
  FlowGraphUnitDto,
  ValidatedFlowGraphDocument,
} from "../../../../application/flow-graph/flowGraphDocument";
import {
  resolveFlowNavigationTarget,
  type FlowNavigationTargetDto,
  type NavigationRequestDto,
} from "../../../../application/navigation/resolveNavigationTarget";
import { postViewerSearchEvent } from "../shared/viewerSearchTelemetry";
import {
  resolveFlowSearchSubmission,
  type FlowSearchSubmission,
} from "./flowSearch";
import type {
  FlowInteractionAction,
  FlowInteractionState,
} from "./flowInteractionController";
import {
  getFlowSearchResultPosition,
  isActiveFlowSearchQuery,
} from "./flowSearchState";
import type { FlowSearchDirection, FlowSearchState } from "./flowSearchState";

type UseFlowSearchStateParams = {
  currentUnit?: FlowGraphUnitDto;
  flowDocument?: ValidatedFlowGraphDocument;
  embedded?: boolean;
  interactionState: FlowInteractionState;
  dispatch: Dispatch<FlowInteractionAction>;
  unitById: ReadonlyMap<string, FlowGraphUnitDto>;
};

type SearchSubmitHandlerParams = {
  currentUnit?: FlowGraphUnitDto;
  dispatch: Dispatch<FlowInteractionAction>;
  searchState: FlowSearchState;
  unitById: ReadonlyMap<string, FlowGraphUnitDto>;
};

const applyFlowSearchSubmission = (
  submission: FlowSearchSubmission,
  dispatch: Dispatch<FlowInteractionAction>,
) => {
  if (submission.kind === "matched") {
    dispatch({
      type: "searchSubmitted",
      query: submission.query,
      result: submission.result,
    });
    return;
  }
  if (submission.kind === "empty") {
    dispatch({ type: "searchSubmitted", query: submission.query });
  }
};

const useSearchSubmitHandler = ({
  currentUnit,
  dispatch,
  searchState,
  unitById,
}: SearchSubmitHandlerParams) =>
  useCallback(
    (query: string) => {
      if (query.trim().length === 0) {
        dispatch({ type: "searchSubmitted", query });
        return;
      }

      const submission = resolveFlowSearchSubmission({
        currentUnit,
        query,
        searchState,
        unitById,
      });
      if (submission.kind === "current") {
        return;
      }
      postViewerSearchEvent("flow");
      applyFlowSearchSubmission(submission, dispatch);
    },
    [currentUnit, dispatch, searchState, unitById],
  );

const applyFlowRevealTarget = ({
  dispatch,
  embedded,
  flowDocument,
  target,
}: {
  dispatch: Dispatch<FlowInteractionAction>;
  embedded?: boolean;
  flowDocument: ValidatedFlowGraphDocument;
  target: FlowNavigationTargetDto;
}) =>
  dispatch(
    embedded
      ? {
          type: "embeddedReveal",
          target,
          unitById: flowDocument.index.unitById,
        }
      : { type: "externalReveal", target },
  );

const useRevealUnitHandler = ({
  dispatch,
  embedded,
  flowDocument,
}: Pick<UseFlowSearchStateParams, "dispatch" | "embedded" | "flowDocument">) =>
  useCallback(
    (request: NavigationRequestDto) => {
      if (!flowDocument) return false;
      const result = resolveFlowNavigationTarget(flowDocument, request);
      if (result.status === "unavailable") return false;

      applyFlowRevealTarget({
        dispatch,
        embedded,
        flowDocument,
        target: result.target,
      });
      return true;
    },
    [dispatch, embedded, flowDocument],
  );

export const useFlowSearchState = ({
  currentUnit,
  embedded,
  flowDocument,
  interactionState,
  dispatch,
  unitById,
}: UseFlowSearchStateParams) => {
  const { searchState } = interactionState;

  const resetSearch = useCallback(() => {
    dispatch({ type: "searchCleared" });
  }, [dispatch]);

  const resetScope = useCallback(() => {
    dispatch({ type: "scopeReset" });
  }, [dispatch, interactionState.preserveSearchOnNextScopeChange]);

  const handleSearchSubmit = useSearchSubmitHandler({
    currentUnit,
    dispatch,
    searchState,
    unitById,
  });
  const handleRevealUnit = useRevealUnitHandler({
    dispatch,
    embedded,
    flowDocument,
  });
  const handleSearchNavigate = useCallback(
    (query: string, direction: FlowSearchDirection) => {
      if (!isActiveFlowSearchQuery(searchState, query)) {
        handleSearchSubmit(query);
        return;
      }
      dispatch({ type: "searchNavigated", direction });
    },
    [dispatch, handleSearchSubmit, searchState],
  );

  return {
    focusRequestVersion: searchState.focusRequestVersion,
    handleRevealUnit,
    handleSearchClear: resetSearch,
    handleSearchNavigate,
    handleSearchSubmit,
    resetSearch,
    resetScope,
    searchedUnitId: searchState.searchedUnitId,
    searchMatchedUnitIds: searchState.matchedUnitIds,
    searchResultPosition: getFlowSearchResultPosition(searchState),
  };
};
