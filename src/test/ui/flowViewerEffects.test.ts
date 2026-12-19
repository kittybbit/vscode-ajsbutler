import * as assert from "assert";
import React from "react";
import { cleanup, render } from "@testing-library/react";
import { useFlowViewerOverflow } from "../../presentation/webview/editor/ajsFlow/useFlowViewerEffects";

const OverflowFixture = () => {
  useFlowViewerOverflow();
  return null;
};

suite("Flow viewer effects", () => {
  let overflowFixture: HTMLElement | undefined;

  teardown(() => {
    cleanup();
    overflowFixture?.remove();
    document.documentElement.style.removeProperty("overflow");
    document.body.style.removeProperty("overflow");
  });

  test("restores global overflow styles when the viewer unmounts", () => {
    const root = document.createElement("div");
    root.id = "root";
    overflowFixture = root;
    document.body.append(root);
    document.documentElement.style.overflow = "auto";
    document.body.style.overflow = "scroll";
    root.style.overflow = "clip";
    root.style.height = "42px";

    const view = render(React.createElement(OverflowFixture));
    assert.strictEqual(document.documentElement.style.overflow, "hidden");
    assert.strictEqual(document.body.style.overflow, "hidden");
    assert.strictEqual(root.style.overflow, "hidden");
    assert.strictEqual(root.style.height, "100%");

    view.unmount();
    assert.strictEqual(document.documentElement.style.overflow, "auto");
    assert.strictEqual(document.body.style.overflow, "scroll");
    assert.strictEqual(root.style.overflow, "clip");
    assert.strictEqual(root.style.height, "42px");
  });
});
