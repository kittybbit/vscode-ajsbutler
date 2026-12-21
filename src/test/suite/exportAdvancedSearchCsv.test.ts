import * as assert from "assert";
import {
  advancedSearchCsvMaxBytes,
  captureAdvancedSearchCsvResults,
  exportAdvancedSearchCsv,
} from "../../application/viewer-search/exportAdvancedSearchCsv";
import { advancedDefinitionMatches } from "../../application/viewer-search/searchAdvancedDefinitionUnits";
import type { AdvancedDefinitionSearchResult } from "../../application/viewer-search/searchAdvancedDefinitionUnits";
import { createFlowTestUnit } from "../support/flowUnits";

const match = (
  name: string,
  absolutePath: string,
  unitType: AdvancedDefinitionSearchResult["unitType"] = "j",
): AdvancedDefinitionSearchResult => ({ name, absolutePath, unitType });
const header = '"Index","Unit Name","Absolute Path","Unit Type"';

suite("Export current advanced search CSV", () => {
  test("projects captured definition-first results with unit type and fixed columns", () => {
    const child = createFlowTestUnit({
      id: "/group/first",
      name: "first",
      absolutePath: "/group/first",
      unitType: "j",
    });
    const group = createFlowTestUnit({
      id: "/group",
      name: "group",
      absolutePath: "/group",
      unitType: "g",
      children: [child],
    });
    const last = createFlowTestUnit({
      id: "/last",
      name: "last",
      absolutePath: "/last",
      unitType: "n",
    });
    const query = {
      combine: "all" as const,
      conditions: [
        {
          field: "unitType" as const,
          parameterKey: "",
          operator: "contains" as const,
          operand: "g",
          negated: true,
        },
      ],
    };
    const results = [...advancedDefinitionMatches([group, last], query)].filter(
      (result): result is AdvancedDefinitionSearchResult =>
        Boolean(result && result !== "fieldLimit"),
    );
    assert.deepStrictEqual(exportAdvancedSearchCsv(results), {
      status: "complete",
      content:
        header + '\n"1","first","/group/first","j"\n"2","last","/last","n"',
    });
  });

  test("quotes multiline and Unicode cells and neutralizes formula prefixes after leading whitespace", () => {
    const rows = [
      match('=SUM("x")', " \tcommand"),
      match("  +plus", "\rvalue", "n"),
      match("-minus", "\nvalue", "g"),
      match("  @at", "/normal"),
      match('日本語"quoted"\nline', " /ordinary"),
    ];
    assert.deepStrictEqual(exportAdvancedSearchCsv(rows), {
      status: "complete",
      content: [
        header,
        `"1","'=SUM(""x"")","' \tcommand","j"`,
        `"2","'  +plus","'\rvalue","n"`,
        `"3","'-minus","'\nvalue","g"`,
        `"4","'  @at","/normal","j"`,
        `"5","日本語""quoted""\nline"," /ordinary","j"`,
      ].join("\n"),
    });
  });

  test("accepts exactly 4 MiB of escaped UTF-8 and rejects one extra byte before formatting", () => {
    const first = '=😀"';
    const base = header + `\n"1","'=😀""","/path","j"`;
    const padding =
      advancedSearchCsvMaxBytes - new TextEncoder().encode(base).length;
    const exact =
      first + '😀"'.repeat(Math.floor(padding / 6)) + "a".repeat(padding % 6);
    const result = exportAdvancedSearchCsv([match(exact, "/path")]);
    assert.equal(result.status, "complete");
    if (result.status !== "complete") throw Error("Expected exact boundary");
    assert.equal(
      new TextEncoder().encode(result.content).length,
      advancedSearchCsvMaxBytes,
    );

    const oversized = exact + "a";
    const descriptor = Object.getOwnPropertyDescriptor(
      String.prototype,
      "replace",
    )!;
    let constructions = 0;
    try {
      Object.defineProperty(String.prototype, "replace", {
        ...descriptor,
        value: function (this: string, ...args: unknown[]) {
          if (String(this) === oversized) constructions++;
          return Reflect.apply(descriptor.value, this, args);
        },
      });
      assert.deepStrictEqual(
        exportAdvancedSearchCsv([match(oversized, "/path")]),
        { status: "limit" },
      );
      assert.equal(constructions, 0);
      assert.deepStrictEqual(
        exportAdvancedSearchCsv([
          match("😀".repeat(advancedSearchCsvMaxBytes / 2), "/path"),
        ]),
        { status: "limit" },
      );
    } finally {
      Object.defineProperty(String.prototype, "replace", descriptor);
    }
  });

  test("guards missing, empty and stale search generations at the capture boundary", () => {
    const complete = [match("job", "/job")];
    const eligible = {
      displayed: complete,
      latest: complete,
      advanced: true,
      revision: 3,
      acceptedRevision: 3,
      revisionCurrent: true,
    };
    assert.equal(captureAdvancedSearchCsvResults(eligible), complete);
    for (const changes of [
      { displayed: [] },
      { latest: [...complete] },
      { latest: undefined },
      { advanced: false },
      { acceptedRevision: 4 },
      { revisionCurrent: false },
    ])
      assert.equal(
        captureAdvancedSearchCsvResults({ ...eligible, ...changes }),
        undefined,
      );
    assert.deepStrictEqual(exportAdvancedSearchCsv(undefined), {
      status: "unavailable",
    });
    assert.deepStrictEqual(exportAdvancedSearchCsv([]), {
      status: "unavailable",
    });
    assert.deepStrictEqual(
      exportAdvancedSearchCsv([{ name: "legacy", absolutePath: "/legacy" }]),
      { status: "unavailable" },
    );
  });
});
