import type { FlowGraphUnitDto } from "../flow-graph/flowGraphDocument";

export type DefinitionSearchResult = Readonly<{
  absolutePath: string;
  name: string;
}>;

export const normalizeDefinitionSearchQuery = (value: string): string =>
  value.trim().toLowerCase();

export const compileDefinitionSearchPattern = (
  source: string,
): RegExp | undefined => {
  try {
    return new RegExp(source, "iu");
  } catch {
    return undefined;
  }
};

export const matchesDefinitionSearchField = (
  pattern: RegExp,
  field: string,
): boolean => pattern.test(field);

type SearchLevels = Array<Iterator<FlowGraphUnitDto>>;

// Yield unwind and duplicate visits as checkpoints for the worker client.
const takeUnit = (levels: SearchLevels): FlowGraphUnitDto | undefined => {
  const next = levels[levels.length - 1].next();
  if (next.done) {
    levels.pop();
    return undefined;
  }
  const unit = next.value;
  if (unit.children.length) levels.push(unit.children.values());
  return unit;
};

const claimUnit = (
  unit: FlowGraphUnitDto | undefined,
  visited: Set<string>,
): FlowGraphUnitDto | undefined => {
  if (!unit || visited.has(unit.absolutePath)) return undefined;
  visited.add(unit.absolutePath);
  return unit;
};

export function* definitionSearchUnitSteps(
  roots: readonly FlowGraphUnitDto[],
): Generator<FlowGraphUnitDto | undefined> {
  const levels: SearchLevels = [roots.values()];
  const visited = new Set<string>();
  while (levels.length) yield claimUnit(takeUnit(levels), visited);
}

const fixedUnitFields = ({
  name,
  absolutePath,
  comment,
}: FlowGraphUnitDto): string[] =>
  typeof comment === "string"
    ? [name, absolutePath, comment]
    : [name, absolutePath];

function* unitSearchFields(unit: FlowGraphUnitDto): Generator<string> {
  yield* fixedUnitFields(unit);
  for (const { value } of unit.parameters) yield value;
}

export type DefinitionSearchField = Readonly<{
  unit: DefinitionSearchResult;
  token: number;
  text: string;
}>;

function* fieldsForUnit(
  unit: FlowGraphUnitDto,
  token: number,
): Generator<DefinitionSearchField> {
  const { absolutePath, name } = unit;
  const result = { absolutePath, name };
  for (const text of unitSearchFields(unit))
    yield { unit: result, token, text };
}

export function* definitionSearchFields(
  roots: readonly FlowGraphUnitDto[],
): Generator<DefinitionSearchField | undefined> {
  let token = 0;
  for (const unit of definitionSearchUnitSteps(roots)) {
    if (unit) yield* fieldsForUnit(unit, ++token);
    else yield undefined;
  }
}

const unitMatchesLiteral = (unit: FlowGraphUnitDto, query: string): boolean => {
  const matches = (field: string) => field.toLowerCase().includes(query);
  return (
    fixedUnitFields(unit).some(matches) ||
    unit.parameters.some(({ value }) => matches(value))
  );
};

const recordLiteralMatch = (
  results: DefinitionSearchResult[],
  unit: FlowGraphUnitDto | undefined,
  query: string,
): void => {
  if (!unit || !unitMatchesLiteral(unit, query)) return;
  const { absolutePath, name } = unit;
  results.push({ absolutePath, name });
};

const collectLiteralMatches = (
  roots: readonly FlowGraphUnitDto[],
  query: string,
): DefinitionSearchResult[] => {
  const results: DefinitionSearchResult[] = [];
  for (const unit of definitionSearchUnitSteps(roots))
    recordLiteralMatch(results, unit, query);
  return results;
};

export const searchDefinitionUnits = (
  roots: readonly FlowGraphUnitDto[],
  normalizedQuery: string,
): DefinitionSearchResult[] =>
  normalizedQuery ? collectLiteralMatches(roots, normalizedQuery) : [];
