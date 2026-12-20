import {
  advancedSearchConditionLimit,
  advancedSearchFields,
  normalizeAdvancedSearchQuery,
  type AdvancedSearchCondition,
  type AdvancedSearchQuery,
} from "./advancedSearchQuery";

export const advancedSearchProfileVersion = 1;
export const advancedSearchProfileLimit = 24;
export const advancedSearchProfileNameLimit = 64;
export const advancedSearchProfileByteLimit = 512 * 1024;
export const advancedSearchHistoryLimit = 20;

export type AdvancedSearchProfile = Readonly<{
  name: string;
  query: AdvancedSearchQuery;
}>;

export type AdvancedSearchProfileRecord = Readonly<{
  version: typeof advancedSearchProfileVersion;
  profiles: readonly AdvancedSearchProfile[];
}>;

export type AdvancedSearchProfileOperation =
  | { kind: "list" }
  | { kind: "save"; profile: AdvancedSearchProfile; overwrite: boolean }
  | { kind: "delete"; name: string };

export const advancedSearchProfileErrors = [
  "invalid",
  "unavailable",
  "duplicate",
  "missing",
  "capacity",
  "writeFailed",
] as const;
export type AdvancedSearchProfileError =
  (typeof advancedSearchProfileErrors)[number];

export type AdvancedSearchProfileResult =
  | { status: "success"; record: AdvancedSearchProfileRecord }
  | { status: "error"; code: AdvancedSearchProfileError };

export const emptyAdvancedSearchProfileRecord =
  (): AdvancedSearchProfileRecord => ({
    version: advancedSearchProfileVersion,
    profiles: [],
  });

type Parser<T> = (value: unknown) => T | undefined;
type Shape<T> = { [Key in keyof T]-?: Parser<T[Key]> };

const plainRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" &&
  value !== null &&
  Object.getPrototypeOf(value) === Object.prototype;

const exactKeys = (value: object, keys: readonly string[]): boolean => {
  const actual = Object.keys(value);
  return (
    actual.length === keys.length && actual.every((key) => keys.includes(key))
  );
};

const hasShape = (
  value: unknown,
  keys: readonly string[],
): value is Record<string, unknown> =>
  plainRecord(value) && exactKeys(value, keys);

const parseShape = <T extends object>(
  value: unknown,
  shape: Shape<T>,
): T | undefined => {
  const keys = Object.keys(shape) as Array<keyof T & string>;
  if (!hasShape(value, keys)) return undefined;
  const entries = keys.map((key) => [key, shape[key](value[key])] as const);
  return entries.some(([, entry]) => entry === undefined)
    ? undefined
    : (Object.fromEntries(entries) as T);
};

const literal =
  <T extends string | number>(...choices: readonly T[]): Parser<T> =>
  (value) =>
    choices.find((choice) => choice === value);

const text =
  (limit: number): Parser<string> =>
  (value) =>
    typeof value === "string" && value.length <= limit ? value : undefined;

const bool: Parser<boolean> = (value) =>
  typeof value === "boolean" ? value : undefined;

const boundedArray = (value: unknown, limit: number): value is unknown[] =>
  Array.isArray(value) && value.length <= limit;

const parseArrayItems = <T>(
  value: unknown[],
  parse: Parser<T>,
): T[] | undefined => {
  const items = Array.from(value, parse);
  return items.every((item): item is T => item !== undefined)
    ? items
    : undefined;
};

const array =
  <T>(limit: number, parse: Parser<T>): Parser<T[]> =>
  (value) =>
    boundedArray(value, limit) ? parseArrayItems(value, parse) : undefined;

const trimName = (name: string): string | undefined => {
  const trimmed = name.trim();
  return trimmed && trimmed.length <= advancedSearchProfileNameLimit
    ? trimmed
    : undefined;
};

export const normalizeAdvancedSearchProfileName: Parser<string> = (value) => {
  const name = text(advancedSearchProfileByteLimit)(value);
  return name === undefined ? undefined : trimName(name);
};

export const advancedSearchProfileNameKey = (name: string): string =>
  name.toLowerCase();

const operandLimit = 1024;

const conditionShape: Shape<AdvancedSearchCondition> = {
  field: literal(...advancedSearchFields),
  parameterKey: text(operandLimit),
  operator: literal("contains", "equals", "present", "missing", "origin"),
  operand: text(operandLimit),
  negated: bool,
};

const parseCondition: Parser<AdvancedSearchCondition> = (value) =>
  parseShape(value, conditionShape);

const queryShape: Shape<AdvancedSearchQuery> = {
  combine: literal("all", "any"),
  conditions: array(advancedSearchConditionLimit, parseCondition),
};

const canonicalCondition = ({
  field,
  parameterKey,
  operator,
  operand,
  negated,
}: AdvancedSearchCondition): AdvancedSearchCondition => ({
  field,
  parameterKey: field.startsWith("parameter") ? parameterKey : "",
  operator,
  operand,
  negated,
});

