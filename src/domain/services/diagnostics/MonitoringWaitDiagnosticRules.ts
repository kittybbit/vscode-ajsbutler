import type { AjsParameter } from "../../models/ajs/AjsDocument";

const eventTimeoutActions = new Set(["kl", "nr", "wr", "an"]);

export const parseExplicitMonitoringWaitDecimalInRange = (
  parameter: AjsParameter,
  minimum: number,
  maximum: number,
): number | undefined => {
  if (!/^\d+$/.test(parameter.value)) {
    return undefined;
  }

  const value = Number(parameter.value);
  return value >= minimum && value <= maximum ? value : undefined;
};

export {
  hasValidExplicitFileMonitoringByteLength,
  hasValidExplicitFileMonitoringCondition,
} from "../../models/parameters/fileMonitoringParameterHelpers";

export const hasWildcard = (parameter: AjsParameter): boolean =>
  parameter.value.includes("*");

export const hasFileCreationMonitoring = (value: string): boolean =>
  new Set(value.split(":").filter((condition) => condition.length > 0)).has(
    "c",
  );

export const hasValidExplicitEventTimeoutAction = (
  parameter: AjsParameter,
): boolean => eventTimeoutActions.has(parameter.value);

export const hasValidExplicitEndTiming = (parameter: AjsParameter): boolean =>
  parameter.value === "y" || parameter.value === "n";
