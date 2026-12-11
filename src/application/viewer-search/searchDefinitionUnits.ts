import type { FlowGraphUnitDto } from "../flow-graph/flowGraphDocument";

export type DefinitionSearchResult = Readonly<{
  absolutePath: string;
  name: string;
}>;

export const normalizeDefinitionSearchQuery = (value: string): string =>
  value.trim().toLowerCase();

const unitMatches = (unit: FlowGraphUnitDto, query: string): boolean => {
  const fields = [unit.name, unit.absolutePath, unit.comment];
  return (
    fields.some((field) => field?.toLowerCase().includes(query)) ||
    unit.parameters.some(({ value }) => value.toLowerCase().includes(query))
  );
};

const appendInReverseOrder = (
  stack: FlowGraphUnitDto[],
  units: readonly FlowGraphUnitDto[],
): void => {
  for (let index = units.length - 1; index >= 0; index -= 1) {
    stack.push(units[index]);
  }
};

const recordMatch = (
  unit: FlowGraphUnitDto,
  {
    query,
    visited,
    results,
  }: {
    query: string;
    visited: Set<string>;
    results: DefinitionSearchResult[];
  },
): void => {
  const { absolutePath, name } = unit;
  if (visited.has(absolutePath)) return;
  visited.add(absolutePath);
  if (unitMatches(unit, query)) results.push({ absolutePath, name });
};

const collectMatches = (
  rootUnits: readonly FlowGraphUnitDto[],
  query: string,
): DefinitionSearchResult[] => {
  const pending: FlowGraphUnitDto[] = [];
  const visited = new Set<string>();
  const results: DefinitionSearchResult[] = [];
  const context = { query, visited, results };
  appendInReverseOrder(pending, rootUnits);

  while (pending.length) {
    const unit = pending.pop()!;
    appendInReverseOrder(pending, unit.children);
    recordMatch(unit, context);
  }
  return results;
};

export const searchDefinitionUnits = (
  rootUnits: readonly FlowGraphUnitDto[],
  normalizedQuery: string,
): DefinitionSearchResult[] =>
  normalizedQuery ? collectMatches(rootUnits, normalizedQuery) : [];
