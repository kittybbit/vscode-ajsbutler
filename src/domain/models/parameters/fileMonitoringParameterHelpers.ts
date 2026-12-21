import type { AjsParameter } from "../ajs/AjsDocument";

const selectQuotedContentOrRawValue = (value: string): string =>
  value.length >= 2 && value.startsWith('"') && value.endsWith('"')
    ? value.slice(1, -1)
    : value;

export const hasValidExplicitFileMonitoringByteLength = (
  parameter: AjsParameter,
): boolean => {
  const value = selectQuotedContentOrRawValue(parameter.value);
  return hasValidFileMonitoringByteLength(value);
};

export const hasValidExplicitFileMonitoringCondition = (
  parameter: AjsParameter,
): boolean => /^c(?::d(?::[sm])?)?$/.test(parameter.value);

export const hasValidFileMonitoringByteLength = (value: string): boolean => {
  const byteLength = new TextEncoder().encode(value).length;
  return byteLength >= 1 && byteLength <= 255;
};
