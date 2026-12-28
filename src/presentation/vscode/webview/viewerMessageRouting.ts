import {
  readAdvancedSearchProfileRequestId,
  type AdvancedSearchProfileResult,
} from "../../../application/viewer-search/advancedSearchProfiles";
import type { AdvancedSearchProfileStore } from "./advancedSearchProfileStore";
import { createViewerAdvancedSearchProfileResultMessage } from "../../webview/viewerHostMessages";
import * as vscode from "vscode";
import {
  createCsvExportedEvent,
  createSearchExecutedEvent,
} from "../../../application/telemetry/telemetryEvent";
import type { TelemetryPort } from "../../../application/telemetry/TelemetryPort";
import { AJS_UNIFIED_VIEWER_TYPE } from "./constant";
import { postResourceMessage } from "./messageHandlers";
import {
  isInvalidViewerSaveRequest,
  isInvalidViewerFlowPngSaveRequest,
  FLOW_PNG_SAVE,
  ADVANCED_SEARCH_PROFILE,
  type ViewerAdvancedSearchProfileRequest,
  NAVIGATE,
  parseViewerRequest,
  READY,
  RESOURCE,
  SAVE,
  SEARCH,
  CSV_EXPORT,
  DISPLAY,
  type UnifiedViewerSaveData,
  type ViewerDisplayResult,
  type ViewerFlowPngSaveRequest,
  type ViewerNavigationRequest,
  type ViewerRequest,
  type ViewerResourceRequest,
  type ViewerSaveRequest,
} from "../../webview/viewerRequestMessages";

export type ViewerPanelHandlers = {
  onReady: (
    document: vscode.TextDocument,
    panel: vscode.WebviewPanel,
  ) => void | Promise<void>;
  onNavigate: (
    document: vscode.TextDocument,
    event: ViewerNavigationRequest,
  ) => void;
  onDisplay?: (result: ViewerDisplayResult, panel: vscode.WebviewPanel) => void;
  onDisposed?: (panel: vscode.WebviewPanel) => void;
  onSave?: (content: string, sourceUri: vscode.Uri) => Promise<boolean>;
  onUnifiedSave?: (
    data: UnifiedViewerSaveData,
    sourceUri: vscode.Uri,
  ) => Promise<boolean>;
  onSavePng?: (bytes: ArrayBuffer, sourceUri: vscode.Uri) => Promise<boolean>;
};

export type ViewerPanelRegistrationRequest = {
  document: vscode.TextDocument;
  panel: vscode.WebviewPanel;
  viewType: string;
  handlers: ViewerPanelHandlers;
  isActivePanel: () => boolean;
};

export type ViewerPanelRegistration = (
  request: ViewerPanelRegistrationRequest,
) => void;

type ViewerMessageRoutingDeps = {
  document: vscode.TextDocument;
  panel: vscode.WebviewPanel;
  telemetry: TelemetryPort;
  isActivePanel: () => boolean;
  onReady: (
    document: vscode.TextDocument,
    panel: vscode.WebviewPanel,
  ) => void | Promise<void>;
  onResource: (
    event: ViewerResourceRequest,
    panel: vscode.WebviewPanel,
  ) => void;
  onNavigate: (
    document: vscode.TextDocument,
    event: ViewerNavigationRequest,
  ) => void;
  onDisplay: (result: ViewerDisplayResult) => void;
  onSave?: (content: string, sourceUri: vscode.Uri) => Promise<boolean>;
  onUnifiedSave?: ViewerPanelHandlers["onUnifiedSave"];
  onSavePng?: (bytes: ArrayBuffer, sourceUri: vscode.Uri) => Promise<boolean>;
  showErrorMessage: (message: string) => Thenable<string | undefined>;
  profileStore?: Pick<AdvancedSearchProfileStore, "execute">;
};

const SAVE_DATA_ERROR_MESSAGE = "Data is not a string and cannot be saved.";
const SAVE_HANDLER_UNAVAILABLE_ERROR_MESSAGE =
  "Saving is not available for this viewer.";
const SAVE_OPERATION_ERROR_MESSAGE = "The file could not be saved.";
const RESOURCE_OPERATION_ERROR_MESSAGE =
  "Viewer resources could not be loaded.";
const READY_OPERATION_ERROR_MESSAGE =
  "The viewer document could not be refreshed.";
const NAVIGATION_OPERATION_ERROR_MESSAGE =
  "Viewer navigation could not be completed.";

const showErrorMessageSafely = (
  showErrorMessage: ViewerMessageRoutingDeps["showErrorMessage"],
  message: string,
): void => {
  try {
    void Promise.resolve(showErrorMessage(message)).catch(() => undefined);
  } catch {
    // A notification failure must not replace the host-safe outcome.
  }
};

