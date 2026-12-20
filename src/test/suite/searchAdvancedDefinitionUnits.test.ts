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
import { toFlowGraphDocumentDto } from "../../application/flow-graph/flowGraphDocument";
import { parseAjsDocumentForTest, testAjsParser } from "../support/parseAjs";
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

  test("searches parsed file monitoring declarations and effective origins without treating invalid types as applicable", () => {
    const roots = toFlowGraphDocumentDto(
      parseAjsDocumentForTest(`
      unit=group,,; {ty=g;
        unit=jobnet,,; {ty=n;
          unit=default,,; {ty=flwj; flwf="a##b#"c";}
          unit=missing,,; {ty=rflwj;}
          unit=bare,,; {ty=flwj; flwf=bare; flwc=c:d;}
          unit=empty,,; {ty=flwj; flwf="";}
          unit=repeated,,; {ty=flwj; flwf="a"; flwf="b"; flwc=c; flwc=c;}
          unit=normal,,; {ty=j;}
        }
      }`),
    ).rootUnits;
    const fallback = createFlowTestUnit({
      unitType: "flwj",
      absolutePath: "/fallback",
    });
    const retained = [...roots, fallback];
    const find = (changes: Partial<AdvancedSearchCondition>) =>
      matchingPaths(retained, query([condition(changes)]));
    const path = (name: string) => "/group/jobnet/" + name;
    assert.deepEqual(
      find({
        field: "parameterPresence",
        parameterKey: "flwf",
        operator: "missing",
      }),
      [path("missing")],
    );
    assert.deepEqual(
      find({
        field: "parameterPresence",
        parameterKey: "flwf",
        operator: "present",
      }),
      ["default", "bare", "empty", "repeated"].map(path),
    );
    assert.deepEqual(
      find({
        field: "parameterOrigin",
        parameterKey: "flwf",
        operator: "origin",
        operand: "explicit",
      }),
      [path("default")],
    );
    assert.deepEqual(
      find({
        field: "parameterOrigin",
        parameterKey: "flwf",
        operator: "origin",
        operand: "uninterpretable",
      }),
      ["bare", "empty", "repeated"].map(path),
    );
    assert.deepEqual(
      find({
        field: "parameterEffectiveValue",
        parameterKey: "flwc",
        operator: "equals",
        operand: "c",
        negated: true,
      }),
      [path("bare")],
    );
    assert.equal(testAjsParser.parse("unit=broken,,; {ty=flwj;").ok, false);
  });

  test("proves generation origins from actual explicit group and jobnet ancestry", () => {
    const roots = toFlowGraphDocumentDto(
      parseAjsDocumentForTest(`
      unit=group,,; {ty=g;
        unit=sub,,; {ty=g;
          unit=root,,; {ty=n; rg=007;
            unit=child,,; {ty=n;
              unit=bad,,; {ty=n; rg=3;}
            }
          }
          unit=default,,; {ty=n; unit=child,,; {ty=n;}}
          unit=bad,,; {ty=n; rg=0; unit=child,,; {ty=n;}}
        }
      }`),
    ).rootUnits;
    const group = roots[0];
    const sub = group.children[0];
    const find = (changes: Partial<AdvancedSearchCondition>, source = roots) =>
      matchingPaths(
        source,
        query([condition({ parameterKey: "rg", ...changes })]),
      );
    const origin = { field: "parameterOrigin", operator: "origin" } as const;
    assert.deepEqual(find({ ...origin, operand: "inherited" }), [
      "/group/sub/root/child",
      "/group/sub/default/child",
    ]);
    assert.deepEqual(find({ ...origin, operand: "uninterpretable" }), [
      "/group/sub/root/child/bad",
      "/group/sub/bad",
      "/group/sub/bad/child",
    ]);
    assert.deepEqual(
      find({ field: "parameterPresence", operator: "missing" }),
      ["/group/sub/default"],
    );
    assert.deepEqual(
      find({
        field: "parameterEffectiveValue",
        operator: "equals",
        operand: "007",
      }),
      ["/group/sub/root", "/group/sub/root/child"],
    );
    for (const broken of [
      { ...group, parameters: [] },
      { ...group, parameters: [{ key: "ty", value: "mg" }] },
      {
        ...group,
        parameters: [
          { key: "ty", value: "g" },
          { key: "ty", value: "g" },
        ],
      },
      { ...group, children: [{ ...sub, parentId: "/wrong" }] },
    ])
      assert.deepEqual(find({ ...origin, operand: "inherited" }, [broken]), []);
    assert.deepEqual(
      find({ ...origin, operand: "explicit" }, [sub.children[0]]),
      [],
    );
  });

  test("rejects unsupported interpreted key/operator combinations", () => {
    for (const changes of [
      {
        field: "parameterEffectiveValue",
        parameterKey: "flwf",
        operator: "equals",
      },
      { field: "parameterPresence", parameterKey: "cm", operator: "present" },
      { field: "parameterOrigin", parameterKey: "rg", operator: "contains" },
      {
        field: "parameterOrigin",
        parameterKey: "rg",
        operator: "origin",
        operand: "wrong",
      },
    ] as const)
      assert.equal(
        normalizeAdvancedSearchQuery(query([condition(changes)])),
        undefined,
      );
  });
});
