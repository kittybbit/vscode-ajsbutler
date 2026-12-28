import * as assert from "assert";
import * as vscode from "vscode";
import { WebviewStore } from "../../presentation/vscode/webview/WebviewStore";
import {
  createCsvExportedEvent,
  createSearchExecutedEvent,
} from "../../application/telemetry/telemetryEvent";
import type { TelemetryPort } from "../../application/telemetry/TelemetryPort";
import {
  createViewerDisplayAcknowledgementRequest,
  createViewerAdvancedSearchProfileRequest,
  createViewerFlowPngSaveRequest,
  createViewerNavigationRequest,
  createViewerReadyRequest,
  createViewerResourceRequest,
  createViewerSaveRequest,
  createViewerSearchRequest,
  parseViewerRequest,
  FLOW_PNG_MAX_BYTES,
  FLOW_PNG_SAVE,
} from "../../presentation/webview/viewerRequestMessages";
import {
  createViewerMessageHandler,
  registerViewerPanel,
  type ViewerPanelHandlers,
} from "../../presentation/vscode/webview/viewerMessageRouting";

import type { AdvancedSearchProfileResult } from "../../application/viewer-search/advancedSearchProfiles";
import { createViewerAdvancedSearchProfileResultMessage } from "../../presentation/webview/viewerHostMessages";

import { AJS_UNIFIED_VIEWER_TYPE } from "../../presentation/vscode/webview/constant";

const flushMicrotasks = async (): Promise<void> => {
  await new Promise((resolve) => setTimeout(resolve, 0));
};

const createPngHeader = (): ArrayBuffer => {
  const bytes = new Uint8Array(33);
  bytes.set([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]);
  const header = new DataView(bytes.buffer);
  header.setUint32(16, 1);
  header.setUint32(20, 1);
  bytes[24] = 8;
  bytes[25] = 6;
  return bytes.buffer;
};

