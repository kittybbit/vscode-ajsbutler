import type * as vscode from "vscode";

/** Owns independent panels without promoting them to the standard panel. */
export class ViewerSessions {
  private readonly panels = new Map<string, Set<vscode.WebviewPanel>>();

  add(uri: vscode.Uri, panel: vscode.WebviewPanel): void {
    const key = uri.toString();
    const entries = this.panels.get(key) ?? new Set<vscode.WebviewPanel>();
    entries.add(panel);
    this.panels.set(key, entries);
  }

  remove(uri: vscode.Uri, panel: vscode.WebviewPanel): void {
    const key = uri.toString();
    const entries = this.panels.get(key);
    entries?.delete(panel);
    if (entries?.size === 0) this.panels.delete(key);
  }

  forUri(uri: vscode.Uri): ReadonlySet<vscode.WebviewPanel> {
    return new Set(this.panels.get(uri.toString()));
  }

  get allPanels(): ReadonlySet<vscode.WebviewPanel> {
    return new Set(
      [...this.panels.values()].flatMap((entries) => [...entries]),
    );
  }

  clear(): void {
    this.panels.clear();
  }
}
