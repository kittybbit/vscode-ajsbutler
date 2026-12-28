import * as assert from "assert";
import * as vscode from "vscode";
import { WebviewStore } from "../../presentation/vscode/webview/WebviewStore";
import type { TelemetryPort } from "../../application/telemetry/TelemetryPort";
import {
  resolveViewerPanelTitle,
  ViewerFactory,
} from "../../presentation/vscode/webview/ViewerFactory";
import {
  registerViewerPanel,
  type ViewerPanelRegistration,
} from "../../presentation/vscode/webview/viewerMessageRouting";
import {
  CSV_EXPORT,
  NAVIGATE,
  READY,
  RESOURCE,
  SAVE,
  SEARCH,
} from "../../presentation/webview/viewerRequestMessages";
import { AJS_TABLE_VIEWER_TYPE } from "../../presentation/vscode/webview/constant";

suite("ViewerFactory", () => {
  const createRegisterPanel =
    (
      telemetry: TelemetryPort,
      store: { removeByUri(uri: vscode.Uri): void },
    ): ViewerPanelRegistration =>
    (request) =>
      registerViewerPanel({
        ...request,
        telemetry,
        store,
        showErrorMessage: async () => undefined,
      });

  test("keeps standard and independent panels isolated through disposal and setup failure", () => {
    const store = new WebviewStore("test");
    const document = {
      uri: vscode.Uri.parse("file:///one.ajs"),
    } as vscode.TextDocument;
    const other = {
      uri: vscode.Uri.parse("file:///two.ajs"),
    } as vscode.TextDocument;
    const panels: vscode.WebviewPanel[] = [];
    let failRegistration = false;
    const factory = new ViewerFactory({
      viewType: "test",
      store,
      handlers: { onReady: () => {}, onNavigate: () => {} },
      deps: {
        createWebviewPanel: () => {
          const panel = { dispose() {} } as vscode.WebviewPanel;
          panels.push(panel);
          return panel;
        },
        registerPanel: () => {
          if (failRegistration) throw new Error("registration");
        },
      },
    });
    const standard = factory.getPanel(document);
    const independent = factory.createIndependentPanel(document);
    const otherPanel = factory.getPanel(other);
    assert.strictEqual(factory.getPanel(document), standard);
    assert.deepStrictEqual(
      store.panelsByUri(document.uri),
      new Set([standard, independent]),
    );
    failRegistration = true;
    assert.throws(() => factory.createIndependentPanel(document));
    assert.deepStrictEqual(
      store.panelsByUri(document.uri),
      new Set([standard, independent]),
    );
    store.removePanel(document.uri, standard);
    failRegistration = false;
    const replacement = factory.getPanel(document);
    assert.notStrictEqual(replacement, independent);
    store.removePanel(document.uri, independent);
    assert.strictEqual(store.panelByUri(document.uri), replacement);
    assert.strictEqual(store.panelByUri(other.uri), otherPanel);
    store.dispose();
  });

  test("resolves filename-equivalent and stable URI panel titles", () => {
    assert.strictEqual(
      resolveViewerPanelTitle(vscode.Uri.parse("file:///tmp/sample.ajs")),
      "sample.ajs",
    );
    assert.strictEqual(
      resolveViewerPanelTitle(vscode.Uri.parse("custom://server/folder/")),
      "folder",
    );
    assert.strictEqual(
      resolveViewerPanelTitle(vscode.Uri.parse("untitled:")),
      "untitled",
    );
  });

  test("reuses an existing panel before creating a new one", () => {
    const existingPanel = { id: "existing" } as unknown as vscode.WebviewPanel;
    const document = {
      fileName: "/tmp/sample.ajs",
      uri: vscode.Uri.parse("file:///sample.ajs"),
    } as vscode.TextDocument;
    let addCalled = false;
    let readyCalled = false;
    let createCalled = false;

    const factory = new ViewerFactory({
      viewType: "ajsbutler.testViewer",
      store: {
        panelByUri() {
          return existingPanel;
        },
        add() {
          addCalled = true;
        },
        removeByUri() {},
      },
      handlers: {
        onReady: () => {
          readyCalled = true;
        },
        onNavigate: () => {},
      },
      deps: {
        createWebviewPanel() {
          createCalled = true;
          throw new Error("panel should not be created");
        },
        registerPanel() {},
      },
    });

    const panel = factory.getPanel(document);

    assert.strictEqual(panel, existingPanel);
    assert.strictEqual(createCalled, false);
    assert.strictEqual(addCalled, false);
    assert.strictEqual(readyCalled, false);
  });

  test("creates, customizes, and stores a new panel when missing", () => {
    const createdPanel = { id: "new" } as unknown as vscode.WebviewPanel;
    const document = {
      fileName: "/tmp/sample.ajs",
      uri: vscode.Uri.parse("file:///sample.ajs"),
    } as vscode.TextDocument;
    const added: Array<{
      uri: vscode.Uri;
      panel: vscode.WebviewPanel;
    }> = [];
    let readyArgs:
      | { document: vscode.TextDocument; panel: vscode.WebviewPanel }
      | undefined;
    let createdShowOptions:
      | Parameters<typeof vscode.window.createWebviewPanel>[2]
      | undefined;
    let createdOptions:
      | Parameters<typeof vscode.window.createWebviewPanel>[3]
      | undefined;
    let createdTitle: string | undefined;
    let storedPanel: vscode.WebviewPanel | undefined;

    const factory = new ViewerFactory({
      viewType: "ajsbutler.testViewer",
      store: {
        panelByUri() {
          return storedPanel;
        },
        add(receivedUri, receivedPanel) {
          storedPanel = receivedPanel;
          added.push({ uri: receivedUri, panel: receivedPanel });
        },
        removeByUri() {},
      },
      handlers: {
        onReady: () => {},
        onNavigate: () => {},
      },
      deps: {
        createWebviewPanel(_viewType, title, viewColumn, options) {
          createdTitle = title;
          createdShowOptions = viewColumn;
          createdOptions = options;
          return createdPanel;
        },
        registerPanel: ({
          document: receivedDocument,
          panel: receivedPanel,
        }) => {
          readyArgs = { document: receivedDocument, panel: receivedPanel };
        },
      },
    });

    const panel = factory.getPanel(document);

    assert.strictEqual(panel, createdPanel);
    assert.deepStrictEqual(readyArgs, {
      document,
      panel: createdPanel,
    });
    assert.strictEqual(createdTitle, "sample.ajs");
    assert.strictEqual(createdShowOptions, vscode.ViewColumn.Active);
    assert.deepStrictEqual(createdOptions, {
      enableScripts: true,
      retainContextWhenHidden: true,
    });
    assert.deepStrictEqual(added, [{ uri: document.uri, panel: createdPanel }]);
  });

  test("returns an existing panel without creating a new one", () => {
    const existingPanel = { id: "existing" } as unknown as vscode.WebviewPanel;
    const document = {
      fileName: "/tmp/sample.ajs",
      uri: vscode.Uri.parse("file:///sample.ajs"),
    } as vscode.TextDocument;

    const factory = new ViewerFactory({
      viewType: "ajsbutler.testViewer",
      store: {
        panelByUri() {
          return existingPanel;
        },
        add() {},
        removeByUri() {},
      },
      handlers: {
        onReady: () => {},
        onNavigate: () => {},
      },
      deps: {
        createWebviewPanel() {
          throw new Error("panel should not be created");
        },
        registerPanel() {},
      },
    });

    assert.strictEqual(factory.getExistingPanel(document), existingPanel);
  });

  test("registers the shared viewer customize flow", async () => {
    const calls: string[] = [];
    const telemetryEvents: string[] = [];
    const removed: string[] = [];
    const navigated: string[] = [];
    let receiverDisposed = false;
    let receiveMessageHandler:
      | ((event: { type: string; data?: unknown }) => void)
      | undefined;
    let onDidDispose: (() => void) | undefined;

    const telemetry: TelemetryPort = {
      report(event) {
        telemetryEvents.push(event.name);
      },
      dispose() {},
    };
    const document = {
      fileName: "/tmp/sample.ajs",
      uri: vscode.Uri.parse("file:///sample.ajs"),
    } as vscode.TextDocument;
    const panel = {
      title: "sample.ajs",
      viewType: AJS_TABLE_VIEWER_TYPE,
      webview: {
        onDidReceiveMessage(handler: (event: { type: string }) => void) {
          receiveMessageHandler = handler;
          return {
            dispose() {
              receiverDisposed = true;
            },
          };
        },
        postMessage(message: { type: string; data: { scrollType: string } }) {
          calls.push(`post:${message.type}:${message.data.scrollType}`);
        },
      },
      onDidDispose(callback: () => void) {
        onDidDispose = callback;
        return { dispose() {} };
      },
    } as unknown as vscode.WebviewPanel;
    const added: Array<{
      uri: vscode.Uri;
      panel: vscode.WebviewPanel;
    }> = [];
    let storedPanel: vscode.WebviewPanel | undefined;

    const factory = new ViewerFactory({
      viewType: AJS_TABLE_VIEWER_TYPE,
      store: {
        removeByUri(uri) {
          removed.push(uri.toString());
          storedPanel = undefined;
        },
        add(receivedUri, receivedPanel) {
          storedPanel = receivedPanel;
          added.push({ uri: receivedUri, panel: receivedPanel });
        },
        panelByUri() {
          return storedPanel;
        },
      },
      handlers: {
        onReady: (receivedDocument, receivedPanel) => {
          calls.push(
            `ready:${receivedDocument.uri.toString()}:${receivedPanel.viewType}`,
          );
        },
        onNavigate: (_receivedDocument, event) => {
          navigated.push(`${event.data.targetView}:${event.data.absolutePath}`);
        },
        onSave: async (content) => {
          calls.push(`save:${content}`);
          return true;
        },
      },
      deps: {
        createWebviewPanel() {
          return panel;
        },
        registerPanel: createRegisterPanel(telemetry, {
          removeByUri(uri) {
            removed.push(uri.toString());
            storedPanel = undefined;
          },
        }),
      },
    });

    const createdPanel = factory.getPanel(document);

    receiveMessageHandler?.({ type: READY });
    receiveMessageHandler?.({
      type: RESOURCE,
      data: { scrollType: "table" },
    });
    receiveMessageHandler?.({ type: SAVE, data: "body" });
    receiveMessageHandler?.({ type: SEARCH, data: { feature: "table" } });
    receiveMessageHandler?.({ type: CSV_EXPORT, data: { method: "copy" } });
    receiveMessageHandler?.({
      type: NAVIGATE,
      data: { targetView: "table", absolutePath: "/root/unit" },
    });

    await new Promise((resolve) => setTimeout(resolve, 0));
    onDidDispose?.();
    receiveMessageHandler?.({ type: READY });

    assert.deepStrictEqual(calls, [
      `ready:file:///sample.ajs:${AJS_TABLE_VIEWER_TYPE}`,
      "post:resource:table",
      "save:body",
    ]);
    assert.strictEqual(createdPanel, panel);
    assert.deepStrictEqual(added, [{ uri: document.uri, panel }]);
    assert.deepStrictEqual(navigated, ["table:/root/unit"]);
    assert.deepStrictEqual(telemetryEvents, [
      "search.executed",
      "csv.exported",
    ]);
    assert.deepStrictEqual(removed, ["file:///sample.ajs"]);
    assert.strictEqual(receiverDisposed, true);
  });

  test("does not return a panel that is disposed during callback registration", () => {
    const telemetry: TelemetryPort = {
      report() {},
      dispose() {},
    };
    const document = {
      uri: vscode.Uri.parse("file:///sample.ajs"),
    } as vscode.TextDocument;
    let storedPanel: vscode.WebviewPanel | undefined;
    let panelDisposed = false;
    const panel = {
      webview: {
        onDidReceiveMessage() {
          return { dispose() {} };
        },
      },
      onDidDispose(callback: () => void) {
        callback();
        return { dispose() {} };
      },
      dispose() {
        panelDisposed = true;
      },
    } as unknown as vscode.WebviewPanel;

    const factory = new ViewerFactory({
      viewType: "ajsbutler.testViewer",
      store: {
        panelByUri() {
          return storedPanel;
        },
        add(_uri, receivedPanel) {
          storedPanel = receivedPanel;
        },
        removeByUri() {
          storedPanel = undefined;
        },
      },
      handlers: {
        onReady: () => {},
        onNavigate: () => {},
      },
      deps: {
        createWebviewPanel() {
          return panel;
        },
        registerPanel: createRegisterPanel(telemetry, {
          removeByUri() {
            storedPanel = undefined;
          },
        }),
      },
    });

    assert.throws(() => factory.getPanel(document), /disposed during setup/u);
    assert.strictEqual(storedPanel, undefined);
    assert.strictEqual(panelDisposed, true);
  });
});
