import {
  resolveJobnetSearchScope,
  resolveSearchJobnetChain,
  type SearchJobnetChain,
} from "../../domain/models/parameters/advancedSearchParameterFacts";
import type { AjsParameter } from "../../domain/models/ajs/AjsDocument";
import { isParamSymbol } from "../../domain/values/AjsType";
import type { FlowGraphUnitDto } from "../flow-graph/flowGraphDocument";
import {
  isInterpreted,
  compareInterpreted,
  collectFactParameter,
  explicitType,
  type FactContext,
  advancedSearchSelectedFieldLimit,
  type AdvancedSearchCondition,
  type AdvancedSearchQuery,
} from "./advancedSearchQuery";
import {
  definitionSearchUnitSteps,
  type DefinitionSearchResult,
} from "./searchDefinitionUnits";

const suggestionStepLimit = 5_000;
const suggestionKeyLimit = 64;

type Truth = boolean | undefined;
type FieldTruth = Truth | "fieldLimit";
export type AdvancedDefinitionSearchResult = DefinitionSearchResult &
  Readonly<{ unitType: FlowGraphUnitDto["unitType"] }>;
type SearchStep = AdvancedDefinitionSearchResult | "fieldLimit" | undefined;

const compareText = (
  text: string,
  { operator, operand }: AdvancedSearchCondition,
): boolean =>
  operator === "equals" ? text === operand : text.includes(operand);

const compareField = (
  field: string | undefined,
  condition: AdvancedSearchCondition,
): boolean | undefined | "fieldLimit" => {
  if (field === undefined) return undefined;
  if (field.length > advancedSearchSelectedFieldLimit) return "fieldLimit";
  return compareText(field.toLowerCase(), condition);
};

const keepOccurrence = (
  prior: FieldTruth,
  current: FieldTruth,
): boolean | undefined | "fieldLimit" => {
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
  interpreted: boolean;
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
): boolean | undefined | "fieldLimit" =>
  fixedField(condition.field)
    ? compareField(unit[condition.field], condition)
    : undefined;

const fixedFields = ["name", "absolutePath", "unitType", "comment"] as const;
const fixedField = (
  field: AdvancedSearchCondition["field"],
): field is (typeof fixedFields)[number] =>
  fixedFields.some((key) => key === field);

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
  { absolutePath, name, unitType }: FlowGraphUnitDto,
  query: AdvancedSearchQuery,
  values: FieldTruth[],
): SearchStep => {
  if (values.includes("fieldLimit")) return "fieldLimit";
  const truths = values.map((value, index) =>
    applyNegation(value, query.conditions[index].negated),
  );
  return combineConditions(truths, query.combine) === true
    ? { absolutePath, name, unitType }
    : undefined;
};

type UnitFacts = Map<string, AjsParameter[]>;
type Parent = { id: string; chain?: SearchJobnetChain };

const parentChain = (
  unit: FlowGraphUnitDto,
  parent?: Parent,
): SearchJobnetChain | undefined =>
  parent?.id === unit.parentId ? parent?.chain : undefined;

const groupMember = (unit: FlowGraphUnitDto, parent?: Parent): boolean =>
  parent
    ? parentChain(unit, parent)?.kind === "group"
    : unit.parentId === undefined;

const interpretConditions = (
  values: FieldTruth[],
  query: SearchConditions,
  context: FactContext,
): void => {
  query.conditions.forEach((condition, index) => {
    if (isInterpreted(condition))
      values[index] = compareInterpreted(condition, context);
  });
};

function* scanParameters(
  unit: FlowGraphUnitDto,
  query: SearchConditions,
  values: FieldTruth[],
): Generator<SearchStep, UnitFacts> {
  const facts: UnitFacts = new Map();
  for (const parameter of unit.parameters) {
    compareOccurrence(values, query, parameter);
    if (query.interpreted) collectFactParameter(facts, parameter);
    yield undefined;
  }
  return facts;
}

const generationParameters = (facts: UnitFacts): readonly AjsParameter[] =>
  facts.get("rg") ?? [];

function* compareUnit(
  unit: FlowGraphUnitDto,
  query: SearchConditions,
  parent?: Parent,
): Generator<SearchStep, SearchJobnetChain | undefined> {
  const values = query.conditions.map((condition) =>
    initialConditionValue(unit, condition),
  );
  const facts =
    query.parameterIndexes.size || query.interpreted
      ? yield* scanParameters(unit, query, values)
      : new Map<string, AjsParameter[]>();
  const unitType = explicitType(unit, facts);
  const scope = resolveJobnetSearchScope(parentChain(unit, parent));
  interpretConditions(values, query, { facts, unitType, scope });
  yield unitResult(unit, query, values);
  return resolveSearchJobnetChain({
    type: unitType,
    groupMember: groupMember(unit, parent),
    scope,
    rg: generationParameters(facts),
  });
}

type SearchLevel = { units: Iterator<FlowGraphUnitDto>; parent?: Parent };

const childLevel = (
  unit: FlowGraphUnitDto,
  chain?: SearchJobnetChain,
): SearchLevel => ({
  units: unit.children.values(),
  parent: { id: unit.id, chain },
});

function* interpretedUnitSteps(
  roots: readonly FlowGraphUnitDto[],
  query: SearchConditions,
): Generator<SearchStep> {
  const levels: SearchLevel[] = [{ units: roots.values() }];
  const visited = new Set<string>();
  while (levels.length) yield* advanceLevel(levels, visited, query);
}

function* compareUniqueUnit(
  unit: FlowGraphUnitDto,
  visited: Set<string>,
  context: { query: SearchConditions; parent?: Parent },
): Generator<SearchStep, SearchJobnetChain | undefined> {
  if (visited.has(unit.absolutePath)) {
    yield undefined;
    return undefined;
  }
  visited.add(unit.absolutePath);
  return yield* compareUnit(unit, context.query, context.parent);
}

function* advanceLevel(
  levels: SearchLevel[],
  visited: Set<string>,
  query: SearchConditions,
): Generator<SearchStep> {
  const { units, parent } = levels[levels.length - 1];
  const next = units.next();
  if (next.done) {
    levels.pop();
    yield undefined;
    return;
  }
  const unit = next.value;
  const chain = yield* compareUniqueUnit(unit, visited, { query, parent });
  if (unit.children.length) levels.push(childLevel(unit, chain));
}

export function* advancedDefinitionMatches(
  roots: readonly FlowGraphUnitDto[],
  query: AdvancedSearchQuery,
): Generator<SearchStep> {
  const indexed = {
    ...query,
    parameterIndexes: indexParameterConditions(query.conditions),
    interpreted: query.conditions.some(isInterpreted),
  };
  yield* interpretedUnitSteps(roots, indexed);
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
