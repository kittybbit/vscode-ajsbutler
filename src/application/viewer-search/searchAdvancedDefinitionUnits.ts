import { isParamSymbol } from "../../domain/values/AjsType";
import type { FlowGraphUnitDto } from "../flow-graph/flowGraphDocument";
import type {
  AdvancedSearchCondition,
  AdvancedSearchQuery,
} from "./advancedSearchQuery";
import {
  definitionSearchUnitSteps,
  type DefinitionSearchResult,
} from "./searchDefinitionUnits";

const selectedFieldLimit = 16_384;
const suggestionStepLimit = 5_000;
const suggestionKeyLimit = 64;

type Truth = boolean | undefined;
type FieldTruth = Truth | "fieldLimit";
type SearchStep = DefinitionSearchResult | "fieldLimit" | undefined;

const compareText = (
  text: string,
  { operator, operand }: AdvancedSearchCondition,
): boolean =>
  operator === "equals" ? text === operand : text.includes(operand);

const compareField = (
  field: string | undefined,
  condition: AdvancedSearchCondition,
): FieldTruth => {
  if (field === undefined) return undefined;
  if (field.length > selectedFieldLimit) return "fieldLimit";
  return compareText(field.toLowerCase(), condition);
};

const keepOccurrence = (prior: FieldTruth, current: FieldTruth): FieldTruth => {
  if (current === "fieldLimit") return current;
  return prior || current;
};

const applyNegation = (value: FieldTruth, negated: boolean): Truth =>
  typeof value === "boolean" ? value !== negated : undefined;

const combineConditions = (
  values: Truth[],
  combine: AdvancedSearchQuery["combine"],
): Truth => {
  const decisive = combine === "any";
  if (values.includes(decisive)) return decisive;
  return values.includes(undefined) ? undefined : !decisive;
};

type SearchConditions = AdvancedSearchQuery & {
  parameterIndexes: ReadonlyMap<string, number[]>;
};

const indexParameterConditions = (
  conditions: AdvancedSearchQuery["conditions"],
) => {
  const indexes = new Map<string, number[]>();
  conditions.forEach(({ field, parameterKey }, index) => {
    if (field !== "parameterText") return;
    const current = indexes.get(parameterKey) ?? [];
    current.push(index);
    indexes.set(parameterKey, current);
  });
  return indexes;
};

const initialConditionValue = (
  unit: FlowGraphUnitDto,
  condition: AdvancedSearchCondition,
): FieldTruth =>
  condition.field === "parameterText"
    ? undefined
    : compareField(unit[condition.field], condition);

const compareOccurrence = (
  values: FieldTruth[],
  query: SearchConditions,
  { key, value }: FlowGraphUnitDto["parameters"][number],
): void => {
  for (const index of query.parameterIndexes.get(key) ?? []) {
    const occurrence = compareField(value, query.conditions[index]);
    values[index] = keepOccurrence(values[index], occurrence);
  }
};

const unitResult = (
  { absolutePath, name }: FlowGraphUnitDto,
  query: AdvancedSearchQuery,
  values: FieldTruth[],
): SearchStep => {
  if (values.includes("fieldLimit")) return "fieldLimit";
  const truths = values.map((value, index) =>
    applyNegation(value, query.conditions[index].negated),
  );
  return combineConditions(truths, query.combine) === true
    ? { absolutePath, name }
    : undefined;
};

function* compareUnit(
  unit: FlowGraphUnitDto,
  query: SearchConditions,
): Generator<SearchStep> {
  const values = query.conditions.map((condition) =>
    initialConditionValue(unit, condition),
  );
  if (query.parameterIndexes.size) {
    for (const parameter of unit.parameters) {
      compareOccurrence(values, query, parameter);
      yield undefined;
    }
  }
  yield unitResult(unit, query, values);
}

export function* advancedDefinitionMatches(
  roots: readonly FlowGraphUnitDto[],
  query: AdvancedSearchQuery,
): Generator<SearchStep> {
  const indexed = {
    ...query,
    parameterIndexes: indexParameterConditions(query.conditions),
  };
  for (const unit of definitionSearchUnitSteps(roots)) {
    if (unit) yield* compareUnit(unit, indexed);
    else yield undefined;
  }
}

function* parameterKeys(unit: FlowGraphUnitDto): Generator<string> {
  for (const { key } of unit.parameters) yield key;
}

function* definitionKeys(
  roots: readonly FlowGraphUnitDto[],
): Generator<string | undefined> {
  for (const unit of definitionSearchUnitSteps(roots)) {
    yield undefined;
    if (unit) yield* parameterKeys(unit);
  }
}

const recordKey = (keys: Set<string>, key: string = ""): string | undefined => {
  if (!isParamSymbol(key)) return undefined;
  const count = keys.size;
  keys.add(key);
  return keys.size === count ? undefined : key;
};

const suggestionLimitReached = (steps: number, keys: number): boolean =>
  steps >= suggestionStepLimit || keys >= suggestionKeyLimit;

export function* definitionParameterKeys(
  roots: readonly FlowGraphUnitDto[],
): Generator<string | undefined> {
  const keys = new Set<string>();
  let steps = 0;
  for (const key of definitionKeys(roots)) {
    yield recordKey(keys, key);
    if (suggestionLimitReached(++steps, keys.size)) return;
  }
}