const reusableCondition = (
  normalized: AdvancedSearchCondition,
  original: AdvancedSearchCondition,
): AdvancedSearchCondition => ({
  ...canonicalCondition(normalized),
  // Unicode lowercase conversion can expand a valid, bounded operand.
  // Retain the bounded spelling so a recalled query can pass the same validation.
  operand:
    normalized.operand.length <= operandLimit
      ? normalized.operand
      : original.operand.trim(),
});

const canonicalQuery = (
  query: AdvancedSearchQuery,
): AdvancedSearchQuery | undefined => {
  const normalized = normalizeAdvancedSearchQuery(query);
  if (!normalized) return undefined;
  return {
    ...normalized,
    conditions: normalized.conditions.map((condition, index) =>
      reusableCondition(condition, query.conditions[index]),
    ),
  };
};

export const parseAdvancedSearchProfileQuery: Parser<AdvancedSearchQuery> = (
  value,
) => {
  const query = parseShape(value, queryShape);
  return query ? canonicalQuery(query) : undefined;
};

export const normalizeAdvancedSearchProfileDraft = (
  draft: AdvancedSearchQuery,
): AdvancedSearchQuery | undefined =>
  parseAdvancedSearchProfileQuery({
    combine: draft.combine,
    conditions: draft.conditions.map(canonicalCondition),
  });

export const parseAdvancedSearchProfile: Parser<AdvancedSearchProfile> = (
  value,
) =>
  parseShape(value, {
    name: normalizeAdvancedSearchProfileName,
    query: parseAdvancedSearchProfileQuery,
  });

const fitsRecordBytes = (value: unknown): boolean =>
  new TextEncoder().encode(JSON.stringify(value)).length <=
  advancedSearchProfileByteLimit;

export const advancedSearchProfileRecordFits = (
  record: AdvancedSearchProfileRecord,
): boolean => fitsRecordBytes(record);

const hasUniqueNames = (profiles: readonly AdvancedSearchProfile[]): boolean =>
  new Set(profiles.map(({ name }) => advancedSearchProfileNameKey(name)))
    .size === profiles.length;

const recordShape: Shape<AdvancedSearchProfileRecord> = {
  version: literal(advancedSearchProfileVersion),
  profiles: array(advancedSearchProfileLimit, parseAdvancedSearchProfile),
};

const validRecord = (record: AdvancedSearchProfileRecord): boolean =>
  hasUniqueNames(record.profiles) && advancedSearchProfileRecordFits(record);

export const parseAdvancedSearchProfileRecord: Parser<
  AdvancedSearchProfileRecord
> = (value) => {
  const record = parseShape(value, recordShape);
  return record && validRecord(record) && fitsRecordBytes(value)
    ? record
    : undefined;
};

const tagged = <T>(
  value: unknown,
  tag: string,
  parsers: ReadonlyMap<unknown, Parser<T>>,
): T | undefined =>
  plainRecord(value) ? parsers.get(value[tag])?.(value) : undefined;

const operations = new Map<unknown, Parser<AdvancedSearchProfileOperation>>([
  ["list", (value) => parseShape(value, { kind: literal("list") })],
  [
    "save",
    (value) =>
      parseShape(value, {
        kind: literal("save"),
        profile: parseAdvancedSearchProfile,
        overwrite: bool,
      }),
  ],
  [
    "delete",
    (value) =>
      parseShape(value, {
        kind: literal("delete"),
        name: normalizeAdvancedSearchProfileName,
      }),
  ],
]);

const results = new Map<unknown, Parser<AdvancedSearchProfileResult>>([
  [
    "success",
    (value) =>
      parseShape(value, {
        status: literal("success"),
        record: parseAdvancedSearchProfileRecord,
      }),
  ],
  [
    "error",
    (value) =>
      parseShape(value, {
        status: literal("error"),
        code: literal(...advancedSearchProfileErrors),
      }),
  ],
]);

export type AdvancedSearchProfileRequestData = {
  requestId: number;
  operation: AdvancedSearchProfileOperation;
};
export type AdvancedSearchProfileResponseData = {
  requestId: number;
  result: AdvancedSearchProfileResult;
};

const requestId: Parser<number> = (value) =>
  typeof value === "number" && Number.isSafeInteger(value) && value > 0
    ? value
    : undefined;

export const readAdvancedSearchProfileRequestId = (
  value: unknown,
): number | undefined =>
  plainRecord(value) ? requestId(value.requestId) : undefined;

export const parseAdvancedSearchProfileRequestData: Parser<
  AdvancedSearchProfileRequestData
> = (value) =>
  parseShape(value, {
    requestId,
    operation: (data) => tagged(data, "kind", operations),
  });

export const parseAdvancedSearchProfileResponseData: Parser<
  AdvancedSearchProfileResponseData
> = (value) =>
  parseShape(value, {
    requestId,
    result: (data) => tagged(data, "status", results),
  });

export const advancedSearchQueryKey = (query: AdvancedSearchQuery): string => {
  const normalized = normalizeAdvancedSearchQuery(query) ?? query;
  return JSON.stringify({
    combine: normalized.combine,
    conditions: normalized.conditions.map(canonicalCondition),
  });
};
