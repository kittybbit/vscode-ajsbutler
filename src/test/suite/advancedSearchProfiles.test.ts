import * as assert from "assert";
import {
  advancedSearchProfileByteLimit,
  advancedSearchProfileRecordFits,
  normalizeAdvancedSearchProfileName,
  normalizeAdvancedSearchProfileDraft,
  advancedSearchQueryKey,
  parseAdvancedSearchProfileQuery,
  parseAdvancedSearchProfileRecord,
  type AdvancedSearchProfileRecord,
} from "../../application/viewer-search/advancedSearchProfiles";
import {
  normalizeAdvancedSearchQuery,
  type AdvancedSearchCondition,
  type AdvancedSearchQuery,
} from "../../application/viewer-search/advancedSearchQuery";

import { appendAdvancedSearchHistory } from "../../presentation/webview/editor/shared/useAdvancedSearchProfiles";

const condition = (
  operand = "",
  changes: Partial<AdvancedSearchCondition> = {},
): AdvancedSearchCondition => ({
  field: "name",
  parameterKey: "",
  operator: "equals",
  operand,
  negated: false,
  ...changes,
});
const query = (operand = "") => ({
  combine: "all",
  conditions: [condition(operand)],
});
const profile = (name: string) => ({ name, query: query() });
const record = (names: readonly string[]) => ({
  version: 1,
  profiles: names.map(profile),
});

const recordAtByteSize = (size: number): AdvancedSearchProfileRecord => {
  const profiles = Array.from({ length: 24 }, (_, i) => ({
    name: String(i),
    query: {
      combine: "all" as const,
      conditions: Array.from({ length: 12 }, () => condition()),
    },
  }));
  const result = { version: 1 as const, profiles };
  let remaining =
    size - new TextEncoder().encode(JSON.stringify(result)).length;
  for (const saved of profiles) {
    saved.query.conditions = saved.query.conditions.map(() => {
      const bytes = Math.min(2048, remaining);
      remaining -= bytes;
      return condition(
        '"'.repeat(Math.floor(bytes / 2)) + "a".repeat(bytes % 2),
      );
    });
  }
  assert.equal(remaining, 0);
  assert.equal(new TextEncoder().encode(JSON.stringify(result)).length, size);
  return result;
};

