import React, { FC, memo, useMemo } from "react";
import {
  unitInformationMessage,
  unitInformationUnitTypeLabel,
} from "../unitInformationLocalization";
import { useMyAppContext } from "../MyContexts";
import SharedUnitDetailPane, {
  type SharedUnitDetailPaneAction,
  type SharedUnitDetailPaneChip,
  type SharedUnitDetailPaneRow,
} from "../shared/SharedUnitDetailPane";
import {
  buildDefinitionDetailAction,
  buildDetailModeAction,
  buildRelationshipFocusDetailAction,
  buildUnitDetailRows,
  buildUnitRelationshipRows,
  buildUnitStatusChips,
} from "../shared/unitDetailPresentation";
import type { UnitListDetail } from "./unitListDetail";

type UnitListDetailPanelProps = {
  detail: UnitListDetail;
  focusRequestRevision: number;
  onClose: VoidFunction;
  onFocusRequestHandled: (revision: number) => void;
  onOpenDefinition: VoidFunction;
  onOpenFlow: VoidFunction;
  onFocusRelationships?: VoidFunction;
  onReturnFocus: VoidFunction;
};

export const buildUnitListDetailRows = (
  { row }: UnitListDetail,
  language = "en",
): SharedUnitDetailPaneRow[] =>
  buildUnitDetailRows(
    {
      comment: row.group2.comment,
      absolutePath: row.absolutePath,
      parent: row.group1.parentAbsolutePath || "/",
    },
    language,
  );

export const buildUnitListRelationshipRows = (
  detail: UnitListDetail,
  language = "en",
): SharedUnitDetailPaneRow[] => buildUnitRelationshipRows(detail, language);

export const buildUnitListDetailChips = (
  detail: UnitListDetail,
  language = "en",
): SharedUnitDetailPaneChip[] => buildUnitStatusChips(detail, language);

export const buildUnitListDetailActions = (
  canOpenDefinition: boolean,
  onOpenDefinition: VoidFunction,
  onOpenFlow: VoidFunction,
  language = "en",
): SharedUnitDetailPaneAction[] => [
  buildDefinitionDetailAction(canOpenDefinition, onOpenDefinition, language),
  buildDetailModeAction("flow", onOpenFlow, language),
];

export const getUnitListDetailSubtitle = (
  detail: UnitListDetail,
  language: string,
): string =>
  unitInformationUnitTypeLabel(
    detail.row.group1.unitType,
    language,
    detail.row.group1.groupType ?? "n",
  );

const UnitListDetailPanel: FC<UnitListDetailPanelProps> = ({
  detail,
  focusRequestRevision,
  onClose,
  onFocusRequestHandled,
  onOpenDefinition,
  onOpenFlow,
  onFocusRelationships,
  onReturnFocus,
}) => {
  const { lang = "en" } = useMyAppContext();
  const rows = useMemo(
    () => buildUnitListDetailRows(detail, lang),
    [detail, lang],
  );
  const relationshipRows = useMemo(
    () => buildUnitListRelationshipRows(detail, lang),
    [detail, lang],
  );
  const chips = useMemo(
    () => buildUnitListDetailChips(detail, lang),
    [detail, lang],
  );
  const actions = useMemo(
    () => [
      ...buildUnitListDetailActions(
        Boolean(detail.definition),
        onOpenDefinition,
        onOpenFlow,
        lang,
      ),
      ...(onFocusRelationships
        ? [buildRelationshipFocusDetailAction(onFocusRelationships, lang)]
        : []),
    ],
    [
      detail.definition,
      lang,
      onFocusRelationships,
      onOpenDefinition,
      onOpenFlow,
    ],
  );
  const subtitle = getUnitListDetailSubtitle(detail, lang);

  return (
    <SharedUnitDetailPane
      title={detail.row.group1.name}
      subtitle={subtitle}
      ariaLabel={unitInformationMessage("a11y.table.detail", lang)}
      collapsedAriaLabel={unitInformationMessage(
        "a11y.table.detail.collapsed",
        lang,
      )}
      closeAriaLabel={unitInformationMessage("a11y.table.detail.close", lang)}
      collapseTooltip={unitInformationMessage(
        "a11y.table.detail.collapse",
        lang,
      )}
      expandTooltip={unitInformationMessage("a11y.table.detail.expand", lang)}
      closeTooltip={unitInformationMessage("a11y.table.detail.close", lang)}
      focusRequestRevision={focusRequestRevision}
      onClose={onClose}
      onFocusRequestHandled={onFocusRequestHandled}
      onReturnFocus={onReturnFocus}
      rows={rows}
      relationshipRows={relationshipRows}
      chips={chips}
      actions={actions}
    />
  );
};

export default memo(UnitListDetailPanel);
