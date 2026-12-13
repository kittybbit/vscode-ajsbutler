import * as vscode from "vscode";
import { v4 } from "uuid";
import {
  supportsFlowViewer,
  supportsViewerRegexSearch,
  VIEWER_REGEX_WORKER_BUNDLE,
} from "./constant";

export function initReactPanel(
  context: vscode.ExtensionContext,
  panel: vscode.WebviewPanel,
  bundle: string,
): void {
  panel.webview.options = {
    enableScripts: true,
    localResourceRoots: [context.extensionUri],
  };
  panel.webview.html = _getHtmlForWebview(context, panel, bundle);
}

function getWorkerConnectSource(workerSource: string): string {
  const { origin, hostname, pathname } = new URL(workerSource);
  const service = ".vscode-resource.vscode-cdn.net";
  // VS Code resource authorities such as "file+" are valid URL hosts,
  // but CSP host-source syntax cannot express the plus sign.
  const requiresWildcard = hostname.endsWith(service) && hostname.includes("+");
  return (requiresWildcard ? "https://*" + service : origin) + pathname;
}

function _getHtmlForWebview(
  context: vscode.ExtensionContext,
  panel: vscode.WebviewPanel,
  bundle: string,
): string {
  const nonce = v4();
  const imageSource = supportsFlowViewer(panel.viewType)
    ? `${panel.webview.cspSource} blob:`
    : panel.webview.cspSource;

  const workerSource = supportsViewerRegexSearch(panel.viewType)
    ? panel.webview
        .asWebviewUri(
          vscode.Uri.joinPath(context.extensionUri, VIEWER_REGEX_WORKER_BUNDLE),
        )
        .toString()
    : undefined;
  const workerPolicy = workerSource
    ? `connect-src ${getWorkerConnectSource(workerSource)}; worker-src blob:;`
    : "";
  const workerAttribute = workerSource
    ? ` data-viewer-regex-worker='${workerSource}'`
    : "";

  return `
<!DOCTYPE html>
<html lang='${vscode.env.language}'>
<head>
    <meta charset='utf-8'>
    <meta name='viewport' content='width=device-width,initial-scale=1,shrink-to-fit=no'>
    <title>${panel.title}</title>
    <meta
        http-equiv='Content-Security-Policy'
        content="default-src 'none';
                frame-src ${panel.webview.cspSource};
                img-src ${imageSource};
                script-src ${panel.webview.cspSource} 'nonce-${nonce}' 'wasm-unsafe-eval';
                style-src ${panel.webview.cspSource} 'unsafe-inline';
                child-src ${panel.webview.cspSource};
                ${workerPolicy}
                ">
    <base href='${panel.webview.asWebviewUri(vscode.Uri.joinPath(context.extensionUri, "/"))}'>
    <style>
        html, body, #root {
            width: 100%;
            height: 100%;
            margin: 0;
            padding: 0;
        }

        body {
            box-sizing: border-box;
            background: transparent;
        }

        *, *::before, *::after {
            box-sizing: inherit;
        }
    </style>
</head>
<body>
    <noscript>You need to enable JavaScript to run this app.</noscript>
    <div id='root'${workerAttribute}></div>
    <script nonce=${nonce} src='${bundle}'></script>
</body>
</html>`;
}
