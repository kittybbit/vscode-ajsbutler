import * as assert from "assert";
import * as vscode from "vscode";
import { LANGUAGE_ID } from "../../presentation/vscode/constant";

const AJS_TABLE_VIEWER_TYPE = "ajsbutler.tableViewer";
const AJS_FLOW_VIEWER_TYPE = "ajsbutler.flowViewer";
const AJS_UNIFIED_VIEWER_TYPE = "ajsbutler.unifiedViewer";

const activateExtension = async () => {
  const extension = vscode.extensions.getExtension(
    "kittybbit.vscode-ajsbutler",
  );
  assert.ok(extension);
  await extension?.activate();
};

const waitFor = async (ms: number) =>
  new Promise((resolve) => setTimeout(resolve, ms));

const waitForCondition = async (
  predicate: () => boolean,
  timeoutMs = 5_000,
  timeoutMessage: string | (() => string) = "Condition did not become true.",
): Promise<void> => {
  const startedAt = Date.now();
  while (!predicate()) {
    assert.ok(
      Date.now() - startedAt < timeoutMs,
      typeof timeoutMessage === "function" ? timeoutMessage() : timeoutMessage,
    );
    await waitFor(25);
  }
};

const findWebviewTab = (viewType: string) =>
  vscode.window.tabGroups.all
    .flatMap((group) => group.tabs)
    .find(
      (tab) =>
        tab.input instanceof vscode.TabInputWebview &&
        (tab.input.viewType === viewType ||
          tab.input.viewType.endsWith(`-${viewType}`)),
    );

suite("Extension Test Suite", () => {
  test("reuses the Unified Viewer tab for the same live definition", async function () {
    this.timeout(7_000);
    await activateExtension();
    const document = await vscode.workspace.openTextDocument({
      language: LANGUAGE_ID,
      content: "unit=unified,,jp1admin,;{ty=n;}",
    });
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("open.ajsbutler.unifiedViewer");
    await waitForCondition(
      () => findWebviewTab(AJS_UNIFIED_VIEWER_TYPE) !== undefined,
    );
    const opened = findWebviewTab(AJS_UNIFIED_VIEWER_TYPE);
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("open.ajsbutler.unifiedViewer");
    await waitForCondition(() => opened?.isActive === true);
    assert.equal(
      vscode.window.tabGroups.all
        .flatMap(({ tabs }) => tabs)
        .filter(
          (tab) =>
            tab.input instanceof vscode.TabInputWebview &&
            tab.input.viewType.endsWith(AJS_UNIFIED_VIEWER_TYPE),
        ).length,
      1,
    );
    if (opened) await vscode.window.tabGroups.close(opened);
  });

  test("opens an independent viewer and retains the standard panel", async function () {
    this.timeout(10_000);
    await activateExtension();
    const document = await vscode.workspace.openTextDocument({
      language: LANGUAGE_ID,
      content: "unit=multi,,jp1admin,;{ty=n;}",
    });
    const tabs = () =>
      vscode.window.tabGroups.all
        .flatMap((group) => group.tabs)
        .filter(
          (tab) =>
            tab.input instanceof vscode.TabInputWebview &&
            tab.input.viewType.endsWith(AJS_UNIFIED_VIEWER_TYPE),
        );
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("open.ajsbutler.unifiedViewer");
    await waitForCondition(() => tabs().length === 1);
    const standard = tabs()[0];
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand(
      "open.ajsbutler.unifiedViewerIndependent",
    );
    await waitForCondition(() => tabs().length === 2);
    const independent = tabs().find((tab) => tab !== standard);
    assert.ok(independent);
    await vscode.window.tabGroups.close(standard);
    await vscode.window.showTextDocument(document);
    await vscode.commands.executeCommand("open.ajsbutler.unifiedViewer");
    await waitForCondition(() => tabs().length === 2);
    assert.ok(tabs().includes(independent));
    await vscode.window.tabGroups.close(tabs());
  });

  test("opens table and flow viewers as webview tabs", async function () {
    this.timeout(7_000);
    await activateExtension();

    const document = await vscode.workspace.openTextDocument({
      language: LANGUAGE_ID,
      content: "unit=root,,jp1admin,;\n{\n  ty=n;\n}\n",
    });
    await vscode.window.showTextDocument(document);

    await vscode.commands.executeCommand("open.ajsbutler.tableViewer");
    await vscode.commands.executeCommand("open.ajsbutler.flowViewer");
    await waitForCondition(
      () =>
        findWebviewTab(AJS_TABLE_VIEWER_TYPE) !== undefined &&
        findWebviewTab(AJS_FLOW_VIEWER_TYPE) !== undefined,
      5_000,
      () =>
        `Webview tabs not found; visible tabs: ${vscode.window.tabGroups.all
          .flatMap((group) => group.tabs)
          .map((tab) => {
            const input = tab.input as {
              viewType?: unknown;
              constructor?: { name?: string };
            };
            const viewType =
              typeof input.viewType === "string" ? input.viewType : "n/a";
            const inputKind = input.constructor?.name ?? "unknown";
            const inputKeys = Object.keys(input).join("|");
            return `${tab.label} (${inputKind}; viewType=${viewType}; keys=${inputKeys})`;
          })
          .join(", ")}`,
    );

    assert.ok(findWebviewTab(AJS_TABLE_VIEWER_TYPE));
    assert.ok(findWebviewTab(AJS_FLOW_VIEWER_TYPE));
  });
});
