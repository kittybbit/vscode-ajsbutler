import * as path from "path";
import { runTests } from "@vscode/test-web";

async function main() {
  try {
    const extensionDevelopmentPath = path.resolve(__dirname, "../../");
    const extensionTestsPath = path.resolve(
      __dirname,
      "./suite/webSmoke.bundle.js",
    );
    const testRunnerDataDir = path.resolve(
      extensionDevelopmentPath,
      ".vscode-test-web",
    );

    console.log(
      `[web-test] launching Chromium Web extension host: ${extensionTestsPath}`,
    );
    await runTests({
      browserType: "chromium",
      headless: true,
      esm: true,
      quality: "stable",
      port: 3210,
      testRunnerDataDir,
      extensionDevelopmentPath,
      extensionTestsPath,
    });
    console.log("[web-test] host completed successfully");
  } catch (err) {
    console.error(`Failed to run web tests. ${err}`);
    process.exit(1);
  }
}

main();
