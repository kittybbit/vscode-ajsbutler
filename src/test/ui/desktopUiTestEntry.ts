import { runDesktopTestEntry } from "../suite/desktopTestEntry";

export function run(): Promise<void> {
  return runDesktopTestEntry(async () => {
    const { run } = await import("../suite/index");
    return { run: () => run("ui") };
  }, console.error);
}
