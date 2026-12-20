import * as assert from "assert";
import {
  resolveAdvancedSearchParameterFact,
  type AdvancedSearchParameterKey,
  type AdvancedSearchFactInput,
} from "../../domain/models/parameters/advancedSearchParameterFacts";

const fact = (
  key: AdvancedSearchParameterKey,
  unitType: AdvancedSearchFactInput["unitType"],
  parameters: AdvancedSearchFactInput["parameters"],
  scope?: AdvancedSearchFactInput["scope"],
) => resolveAdvancedSearchParameterFact(key, { unitType, parameters, scope });

const file = (value: string) => ({ key: "flwf", value });
const condition = (value: string) => ({ key: "flwc", value });
const rg = (value: string) => ({ key: "rg", value });
const root = { kind: "root" } as const;

suite("Advanced search parameter facts", () => {
  test("distinguishes file declaration from applicability and decoded byte length", () => {
    assert.deepEqual(fact("flwf", undefined, []), { origin: "unknown" });
    assert.deepEqual(fact("flwf", "j", []), { origin: "notApplicable" });
    assert.deepEqual(fact("flwf", "flwj", []), {
      declared: false,
      origin: "unset",
    });
    for (const value of ['"a"', '"#""', '"##"', '"' + "あ".repeat(85) + '"'])
      assert.deepEqual(
        fact("flwf", "rflwj", [file(value)]),
        { declared: true, origin: "explicit" },
        value,
      );
    for (const value of [
      "",
      "bare",
      '""',
      '"#x"',
      '"a"\n',
      '"a"b"',
      '"' + "あ".repeat(85) + 'x"',
    ])
      assert.deepEqual(
        fact("flwf", "flwj", [file(value)]),
        { declared: true, origin: "uninterpretable" },
        value,
      );
    assert.deepEqual(fact("flwf", "flwj", [file('"a"'), file('"a"')]), {
      declared: true,
      origin: "uninterpretable",
    });
  });

  test("distinguishes monitoring conditions from defaults and invalid or repeated values", () => {
    assert.deepEqual(fact("flwc", "flwj", []), {
      declared: false,
      origin: "default",
      value: "c",
    });
    for (const value of ["c", "c:d", "c:d:s", "c:d:m"])
      assert.deepEqual(fact("flwc", "flwj", [condition(value)]), {
        declared: true,
        origin: "explicit",
        value,
      });
    for (const value of ["", "d", '"c"', "C", "c\n"])
      assert.deepEqual(fact("flwc", "flwj", [condition(value)]), {
        declared: true,
        origin: "uninterpretable",
      });
    assert.deepEqual(fact("flwc", "flwj", [condition("c"), condition("c")]), {
      declared: true,
      origin: "uninterpretable",
    });
  });

  test("normalizes root generation boundaries and inherits only an interpretable root", () => {
    assert.deepEqual(fact("rg", "n", []), { origin: "unknown" });
    const fallback = fact("rg", "n", [], root);
    assert.deepEqual(fallback, {
      declared: false,
      origin: "default",
      value: "1",
    });
    for (const [value, expected] of [
      ["001", "1"],
      ["999", "999"],
    ])
      assert.deepEqual(fact("rg", "n", [rg(value)], root), {
        declared: true,
        origin: "explicit",
        value: expected,
      });
    for (const value of ["0", "1000", "1.0", "-1", '"1"', "", "1\n"])
      assert.deepEqual(fact("rg", "n", [rg(value)], root), {
        declared: true,
        origin: "uninterpretable",
      });
    const duplicate = fact("rg", "n", [rg("1"), rg("1")], root);
    assert.deepEqual(duplicate, { declared: true, origin: "uninterpretable" });
    assert.deepEqual(fact("rg", "n", [], { kind: "nested", root: fallback }), {
      origin: "inherited",
      value: "1",
    });
    assert.equal(
      fact("rg", "n", [rg("1")], { kind: "nested", root: fallback }).origin,
      "uninterpretable",
    );
    assert.equal(
      fact("rg", "n", [], { kind: "nested", root: duplicate }).origin,
      "uninterpretable",
    );
  });
});
