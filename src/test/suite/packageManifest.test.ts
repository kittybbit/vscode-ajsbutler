import * as assert from "assert";
import { readFileSync } from "fs";
import { join } from "path";

type CommandContribution = {
  command: string;
  category?: string;
  enablement?: string;
  icon?: string;
  title?: string;
  shortTitle?: string;
};

type MenuContribution = {
  command: string;
  group?: string;
  when?: string;
};

type PackageJson = {
  activationEvents: string[];
  contributes: {
    commands: CommandContribution[];
    menus: {
      "editor/title": MenuContribution[];
    };
  };
};

function readPackageJson(): PackageJson {
  return JSON.parse(
    readFileSync(join(__dirname, "../../..", "package.json"), "utf8"),
  ) as PackageJson;
}

suite("Package manifest", () => {
  test("contributes the independent Unified Viewer command for source editors", () => {
    const command = readPackageJson().contributes.commands.find(
      (item) => item.command === "open.ajsbutler.unifiedViewerIndependent",
    );
    assert.equal(command?.enablement, "editorLangId == 'jp1ajs'");
    assert.equal(command?.title, "Open Independent JP1/AJS Unified Viewer");
  });

  test("contributes the Unified Viewer command for JP1/AJS editors", () => {
    const { contributes } = readPackageJson();
    const command = contributes.commands.find(
      (item) => item.command === "open.ajsbutler.unifiedViewer",
    );
    assert.equal(command?.title, "Open JP1/AJS Unified Viewer");
    assert.equal(command?.category, "View");
    assert.equal(command?.enablement, "editorLangId == 'jp1ajs'");
  });

  test("contributes semantic diff command and activation event", () => {
    const manifest = readPackageJson();
    const byCommand = new Map(
      manifest.contributes.commands.map((command) => [
        command.command,
        command,
      ]),
    );

    assert.strictEqual(
      byCommand.get("ajsbutler.compareSemanticDiff")?.icon,
      "$(diff)",
    );
    assert.strictEqual(
      byCommand.get("ajsbutler.compareSemanticDiff")?.title,
      "Compare Definition",
    );
    assert.strictEqual(
      byCommand.get("ajsbutler.compareSemanticDiff")?.shortTitle,
      "Compare Definition",
    );
    assert.strictEqual(
      byCommand.get("ajsbutler.copySemanticDiffMarkdown")?.icon,
      "$(copy)",
    );
    assert.strictEqual(
      byCommand.get("ajsbutler.saveSemanticDiffOutput")?.icon,
      "$(save)",
    );
    assert.ok(
      manifest.activationEvents.includes(
        "onCommand:ajsbutler.compareSemanticDiff",
      ),
    );
    assert.ok(
      manifest.activationEvents.includes(
        "onCommand:ajsbutler.saveSemanticDiffOutput",
      ),
    );
  });

  test("contributes semantic diff command to JP1/AJS editor title", () => {
    const editorTitleItems =
      readPackageJson().contributes.menus["editor/title"];

    assert.deepStrictEqual(
      editorTitleItems.filter((item) =>
        [
          "open.ajsbutler.flowViewer",
          "open.ajsbutler.tableViewer",
          "ajsbutler.compareSemanticDiff",
        ].includes(item.command),
      ),
      [
        {
          when: "editorLangId == 'jp1ajs'",
          command: "open.ajsbutler.flowViewer",
          group: "navigation",
        },
        {
          when: "editorLangId == 'jp1ajs'",
          command: "open.ajsbutler.tableViewer",
          group: "navigation",
        },
        {
          when: "editorLangId == 'jp1ajs'",
          command: "ajsbutler.compareSemanticDiff",
          group: "navigation",
        },
      ],
    );
  });

  test("contributes Markdown copy command only for semantic diff reports", () => {
    const editorTitleItems =
      readPackageJson().contributes.menus["editor/title"];

    assert.deepStrictEqual(
      editorTitleItems.filter(
        (item) => item.command === "ajsbutler.copySemanticDiffMarkdown",
      ),
      [
        {
          when: "resourceScheme == 'ajsbutler-semantic-diff'",
          command: "ajsbutler.copySemanticDiffMarkdown",
          group: "navigation",
        },
      ],
    );
  });

  test("contributes Semantic Diff save command only for semantic diff reports", () => {
    const editorTitleItems =
      readPackageJson().contributes.menus["editor/title"];

    assert.deepStrictEqual(
      editorTitleItems.filter(
        (item) => item.command === "ajsbutler.saveSemanticDiffOutput",
      ),
      [
        {
          when: "resourceScheme == 'ajsbutler-semantic-diff'",
          command: "ajsbutler.saveSemanticDiffOutput",
          group: "navigation",
        },
      ],
    );
  });
});