suite("Advanced search profile schema", () => {
  test("normalizes ordered conditions with strict finite runtime fields", () => {
    const draft = {
      combine: "any",
      conditions: [
        condition("  A ", { parameterKey: "unrelated" }),
        condition("007", {
          field: "parameterEffectiveValue",
          parameterKey: "rg",
        }),
      ],
    };
    const normalized = parseAdvancedSearchProfileQuery(draft);
    assert.deepStrictEqual(normalized, {
      combine: "any",
      conditions: [
        condition("a"),
        condition("7", {
          field: "parameterEffectiveValue",
          parameterKey: "rg",
        }),
      ],
    });
    const invalid = [
      { combine: "and", conditions: [condition()] },
      { combine: "all", conditions: [] },
      {
        combine: "all",
        conditions: Array.from({ length: 13 }, () => condition()),
      },
      {
        combine: "all",
        conditions: [
          condition("x", {
            field: "parameterEffectiveValue",
            parameterKey: "flwf",
          }),
        ],
      },
      { combine: "all", conditions: [condition("", { operator: "contains" })] },
      { combine: "all", conditions: [condition("😀".repeat(513))] },
      { combine: "all", conditions: [{ ...condition(), negated: 1 }] },
      { combine: "all", conditions: [{ ...condition(), path: "/private" }] },
    ];
    for (const value of invalid)
      assert.equal(parseAdvancedSearchProfileQuery(value), undefined);
  });

  test("retains valid bounded operands whose lowercase representation expands on recall", () => {
    const operand = "İ".repeat(1024);
    const draft: AdvancedSearchQuery = {
      combine: "all",
      conditions: [condition(operand)],
    };
    const normalizedSearch = normalizeAdvancedSearchQuery(draft);
    assert.equal(normalizedSearch?.conditions[0].operand.length, 2048);
    const reusable = normalizeAdvancedSearchProfileDraft(draft);
    assert.ok(reusable);
    assert.equal(reusable.conditions[0].operand, operand);
    const persisted = {
      version: 1,
      profiles: [{ name: "Expanded", query: reusable }],
    };
    const recalled = parseAdvancedSearchProfileRecord(
      JSON.parse(JSON.stringify(persisted)),
    );
    assert.ok(recalled);
    assert.deepStrictEqual(
      normalizeAdvancedSearchQuery(recalled.profiles[0].query),
      normalizedSearch,
    );

    const first: AdvancedSearchQuery = {
      combine: "all",
      conditions: [condition("İ".repeat(1023) + "A")],
    };
    const second: AdvancedSearchQuery = {
      combine: "all",
      conditions: [condition("İ".repeat(1023) + "a")],
    };
    const storedFirst = normalizeAdvancedSearchProfileDraft(first);
    const storedSecond = normalizeAdvancedSearchProfileDraft(second);
    assert.ok(storedFirst);
    assert.ok(storedSecond);
    assert.equal(
      advancedSearchQueryKey(storedFirst),
      advancedSearchQueryKey(storedSecond),
    );
    assert.deepStrictEqual(
      appendAdvancedSearchHistory([storedFirst], storedSecond),
      [storedSecond],
    );
    assert.equal(
      normalizeAdvancedSearchProfileDraft({
        combine: "all",
        conditions: [condition(operand + "İ")],
      }),
      undefined,
    );
  });

  test("enforces version, name boundaries, uniqueness and capacity", () => {
    assert.equal(normalizeAdvancedSearchProfileName("  "), undefined);
    const max = "😀".repeat(32);
    assert.equal(normalizeAdvancedSearchProfileName(" " + max + " "), max);
    assert.equal(normalizeAdvancedSearchProfileName(max + "x"), undefined);
    assert.deepStrictEqual(
      parseAdvancedSearchProfileRecord(record([" Alpha "])),
      record(["Alpha"]),
    );
    assert.ok(
      parseAdvancedSearchProfileRecord(
        record(Array.from({ length: 24 }, (_, i) => String(i))),
      ),
    );
    for (const value of [
      { ...record([]), version: 2 },
      record(["Alpha", "alpha"]),
      record(Array.from({ length: 25 }, (_, i) => String(i))),
      { ...record([]), results: ["/private"] },
      {
        version: 1,
        profiles: [
          { name: "bad", query: { combine: "other", conditions: [] } },
        ],
      },
    ])
      assert.equal(parseAdvancedSearchProfileRecord(value), undefined);
  });

  test("keeps only the latest twenty distinct successful queries in order", () => {
    let history: readonly AdvancedSearchQuery[] = [];
    for (let index = 0; index < 21; index++)
      history = appendAdvancedSearchHistory(history, {
        combine: "all",
        conditions: [condition(String(index))],
      });
    assert.deepStrictEqual(
      history.map((item) => item.conditions[0].operand),
      Array.from({ length: 20 }, (_, index) => String(20 - index)),
    );
    history = appendAdvancedSearchHistory(history, {
      combine: "all",
      conditions: [condition("5")],
    });
    assert.equal(history.length, 20);
    assert.equal(history[0].conditions[0].operand, "5");
    assert.equal(
      history.filter((item) => item.conditions[0].operand === "5").length,
      1,
    );
  });

  test("bounds serialized UTF-8 bytes including escaped JSON operand values", () => {
    const exact = recordAtByteSize(advancedSearchProfileByteLimit);
    const excess = recordAtByteSize(advancedSearchProfileByteLimit + 1);
    assert.ok(advancedSearchProfileRecordFits(exact));
    assert.ok(parseAdvancedSearchProfileRecord(exact));
    assert.equal(advancedSearchProfileRecordFits(excess), false);
    assert.equal(parseAdvancedSearchProfileRecord(excess), undefined);
    assert.equal(
      parseAdvancedSearchProfileRecord(
        record([" ".repeat(advancedSearchProfileByteLimit - 1) + "A"]),
      ),
      undefined,
    );
  });
});
