import * as vscode from "vscode";
import type {
  ViewerPanelHandlers,
  ViewerPanelRegistration,
} from "./viewerMessageRouting";

type ViewerFactoryStore = {
  add(uri: vscode.Uri, panel: vscode.WebviewPanel, independent?: boolean): void;
  hasPanel?(uri: vscode.Uri, panel: vscode.WebviewPanel): boolean;
  removePanel?(uri: vscode.Uri, panel: vscode.WebviewPanel): void;
  panelByUri(uri: vscode.Uri): vscode.WebviewPanel | undefined;
  removeByUri(uri: vscode.Uri): void;
};

type ViewerFactoryDeps = {
  createWebviewPanel: typeof vscode.window.createWebviewPanel;
  registerPanel: ViewerPanelRegistration;
};

type ViewerFactoryOptions = {
  viewType: string;
  store: ViewerFactoryStore;
  handlers: ViewerPanelHandlers;
  deps: ViewerFactoryDeps;
};

export const resolveViewerPanelTitle = (
  uri: Pick<vscode.Uri, "authority" | "path" | "scheme">,
): string => {
  const pathSegments = uri.path.split("/").filter(Boolean);
  return pathSegments[pathSegments.length - 1] ?? (uri.authority || uri.scheme);
};

/**
 * PanelFactory is responsible for creating and managing webview panels.
 * It ensures that only one panel exists for a given URI, reusing existing panels when possible.
 */
export class ViewerFactory {
  #store: ViewerFactoryStore;
  #viewType: string;
  #handlers: ViewerPanelHandlers;
  #deps: ViewerFactoryDeps;

  public constructor({
    viewType,
    store,
    handlers,
    deps,
  }: ViewerFactoryOptions) {
    this.#viewType = viewType;
    this.#store = store;
    this.#handlers = handlers;
    this.#deps = deps;
  }

  /**
   * Get or create a webview panel for the given URI.
   */
  public getPanel(document: vscode.TextDocument): vscode.WebviewPanel {
    console.log(
      `invoke PanelFactory.getPanel. (${this.#viewType}, ${document.uri.toString()})`,
    );

    const existingPanel = this.getExistingPanel(document);
    if (existingPanel) {
      return existingPanel;
    }

    return this.createAndStorePanel(document);
  }

  public getExistingPanel(
    document: vscode.TextDocument,
  ): vscode.WebviewPanel | undefined {
    return this.#store.panelByUri(document.uri);
  }

  public createIndependentPanel(
    document: vscode.TextDocument,
  ): vscode.WebviewPanel {
    return this.createAndStorePanel(document, true);
  }

  private createAndStorePanel(
    document: vscode.TextDocument,
    independent = false,
  ): vscode.WebviewPanel {
    const panel = this.#deps.createWebviewPanel(
      this.#viewType,
      resolveViewerPanelTitle(document.uri),
      vscode.ViewColumn.Active,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
      },
    );

    try {
      // Register the panel before its callbacks so a synchronous disposal
      // during setup cannot leave a dead panel in the store.
      this.#store.add(document.uri, panel, independent);
      if (!this.isRegistered(document.uri, panel)) {
        throw new Error("Viewer panel could not be registered.");
      }
      this.#deps.registerPanel({
        document,
        panel,
        viewType: this.#viewType,
        handlers: this.#handlers,
        isActivePanel: () => this.isRegisteredSafely(document.uri, panel),
      });
    } catch (error) {
      this.removeRegisteredPanel(document.uri, panel);
      this.disposePanelSafely(panel);
      throw error;
    }

    if (!this.isRegistered(document.uri, panel)) {
      this.disposePanelSafely(panel);
      throw new Error("Viewer panel was disposed during setup.");
    }

    return panel;
  }

  private removeRegisteredPanel(
    uri: vscode.Uri,
    panel: vscode.WebviewPanel,
  ): void {
    if (this.#store.removePanel) this.#store.removePanel(uri, panel);
    else this.#store.removeByUri(uri);
  }

  private disposePanelSafely(panel: vscode.WebviewPanel): void {
    try {
      panel.dispose();
    } catch {
      // A cleanup failure must not replace the setup outcome.
    }
  }

  private isRegisteredSafely(
    uri: vscode.Uri,
    panel: vscode.WebviewPanel,
  ): boolean {
    try {
      return this.isRegistered(uri, panel);
    } catch {
      return false;
    }
  }
  private isRegistered(uri: vscode.Uri, panel: vscode.WebviewPanel): boolean {
    return (
      this.#store.hasPanel?.(uri, panel) ??
      this.#store.panelByUri(uri) === panel
    );
  }
}
