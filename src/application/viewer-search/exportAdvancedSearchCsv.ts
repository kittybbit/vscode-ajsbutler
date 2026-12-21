import { isTySymbol } from "../../domain/values/AjsType";
import { exportUnitListCsv } from "../unit-list/exportUnitListCsv";
import type { AdvancedDefinitionSearchResult } from "./searchAdvancedDefinitionUnits";
import type { DefinitionSearchResult } from "./searchDefinitionUnits";

export const advancedSearchCsvMaxBytes = 4 * 1024 * 1024;

export type AdvancedSearchCsvResult =
  | { status: "complete"; content: string }
  | { status: "limit" | "unavailable" };

const isAdvancedMatch = (
  match: DefinitionSearchResult,
): match is AdvancedDefinitionSearchResult =>
  "unitType" in match &&
  typeof match.unitType === "string" &&
  isTySymbol(match.unitType);

const hasExportableMatches = (
  matches: readonly DefinitionSearchResult[] | undefined,
): matches is readonly AdvancedDefinitionSearchResult[] =>
  Boolean(matches?.length && matches.every(isAdvancedMatch));

export const exportAdvancedSearchCsv = (
  matches: readonly DefinitionSearchResult[] | undefined,
): AdvancedSearchCsvResult => {
  if (!hasExportableMatches(matches)) return { status: "unavailable" };
  const content = exportUnitListCsv(
    {
      headerRows: [["Index", "Unit Name", "Absolute Path", "Unit Type"]],
      rows: matches.map(({ name, absolutePath, unitType }) => ({
        values: [name, absolutePath, unitType],
      })),
    },
    { maxBytes: advancedSearchCsvMaxBytes, formulaProtectedColumns: [1, 2] },
  );
  return content === undefined
    ? { status: "limit" }
    : { status: "complete", content };
};

type AdvancedSearchCsvSnapshot = {
  displayed?: readonly DefinitionSearchResult[];
  latest?: readonly DefinitionSearchResult[];
  advanced: boolean;
  revision: number;
  acceptedRevision: number;
  revisionCurrent: boolean;
};

const isCurrentRevision = ({
  revision,
  acceptedRevision,
  revisionCurrent,
}: AdvancedSearchCsvSnapshot): boolean =>
  revision === acceptedRevision && revisionCurrent;

const isCurrentGeneration = ({
  displayed,
  latest,
  advanced,
}: AdvancedSearchCsvSnapshot): boolean => advanced && displayed === latest;

const nonEmptyResults = (
  results?: readonly DefinitionSearchResult[],
): readonly DefinitionSearchResult[] | undefined =>
  results?.length ? results : undefined;

export const captureAdvancedSearchCsvResults = (
  snapshot: AdvancedSearchCsvSnapshot,
): readonly DefinitionSearchResult[] | undefined =>
  isCurrentRevision(snapshot) && isCurrentGeneration(snapshot)
    ? nonEmptyResults(snapshot.displayed)
    : undefined;