suite("Viewer message routing", () => {
  test("correlates profile replies with live Unified panels and rejects invalid data without telemetry", async () => {
    let resolve!: (value: AdvancedSearchProfileResult) => void;
    const requestResult = new Promise<AdvancedSearchProfileResult>((done) => {
      resolve = done;
    });
    const calls: unknown[] = [];
    const telemetry: unknown[] = [];
    const messages: unknown[][] = [[], [], []];
    let active = true;
    const handler = (viewType: string, index: number) =>
      createViewerMessageHandler({
        document: {} as never,
        panel: {
          viewType,
          webview: {
            postMessage: async (message: unknown) => {
              messages[index].push(message);
              return true;
            },
          },
        } as never,
        telemetry: { report: (event) => telemetry.push(event), dispose() {} },
        isActivePanel: () => index !== 1 || active,
        onReady() {},
        onResource() {},
        onNavigate() {},
        onDisplay() {},
        showErrorMessage: async () => undefined,
        profileStore: {
          execute: (operation) => {
            calls.push(operation);
            return requestResult;
          },
        },
      });
    const first = handler(AJS_UNIFIED_VIEWER_TYPE, 0);
    const disposed = handler(AJS_UNIFIED_VIEWER_TYPE, 1);
    const other = handler("ajsbutler.tableViewer", 2);
    first(createViewerAdvancedSearchProfileRequest(10, { kind: "list" }));
    disposed(createViewerAdvancedSearchProfileRequest(20, { kind: "list" }));
    other(createViewerAdvancedSearchProfileRequest(30, { kind: "list" }));
    first({
      type: "advanced_search_profile",
      data: { requestId: 11, operation: { kind: "list", path: "/private" } },
    });
    active = false;
    const result = {
      status: "success" as const,
      record: { version: 1 as const, profiles: [] },
    };
    resolve(result);
    await flushMicrotasks();
    assert.deepStrictEqual(calls, [{ kind: "list" }, { kind: "list" }]);
    assert.deepStrictEqual(messages[0], [
      createViewerAdvancedSearchProfileResultMessage(11, {
        status: "error",
        code: "invalid",
      }),
      createViewerAdvancedSearchProfileResultMessage(10, result),
    ]);
    assert.deepStrictEqual(messages.slice(1), [[], []]);
    assert.deepStrictEqual(telemetry, []);
  });

  test("routes explicit text saves only on the Unified Viewer", async () => {
    const calls: string[] = [];
    for (const viewType of ["ajsbutler.tableViewer", AJS_UNIFIED_VIEWER_TYPE]) {
      const handler = createViewerMessageHandler({
        document: {} as never,
        panel: { viewType } as never,
        telemetry: { report() {}, dispose() {} },
        isActivePanel: () => true,
        onReady() {},
        onResource() {},
        onNavigate() {},
        onDisplay() {},
        onSave: async (content) => {
          calls.push(`legacy:${content}`);
          return true;
        },
        onUnifiedSave: async ({ format, content }) => {
          calls.push(`${format}:${content}`);
          return true;
        },
        showErrorMessage: async () => undefined,
      });
      handler(createViewerSaveRequest("text"));
      handler({ type: "save", data: { format: "csv", content: "one" } });
      handler({ type: "save", data: { format: "svg", content: "two" } });
    }
    await flushMicrotasks();
    assert.deepStrictEqual(calls, ["legacy:text", "csv:one", "svg:two"]);
  });

  test("routes functional requests and reports only search and copy success", async () => {
    const calls: string[] = [];
    const events: unknown[] = [];
    const telemetry: TelemetryPort = {
      report: (event) => events.push(event),
      dispose() {},
    };
    let displayed: string | undefined;
    const handler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry,
      isActivePanel: () => true,
      onReady: () => {
        calls.push("ready");
      },
      onResource: ({ data }) => calls.push(`resource:${data.scrollType}`),
      onNavigate: (_document, event) =>
        calls.push(
          `navigate:${event.data.targetView}:${event.data.absolutePath}`,
        ),
      onDisplay: (result) => {
        displayed = result;
      },
      onSave: async (content) => {
        calls.push(`save:${content}`);
        return true;
      },
      showErrorMessage: async () => undefined,
    });

    handler(createViewerResourceRequest("table"));
    handler(createViewerReadyRequest());
    handler(createViewerSaveRequest("body"));
    handler(createViewerNavigationRequest("flow", "/root/unit"));
    handler(createViewerSearchRequest("table"));
    handler({ type: "csv_export", data: { method: "copy" } });
    handler(createViewerDisplayAcknowledgementRequest("success"));
    await flushMicrotasks();

    assert.deepStrictEqual(calls, [
      "resource:table",
      "ready",
      "navigate:flow:/root/unit",
      "save:body",
    ]);
    assert.deepStrictEqual(events, [
      createSearchExecutedEvent("table"),
      createCsvExportedEvent("copy"),
    ]);
    assert.strictEqual(displayed, "success");
  });

  test("rejects retired, malformed, and over-specified analytics requests", () => {
    const calls: string[] = [];
    const handler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry: { report: () => calls.push("telemetry"), dispose() {} },
      isActivePanel: () => true,
      onReady: () => {
        calls.push("ready");
      },
      onResource: () => calls.push("resource"),
      onNavigate: () => calls.push("navigate"),
      onDisplay: () => calls.push("display"),
      showErrorMessage: async () => undefined,
    });

    const invalidRequests = [
      { type: "operation", data: { operation: "copy.csv" } },
      { type: "performance", data: { operation: "render" } },
      { type: "search", data: { feature: "table", query: "secret" } },
      { type: "csv_export", data: { method: "save" } },
      { type: "display", data: { result: "success" } },
      { type: "ready", data: {} },
      { type: "unknown", data: {} },
    ];

    for (const request of invalidRequests) {
      assert.strictEqual(parseViewerRequest(request), undefined);
      assert.doesNotThrow(() => handler(request));
    }
    assert.deepStrictEqual(calls, []);
  });

  test("reports oversized PNG views without allocating during invalid routing", () => {
    const errors: string[] = [];
    const bytes = new ArrayBuffer(FLOW_PNG_MAX_BYTES + 1);
    let sliceCalls = 0;
    Object.defineProperty(bytes, "slice", {
      value: () => {
        sliceCalls += 1;
        throw new Error("oversized PNG data must not be copied");
      },
    });
    const handler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry: { report() {}, dispose() {} },
      isActivePanel: () => true,
      onReady: () => {},
      onResource: () => {},
      onNavigate: () => {},
      onDisplay: () => {},
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });

    handler({
      type: FLOW_PNG_SAVE,
      data: { bytes: new Uint8Array(bytes) },
    });

    assert.deepStrictEqual(errors, ["The PNG export data is invalid."]);
    assert.strictEqual(sliceCalls, 0);
  });

  test("keeps analytics silent for an inactive panel", () => {
    const events: unknown[] = [];
    const handler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry: { report: (event) => events.push(event), dispose() {} },
      isActivePanel: () => false,
      onReady: () => {},
      onResource: () => {},
      onNavigate: () => {},
      onDisplay: () => {},
      showErrorMessage: async () => undefined,
    });

    handler(createViewerSearchRequest("flow"));
    handler({ type: "csv_export", data: { method: "copy" } });
    handler(createViewerDisplayAcknowledgementRequest("failed"));
    assert.deepStrictEqual(events, []);
  });

  test("keeps viewer requests functional when telemetry reporting throws", () => {
    const calls: string[] = [];
    const handler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry: {
        report: () => {
          throw new Error("telemetry transport failed");
        },
        dispose() {},
      },
      isActivePanel: () => true,
      onReady: () => {
        calls.push("ready");
      },
      onResource: () => calls.push("resource"),
      onNavigate: () => calls.push("navigate"),
      onDisplay: () => calls.push("display"),
      showErrorMessage: async () => undefined,
    });

    assert.doesNotThrow(() => handler(createViewerSearchRequest("table")));
    assert.doesNotThrow(() =>
      handler({ type: "csv_export", data: { method: "copy" } }),
    );
    handler(createViewerReadyRequest());
    assert.deepStrictEqual(calls, ["ready"]);
  });

  test("preserves safe errors for invalid save data and host failures", async () => {
    const errors: string[] = [];
    const handler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry: { report() {}, dispose() {} },
      isActivePanel: () => true,
      onReady: () => {
        throw new Error("secret refresh failure");
      },
      onResource: () => {
        throw new Error("secret resource failure");
      },
      onNavigate: () => {
        throw new Error("secret navigation failure");
      },
      onDisplay: () => {},
      onSave: async () => {
        throw new Error("secret save failure");
      },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });

    handler({ type: "save", data: 1 });
    handler({ type: "flow_png_save", data: { bytes: new ArrayBuffer(1) } });
    handler(createViewerResourceRequest("window"));
    handler(createViewerReadyRequest());
    handler(createViewerSaveRequest("body"));
    handler(createViewerNavigationRequest("table", "/root/unit"));
    await flushMicrotasks();

    assert.deepStrictEqual(errors, [
      "Data is not a string and cannot be saved.",
      "The PNG export data is invalid.",
      "Viewer resources could not be loaded.",
      "The viewer document could not be refreshed.",
      "Viewer navigation could not be completed.",
      "The file could not be saved.",
    ]);
    assert.ok(errors.every((message) => !message.includes("secret")));
  });

  test("guards registered resource, ready, navigation, and display callbacks", async () => {
    const calls: string[] = [];
    const resourceMessages: unknown[] = [];
    let active = true;
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    const panel = {
      title: "routing test",
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose() {} };
        },
        async postMessage(message: unknown) {
          resourceMessages.push(message);
          return true;
        },
      },
      onDidDispose() {
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: { toString: () => "file:///sample.ajs" } } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers: {
        onReady: () => {
          calls.push("ready");
        },
        onNavigate: () => calls.push("navigate"),
        onDisplay: (result) => calls.push(`display:${result}`),
      },
      isActivePanel: () => active,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: async () => undefined,
    });

    receiveMessageHandler?.(createViewerResourceRequest("table"));
    receiveMessageHandler?.(createViewerReadyRequest());
    receiveMessageHandler?.(
      createViewerNavigationRequest("flow", "/root/unit"),
    );
    receiveMessageHandler?.(
      createViewerDisplayAcknowledgementRequest("success"),
    );
    active = false;
    receiveMessageHandler?.(createViewerResourceRequest("window"));
    receiveMessageHandler?.(createViewerReadyRequest());
    receiveMessageHandler?.(
      createViewerNavigationRequest("table", "/root/other"),
    );
    receiveMessageHandler?.(
      createViewerDisplayAcknowledgementRequest("failed"),
    );
    await flushMicrotasks();

    assert.deepStrictEqual(calls, ["ready", "navigate", "display:success"]);
    assert.strictEqual(resourceMessages.length, 1);
  });

  test("discards registered navigation and display callback return values", async () => {
    let navigationThenReads = 0;
    let displayThenReads = 0;
    const errors: string[] = [];
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    const navigationResult = Object.defineProperty({}, "then", {
      get() {
        navigationThenReads += 1;
        throw new Error("navigation result was inspected");
      },
    });
    const displayResult = Object.defineProperty({}, "then", {
      get() {
        displayThenReads += 1;
        throw new Error("display result was inspected");
      },
    });
    const panel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose() {} };
        },
      },
      onDidDispose() {
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: { toString: () => "file:///sample.ajs" } } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers: {
        onReady: () => undefined,
        onNavigate: () => navigationResult,
        onDisplay: () => displayResult,
      },
      isActivePanel: () => true,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });

    receiveMessageHandler?.(
      createViewerNavigationRequest("flow", "/root/unit"),
    );
    receiveMessageHandler?.(
      createViewerDisplayAcknowledgementRequest("success"),
    );
    await flushMicrotasks();

    assert.strictEqual(navigationThenReads, 0);
    assert.strictEqual(displayThenReads, 0);
    assert.deepStrictEqual(errors, []);
  });

  test("checks registered save activity when the deferred callback runs", async () => {
    const saved: string[] = [];
    const errors: string[] = [];
    const sourceUri = { toString: () => "file:///sample.ajs" };
    let receivedSourceUri: unknown;
    let active = true;
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    const panel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose() {} };
        },
      },
      onDidDispose() {
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: sourceUri } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers: {
        onReady: () => undefined,
        onNavigate: () => undefined,
        onSave: async (content, receivedUri) => {
          saved.push(content);
          receivedSourceUri = receivedUri;
          return true;
        },
      },
      isActivePanel: () => active,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });

    receiveMessageHandler?.(createViewerSaveRequest("inactive-at-execution"));
    active = false;
    await flushMicrotasks();
    receiveMessageHandler?.(createViewerSaveRequest("active-at-execution"));
    active = true;
    await flushMicrotasks();
    active = false;
    receiveMessageHandler?.({ type: "save", data: 1 });

    assert.deepStrictEqual(saved, ["active-at-execution"]);
    assert.strictEqual(receivedSourceUri, sourceUri);
    assert.deepStrictEqual(errors, [
      "Data is not a string and cannot be saved.",
    ]);
  });

  test("denies PNG saves for disposed Flow and Table panels", async () => {
    const calls: string[] = [];
    const errors: string[] = [];
    const flowUri = { toString: () => "file:///flow.ajs" };
    let active = true;
    let receiveFlowMessage: ((value: unknown) => void) | undefined;
    let disposeFlowPanel: (() => void) | undefined;
    const flowPanel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveFlowMessage = handler;
          return { dispose() {} };
        },
      },
      onDidDispose(handler: () => void) {
        disposeFlowPanel = () => {
          active = false;
          handler();
        };
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: flowUri } as never,
      panel: flowPanel as never,
      viewType: "ajsbutler.flowViewer",
      handlers: {
        onReady: () => undefined,
        onNavigate: () => undefined,
        onSavePng: async () => {
          calls.push("flow-save");
          return true;
        },
      },
      isActivePanel: () => active,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });

    disposeFlowPanel?.();
    receiveFlowMessage?.(createViewerFlowPngSaveRequest(createPngHeader()));

    const registerUnsupportedPanel = (viewType: string): void => {
      let receiveMessage: ((value: unknown) => void) | undefined;
      registerViewerPanel({
        document: {
          uri: { toString: () => `file:///${viewType}.ajs` },
        } as never,
        panel: {
          webview: {
            onDidReceiveMessage(handler: (value: unknown) => void) {
              receiveMessage = handler;
              return { dispose() {} };
            },
          },
          onDidDispose() {
            return { dispose() {} };
          },
        } as never,
        viewType,
        handlers: {
          onReady: () => undefined,
          onNavigate: () => undefined,
        },
        isActivePanel: () => true,
        telemetry: { report() {}, dispose() {} },
        store: { removeByUri() {} },
        showErrorMessage: async (message) => {
          errors.push(message);
          return undefined;
        },
      });
      receiveMessage?.(createViewerFlowPngSaveRequest(createPngHeader()));
    };
    registerUnsupportedPanel("ajsbutler.tableViewer");
    await flushMicrotasks();

    assert.deepStrictEqual(calls, []);
    assert.deepStrictEqual(errors, [
      "Saving is not available for this viewer.",
    ]);
  });

  test("looks up optional registered handlers at invocation time", async () => {
    const calls: string[] = [];
    const errors: string[] = [];
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    const handlers: ViewerPanelHandlers = {
      onReady: () => undefined,
      onNavigate: () => undefined,
      onSave: async () => {
        calls.push("initial-save");
        return true;
      },
      onSavePng: async () => {
        calls.push("initial-png-save");
        return true;
      },
    };
    const panel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose() {} };
        },
      },
      onDidDispose() {
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: { toString: () => "file:///sample.ajs" } } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers,
      isActivePanel: () => true,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });

    handlers.onDisplay = function (
      this: ViewerPanelHandlers,
      result,
      receivedPanel,
    ) {
      assert.strictEqual(this, handlers);
      calls.push(`display:${result}:${receivedPanel === (panel as never)}`);
    };
    handlers.onSave = async function (this: ViewerPanelHandlers, content) {
      assert.strictEqual(this, handlers);
      calls.push(`replacement-save:${content}`);
      return true;
    };
    handlers.onSavePng = async function (this: ViewerPanelHandlers, bytes) {
      assert.strictEqual(this, handlers);
      calls.push(`replacement-png-save:${bytes.byteLength}`);
      return true;
    };
    receiveMessageHandler?.(
      createViewerDisplayAcknowledgementRequest("success"),
    );
    receiveMessageHandler?.(createViewerSaveRequest("replacement"));
    const replacementPngBytes = createPngHeader();
    receiveMessageHandler?.(
      createViewerFlowPngSaveRequest(replacementPngBytes),
    );
    await flushMicrotasks();
    handlers.onSave = undefined;
    handlers.onSavePng = undefined;
    receiveMessageHandler?.(createViewerSaveRequest("removed"));
    receiveMessageHandler?.(createViewerFlowPngSaveRequest(createPngHeader()));
    await flushMicrotasks();

    assert.deepStrictEqual(calls, [
      "display:success:true",
      "replacement-save:replacement",
      `replacement-png-save:${replacementPngBytes.byteLength}`,
    ]);
    assert.deepStrictEqual(errors, []);
  });

  test("keeps unsupported saves and direct handler behavior unchanged", async () => {
    const registeredSaves: string[] = [];
    const directSaves: string[] = [];
    const errors: string[] = [];
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    const handlers: ViewerPanelHandlers = {
      onReady: () => undefined,
      onNavigate: () => undefined,
    };
    const panel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose() {} };
        },
      },
      onDidDispose() {
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: { toString: () => "file:///sample.ajs" } } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers,
      isActivePanel: () => false,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });
    handlers.onSave = async (content) => {
      registeredSaves.push(content);
      return true;
    };
    receiveMessageHandler?.({ type: "save", data: 1 });
    receiveMessageHandler?.(createViewerSaveRequest("registered-late"));

    const directHandler = createViewerMessageHandler({
      document: {} as never,
      panel: {} as never,
      telemetry: { report() {}, dispose() {} },
      isActivePanel: () => false,
      onReady: () => undefined,
      onResource: () => undefined,
      onNavigate: () => undefined,
      onDisplay: () => undefined,
      onSave: async (content) => {
        directSaves.push(content);
        return true;
      },
      showErrorMessage: async (message) => {
        errors.push(message);
        return undefined;
      },
    });
    directHandler(createViewerSaveRequest("direct"));
    await flushMicrotasks();

    assert.deepStrictEqual(registeredSaves, []);
    assert.deepStrictEqual(directSaves, ["direct"]);
    assert.deepStrictEqual(errors, [
      "Data is not a string and cannot be saved.",
      "Saving is not available for this viewer.",
    ]);
  });

  test("contains host and notification failures at the registered boundary", async () => {
    const errors: string[] = [];
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    const panel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose() {} };
        },
      },
      onDidDispose() {
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: { toString: () => "file:///sample.ajs" } } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers: {
        onReady: async () => {
          throw new Error("secret ready failure");
        },
        onNavigate: () => {
          throw new Error("secret navigation failure");
        },
        onSave: async () => {
          throw new Error("secret save failure");
        },
      },
      isActivePanel: () => true,
      telemetry: { report() {}, dispose() {} },
      store: { removeByUri() {} },
      showErrorMessage: (message) => {
        errors.push(message);
        return Promise.reject(new Error("secret notification failure"));
      },
    });

    receiveMessageHandler?.(createViewerReadyRequest());
    receiveMessageHandler?.(
      createViewerNavigationRequest("flow", "/root/unit"),
    );
    receiveMessageHandler?.(createViewerSaveRequest("body"));
    await flushMicrotasks();

    assert.deepStrictEqual(errors.sort(), [
      "The file could not be saved.",
      "The viewer document could not be refreshed.",
      "Viewer navigation could not be completed.",
    ]);
  });

  test("keeps the other registered panel active after a send failure", async () => {
    const uri = vscode.Uri.parse("file:///routing-multiple.ajs");
    const store = new WebviewStore(AJS_UNIFIED_VIEWER_TYPE);
    const received: unknown[] = [];
    const errors: string[] = [];
    const createPanel = (send: (value: unknown) => Promise<boolean>) => {
      let receive: (value: unknown) => void = () => undefined;
      const disposeListeners: (() => void)[] = [];
      const panel = {
        webview: {
          postMessage: send,
          onDidReceiveMessage: (handler: (value: unknown) => void) => {
            receive = handler;
            return { dispose() {} };
          },
        },
        onDidDispose: (handler: () => void) => {
          disposeListeners.push(handler);
          return { dispose() {} };
        },
        dispose: () => disposeListeners.forEach((handler) => handler()),
      } as unknown as vscode.WebviewPanel;
      return { panel, receive: (value: unknown) => receive(value) };
    };
    const failing = createPanel(async () => {
      throw new Error("transport failed");
    });
    const survivor = createPanel(async (message) => {
      received.push(message);
      return true;
    });
    store.add(uri, failing.panel);
    store.add(uri, survivor.panel, true);
    for (const fixture of [failing, survivor]) {
      registerViewerPanel({
        document: { uri } as vscode.TextDocument,
        panel: fixture.panel,
        viewType: AJS_UNIFIED_VIEWER_TYPE,
        handlers: {
          onReady: async (_document, panel) => {
            await panel.webview.postMessage({
              type: "changeDocument",
              data: null,
            });
          },
          onNavigate() {},
        },
        isActivePanel: () => store.hasPanel(uri, fixture.panel),
        telemetry: { report() {}, dispose() {} },
        store,
        showErrorMessage: async (message) => {
          errors.push(message);
          return undefined;
        },
      });
    }
    try {
      failing.receive(createViewerReadyRequest());
      await flushMicrotasks();
      assert.deepStrictEqual(errors, [
        "The viewer document could not be refreshed.",
      ]);
      assert.strictEqual(store.hasPanel(uri, survivor.panel), true);
      survivor.receive(createViewerReadyRequest());
      await flushMicrotasks();
      assert.deepStrictEqual(received, [
        { type: "changeDocument", data: null },
      ]);
      failing.panel.dispose();
      assert.strictEqual(store.hasPanel(uri, survivor.panel), true);
      survivor.receive(createViewerReadyRequest());
      await flushMicrotasks();
      assert.strictEqual(received.length, 2);
    } finally {
      store.dispose();
    }
  });

  test("registers active-panel guards and cleans up on disposal", () => {
    const calls: string[] = [];
    const events: unknown[] = [];
    let active = true;
    let receiveMessageHandler: ((value: unknown) => void) | undefined;
    let onDidDispose: (() => void) | undefined;
    const panel = {
      webview: {
        onDidReceiveMessage(handler: (value: unknown) => void) {
          receiveMessageHandler = handler;
          return { dispose: () => calls.push("receiver-disposed") };
        },
      },
      onDidDispose(callback: () => void) {
        onDidDispose = callback;
        return { dispose() {} };
      },
    };

    registerViewerPanel({
      document: { uri: { toString: () => "file:///sample.ajs" } } as never,
      panel: panel as never,
      viewType: "ajsbutler.flowViewer",
      handlers: {
        onReady: () => {
          calls.push("ready");
        },
        onNavigate: () => {},
        onDisposed: () => calls.push("disposed"),
      },
      isActivePanel: () => active,
      telemetry: {
        report: (event) => events.push(event),
        dispose() {},
      },
      store: { removeByUri: () => calls.push("removed") },
      showErrorMessage: async () => undefined,
    });

    receiveMessageHandler?.(createViewerReadyRequest());
    receiveMessageHandler?.(createViewerSearchRequest("flow"));
    active = false;
    receiveMessageHandler?.(createViewerReadyRequest());
    receiveMessageHandler?.(createViewerSearchRequest("flow"));
    onDidDispose?.();

    assert.deepStrictEqual(calls, [
      "ready",
      "disposed",
      "removed",
      "receiver-disposed",
    ]);
    assert.deepStrictEqual(events, [createSearchExecutedEvent("flow")]);
  });
});
