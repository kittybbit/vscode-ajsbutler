import type {
  AjsParameter,
  AjsUnitType,
} from "../../domain/models/ajs/AjsDocument";
import { isParamSymbol, isTySymbol } from "../../domain/values/AjsType";
import {
  advancedSearchOrigins,
  advancedSearchParameterKeys,
  type AdvancedSearchParameterFact,
  resolveAdvancedSearchParameterFact,
  type AdvancedSearchParameterKey,
  type JobnetSearchScope,
} from "../../domain/models/parameters/advancedSearchParameterFacts";
import { normalizeDefinitionSearchQuery } from "./searchDefinitionUnits";

export { advancedSearchOrigins };
export const advancedSearchFields = [
  "name",
  "absolutePath",
  "unitType",
  "comment",
  "parameterText",
  "parameterPresence",
  "parameterOrigin",
  "parameterEffectiveValue",
] as const;

export type AdvancedSearchCondition = Readonly<{
  field: (typeof advancedSearchFields)[number];
  parameterKey: string;
  operator: "contains" | "equals" | "present" | "missing" | "origin";
  operand: string;
  negated: boolean;
}>;

export type AdvancedSearchQuery = Readonly<{
  combine: "all" | "any";
  conditions: readonly AdvancedSearchCondition[];
}>;

export const advancedSearchConditionLimit = 12;
const operandLimit = 1_024;

const interpretedKeys = {
  parameterPresence: advancedSearchParameterKeys,
  parameterOrigin: advancedSearchParameterKeys,
  parameterEffectiveValue: ["flwc", "rg"],
} as const;

export const interpretedParameterKeys = (
  field: AdvancedSearchCondition["field"],
): readonly string[] =>
  field in interpretedKeys
    ? interpretedKeys[field as keyof typeof interpretedKeys]
    : [];

const interpretedOperators = {
  parameterPresence: ["present", "missing"],
  parameterOrigin: ["origin"],
  parameterEffectiveValue: ["equals"],
} as const;

export const advancedSearchOperators = (
  field: AdvancedSearchCondition["field"],
): readonly AdvancedSearchCondition["operator"][] =>
  interpretedOperators[field as keyof typeof interpretedOperators] ?? [
    "contains",
    "equals",
  ];

const validKey = ({
  field,
  parameterKey,
}: AdvancedSearchCondition): boolean => {
  const keys = interpretedParameterKeys(field);
  if (keys.length) return keys.includes(parameterKey);
  return field !== "parameterText" || isParamSymbol(parameterKey);
};

const validField = ({ field, operator }: AdvancedSearchCondition): boolean =>
  advancedSearchFields.includes(field) &&
  advancedSearchOperators(field).includes(operator);

const operandValidators = {
  origin: (operand: string) =>
    advancedSearchOrigins.some((origin) => origin === operand),
  contains: (operand: string) => Boolean(operand.trim()),
};

const validOperand = ({
  operator,
  operand,
}: AdvancedSearchCondition): boolean =>
  operand.length <= operandLimit &&
  (operandValidators[operator as keyof typeof operandValidators]?.(operand) ??
    true);

const validConditionCount = (count: number): boolean =>
  count >= 1 && count <= advancedSearchConditionLimit;

const validConditions = (
  conditions: AdvancedSearchQuery["conditions"],
): boolean =>
  conditions.every(validField) &&
  conditions.every(validKey) &&
  conditions.every(validOperand);

const normalizeGenerationOperand = (operand: string): string =>
  operand.replace(/^0+(?=\d+$)/, "");

const normalizeValueOperand = ({
  field,
  parameterKey,
  operand,
}: AdvancedSearchCondition): string => {
  const normalized = normalizeDefinitionSearchQuery(operand);
  return field === "parameterEffectiveValue" && parameterKey === "rg"
    ? normalizeGenerationOperand(normalized)
    : normalized;
};

const normalizeOperand = (condition: AdvancedSearchCondition): string => {
  if (condition.operator === "origin") return condition.operand;
  return condition.field === "parameterPresence"
    ? ""
    : normalizeValueOperand(condition);
};