const runViewerHostOperationSafely = (
  operation: () => void | Promise<void>,
  onFailure?: () => void,
): void => {
  try {
    void Promise.resolve(operation()).catch(() => onFailure?.());
  } catch {
    onFailure?.();
  }
};

type ViewerMessageRouteMap = {
  [Request in ViewerRequest as Request["type"]]: (event: Request) => void;
};

const reportTelemetrySafely = (
  isActivePanel: () => boolean,
  telemetry: TelemetryPort,
  event: Parameters<TelemetryPort["report"]>[0],
): void => {
  if (!isActivePanel()) return;
  try {
    telemetry.report(event);
  } catch {
    // Telemetry must not block webview message handling.
  }
};

const bindViewerSave = <TData>(
  save: ((data: TData, sourceUri: vscode.Uri) => Promise<boolean>) | undefined,
  data: TData,
  sourceUri: vscode.Uri,
): (() => Promise<boolean>) | undefined =>
  save?.bind(undefined, data, sourceUri);

type ViewerSaveHandlers = Pick<
  ViewerMessageRoutingDeps,
  "onSave" | "onUnifiedSave"
>;

const selectViewerSaveHandlers = ({
  panel,
  onSave,
  onUnifiedSave,
}: ViewerSaveHandlers &
  Pick<ViewerMessageRoutingDeps, "panel">): ViewerSaveHandlers =>
  panel.viewType === AJS_UNIFIED_VIEWER_TYPE
    ? { onSave: undefined, onUnifiedSave }
    : { onSave, onUnifiedSave: undefined };

const resolveViewerSave = (
  data: ViewerSaveRequest["data"],
  sourceUri: vscode.Uri,
  { onSave, onUnifiedSave }: ViewerSaveHandlers,
): (() => Promise<boolean>) | undefined =>
  typeof data === "string"
    ? bindViewerSave(onSave, data, sourceUri)
    : bindViewerSave(onUnifiedSave, data, sourceUri);

const handleSaveMessage = (
  event: ViewerSaveRequest,
  {
    document,
    showErrorMessage,
    ...handlers
  }: Pick<
    ViewerMessageRoutingDeps,
    "document" | "onSave" | "onUnifiedSave" | "showErrorMessage"
  >,
): void => {
  const runSave = resolveViewerSave(event.data, document.uri, handlers);
  if (!runSave) {
    showErrorMessageSafely(
      showErrorMessage,
      SAVE_HANDLER_UNAVAILABLE_ERROR_MESSAGE,
    );
    return;
  }
  void Promise.resolve()
    .then(runSave)
    .catch(() => {
      showErrorMessageSafely(showErrorMessage, SAVE_OPERATION_ERROR_MESSAGE);
    });
};

const handleFlowPngSaveMessage = (
  event: ViewerFlowPngSaveRequest,
  {
    onSavePng,
    sourceUri,
    showErrorMessage,
  }: Pick<ViewerMessageRoutingDeps, "onSavePng" | "showErrorMessage"> & {
    sourceUri: vscode.Uri;
  },
): void => {
  if (!onSavePng) {
    showErrorMessageSafely(
      showErrorMessage,
      SAVE_HANDLER_UNAVAILABLE_ERROR_MESSAGE,
    );
    return;
  }
  void Promise.resolve()
    .then(() => onSavePng(event.data.bytes, sourceUri))
    .catch(() => {
      showErrorMessageSafely(
        showErrorMessage,
        "The PNG file could not be saved.",
      );
    });
};

type ProfileRouting = Pick<
  ViewerMessageRoutingDeps,
  "panel" | "isActivePanel" | "profileStore"
>;

const liveUnifiedPanel = ({ panel, isActivePanel }: ProfileRouting): boolean =>
  panel.viewType === AJS_UNIFIED_VIEWER_TYPE && isActivePanel();

const replyProfileResult = (
  deps: ProfileRouting,
  requestId: number,
  result: AdvancedSearchProfileResult,
): void => {
  if (!liveUnifiedPanel(deps)) return;
  runViewerHostOperationSafely(async () => {
    await deps.panel.webview.postMessage(
      createViewerAdvancedSearchProfileResultMessage(requestId, result),
    );
  });
};

const handleProfileRequest = (
  { data }: ViewerAdvancedSearchProfileRequest,
  deps: ProfileRouting,
): void => {
  if (!liveUnifiedPanel(deps)) return;
  const report = (result: AdvancedSearchProfileResult) =>
    replyProfileResult(deps, data.requestId, result);
  const failure = () => report({ status: "error", code: "unavailable" });
  const store = deps.profileStore;
  if (!store) {
    failure();
    return;
  }
  runViewerHostOperationSafely(async () => {
    report(await store.execute(data.operation));
  }, failure);
};

