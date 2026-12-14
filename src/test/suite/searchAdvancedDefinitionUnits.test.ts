import * as assert from "assert";
import {
  normalizeAdvancedSearchQuery,
  type AdvancedSearchCondition,
  type AdvancedSearchQuery,
} from "../../application/viewer-search/advancedSearchQuery";
import {
  advancedDefinitionMatches,
  definitionParameterKeys,
} from "../../application/viewer-search/searchAdvancedDefinitionUnits";
import { createFlowTestUnit } from "../support/flowUnits";

const condition = (
  changes: Partial<AdvancedSearchCondition> = {},
): AdvancedSearchCondition => ({
  field: "name",
  operator: "contains",
  operand: "needle",
  negated: false,
  parameterKey: "",
  ...changes,
});

const query = (
  conditions: readonly AdvancedSearchCondition[],
  combine: AdvancedSearchQuery["combine"] = "all",
): AdvancedSearchQuery => ({ combine, conditions });

const matchingPaths = (
  roots: Parameters<typeof advancedDefinitionMatches>[0],
  draft: AdvancedSearchQuery,
): string[] => {
  const valid = normalizeAdvancedSearchQuery(draft);
  assert.ok(valid);
  const steps = [...advancedDefinitionMatches(roots, valid)];
  assert.ok(!steps.includes("fieldLimit"));
  return steps.flatMap((step) =>
    step && step !== "fieldLimit" ? [step.absolutePath] : [],
  );
};

suite("Advanced definition search", () => {
  test("normalizes operands while preserving source spacing, quotes and escapes", () => {
    const first = createFlowTestUnit({
      absolutePath: "/Group/Empty",
      name: "Needle",
      unitType: "j",
      parameters: [
        { key: "cm", value: "" },
        { key: "cm", value: String.raw`"A##B"` },
      ],
    });
    first.comment = " leading ";
    const other = createFlowTestUnit({ absolutePath: "/other" });
    const roots = [first, other];
    const raw = condition({ field: "parameterText", parameterKey: "cm" });
    assert.deepEqual(
      matchingPaths(
        roots,
        query([
          condition({ operand: " NEEDLE " }),
          condition({ field: "absolutePath", operand: "/GROUP/" }),
          condition({ field: "unitType", operator: "equals", operand: "J" }),
          condition({ field: "comment", operand: "leading" }),
          { ...raw, operator: "equals", operand: "  " },
          { ...raw, operator: "equals", operand: String.raw`"a##b"` },
        ]),
      ),
      ["/Group/Empty"],
    );
    assert.deepEqual(
      matchingPaths(roots, query([{ ...raw, operand: "a##b", negated: true }])),
      [],
    );
    assert.deepEqual(
      matchingPaths(
        roots,
        query([
          condition({
            field: "comment",
            operator: "equals",
            operand: "leading",
          }),
        ]),
      ),
      [],
    );
  });

  test("combines true, false and indeterminate and leaves known absent keys unknown", () => {
    const root = createFlowTestUnit({ name: "needle", absolutePath: "/match" });
    const roots = [root];
    const positive = condition();
    const negative = condition({ operand: "other" });
    const missing = condition({
      field: "parameterText",
      parameterKey: "flwf",
      negated: true,
    });
    assert.deepEqual(matchingPaths(roots, query([positive, missing])), []);
    assert.deepEqual(matchingPaths(roots, query([negative, missing])), []);
    assert.deepEqual(matchingPaths(roots, query([positive, missing], "any")), [
      "/match",
    ]);
    assert.deepEqual(
      matchingPaths(roots, query([negative, missing], "any")),
      [],
    );
    assert.deepEqual(
      matchingPaths(roots, query([{ ...negative, negated: true }, positive])),
      ["/match"],
    );
  });

  test("returns an ordered matching path once and keeps registered suggestions in occurrence order", () => {
    const leaf = createFlowTestUnit({
      absolutePath: "/first/leaf",
      name: "needle",
      parameters: [
        { key: "flwf", value: "anything" },
        { key: "made-up", value: "" },
      ],
    });
    const first = createFlowTestUnit({
      absolutePath: "/first",
      name: "needle",
      parameters: [{ key: "cm", value: "" }],
      children: [leaf],
    });
    const last = createFlowTestUnit({
      absolutePath: "/last",
      name: "needle",
      parameters: [
        { key: "cm", value: "same key" },
        { key: "ty", value: "j" },
      ],
    });
    const roots = [first, { ...leaf, name: "duplicate" }, last];
    assert.deepEqual(matchingPaths(roots, query([condition()])), [
      "/first",
      "/first/leaf",
      "/last",
    ]);
    assert.deepEqual([...definitionParameterKeys(roots)].filter(Boolean), [
      "cm",
      "flwf",
      "ty",
    ]);
  });

  test("rejects an unregistered key, blank contains and operands above 1,024 UTF-16 units", () => {
    const invalid = [
      query([]),
      query(Array.from({ length: 13 }, () => condition())),
      query([condition({ operand: "  " })]),
      query([condition({ operand: "😀".repeat(513) })]),
      query([condition({ field: "parameterText", parameterKey: "CM" })]),
    ];
    for (const draft of invalid)
      assert.equal(normalizeAdvancedSearchQuery(draft), undefined);
    assert.ok(
      normalizeAdvancedSearchQuery(
        query([condition({ operand: "😀".repeat(512) })]),
      ),
    );
  });
});
