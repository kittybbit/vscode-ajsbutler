import * as vscode from "vscode";
import { LANGUAGE_ID } from "../constant";
import { AJS_UNIFIED_VIEWER_TYPE } from "./constant";
import { postResourceMessage } from "./messageHandlers";
import { mountViewerPanel } from "./mountViewerPanel";

type WebviewMediatorStore = {
  readonly allPanels: ReadonlySet<vscode.WebviewPanel>;
  dispose(): void;
  panelByUri(uri: vscode.Uri): vscode.WebviewPanel | undefined;
  panelsByUri?(uri: vscode.Uri): ReadonlySet<vscode.WebviewPanel>;
  removePanel?(uri: vscode.Uri, panel: vscode.WebviewPanel): void;
  removeByUri(uri: vscode.Uri): void;
};

type DocumentChangeHandler = (
  document: vscode.TextDocument,
  panel: vscode.WebviewPanel,
) => void;

type WebviewMediatorDeps = {
  onDidChangeTextDocument: typeof vscode.workspace.onDidChangeTextDocument;
  onDidCloseTextDocument: typeof vscode.workspace.onDidCloseTextDocument;
  onDidRenameFiles: typeof vscode.workspace.onDidRenameFiles;
  onDidChangeActiveColorTheme: typeof vscode.window.onDidChangeActiveColorTheme;
  mountPanel: typeof mountViewerPanel;
};

type WebviewMediatorOptions = {
  context: vscode.ExtensionContext;
  viewType: string;
  store: WebviewMediatorStore;
  change: DocumentChangeHandler;
  deps?: WebviewMediatorDeps;
};

const defaultDeps: WebviewMediatorDeps = {
  onDidChangeTextDocument: vscode.workspace.onDidChangeTextDocument,
  onDidCloseTextDocument: vscode.workspace.onDidCloseTextDocument,
  onDidRenameFiles: vscode.workspace.onDidRenameFiles,
  onDidChangeActiveColorTheme: vscode.window.onDidChangeActiveColorTheme,
  mountPanel: mountViewerPanel,
};

export class WebviewMediator implements vscode.Disposable {
  #viewType: string;
  #context: vscode.ExtensionContext;
  #store: WebviewMediatorStore;
  #change: DocumentChangeHandler;
  #deps: WebviewMediatorDeps;
  #subscriptions: vscode.Disposable;
  #disposed = false;

  constructor({
    context,
    viewType,
    store,
    change,
    deps = defaultDeps,
  }: WebviewMediatorOptions) {
    console.log(`invoke WebviewMediator.constructor. (${viewType})`);

    this.#viewType = viewType;
    this.#context = context;
    this.#store = store;
    this.#change = change;
    this.#deps = deps;

    this.#subscriptions = vscode.Disposable.from(
      this.#deps.onDidChangeTextDocument((event) =>
        this.onDidChangeTextDocument(event),
      ),
      this.#deps.onDidCloseTextDocument((document) =>
        this.onDidCloseTextDocument(document),
      ),
      this.#deps.onDidRenameFiles((event) => this.onDidRenameFiles(event)),
      this.#deps.onDidChangeActiveColorTheme((event) =>
        this.onDidChangeActiveColorTheme(event),
      ),
    );
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    console.log(`invoke WebviewMediator.dispose. (${this.#viewType})`);
    try {
      this.#subscriptions.dispose();
    } catch {
      // Continue releasing panels when a host subscription fails to dispose.
    }
    try {
      this.#store.dispose();
    } catch {
      // Deactivation must remain non-throwing when panel cleanup fails.
    }
  }

  private onDidChangeTextDocument(event: vscode.TextDocumentChangeEvent): void {
    if (this.#disposed || event.document.languageId !== LANGUAGE_ID) {
      return;
    }
    console.log(
      "invoke WebviewMediator.onDidChangeTextDocument.",
      `(${this.#viewType}, ${event.document.uri.toString()})`,
    );
    this.panelsForUri(event.document.uri).forEach((panel) => {
      try {
        this.#change(event.document, panel);
      } catch {
        // Continue delivery to the other panels.
      }
    });
  }

  private onDidCloseTextDocument(document: vscode.TextDocument): void {
    if (this.#disposed || document.languageId !== LANGUAGE_ID) {
      return;
    }
    console.log(
      "invoke WebviewMediator.onDidCloseTextDocument.",
      `(${this.#viewType}), ${document.uri.toString()})`,
    );
    this.panelsForUri(document.uri).forEach((panel) =>
      this.removeAndDisposePanel(document.uri, panel),
    );
  }

  private onDidRenameFiles(event: vscode.FileRenameEvent): void {
    if (this.#disposed) {
      return;
    }
    console.log(`invoke WebviewMediator.onDidRenameFiles. (${this.#viewType})`);
    event.files.forEach((file) => {
      console.log(
        `File renamed from ${file.oldUri.toString()}`,
        `to ${file.newUri.toString()}`,
      );
      this.panelsForUri(file.oldUri).forEach((panel) =>
        this.removeAndDisposePanel(file.oldUri, panel),
      );
    });
  }

  private onDidChangeActiveColorTheme(event: vscode.ColorTheme): void {
    if (this.#disposed) {
      return;
    }
    console.log("invoke WebviewMediator.onDidChangeActiveColorTheme.", event);
    this.#store.allPanels.forEach((panel) => {
      try {
        this.refreshPanelTheme(panel);
      } catch {
        // Continue remounting the remaining viewers after a stale panel fails.
      }
    });
  }

  private refreshPanelTheme(panel: vscode.WebviewPanel): void {
    if (this.#viewType === AJS_UNIFIED_VIEWER_TYPE) {
      postResourceMessage({ scrollType: "table" }, panel);
      return;
    }
    this.#deps.mountPanel(this.#context, panel, this.#viewType);
  }

  private panelsForUri(uri: vscode.Uri): ReadonlySet<vscode.WebviewPanel> {
    try {
      if (this.#store.panelsByUri) return this.#store.panelsByUri(uri);
      const panel = this.#store.panelByUri(uri);
      return new Set(panel ? [panel] : []);
    } catch {
      return new Set();
    }
  }

  private removeAndDisposePanel(
    uri: vscode.Uri,
    panel: vscode.WebviewPanel,
  ): void {
    try {
      if (this.#store.removePanel) this.#store.removePanel(uri, panel);
      else this.#store.removeByUri(uri);
    } catch {
      // The panel is still disposed even if store cleanup races with it.
    }
    try {
      panel.dispose();
    } catch {
      // A host disposal failure must not escape the document event handler.
    }
  }
}
