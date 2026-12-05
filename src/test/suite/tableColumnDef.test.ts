import * as assert from "assert";
import { buildUnitListView } from "../../application/unit-list/buildUnitListView";
import { tableColumnDef } from "../../presentation/webview/editor/ajsTable/tableColumnDef";
import { unitListColumnProfiles } from "../../presentation/webview/editor/ajsTable/tableColumnProfiles";
import { parseAjsDocumentForTest } from "../support/parseAjs";

type ColumnLike = {
  id?: string;
  header?: unknown;
  columns?: ColumnLike[];
  accessorFn?: (row: unknown, index: number) => unknown;
};

const collectColumnIds = (column: ColumnLike): string[] => [
  column.id ?? "",
  ...(column.columns ?? []).flatMap(collectColumnIds),
];

const primitiveDefinition = `
unit=root,,jp1admin,;
{
  ty=g;
  gty=n;
  op=mo:1;
  unit=jobnet,,jp1admin,;
  {
    ty=n;
    sd=en;
    ar=(f=job-a,t=job-b);
    unit=job-a,,jp1admin,;
    {
      ty=j;
      prm=--job;
    }
    unit=job-b,,jp1admin,;
    {
      ty=qj;
    }
  }
}
`;

const isPrimitive = (value: unknown): boolean =>
  value === null ||
  ["bigint", "boolean", "number", "string", "symbol", "undefined"].includes(
    typeof value,
  );

const isAccessorValue = (value: unknown): boolean =>
  Array.isArray(value) ? value.every(isPrimitive) : isPrimitive(value);

const collectLeafColumns = (columns: ColumnLike[]): ColumnLike[] =>
  columns.flatMap((column) =>
    column.columns ? collectLeafColumns(column.columns) : [column],
  );

suite("Table Column Definition", () => {
  test("keeps the utility column and JP1/AJS groups in stable order", () => {
    const columns = tableColumnDef(
      "en",
      () => undefined,
      new Map(),
    ) as ColumnLike[];

    assert.deepStrictEqual(
      columns.map((column) => column.id),
      ["#", ...Array.from({ length: 20 }, (_, index) => `group${index + 1}`)],
    );
    assert.strictEqual(columns[0]?.header, "#");
  });

  test("preserves English, Japanese, and fallback column labels", () => {
    const group1 = (language: string): ColumnLike =>
      tableColumnDef(language, () => undefined, new Map())[1] as ColumnLike;

    assert.strictEqual(group1("en").header, "Unit definition information");
    assert.strictEqual(group1("ja").header, "ユニット定義情報");
    assert.strictEqual(
      group1("unsupported").header,
      "Unit definition information",
    );
    assert.strictEqual(group1("ja").columns?.[2]?.header, "ユニット種別");
  });

  test("preserves schedule definition column ids and nesting order", () => {
    const columns = tableColumnDef("en", () => undefined, new Map());
    const scheduleGroup = columns.find(
      (column) => column.id === "group10",
    ) as ColumnLike;

    assert.deepStrictEqual(collectColumnIds(scheduleGroup), [
      "group10",
      "group10.col1",
      "group10.col2",
      "group10.col3",
      "group10.col4",
      "group10.col5",
      "group10.group1",
      "group10.group1.col1",
      "group10.group1.col2",
      "group10.group1.col3",
      "group10.col6",
      "grsoup10.col7",
      "group10.col8",
      "group10.col9",
      "group10.col10",
      "group10.col11",
      "group10.group2",
      "group10.group2.col1",
      "group10.group2.col2",
      "group10.group3",
      "group10.group3.col1",
      "group10.group3.col2",
    ]);
  });

  test("keeps built-in profiles bound to existing leaf columns", () => {
    const columns = tableColumnDef("en", () => undefined, new Map());
    const availableColumnIds = new Set(
      columns
        .flatMap((column) => collectColumnIds(column))
        .filter((id) => id.includes(".col")),
    );

    assert.deepStrictEqual(
      unitListColumnProfiles.map(({ id, columnIds }) => ({ id, columnIds })),
      [
        {
          id: "basicInformation",
          columnIds: [
            "group1.col1",
            "group1.col2",
            "group1.col3",
            "group2.col1",
          ],
        },
        {
          id: "executionEnvironment",
          columnIds: [
            "group1.col1",
            "group1.col2",
            "group1.col3",
            "group2.col4",
            "group11.col4",
            "group11.col5",
            "group11.col6",
            "group11.col15",
            "group15.col1",
          ],
        },
        {
          id: "abnormalCompletionAndRetry",
          columnIds: [
            "group1.col1",
            "group1.col2",
            "group1.col3",
            "group11.group3.col1",
            "group11.group3.col2",
            "group11.group3.col3",
            "group11.group3.col4",
            "group11.col12",
            "group11.group4.col1",
            "group11.group4.col2",
            "group11.col13",
            "group11.col14",
          ],
        },
        {
          id: "schedule",
          columnIds: [
            "group1.col1",
            "group1.col2",
            "group1.col3",
            "group9.col1",
            "group10.col2",
            "group10.group1.col1",
            "group10.group1.col2",
            "group10.group1.col3",
            "group10.col6",
            "group10.group3.col1",
            "group10.group3.col2",
          ],
        },
        {
          id: "eventJobs",
          columnIds: [
            "group1.col1",
            "group1.col2",
            "group1.col3",
            "group13.col1",
            "group13.col2",
            "group13.col3",
            "group13.col4",
            "group13.col5",
            "group13.col6",
            "group13.col7",
            "group13.col8",
            "group13.group1.col1",
            "group13.group1.col2",
          ],
        },
        {
          id: "fileTransfer",
          columnIds: [
            "group1.col1",
            "group1.col2",
            "group1.col3",
            "group15.group1.col1",
            "group15.group1.col2",
            "group15.group1.col3",
            "group15.group2.col1",
            "group15.group2.col2",
            "group15.group2.col3",
            "group15.group3.col1",
            "group15.group3.col2",
            "group15.group3.col3",
            "group15.group4.col1",
            "group15.group4.col2",
            "group15.group4.col3",
          ],
        },
      ],
    );

    for (const profile of unitListColumnProfiles) {
      assert.deepStrictEqual(profile.columnIds.slice(0, 3), [
        "group1.col1",
        "group1.col2",
        "group1.col3",
      ]);
      for (const columnId of profile.columnIds) {
        assert.ok(
          availableColumnIds.has(columnId),
          `${profile.id} references missing column ${columnId}`,
        );
      }
    }
  });

  test("returns only primitive values or primitive arrays from accessors", () => {
    const rows = buildUnitListView(
      parseAjsDocumentForTest(primitiveDefinition),
    );
    const rowViewByPath = new Map(rows.map((row) => [row.absolutePath, row]));
    const columns = collectLeafColumns(
      tableColumnDef("en", () => undefined, rowViewByPath) as ColumnLike[],
    );

    rows.forEach((row, rowIndex) => {
      columns.forEach((column) => {
        if (!column.accessorFn) return;
        const value = column.accessorFn(row, rowIndex);
        assert.ok(
          isAccessorValue(value),
          `${column.id ?? "unknown column"} returned a non-primitive value`,
        );
      });
    });
  });
});
