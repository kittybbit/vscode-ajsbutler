import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import {
  getHeaderSearchNavigationLabels,
  type HeaderSearchControlLabels,
} from "../shared/headerSearchControlModel";
import { isRootJobnetUnit } from "../shared/unitTreeSelection";
import { unitInformationMessage } from "../unitInformationLocalization";

export const getFlowHeaderSearchLabels = (
  language: string,
): HeaderSearchControlLabels => ({
  helperText: {
    noResults: unitInformationMessage("a11y.flow.search.noResults", language),
    matched: unitInformationMessage("a11y.flow.search.matched", language),
    idle: unitInformationMessage("a11y.flow.search.idle", language),
  },
  navigation: getHeaderSearchNavigationLabels(language),
});

export const getCurrentUnitLabel = (
  currentUnit?: FlowGraphUnitDto,
  language = "en",
): string | undefined => {
  if (!currentUnit) {
    return undefined;
  }
  if (isRootJobnetUnit(currentUnit)) {
    return unitInformationMessage("a11y.flow.rootJobnet", language);
  }
  return currentUnit.unitType.toUpperCase();
};

export const getExpandAllLabel = (
  hasExpandedAllNestedUnits: boolean,
  language: string,
): string =>
  unitInformationMessage(
    hasExpandedAllNestedUnits
      ? "a11y.flow.controls.collapseAll"
      : "a11y.flow.controls.expandAll",
    language,
  );