const normalizeCondition = ({
  field,
  parameterKey,
  operator,
  operand,
  negated,
}: AdvancedSearchCondition): AdvancedSearchCondition => ({
  field,
  parameterKey,
  operator,
  negated,
  operand: normalizeOperand({
    field,
    parameterKey,
    operator,
    operand,
    negated,
  }),
});

export const normalizeAdvancedSearchQuery = ({
  combine,
  conditions,
}: AdvancedSearchQuery): AdvancedSearchQuery | undefined => {
  if (!validConditionCount(conditions.length)) return undefined;
  if (!validConditions(conditions)) return undefined;
  return { combine, conditions: conditions.map(normalizeCondition) };
};

export type FactContext = {
  facts: ReadonlyMap<string, readonly AjsParameter[]>;
  unitType?: AjsUnitType;
  scope: JobnetSearchScope;
};

export const compareInterpreted = (
  condition: AdvancedSearchCondition,
  { facts, unitType, scope }: FactContext,
): boolean | undefined | "fieldLimit" => {
  const key = condition.parameterKey as AdvancedSearchParameterKey;
  const parameters = facts.get(key) ?? [];
  if (
    parameters.some(
      ({ value }) => value.length > advancedSearchSelectedFieldLimit,
    )
  )
    return "fieldLimit";
  const fact = resolveAdvancedSearchParameterFact(key, {
    unitType,
    parameters,
    scope,
  });
  return compareAdvancedSearchParameterFact(fact, condition);
};

export const isInterpreted = ({ field }: AdvancedSearchCondition): boolean =>
  interpretedParameterKeys(field).length > 0;

export const advancedSearchSelectedFieldLimit = 16_384;

type FactComparison = { operator: string; operand: string; negated: boolean };

const compareOrigin = (
  fact: AdvancedSearchParameterFact,
  condition: FactComparison,
): boolean | undefined => {
  if (
    condition.negated &&
    ["unknown", "notApplicable", "uninterpretable"].includes(fact.origin)
  )
    return undefined;
  return fact.origin === condition.operand;
};

const inverseDeclaration = ({
  declared,
}: AdvancedSearchParameterFact): boolean | undefined =>
  declared === undefined ? undefined : !declared;

const compareValue = (
  { value }: AdvancedSearchParameterFact,
  { operand }: FactComparison,
): boolean | undefined => (value === undefined ? undefined : value === operand);

const factComparisons: Record<
  string,
  (
    fact: AdvancedSearchParameterFact,
    condition: FactComparison,
  ) => boolean | undefined
> = {
  present: (fact) => fact.declared,
  missing: inverseDeclaration,
  origin: compareOrigin,
  equals: compareValue,
};

const compareAdvancedSearchParameterFact = (
  fact: AdvancedSearchParameterFact,
  condition: FactComparison,
): boolean | undefined =>
  factComparisons[condition.operator]?.(fact, condition);

const retainOccurrence = (
  selected: AjsParameter[],
  parameter: AjsParameter,
): void => {
  if (selected.length < 2) selected.push(parameter);
  if (parameter.value.length > advancedSearchSelectedFieldLimit)
    selected[selected.length - 1] = parameter;
};

const factKeys = new Set<string>(["ty", ...advancedSearchParameterKeys]);
export const collectFactParameter = (
  facts: Map<string, AjsParameter[]>,
  parameter: AjsParameter,
): void => {
  if (!factKeys.has(parameter.key)) return;
  const selected = facts.get(parameter.key) ?? [];
  retainOccurrence(selected, parameter);
  facts.set(parameter.key, selected);
};

export const explicitType = (
  unit: { unitType: AjsUnitType },
  facts: Map<string, AjsParameter[]>,
): AjsUnitType | undefined => {
  const types = facts.get("ty") ?? [];
  const value = types[0]?.value;
  return types.length === 1 && isTySymbol(value) && value === unit.unitType
    ? value
    : undefined;
};
