import * as path from "node:path";
import { runTests } from "@vscode/test-electron";
import { runDesktopClipboardSmoke } from "./support/flowImageDesktopWorkbench";
import { runFlowImageWebSmoke } from "./support/flowImageWebSmoke";

async function main(): Promise<void> {
  try {
    const extensionDevelopmentPath = path.resolve(__dirname, "../../");
    const extensionTestsPath = path.resolve(__dirname, "ui/desktopUiTestEntry");
    const testRunnerDataDir = path.resolve(
      extensionDevelopmentPath,
      ".vscode-test-web",
    );

    console.log(`[ui-test] launching VS Code stable: ${extensionTestsPath}`);
    await runTests({
      version: "stable",
      extensionTestsPath,
      extensionDevelopmentPath,
    });
    await runDesktopClipboardSmoke("stable", extensionDevelopmentPath);
    await runDesktopClipboardSmoke("1.75.0", extensionDevelopmentPath);
    await runFlowImageWebSmoke(extensionDevelopmentPath, testRunnerDataDir);
    console.log("[ui-test] hosts completed successfully");
  } catch (error) {
    console.error("[ui-test] launch or test execution failed", error);
    process.exitCode = 1;
  }
}

void main();
