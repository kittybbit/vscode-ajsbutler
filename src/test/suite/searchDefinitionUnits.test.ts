import * as assert from "assert";
import type { FlowGraphUnitDto } from "../../application/flow-graph/flowGraphDocument";
import {
  compileDefinitionSearchPattern,
  definitionSearchFields,
  matchesDefinitionSearchField,
  normalizeDefinitionSearchQuery,
  searchDefinitionUnits,
} from "../../application/viewer-search/searchDefinitionUnits";
import { createFlowTestUnit } from "../support/flowUnits";

const unit = (
  absolutePath: string,
  fields?: Partial<FlowGraphUnitDto>,
): FlowGraphUnitDto => createFlowTestUnit({ absolutePath, ...fields });

const paths = (roots: readonly FlowGraphUnitDto[], query: string): string[] =>
  searchDefinitionUnits(roots, normalizeDefinitionSearchQuery(query)).map(
    (result) => result.absolutePath,
  );

suite("Search loaded definition units", () => {
  test("matches individual definition fields as case-insensitive literals", () => {
    const root = unit("/Main/Unit", {
      name: "Rename.Me",
      parameters: [{ key: "ignored-key", value: "Run  [X]+" }],
    });
    root.comment = "Operator note";
    assert.deepEqual(paths([root], "  RENAME.ME  "), [root.absolutePath]);
    assert.deepEqual(paths([root], "/main/unit"), [root.absolutePath]);
    assert.deepEqual(paths([root], "operator"), [root.absolutePath]);
    assert.deepEqual(paths([root], "run  [x]+"), [root.absolutePath]);
    for (const query of [
      " ",
      "run [x]+",
      "name.*",
      "ignored-key",
      "note Run",
    ]) {
      assert.deepEqual(paths([root], query), [], query);
    }
  });

  test("returns definition pre-order and evaluates each path at most once", () => {
    const leaf = unit("/Match/Leaf", { name: "Match" });
    const first = unit("/Match", { name: "Match", children: [leaf] });
    const descendant = unit("/Match/Leaf/Child", { name: "Unique descendant" });
    const duplicate = unit(leaf.absolutePath, {
      name: "Only duplicate",
      children: [descendant],
    });
    const last = unit("/Last", {
      parameters: [{ key: "command", value: "match" }],
    });
    assert.deepEqual(paths([first, duplicate, last], "match"), [
      first.absolutePath,
      leaf.absolutePath,
      descendant.absolutePath,
      last.absolutePath,
    ]);
    assert.deepEqual(paths([first, duplicate, last], "Only duplicate"), []);
    assert.deepEqual(searchDefinitionUnits([first], "leaf"), [
      { absolutePath: leaf.absolutePath, name: leaf.name },
    ]);
  });

  test("handles a deep definition without recursion or unbounded matches", () => {
    let tree = unit("/target", { name: "deep result" });
    for (let index = 0; index < 15_000; index += 1) {
      tree = unit(`/branch-${index}`, { children: [tree] });
    }
    assert.deepEqual(paths([tree], "deep result"), ["/target"]);
  });

  test("evaluates raw fields with ECMAScript Unicode semantics in pre-order", () => {
    const leaf = unit("/Main/Leaf", { name: "Leaf[1]" });
    const root = unit("/Main", { name: "Operator", children: [leaf] });
    root.comment = "note";
    leaf.comment = "  Kelvin  ";
    const duplicate = unit(leaf.absolutePath, {
      name: "duplicate",
      children: [
        unit("/Child", {
          parameters: [{ key: "secret-key", value: "Line\nValue" }],
        }),
      ],
    });
    const patterns = new Map([
      [
        String.raw`^(leaf\[1\]|/main|line\svalue)$`,
        ["/Main", "/Main/Leaf", "/Child"],
      ],
      ["^  kelvin  $", ["/Main/Leaf"]],
      ["^kelvin$", []],
      ["Operator.*note", []],
      ["secret-key|duplicate", []],
      ["/literal/", []],
    ]);
    for (const [pattern, expected] of patterns) {
      const expression = compileDefinitionSearchPattern(pattern);
      assert.ok(expression);
      const hits = new Set<string>();
      for (const field of definitionSearchFields([root, duplicate])) {
        if (field && matchesDefinitionSearchField(expression, field.text))
          hits.add(field.unit.absolutePath);
      }
      assert.deepStrictEqual([...hits], expected, pattern);
    }
    assert.equal(compileDefinitionSearchPattern("["), undefined);
  });
});
