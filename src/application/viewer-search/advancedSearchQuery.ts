import { isParamSymbol } from "../../domain/values/AjsType";
import { normalizeDefinitionSearchQuery } from "./searchDefinitionUnits";

export const advancedSearchFields = [
  "name",
  "absolutePath",
  "unitType",
  "comment",
  "parameterText",
] as const;

export type AdvancedSearchCondition = Readonly<{
  field: (typeof advancedSearchFields)[number];
  parameterKey: string;
  operator: "contains" | "equals";
  operand: string;
  negated: boolean;
}>;

export type AdvancedSearchQuery = Readonly<{
  combine: "all" | "any";
  conditions: readonly AdvancedSearchCondition[];
}>;

export const advancedSearchConditionLimit = 12;
const operandLimit = 1_024;

const validField = ({
  field,
  parameterKey,
}: AdvancedSearchCondition): boolean =>
  field !== "parameterText" || isParamSymbol(parameterKey);

const validOperand = ({
  operator,
  operand,
}: AdvancedSearchCondition): boolean =>
  operand.length <= operandLimit &&
  (operator === "equals" || Boolean(operand.trim()));

const validConditionCount = (count: number): boolean =>
  count >= 1 && count <= advancedSearchConditionLimit;

const validConditions = (
  conditions: AdvancedSearchQuery["conditions"],
): boolean => conditions.every(validField) && conditions.every(validOperand);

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
  operand: normalizeDefinitionSearchQuery(operand),
  negated,
});

export const normalizeAdvancedSearchQuery = ({
  combine,
  conditions,
}: AdvancedSearchQuery): AdvancedSearchQuery | undefined => {
  if (!validConditionCount(conditions.length)) return undefined;
  if (!validConditions(conditions)) return undefined;
  return { combine, conditions: conditions.map(normalizeCondition) };
};
