// internationalization
import * as message from "@resource/i18n/message";
import * as ty from "@resource/i18n/ty";
import * as parameter from "@resource/i18n/parameter";
import { isTySymbol, type TySymbol } from "../../values/AjsType";

/** Literal type */
export type LocaleKeyType = keyof typeof message.en;
type LocaleEntry = {
  [lang: string]: string;
};
const withLocaleFallback = <T extends Record<string, unknown>>(
  fallback: T,
  localized: Partial<T> | undefined,
): T => ({
  ...fallback,
  ...localized,
});

const localeTable = (language: string): LocaleEntry => {
  return withLocaleFallback(
    message.en,
    { en: message.en, ja: message.ja }[language],
  );
};

/** Return message or key string if key is not present. */
export const localeString = (key: string, language: string = "en"): string =>
  localeTable(language)[key] || key;
/** Return message. */
export const localeMap = (
  key: LocaleKeyType,
  language: string = "en",
): string => localeString(key, language);

// ty name
export const tyDefinitionLang = (language: string): typeof ty.en => {
  return withLocaleFallback(ty.en, { en: ty.en, ja: ty.ja }[language]);
};

type TyDefinitions = typeof ty.en;
type GroupTypeLabelKey = keyof TyDefinitions["g"]["gty"];

const groupTypeLabelKey = (
  groupType: string | undefined,
): GroupTypeLabelKey | undefined =>
  groupType === "n" || groupType === "p" ? groupType : undefined;

const groupUnitTypeLabel = (
  definitions: TyDefinitions,
  groupType: string | undefined,
): string => {
  const labelKey = groupTypeLabelKey(groupType);
  return labelKey === undefined
    ? definitions.g.name
    : definitions.g.gty[labelKey];
};

const knownUnitTypeLabel = (
  unitType: TySymbol,
  definitions: TyDefinitions,
  groupType: string | undefined,
): string =>
  unitType === "g"
    ? groupUnitTypeLabel(definitions, groupType)
    : definitions[unitType].name;

export const unitTypeLabel = (
  unitType: string,
  language: string = "en",
  groupType?: string,
): string =>
  isTySymbol(unitType)
    ? knownUnitTypeLabel(unitType, tyDefinitionLang(language), groupType)
    : unitType;

// parameter
export const paramDefinitionLang = (language: string): typeof parameter.en => {
  return withLocaleFallback(
    parameter.en,
    {
      en: parameter.en,
      ja: parameter.ja as Partial<typeof parameter.en>,
    }[language],
  );
};
