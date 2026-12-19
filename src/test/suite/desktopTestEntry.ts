export interface DesktopTestRunner {
  run(): Promise<void>;
}

export async function runDesktopTestEntry(
  loadRunner: () => Promise<DesktopTestRunner>,
  report: (message: string, cause?: unknown) => void,
): Promise<void> {
  report("[desktop-test] loading suite runner");
  let runner: DesktopTestRunner;
  try {
    runner = await loadRunner();
  } catch (error) {
    report("[desktop-test] suite runner loading failed", error);
    throw error;
  }
  report("[desktop-test] suite runner loaded");
  await runner.run();
}

export async function run(): Promise<void> {
  await runDesktopTestEntry(
    async () => {
      const { run } = await import("./index");
      return { run: () => run("suite") };
    },
    (message, cause) => {
      if (cause === undefined) {
        console.log(message);
      } else {
        console.error(message, cause);
      }
    },
  );
  const { verifyBinaryWebviewTransport } = await import(
    "../support/desktopWebviewTransport"
  );
  await verifyBinaryWebviewTransport();
  console.log("[desktop-test] binary Webview transport passed");
}
