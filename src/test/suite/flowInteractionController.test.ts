import * as assert from "assert";
import {
  createInitialFlowInteractionState,
  reduceFlowInteractionState,
  reduceFlowViewerInteraction,
} from "../../presentation/webview/editor/ajsFlow/flowInteractionController";

const revealTarget = {
  absolutePath: "/root/child/leaf",
  activeFlowScopeUnitId: "child",
  requiredExpandedAncestorUnitIds: ["nested"],
  revealedUnitId: "leaf",
};

suite("Flow interaction controller", () => {
  test("preserves external reveal scope, ancestors and exact viewport target", () => {
    const revealed = reduceFlowInteractionState(
      createInitialFlowInteractionState(),
      { type: "externalReveal", target: revealTarget },
    );
    assert.strictEqual(revealed.currentUnitId, "child");
    assert.deepStrictEqual(revealed.expandedUnitIds, ["nested"]);
    assert.deepStrictEqual(revealed.revealFocusRequest, {
      targetUnitId: "leaf",
      version: 1,
    });

    const changed = reduceFlowInteractionState(revealed, {
      type: "scopeChanged",
      currentUnitId: "other",
    });
    assert.deepStrictEqual(changed.expandedUnitIds, []);
    assert.deepStrictEqual(changed.revealFocusRequest, { version: 1 });
  });

  test("search reveals the exact path while retaining same-scope expansions", () => {
    const selected = reduceFlowViewerInteraction(
      {
        ...createInitialFlowInteractionState(),
        currentUnitId: "child",
        expandedUnitIds: ["already-expanded"],
      },
      {
        type: "pathReveal",
        source: "search",
        target: revealTarget,
        unitById: new Map(),
      },
    );
    assert.strictEqual(selected.currentUnitId, "child");
    assert.strictEqual(selected.selectedUnitId, "leaf");
    assert.deepStrictEqual(selected.expandedUnitIds, [
      "already-expanded",
      "nested",
    ]);
    assert.deepStrictEqual(selected.revealFocusRequest, {
      targetUnitId: "leaf",
      version: 1,
    });
    assert.deepStrictEqual(selected.graphFocusRequest, { revision: 0 });
    const deactivated = reduceFlowViewerInteraction(selected, {
      type: "embeddedDeactivated",
    });
    assert.deepStrictEqual(deactivated.revealFocusRequest, { version: 1 });
  });

  test("keeps selection and cross-region focus intents distinct", () => {
    const selected = reduceFlowInteractionState(
      createInitialFlowInteractionState(),
      { type: "selectionChanged", unitId: "graph-unit" },
    );
    const detailFocused = reduceFlowInteractionState(selected, {
      type: "detailFocusRequested",
      unitId: "detail-unit",
    });
    const selectorFocused = reduceFlowInteractionState(detailFocused, {
      type: "selectorFocusRequested",
      savedGraphFocusUnitId: "detail-unit",
      targetUnitId: "scope",
    });
    const graphFocused = reduceFlowInteractionState(selectorFocused, {
      type: "selectorEscape",
    });

    assert.strictEqual(detailFocused.selectedUnitId, "detail-unit");
    assert.strictEqual(detailFocused.detailFocusRequestRevision, 1);
    assert.strictEqual(detailFocused.savedGraphFocusUnitId, "detail-unit");
    assert.deepStrictEqual(selectorFocused.selectorFocusRequest, {
      revision: 1,
      targetUnitId: "scope",
    });
    assert.deepStrictEqual(graphFocused.graphFocusRequest, {
      revision: 1,
      targetUnitId: "detail-unit",
    });
  });

  test("combines tree selection, ancestor expansion, and selection focus", () => {
    const state = reduceFlowInteractionState(
      {
        ...createInitialFlowInteractionState(),
        expandedUnitIds: ["existing"],
      },
      {
        type: "treeSelectionChanged",
        expandedNestedUnitIds: ["child", "grand"],
        selectedUnitId: "leaf",
      },
    );

    assert.deepStrictEqual(state.expandedUnitIds, [
      "existing",
      "child",
      "grand",
    ]);
    assert.strictEqual(state.selectedUnitId, "leaf");
    assert.deepStrictEqual(state.selectionFocusRequest, {
      targetUnitId: "leaf",
      version: 1,
    });
  });

  test("turns keyboard navigation into a selection viewport intent", () => {
    const state = reduceFlowInteractionState(
      createInitialFlowInteractionState(),
      { type: "keyboardNavigationRequested", unitId: "next-unit" },
    );

    assert.strictEqual(state.selectedUnitId, "next-unit");
    assert.deepStrictEqual(state.selectionFocusRequest, {
      targetUnitId: "next-unit",
      version: 1,
    });
    assert.strictEqual(state.currentUnitId, undefined);
  });

  test("creates one explicit scope transition and focus intent", () => {
    const state = reduceFlowInteractionState(
      {
        ...createInitialFlowInteractionState(),
        selectedUnitId: "old-unit",
      },
      {
        type: "scopeTransitionRequested",
        focusUnitId: "scope-entry",
        targetScopeUnitId: "next-scope",
      },
    );

    assert.strictEqual(state.currentUnitId, "next-scope");
    assert.strictEqual(state.selectedUnitId, undefined);
    assert.deepStrictEqual(state.graphFocusRequest, {
      revision: 1,
      expectedScopeUnitId: "next-scope",
      selectTarget: true,
      targetUnitId: "scope-entry",
    });
  });
});
