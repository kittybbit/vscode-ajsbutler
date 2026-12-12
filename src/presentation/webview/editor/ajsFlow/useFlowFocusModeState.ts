import { useCallback, useEffect, useReducer, useState } from "react";
import type { Node } from "@xyflow/react";
import { buildExpandedFlowGraphResult } from "../../../../application/flow-graph/buildExpandedFlowGraph";
import type { ValidatedFlowGraphDocument } from "../../../../application/flow-graph/flowGraphDocument";
import type { FlowNavigationTargetDto } from "../../../../application/navigation/resolveNavigationTarget";
import type {
  EmbeddedViewer,
  ViewerPathReveal,
  ViewerRevealHandler,
} from "../shared/embeddedViewer";
import type { FlowNodeData } from "./flowNodePresentationModel";

export type FlowFocusModeAction =
  | { canEnable: boolean; type: "toggle" | "enable" }
  | { type: "reset" };

export const reduceFlowFocusModeEnabled = (
  enabled: boolean,
  action: FlowFocusModeAction,
): boolean => {
  if (action.type === "reset" || !action.canEnable) {
    return false;
  }
  return action.type === "enable" || !enabled;
};

export const useFlowFocusModeState = (
  documentIdentity: object | undefined,
  currentUnitId: string | undefined,
  selectedUnitId: string | undefined,
) => {
  const [enabled, dispatch] = useReducer(reduceFlowFocusModeEnabled, false);
  const canEnable = Boolean(selectedUnitId);

  useEffect(
    () => dispatch({ type: "reset" }),
    [currentUnitId, documentIdentity],
  );
  useEffect(() => {
    if (!selectedUnitId) {
      dispatch({ type: "reset" });
    }
  }, [selectedUnitId]);

  const toggleFocusMode = useCallback(
    () => dispatch({ type: "toggle", canEnable }),
    [canEnable],
  );
  const enableFocusMode = useCallback(
    () => dispatch({ type: "enable", canEnable }),
    [canEnable],
  );

  return {
    canEnableFocusMode: canEnable,
    focusModeEnabled: enabled && canEnable,
    enableFocusMode,
    toggleFocusMode,
  };
};

type FlowNodes = Node<FlowNodeData>[];

type ResolvedFlowPath = {
  request: ViewerPathReveal;
  target: FlowNavigationTargetDto;
};

export type PrepareFlowPathFocus = (
  document: ValidatedFlowGraphDocument,
  path: ResolvedFlowPath,
) => ReturnType<ViewerRevealHandler>;

type PendingRelationshipFocus = ResolvedFlowPath & {
  previousNodes: FlowNodes;
};

const hasExactFlowNode = (
  nodes: FlowNodes,
  { revealedUnitId, absolutePath }: FlowNavigationTargetDto,
): boolean =>
  nodes.some(
    (node) =>
      node.id === revealedUnitId && node.data.absolutePath === absolutePath,
  );

const hasFlowGraphScope = (nodes: FlowNodes, scopeUnitId: string): boolean =>
  nodes.some((node) => node.data.isCurrent && node.id === scopeUnitId);

const canRenderRelationshipTarget = (
  document: ValidatedFlowGraphDocument,
  nodes: FlowNodes,
  target: FlowNavigationTargetDto,
): boolean => {
  if (
    hasFlowGraphScope(nodes, target.activeFlowScopeUnitId) &&
    hasExactFlowNode(nodes, target)
  ) {
    return true;
  }
  const result = buildExpandedFlowGraphResult({
    document,
    activeScopeUnitId: target.activeFlowScopeUnitId,
    requestedExpandedUnitIds: target.requiredExpandedAncestorUnitIds,
  });
  return (
    result.status === "available" &&
    result.graph.nodes.some((node) => node.id === target.revealedUnitId)
  );
};

type FlowRelationshipGraph = {
  currentUnitId?: string;
  nodes: FlowNodes;
  selectedUnitId?: string;
};

const isCurrentRelationshipReveal = (
  embedding: EmbeddedViewer,
  request: ViewerPathReveal,
): boolean =>
  embedding.active &&
  embedding.revision === request.revision &&
  embedding.isCurrentReveal(request);

