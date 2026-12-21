import type { AjsParameter, AjsUnitType } from "../ajs/AjsDocument";
import { DEFAULTS } from "./Defaults";
import { resolveRootJobnetDefaultRawValue } from "./parameterDefaultHelpers";
import {
  hasValidFileMonitoringByteLength,
  hasValidExplicitFileMonitoringCondition,
} from "./fileMonitoringParameterHelpers";

export const advancedSearchParameterKeys = ["flwf", "flwc", "rg"] as const;
export type AdvancedSearchParameterKey =
  (typeof advancedSearchParameterKeys)[number];

export const advancedSearchOrigins = [
  "explicit",
  "unset",
  "default",
  "inherited",
  "notApplicable",
  "uninterpretable",
  "unknown",
] as const;
export type AdvancedSearchOrigin = (typeof advancedSearchOrigins)[number];

export type AdvancedSearchParameterFact = Readonly<{
  declared?: boolean;
  origin: AdvancedSearchOrigin;
  value?: string;
}>;

export type JobnetSearchScope =
  | { kind: "root" }
  | { kind: "nested"; root: AdvancedSearchParameterFact }
  | { kind: "unknown" };

const unknown = { origin: "unknown" } as const;
const notApplicable = { origin: "notApplicable" } as const;

const invalid = (declared?: boolean): AdvancedSearchParameterFact => ({
  declared,
  origin: "uninterpretable",
});

const decodeFileMonitoringValue = (value: string): string | undefined => {
  if (!value.endsWith('"') || !/^"(?:[^"#]|#["#])*"$/.test(value))
    return undefined;
  return value.slice(1, -1).replace(/#(["#])/g, "$1");
};

const validFileMonitoringValue = (parameter: AjsParameter): boolean => {
  const decoded = decodeFileMonitoringValue(parameter.value);
  return decoded !== undefined && hasValidFileMonitoringByteLength(decoded);
};

const explicit = (value?: string): AdvancedSearchParameterFact => ({
  declared: true,
  origin: "explicit",
  value,
});

const validMonitoringCondition = (parameter: AjsParameter): boolean =>
  parameter.value.trim() === parameter.value &&
  hasValidExplicitFileMonitoringCondition(parameter);

const explicitFileFacts = {
  flwf: (parameter: AjsParameter): AdvancedSearchParameterFact =>
    validFileMonitoringValue(parameter)
      ? { declared: true, origin: "explicit" }
      : invalid(true),
  flwc: (parameter: AjsParameter): AdvancedSearchParameterFact =>
    validMonitoringCondition(parameter)
      ? explicit(parameter.value)
      : invalid(true),
};

const omittedFileFacts = {
  flwf: { declared: false, origin: "unset" },
  flwc: { declared: false, origin: "default", value: DEFAULTS.Flwc },
} as const;

const fileMonitoringFact = (
  key: "flwf" | "flwc",
  parameters: readonly AjsParameter[],
): AdvancedSearchParameterFact => {
  if (parameters.length > 1) return invalid(true);
  return parameters.length
    ? explicitFileFacts[key](parameters[0])
    : omittedFileFacts[key];
};

const defaultRootFact: AdvancedSearchParameterFact = {
  declared: false,
  origin: "default",
  value: resolveRootJobnetDefaultRawValue("rg", true),
};

const normalizedGeneration = (value: string): string | undefined => {
  const number = Number(value);
  return value.match(/^\d+$/)?.[0] === value && number >= 1 && number <= 999
    ? String(number)
    : undefined;
};

const boundedGeneration = (value: string): string | undefined =>
  value.length <= 16_384 ? normalizedGeneration(value) : undefined;

const explicitRootFact = (
  parameter: AjsParameter,
): AdvancedSearchParameterFact => {
  const value = boundedGeneration(parameter.value);
  return value === undefined ? invalid(true) : explicit(value);
};

const rootJobnetFact = (
  parameters: readonly AjsParameter[],
): AdvancedSearchParameterFact => {
  if (parameters.length > 1) return invalid(true);
  return parameters.length ? explicitRootFact(parameters[0]) : defaultRootFact;
};

const nestedJobnetFact = (
  parameters: readonly AjsParameter[],
  root: AdvancedSearchParameterFact,
): AdvancedSearchParameterFact =>
  parameters.length || root.value === undefined
    ? invalid()
    : { origin: "inherited", value: root.value };

const jobnetFact = (
  parameters: readonly AjsParameter[],
  scope: JobnetSearchScope,
): AdvancedSearchParameterFact => {
  if (scope.kind === "unknown") return unknown;
  return scope.kind === "root"
    ? rootJobnetFact(parameters)
    : nestedJobnetFact(parameters, scope.root);
};

export type AdvancedSearchFactInput = {
  unitType?: AjsUnitType;
  parameters: readonly AjsParameter[];
  scope?: JobnetSearchScope;
};

const fileFact = (
  key: "flwf" | "flwc",
  { unitType, parameters }: AdvancedSearchFactInput,
): AdvancedSearchParameterFact =>
  unitType === "flwj" || unitType === "rflwj"
    ? fileMonitoringFact(key, parameters)
    : notApplicable;

const generationFact = ({
  unitType,
  parameters,
  scope = { kind: "unknown" },
}: AdvancedSearchFactInput): AdvancedSearchParameterFact =>
  unitType === "n" ? jobnetFact(parameters, scope) : notApplicable;

export const resolveAdvancedSearchParameterFact = (
  key: AdvancedSearchParameterKey,
  input: AdvancedSearchFactInput,
): AdvancedSearchParameterFact => {
  if (!input.unitType) return unknown;
  return key === "rg" ? generationFact(input) : fileFact(key, input);
};

export type SearchJobnetChain =
  | { kind: "group" }
  | { kind: "jobnet"; root: AdvancedSearchParameterFact };

export const resolveJobnetSearchScope = (
  parent?: SearchJobnetChain,
): JobnetSearchScope => {
  if (!parent) return { kind: "unknown" };
  return parent.kind === "group"
    ? { kind: "root" }
    : { kind: "nested", root: parent.root };
};

const jobnetChain = (
  scope: JobnetSearchScope,
  rg: readonly AjsParameter[],
): SearchJobnetChain | undefined => {
  if (scope.kind === "unknown") return undefined;
  const root = scope.kind === "nested" ? scope.root : rootJobnetFact(rg);
  return { kind: "jobnet", root };
};

type ChainInput = {
  type?: AjsUnitType;
  groupMember: boolean;
  scope: JobnetSearchScope;
  rg: readonly AjsParameter[];
};

const groupChain = (
  type: AjsUnitType | undefined,
  group?: SearchJobnetChain,
): SearchJobnetChain | undefined => (type === "g" ? group : undefined);

export const resolveSearchJobnetChain = ({
  type,
  groupMember,
  scope,
  rg,
}: ChainInput): SearchJobnetChain | undefined => {
  const group: SearchJobnetChain | undefined = groupMember
    ? { kind: "group" }
    : undefined;
  return type === "n" ? jobnetChain(scope, rg) : groupChain(type, group);
};
