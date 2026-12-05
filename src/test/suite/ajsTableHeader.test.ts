import * as assert from "assert";
import {
  formatUnitCountLabel,
  getAjsTableHeaderControlLabels,
  getAjsTableSearchHelperText,
} from "../../presentation/webview/editor/ajsTable/Header";
import {
  createColumnVisibilityUpdate,
  getDisplayColumnSelectorControlLabels,
  getVisibleColumnSelectorColumns,
} from "../../presentation/webview/editor/ajsTable/DisplayColumnSelector";
import { setColumnVisibilityProfile } from "../../presentation/webview/editor/ajsTable/tableColumnActions";
import { unitListColumnProfiles } from "../../presentation/webview/editor/ajsTable/tableColumnProfiles";
import { unitInformationMessage } from "../../presentation/webview/editor/unitInformationLocalization";
import { resolveTableGridRestorationFocus } from "../../presentation/webview/editor/ajsTable/navigation";
import {
  getFixedTableVirtuosoStyle,
  getSearchHitCellSx,
  tableGridFocusSx,
  tableRowStateSx,
} from "../../presentation/webview/editor/ajsTable/VirtualizedTable";
import {
  canFocusTableHeader,
  getTableHeaderAriaSort,
} from "../../presentation/webview/editor/ajsTable/TableHeader";

