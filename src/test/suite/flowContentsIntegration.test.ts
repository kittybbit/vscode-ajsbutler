import * as assert from "assert";
import { createTheme } from "@mui/material/styles";
import { act, cleanup, renderHook } from "@testing-library/react";
import { toUnitListDocumentDto } from "../../application/unit-list/unitListDocument";
import {
  toFlowGraphDocumentDto,
  validateFlowGraphDocument,
} from "../../application/flow-graph/flowGraphDocument";
import { buildExpandedFlowGraphResult } from "../../application/flow-graph/buildExpandedFlowGraph";
import { resolveFlowNavigationTarget } from "../../application/navigation/resolveNavigationTarget";
import { createReactFlowData } from "../../presentation/webview/editor/ajsFlow/flowGraphView";
import { useFlowRelationshipFocus } from "../../presentation/webview/editor/ajsFlow/useFlowFocusModeState";
import type {
  EmbeddedViewer,
  ViewerPathReveal,
} from "../../presentation/webview/editor/shared/embeddedViewer";
import { parseAjsDocumentForTest } from "../support/parseAjs";

const nestedDefinition = `
unit=root,,jp1admin,;
{
  ty=g;
  el=jobnet,n,+0+0;
  unit=jobnet,,jp1admin,;
  {
    ty=n;
    ar=f=source-scope-job,t=report::nested-panel-bounds,con;
    el=child-net,n,+240+144;
    el=source-scope-job,j,+0+144;
    el=report::nested-panel-bounds,j,+480+144;
    el=outer-sibling,j,+720+144;
    unit=child-net,,jp1admin,;
    {
      ty=n;
      el=nested-net,n,+240+144;
      el=inner-sibling,j,+480+144;
      unit=nested-net,,jp1admin,;
      {
        ty=n;
        el=leaf-job,j,+240+144;
        unit=leaf-job,,jp1admin,;
        {
          ty=j;
          sc=needle-value;
        }
      }
      unit=inner-sibling,,jp1admin,;
      {
        ty=j;
      }
    }
    unit=source-scope-job,,jp1admin,;
    {
      ty=j;
    }
    unit=report::nested-panel-bounds,,jp1admin,;
    {
      ty=j;
    }
    unit=outer-sibling,,jp1admin,;
    {
      ty=j;
    }
  }
}
`;

const createRelationshipRevealFixture = () => {
  const definition = parseAjsDocumentForTest(nestedDefinition);
  const document = validateFlowGraphDocument(
    toFlowGraphDocumentDto(definition),
  );
  assert.strictEqual(document.status, "available");
  const request: ViewerPathReveal = {
    absolutePath: "/root/jobnet/child-net/nested-net/leaf-job",
    revision: 1,
    source: "navigation",
    intent: "relationshipFocus",
  };
  const resolved = resolveFlowNavigationTarget(document, request);
  assert.strictEqual(resolved.status, "available");
  const { target } = resolved;
  const theme = createTheme();
  const nodesForScope = (currentUnitId: string) => {
    const graph = buildExpandedFlowGraphResult({
      document,
      activeScopeUnitId: currentUnitId,
      requestedExpandedUnitIds: target.requiredExpandedAncestorUnitIds,
    });
    assert.strictEqual(graph.status, "available");
    return createReactFlowData({
      graph: graph.graph,
      unitDefinitionByPath: new Map(),
      theme,
      dialogDataState: {
        dialogData: undefined,
        setDialogData: () => undefined,
      },
      currentUnitIdState: { currentUnitId, setCurrentUnitId: () => undefined },
    }).nodes;
  };
  return {
    document,
    listDocument: toUnitListDocumentDto(definition),
    request,
    target,
    previousNodes: nodesForScope("/root/jobnet"),
    exactNodes: nodesForScope(target.activeFlowScopeUnitId),
  };
};

const queueRelationshipReveal = () => {
  const { document, listDocument, request, target, previousNodes, exactNodes } =
    createRelationshipRevealFixture();
  assert.ok(previousNodes.every((node) => node.id !== target.revealedUnitId));
  assert.ok(exactNodes.some((node) => node.id === target.revealedUnitId));
  const completions: Array<[ViewerPathReveal, boolean]> = [];
  const enables: ViewerPathReveal[] = [];
  const embedding: EmbeddedViewer = {
    active: true,
    document: listDocument,
    revision: request.revision,
    reveal: request,
    search: { matchedPaths: new Map() },
    onSelectionChange: () => undefined,
    onOpenDefinition: () => undefined,
    onOpenCounterpart: () => undefined,
    onFocusRelationships: () => undefined,
    isCurrentReveal: (candidate) => candidate === request,
    onRevealHandled: (completed, available) =>
      completions.push([completed, available]),
  };
  // Apply the reducer's requested selection while Flow still has the old graph.
  const input: Parameters<typeof useFlowRelationshipFocus>[0] = {
    currentUnitId: target.activeFlowScopeUnitId,
    selectedUnitId: target.revealedUnitId,
    embedding,
    nodes: previousNodes,
    enableFocusMode: () => enables.push(request),
  };
  const hook = renderHook(useFlowRelationshipFocus, { initialProps: input });
  act(() => {
    assert.equal(hook.result.current(document, { request, target }), "pending");
  });
  assert.deepEqual(enables, []);
  assert.deepEqual(completions, []);
  const publishGraph = (updated: Partial<EmbeddedViewer> = {}) => {
    hook.rerender({
      ...input,
      nodes: exactNodes,
      embedding: { ...embedding, ...updated },
    });
  };
  return { publishGraph, request, enables, completions };
};

suite("Flow Contents integration", () => {
  teardown(() => cleanup());

  test("enables and completes a queued relationship reveal only once when its graph arrives", () => {
    const { publishGraph, request, enables, completions } =
      queueRelationshipReveal();
    publishGraph();
    assert.deepEqual(enables, [request]);
    assert.deepEqual(completions, [[request, true]]);
    publishGraph();
    assert.deepEqual(enables, [request]);
    assert.deepEqual(completions, [[request, true]]);
  });

  test("cancels queued relationship focus when the exact graph arrives after an interruption", () => {
    const interruptions: Array<
      [string, (request: ViewerPathReveal) => Partial<EmbeddedViewer>]
    > = [
      [
        "a newer reveal",
        (request) => {
          const latest: ViewerPathReveal = {
            absolutePath: "/root/jobnet/outer-sibling",
            revision: request.revision,
            source: "navigation",
          };
          return {
            reveal: latest,
            isCurrentReveal: (candidate) => candidate === latest,
          };
        },
      ],
      [
        "an accepted revision",
        (request) => ({ revision: request.revision + 1 }),
      ],
      ["Flow deactivation", () => ({ active: false })],
    ];
    for (const [interruption, change] of interruptions) {
      const { publishGraph, request, enables, completions } =
        queueRelationshipReveal();
      publishGraph(change(request));
      assert.deepEqual(enables, [], interruption);
      assert.deepEqual(completions, [], interruption);
    }
  });
});
