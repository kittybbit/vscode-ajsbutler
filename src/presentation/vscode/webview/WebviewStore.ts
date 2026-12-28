import * as vscode from "vscode";
import { ViewerSessions } from "./viewerSessions";

export class WebviewStore implements vscode.Disposable {
  readonly #viewType: string;
  readonly #mapPanel = new Map<string, vscode.WebviewPanel>();
  readonly #sessions = new ViewerSessions();
  #disposed = false;

  constructor(viewType: string) {
    this.#viewType = viewType;
  }

  add(uri: vscode.Uri, panel: vscode.WebviewPanel, independent = false): void {
    console.log(
      `invoke WebviewStore.add. (${this.#viewType}, ${uri.toString()})`,
    );
    if (this.#disposed) {
      this.disposePanelSafely(panel);
      return;
    }
    const key = this.keyByUri(uri);
    if (!independent) this.#mapPanel.set(key, panel);
    this.#sessions.add(uri, panel);
    this.prettyPrint();
  }

  removeByUri(uri: vscode.Uri): void {
    console.log(
      `invoke WebviewStore.removeByUri. (${this.#viewType}, ${uri.toString()})`,
    );
    const key = this.keyByUri(uri);
    if (!this.#mapPanel.has(key)) {
      console.log("Webview panel not found for this uri.");
      this.prettyPrint();
      return;
    }
    const panel = this.#mapPanel.get(key);
    if (panel) this.removePanel(uri, panel);
    this.prettyPrint();
  }

  removePanel(uri: vscode.Uri, panel: vscode.WebviewPanel): void {
    if (this.#mapPanel.get(this.keyByUri(uri)) === panel) {
      this.#mapPanel.delete(this.keyByUri(uri));
    }
    this.#sessions.remove(uri, panel);
  }

  panelsByUri(uri: vscode.Uri): ReadonlySet<vscode.WebviewPanel> {
    return this.#sessions.forUri(uri);
  }

  hasPanel(uri: vscode.Uri, panel: vscode.WebviewPanel): boolean {
    return this.#sessions.forUri(uri).has(panel);
  }

  panelByUri(uri: vscode.Uri): vscode.WebviewPanel | undefined {
    console.log(
      `invoke WebviewStore.panelByUri. (${this.#viewType}, ${uri.toString()})`,
    );
    this.prettyPrint();
    return this.#mapPanel.get(this.keyByUri(uri));
  }

  get allPanels(): ReadonlySet<vscode.WebviewPanel> {
    return new Set([...this.#mapPanel.values(), ...this.#sessions.allPanels]);
  }

  dispose(): void {
    if (this.#disposed) {
      return;
    }
    this.#disposed = true;
    console.log("invoke WebviewStore.dispose.");
    const panels = this.allPanels;
    this.#mapPanel.clear();
    this.#sessions.clear();
    panels.forEach((panel) => {
      this.disposePanelSafely(panel);
    });
  }

  private prettyPrint() {
    console.log("WebviewStore:");
    console.log("  #mapPanel:", this.#mapPanel);
  }

  private keyByUri(uri: vscode.Uri): string {
    return uri.toString();
  }

  private disposePanelSafely(panel: vscode.WebviewPanel): void {
    try {
      panel.dispose();
    } catch {
      // Continue releasing the remaining panels when one disposal fails.
    }
  }
}