suite("AJS Table Header", () => {
  test("formats visible and total unit counts", () => {
    assert.strictEqual(formatUnitCountLabel(0, 0), "0 / 0 units");
    assert.strictEqual(formatUnitCountLabel(12, 45), "12 / 45 units");
    assert.strictEqual(formatUnitCountLabel(45, 45), "45 / 45 units");
  });

  test("keeps header controls directly discoverable", () => {
    assert.deepStrictEqual(getAjsTableHeaderControlLabels("en"), {
      columns: "Select display columns.",
      copyCsv: "Copy the contents to clipboard as CSV.",
      saveCsv: "Save the contents as CSV.",
    });
    assert.strictEqual(
      getAjsTableHeaderControlLabels("ja").columns,
      "表示するカラムを選択する。",
    );
    assert.strictEqual(
      getAjsTableHeaderControlLabels("unsupported").columns,
      "Select display columns.",
    );
  });

  test("describes flow-style list search state", () => {
    assert.strictEqual(
      getAjsTableSearchHelperText(undefined, undefined),
      "Search units by visible values, path, comment, or parameter value.",
    );
    assert.strictEqual(
      getAjsTableSearchHelperText(undefined, { current: 0, total: 0 }),
      "No units match in the list.",
    );
    assert.strictEqual(
      getAjsTableSearchHelperText("/root/job", { current: 1, total: 3 }),
      "Matched row is selected in the list.",
    );
  });

  test("uses a fixed internal table scroll region", () => {
    assert.deepStrictEqual(getFixedTableVirtuosoStyle(), {
      width: "100%",
      minWidth: 0,
      height: "100%",
      maxHeight: "100%",
      boxSizing: "border-box",
    });
  });

  test("exposes sortable header state with ARIA values", () => {
    const header = (canSort: boolean, sort: false | "asc" | "desc") =>
      ({
        column: {
          getCanSort: () => canSort,
          getIsSorted: () => sort,
        },
      }) as never;

    assert.strictEqual(getTableHeaderAriaSort(header(true, false)), "none");
    assert.strictEqual(
      getTableHeaderAriaSort(header(true, "asc")),
      "ascending",
    );
    assert.strictEqual(
      getTableHeaderAriaSort(header(true, "desc")),
      "descending",
    );
    assert.strictEqual(getTableHeaderAriaSort(header(false, false)), undefined);
  });

  test("keeps every leaf column header available as a grid focus target", () => {
    assert.strictEqual(canFocusTableHeader({ subHeaders: [] } as never), true);
    assert.strictEqual(
      canFocusTableHeader({ subHeaders: [{}] } as never),
      false,
    );
  });

  test("filters column selector options to hideable columns", () => {
    const hideableColumn = {
      columnDef: { enableHiding: undefined },
      getCanHide: () => true,
    };
    const fixedColumn = {
      columnDef: { enableHiding: false },
      getCanHide: () => false,
    };
    const table = {
      getAllColumns: () => [hideableColumn, fixedColumn],
    };

    assert.deepStrictEqual(getVisibleColumnSelectorColumns(table as never), [
      hideableColumn,
    ]);
  });

  test("builds a single visibility update for grouped column toggles", () => {
    assert.deepStrictEqual(
      createColumnVisibilityUpdate(["group.a", "group.b"], false),
      {
        "group.a": false,
        "group.b": false,
      },
    );
    assert.deepStrictEqual(createColumnVisibilityUpdate(["group.a"], true), {
      "group.a": true,
    });
  });

  test("replaces hideable column visibility with a selected profile", () => {
    const columns = [
      { id: "#", getCanHide: () => false },
      { id: "group1.col1", getCanHide: () => true },
      { id: "group2.col1", getCanHide: () => true },
      { id: "group3.col1", getCanHide: () => true },
    ];
    const updates: unknown[] = [];
    const table = {
      getAllLeafColumns: () => columns,
      setColumnVisibility: (update: unknown) => updates.push(update),
    };

    setColumnVisibilityProfile(table as never, ["group1.col1", "group2.col1"]);
    setColumnVisibilityProfile(table as never, ["group1.col1"]);

    assert.deepStrictEqual(updates, [
      {
        "group1.col1": true,
        "group2.col1": true,
        "group3.col1": false,
      },
      {
        "group1.col1": true,
        "group2.col1": false,
        "group3.col1": false,
      },
    ]);
  });

  test("restores focus to a visible column when a profile hides the focused column", () => {
    const basicProfileColumnIds = unitListColumnProfiles[0].columnIds;
    const focus = resolveTableGridRestorationFocus(
      { kind: "cell", absolutePath: "/root/job", columnId: "group2.col4" },
      "/root/job",
      ["/root/job"],
      ["#", ...basicProfileColumnIds],
      ["#"],
    );

    assert.deepStrictEqual(focus, {
      kind: "cell",
      absolutePath: "/root/job",
      columnId: "#",
    });
  });

  test("localizes each built-in column profile", () => {
    assert.strictEqual(
      unitInformationMessage("a11y.table.columnProfilesTitle", "en"),
      "Column profiles",
    );
    assert.strictEqual(
      unitInformationMessage("a11y.table.columnProfilesTitle", "ja"),
      "表示列プロファイル",
    );
    const englishLabels = unitListColumnProfiles.map((profile) =>
      unitInformationMessage(profile.labelKey, "en"),
    );
    const japaneseLabels = unitListColumnProfiles.map((profile) =>
      unitInformationMessage(profile.labelKey, "ja"),
    );

    assert.deepStrictEqual(englishLabels, [
      "Basic information",
      "Execution environment",
      "Abnormal completion and retry",
      "Schedule",
      "Event jobs",
      "File transfer",
    ]);
    assert.deepStrictEqual(japaneseLabels, [
      "基本情報",
      "実行環境",
      "異常終了・リトライ",
      "スケジュール",
      "イベントジョブ",
      "ファイル転送",
    ]);
  });

  test("preserves localized display-column controls and fallback", () => {
    assert.deepStrictEqual(getDisplayColumnSelectorControlLabels("en"), {
      hideAll: "All columns to invisible.",
      showAll: "All columns to visible.",
    });
    assert.deepStrictEqual(getDisplayColumnSelectorControlLabels("ja"), {
      hideAll: "全てのカラムを非表示にする。",
      showAll: "全てのカラムを表示にする。",
    });
    assert.deepStrictEqual(
      getDisplayColumnSelectorControlLabels("unsupported"),
      getDisplayColumnSelectorControlLabels("en"),
    );
  });

  test("adds non-color cues for grid focus, selection, and search hits", () => {
    assert.ok(tableGridFocusSx["&:focus-visible"]);
    assert.ok(tableRowStateSx['&[aria-selected="true"] > td']);
    const searchHitSx = getSearchHitCellSx(true);
    assert.ok(searchHitSx);
    assert.ok(searchHitSx?.borderBottom);
    assert.strictEqual(getSearchHitCellSx(false), undefined);
  });
});