const createViewerMessageRoutes = ({
  document,
  panel,
  telemetry,
  isActivePanel,
  onReady,
  onResource,
  onNavigate,
  onDisplay,
  onSave,
  onUnifiedSave,
  onSavePng,
  showErrorMessage,
  profileStore,
}: ViewerMessageRoutingDeps): ViewerMessageRouteMap => ({
  [RESOURCE]: (event) => {
    runViewerHostOperationSafely(
      () => onResource(event, panel),
      () =>
        showErrorMessageSafely(
          showErrorMessage,
          RESOURCE_OPERATION_ERROR_MESSAGE,
        ),
    );
  },
  [READY]: () => {
    runViewerHostOperationSafely(
      () => onReady(document, panel),
      () =>
        showErrorMessageSafely(showErrorMessage, READY_OPERATION_ERROR_MESSAGE),
    );
  },
  [SAVE]: (event) =>
    handleSaveMessage(event, {
      document,
      onSave,
      onUnifiedSave,
      showErrorMessage,
    }),
  [FLOW_PNG_SAVE]: (event) =>
    handleFlowPngSaveMessage(event, {
      onSavePng,
      showErrorMessage,
      sourceUri: document.uri,
    }),
  [SEARCH]: (event) =>
    reportTelemetrySafely(
      isActivePanel,
      telemetry,
      createSearchExecutedEvent(event.data.feature),
    ),
  [CSV_EXPORT]: () =>
    reportTelemetrySafely(
      isActivePanel,
      telemetry,
      createCsvExportedEvent("copy"),
    ),
  [DISPLAY]: (event) => onDisplay(event.data),
  [ADVANCED_SEARCH_PROFILE]: (event) =>
    handleProfileRequest(event, { panel, isActivePanel, profileStore }),
  [NAVIGATE]: (event) => {
    if (panel.viewType === AJS_UNIFIED_VIEWER_TYPE) return;
    runViewerHostOperationSafely(
      () => onNavigate(document, event),
      () =>
        showErrorMessageSafely(
          showErrorMessage,
          NAVIGATION_OPERATION_ERROR_MESSAGE,
        ),
    );
  },
});

const dispatchViewerRequest = (
  routes: ViewerMessageRouteMap,
  event: ViewerRequest,
): void => {
  routes[event.type](event as never);
};

const invalidViewerRequestErrors: readonly [
  (value: unknown) => boolean,
  string,
][] = [
  [isInvalidViewerSaveRequest, SAVE_DATA_ERROR_MESSAGE],
  [isInvalidViewerFlowPngSaveRequest, "The PNG export data is invalid."],
];

const getInvalidViewerRequestError = (value: unknown): string | undefined =>
  invalidViewerRequestErrors.find(([isInvalid]) => isInvalid(value))?.[1];

const showInvalidViewerRequestError = (
  value: unknown,
  showErrorMessage: ViewerMessageRoutingDeps["showErrorMessage"],
): void => {
  const message = getInvalidViewerRequestError(value);
  if (message) showErrorMessageSafely(showErrorMessage, message);
};

const invalidProfileRequestId = (value: unknown): number | undefined => {
  const envelope = value as
    | { type?: unknown; data?: unknown }
    | undefined
    | null;
  return envelope?.type === ADVANCED_SEARCH_PROFILE
    ? readAdvancedSearchProfileRequestId(envelope.data)
    : undefined;
};

const handleInvalidRequest = (
  value: unknown,
  deps: ViewerMessageRoutingDeps,
): void => {
  const id = invalidProfileRequestId(value);
  if (id !== undefined)
    replyProfileResult(deps, id, { status: "error", code: "invalid" });
  else showInvalidViewerRequestError(value, deps.showErrorMessage);
};

export const createViewerMessageHandler = (
  deps: ViewerMessageRoutingDeps,
): ((value: unknown) => void) => {
  const routes = createViewerMessageRoutes({
    ...deps,
    ...selectViewerSaveHandlers(deps),
  });
  return (value: unknown): void => {
    const event = parseViewerRequest(value);
    if (!event) {
      handleInvalidRequest(value, deps);
      return;
    }
    dispatchViewerRequest(routes, event);
  };
};

type ViewerPanelDisposeDeps = {
  uri: vscode.Uri;
  panel: vscode.WebviewPanel;
  viewType: string;
  store: {
    removeByUri(uri: vscode.Uri): void;
    removePanel?(uri: vscode.Uri, panel: vscode.WebviewPanel): void;
  };
  receiveMessageDispose: Pick<vscode.Disposable, "dispose">;
  onDisposed: (panel: vscode.WebviewPanel) => void;
};