const renderedRelationshipResult = (
  pending: PendingRelationshipFocus,
  nodes: FlowNodes,
): boolean | "pending" =>
  hasFlowGraphScope(nodes, pending.target.activeFlowScopeUnitId)
    ? matchRelationshipNode(pending, nodes)
    : "pending";

const matchRelationshipNode = (
  { target, previousNodes }: PendingRelationshipFocus,
  nodes: FlowNodes,
): boolean | "pending" => {
  if (hasExactFlowNode(nodes, target)) return true;
  // Flow can rebuild the graph after applying the reveal selection.
  return nodes === previousNodes ? "pending" : false;
};

const relationshipRevealResult = (
  pending: PendingRelationshipFocus,
  { currentUnitId, nodes, selectedUnitId }: FlowRelationshipGraph,
): boolean | "pending" =>
  currentUnitId === pending.target.activeFlowScopeUnitId &&
  selectedUnitId === pending.target.revealedUnitId
    ? renderedRelationshipResult(pending, nodes)
    : false;

type FlowRelationshipFocusInput = FlowRelationshipGraph & {
  embedding?: EmbeddedViewer;
  enableFocusMode: VoidFunction;
};

type RelationshipRevealCompletion = FlowRelationshipGraph & {
  embedding: EmbeddedViewer;
  enableFocusMode: VoidFunction;
  clearPending: VoidFunction;
};

const finishRelationshipReveal = (
  pending: PendingRelationshipFocus,
  {
    embedding,
    enableFocusMode,
    clearPending,
    ...graph
  }: RelationshipRevealCompletion,
): void => {
  const available = relationshipRevealResult(pending, graph);
  if (available === "pending") return;
  clearPending();
  if (available) enableFocusMode();
  embedding.onRevealHandled(pending.request, available);
};

const completeRelationshipReveal = (
  pending: PendingRelationshipFocus,
  context: RelationshipRevealCompletion,
): void => {
  if (isCurrentRelationshipReveal(context.embedding, pending.request)) {
    finishRelationshipReveal(pending, context);
  } else {
    context.clearPending();
  }
};

const useCompleteRelationshipReveal = (
  input: FlowRelationshipFocusInput,
  pending: PendingRelationshipFocus | undefined,
  setPending: (pending: PendingRelationshipFocus | undefined) => void,
): void => {
  const { currentUnitId, embedding, enableFocusMode, nodes, selectedUnitId } =
    input;
  useEffect(() => {
    if (!pending || !embedding) return;
    completeRelationshipReveal(pending, {
      currentUnitId,
      embedding,
      enableFocusMode,
      nodes,
      selectedUnitId,
      clearPending: () => setPending(undefined),
    });
  }, [
    currentUnitId,
    embedding,
    enableFocusMode,
    nodes,
    pending,
    selectedUnitId,
    setPending,
  ]);
};

export const useFlowRelationshipFocus = (
  input: FlowRelationshipFocusInput,
): PrepareFlowPathFocus => {
  const [pending, setPending] = useState<PendingRelationshipFocus>();
  useCompleteRelationshipReveal(input, pending, setPending);
  const { embedding, nodes } = input;
  return (document, path) =>
    path.request.intent === "relationshipFocus"
      ? prepareRelationshipFocus(
          { embedding, nodes, setPending },
          document,
          path,
        )
      : true;
};

type RelationshipRevealPreparation = Pick<
  FlowRelationshipFocusInput,
  "embedding" | "nodes"
> & {
  setPending: (pending: PendingRelationshipFocus) => void;
};

const prepareRelationshipFocus = (
  input: RelationshipRevealPreparation,
  document: ValidatedFlowGraphDocument,
  path: ResolvedFlowPath,
): false | "pending" => {
  const { embedding, nodes, setPending } = input;
  if (!embedding?.isCurrentReveal(path.request)) return false;
  return queueRenderableRelationshipFocus(
    { nodes, setPending },
    document,
    path,
  );
};

const queueRenderableRelationshipFocus = (
  { nodes, setPending }: Omit<RelationshipRevealPreparation, "embedding">,
  document: ValidatedFlowGraphDocument,
  path: ResolvedFlowPath,
): false | "pending" => {
  if (!canRenderRelationshipTarget(document, nodes, path.target)) return false;
  setPending({ ...path, previousNodes: nodes });
  return "pending";
};
