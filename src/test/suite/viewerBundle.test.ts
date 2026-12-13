import * as assert from "assert";
import * as vscode from "vscode";
import {
  AJS_FLOW_VIEWER_BUNDLE_SRC,
  AJS_FLOW_VIEWER_TYPE,
  AJS_TABLE_VIEWER_BUNDLE_SRC,
  AJS_TABLE_VIEWER_TYPE,
  getViewerBundleSrc,
  AJS_UNIFIED_VIEWER_TYPE,
} from "../../presentation/vscode/webview/constant";
import { initReactPanel } from "../../presentation/vscode/webview/reactPanel";
import { mountViewerPanel } from "../../presentation/vscode/webview/mountViewerPanel";

suite("Viewer bundle", () => {
  test("maps the table and flow view types to distinct bundles", () => {
    assert.strictEqual(
      getViewerBundleSrc(AJS_TABLE_VIEWER_TYPE),
      AJS_TABLE_VIEWER_BUNDLE_SRC,
    );
    assert.strictEqual(
      getViewerBundleSrc(AJS_UNIFIED_VIEWER_TYPE),
      "./out/unifiedViewer.js",
    );
    assert.strictEqual(
      getViewerBundleSrc(AJS_FLOW_VIEWER_TYPE),
      AJS_FLOW_VIEWER_BUNDLE_SRC,
    );
  });

  test("rejects unknown view types", () => {
    assert.throws(
      () => getViewerBundleSrc("ajsbutler.unknownViewer"),
      /Unknown viewer bundle/,
    );
  });

  test("mounts the bundle selected for each viewer type", () => {
    const mountedBundles: string[] = [];
    const context = {} as vscode.ExtensionContext;
    const panel = {} as vscode.WebviewPanel;

    mountViewerPanel(context, panel, AJS_TABLE_VIEWER_TYPE, {
      getViewerBundleSrc: () => AJS_TABLE_VIEWER_BUNDLE_SRC,
      initReactPanel: (_context, _panel, bundle) => {
        mountedBundles.push(bundle);
      },
    });
    mountViewerPanel(context, panel, AJS_FLOW_VIEWER_TYPE, {
      getViewerBundleSrc: () => AJS_FLOW_VIEWER_BUNDLE_SRC,
      initReactPanel: (_context, _panel, bundle) => {
        mountedBundles.push(bundle);
      },
    });

    assert.deepStrictEqual(mountedBundles, [
      AJS_TABLE_VIEWER_BUNDLE_SRC,
      AJS_FLOW_VIEWER_BUNDLE_SRC,
    ]);
  });

  test("delivers the packaged regex worker only to search viewers", () => {
    const root = vscode.Uri.file("/extension");
    const asset = "https://viewer.example/out/viewerRegexSearchWorker.js";
    const cspSource = "https://viewer.example";
    for (const viewType of [
      AJS_TABLE_VIEWER_TYPE,
      AJS_FLOW_VIEWER_TYPE,
      AJS_UNIFIED_VIEWER_TYPE,
      "semanticDiffExplorer",
    ]) {
      const bundledWorker = viewType !== "semanticDiffExplorer";
      const requestedResources: string[] = [];
      const webview = {
        html: "",
        cspSource,
        asWebviewUri: (uri: vscode.Uri) => {
          requestedResources.push(uri.path);
          return vscode.Uri.parse(
            cspSource + uri.path.replace("/extension", ""),
          );
        },
      };
      initReactPanel(
        { extensionUri: root } as vscode.ExtensionContext,
        {
          viewType,
          title: "Viewer",
          webview,
        } as unknown as vscode.WebviewPanel,
        "./out/viewer.js",
      );

      assert.equal(
        webview.html.includes("data-viewer-regex-worker='" + asset + "'"),
        bundledWorker,
      );
      assert.equal(
        webview.html.includes("connect-src " + asset + "; worker-src blob:;"),
        bundledWorker,
      );
      assert.equal(
        requestedResources.includes(
          "/extension/out/viewerRegexSearchWorker.js",
        ),
        bundledWorker,
      );
      assert.match(
        webview.html,
        /script-src https:\/\/viewer\.example 'nonce-[^']+' 'wasm-unsafe-eval';/,
      );
      assert.doesNotMatch(
        webview.html,
        /connect-src https:\/\/viewer\.example[ ;]/,
      );
    }
  });
  test("keeps VS Code resource hosts with plus signs constrained to the worker pathname", () => {
    const root = vscode.Uri.file("/extension space");
    const webview = {
      html: "",
      cspSource: "'self' https://*.vscode-cdn.net",
      asWebviewUri: (uri: vscode.Uri) =>
        vscode.Uri.from({
          scheme: "https",
          authority: "file+.vscode-resource.vscode-cdn.net",
          path: uri.path,
        }),
    };
    initReactPanel(
      { extensionUri: root } as vscode.ExtensionContext,
      {
        viewType: AJS_UNIFIED_VIEWER_TYPE,
        title: "Unified",
        webview,
      } as unknown as vscode.WebviewPanel,
      "./out/unifiedViewer.js",
    );
    assert.match(
      webview.html,
      /data-viewer-regex-worker='https:\/\/file%2B\.vscode-resource\.vscode-cdn\.net\/extension%20space\/out\/viewerRegexSearchWorker\.js'/i,
    );
    assert.ok(
      webview.html.includes(
        "connect-src https://*.vscode-resource.vscode-cdn.net/extension%20space/out/viewerRegexSearchWorker.js; worker-src blob:;",
      ),
    );
    assert.doesNotMatch(
      webview.html,
      /connect-src [^;]*\.vscode-cdn\.net(?:;|\/;)/,
    );
  });
});