type ViewerPanelRegistrationDeps = ViewerPanelRegistrationRequest & {
  telemetry: TelemetryPort;
  store: ViewerPanelDisposeDeps["store"];
  profileStore?: ViewerMessageRoutingDeps["profileStore"];
  showErrorMessage: (message: string) => Thenable<string | undefined>;
};

const invokeActivePanelSaveHandler = <TArgs extends unknown[]>(
  isActivePanel: () => boolean,
  handler: (...args: TArgs) => Promise<boolean>,
  args: TArgs,
): Promise<boolean> => {
  if (!isActivePanel()) return Promise.resolve(false);
  return handler(...args);
};

const createActivePanelSaveHandler = <TArgs extends unknown[]>(
  isActivePanel: () => boolean,
  handler: ((...args: TArgs) => Promise<boolean>) | undefined,
  invoke: (...args: TArgs) => Promise<boolean>,
): ((...args: TArgs) => Promise<boolean>) | undefined =>
  handler
    ? (...args: TArgs) =>
        invokeActivePanelSaveHandler(isActivePanel, invoke, args)
    : undefined;

const invokeRegisteredSvgSave = (
  handlers: ViewerPanelHandlers,
  content: string,
  sourceUri: vscode.Uri,
): Promise<boolean> =>
  handlers.onSave
    ? handlers.onSave(content, sourceUri)
    : Promise.resolve(false);

const invokeRegisteredPngSave = (
  handlers: ViewerPanelHandlers,
  bytes: ArrayBuffer,
  sourceUri: vscode.Uri,
): Promise<boolean> =>
  handlers.onSavePng
    ? handlers.onSavePng(bytes, sourceUri)
    : Promise.resolve(false);

export const registerViewerPanel = ({
  document,
  panel,
  viewType,
  handlers,
  isActivePanel,
  telemetry,
  store,
  profileStore,
  showErrorMessage,
}: ViewerPanelRegistrationDeps): void => {
  const runActivePanelOperation = <TResult>(
    operation: () => TResult,
  ): TResult | undefined => {
    if (!isActivePanel()) return undefined;
    return operation();
  };
  const onDidReceiveMessage = createViewerMessageHandler({
    document,
    panel,
    telemetry,
    profileStore,
    isActivePanel,
    onReady: (receivedDocument, receivedPanel) =>
      runActivePanelOperation(() =>
        handlers.onReady(receivedDocument, receivedPanel),
      ),
    onResource: (event, receivedPanel) =>
      runActivePanelOperation(() => {
        console.log("invoke ViewerFactory.onDidReceiveMessage.", event);
        postResourceMessage(event.data, receivedPanel);
      }),
    onNavigate: (receivedDocument, event) =>
      runActivePanelOperation(() => {
        handlers.onNavigate(receivedDocument, event);
      }),
    onDisplay: (result) =>
      runActivePanelOperation(() => {
        handlers.onDisplay?.(result, panel);
      }),
    onSave: createActivePanelSaveHandler(
      isActivePanel,
      handlers.onSave,
      (content, sourceUri) =>
        invokeRegisteredSvgSave(handlers, content, sourceUri),
    ),
    onUnifiedSave: createActivePanelSaveHandler(
      isActivePanel,
      handlers.onUnifiedSave,
      (data, sourceUri) =>
        handlers.onUnifiedSave?.(data, sourceUri) ?? Promise.resolve(false),
    ),
    onSavePng: createActivePanelSaveHandler(
      isActivePanel,
      handlers.onSavePng,
      (bytes, sourceUri) => invokeRegisteredPngSave(handlers, bytes, sourceUri),
    ),
    showErrorMessage,
  });
  const receiveMessageDispose =
    panel.webview.onDidReceiveMessage(onDidReceiveMessage);

  registerViewerPanelDispose({
    uri: document.uri,
    panel,
    viewType,
    store,
    receiveMessageDispose,
    onDisposed: (disposedPanel) => handlers.onDisposed?.(disposedPanel),
  });
};

export const registerViewerPanelDispose = ({
  uri,
  panel,
  viewType,
  store,
  receiveMessageDispose,
  onDisposed,
}: ViewerPanelDisposeDeps): void => {
  panel.onDidDispose(() => {
    console.log(`invoke panel.onDidDispose. (${viewType}, ${uri.toString()})`);
    try {
      onDisposed(panel);
    } catch {
      // Pending lifecycle reporting cannot interfere with panel disposal.
    }
    try {
      removeRegisteredPanel(store, uri, panel);
    } finally {
      receiveMessageDispose.dispose();
    }
  });
};

const removeRegisteredPanel = (
  store: ViewerPanelDisposeDeps["store"],
  uri: vscode.Uri,
  panel: vscode.WebviewPanel,
): void => {
  if (store.removePanel) store.removePanel(uri, panel);
  else store.removeByUri(uri);
};
