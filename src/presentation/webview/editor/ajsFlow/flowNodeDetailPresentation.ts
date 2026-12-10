import { createElement } from "react";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";
import FolderOpenIcon from "@mui/icons-material/FolderOpen";
import { unitInformationMessage } from "../unitInformationLocalization";
import type { FlowNodeDetail } from "./flowNodeDetail";
import type {
  SharedUnitDetailPaneAction,
  SharedUnitDetailPaneChip,
  SharedUnitDetailPaneRow,
} from "../shared/SharedUnitDetailPane";

import {
  buildDefinitionDetailAction,
  buildDetailModeAction,
  buildUnitDetailRows,
  buildUnitRelationshipRows,
  buildUnitStatusChips,
} from "../shared/unitDetailPresentation";

const formatParentUnit = ({
  parentName,
  parentPath,
}: FlowNodeDetail): string => {
  if (!parentName) {
    return "—";
  }
  return parentPath ? `${parentName} (${parentPath})` : parentName;
};

export const buildFlowNodeDetailRows = (
  detail: FlowNodeDetail,
  language = "en",
): SharedUnitDetailPaneRow[] =>
  buildUnitDetailRows(
    {
      comment: detail.comment,
      absolutePath: detail.absolutePath,
      parent: formatParentUnit(detail),
    },
    language,
  );

export const buildFlowNodeRelationshipRows = (
  detail: FlowNodeDetail,
  language = "en",
): SharedUnitDetailPaneRow[] => buildUnitRelationshipRows(detail, language);

export const buildFlowNodeDetailChips = (
  detail: FlowNodeDetail,
  focusModeEnabled: boolean,
  language = "en",
): SharedUnitDetailPaneChip[] => [
  ...buildUnitStatusChips(detail, language),
  {
    active: detail.isSearchMatch,
    label: unitInformationMessage("a11y.detail.searchMatch", language),
  },
  {
    active: detail.isCurrentSearchResult,
    label: unitInformationMessage("a11y.detail.currentSearchResult", language),
  },
  {
    active: focusModeEnabled,
    label: unitInformationMessage("a11y.detail.relationshipFocus", language),
  },
];

export type FlowNodeDetailActionKind =
  | "focusRelationships"
  | "openDefinition"
  | "openUnitList"
  | "openScope";

type FlowNodeDetailAction = SharedUnitDetailPaneAction & {
  kind: FlowNodeDetailActionKind;
};

export type FlowNodeDetailActionOptions = {
  canOpenAsScope: boolean;
  canOpenDefinition: boolean;
  focusModeEnabled: boolean;
  onOpenDefinition: VoidFunction;
  onOpenScope: VoidFunction;
  onOpenUnitList: VoidFunction;
  onToggleFocusMode: VoidFunction;
  language?: string;
  showDefinition?: boolean;
};

export const buildFlowNodeDetailActions = ({
  canOpenAsScope,
  canOpenDefinition,
  focusModeEnabled,
  onOpenDefinition,
  onOpenScope,
  onOpenUnitList,
  onToggleFocusMode,
  language = "en",
  showDefinition = canOpenDefinition,
}: FlowNodeDetailActionOptions): FlowNodeDetailAction[] => [
  {
    kind: "focusRelationships",
    label: unitInformationMessage(
      focusModeEnabled
        ? "a11y.detail.exitRelationships"
        : "a11y.detail.focusRelationships",
      language,
    ),
    icon: createElement(CenterFocusStrongIcon),
    onClick: onToggleFocusMode,
    variant: focusModeEnabled ? "contained" : "outlined",
  },
  ...(showDefinition
    ? [
        {
          kind: "openDefinition" as const,
          ...buildDefinitionDetailAction(
            canOpenDefinition,
            onOpenDefinition,
            language,
          ),
        },
      ]
    : []),
  {
    kind: "openUnitList",
    ...buildDetailModeAction("table", onOpenUnitList, language),
  },
  ...(canOpenAsScope
    ? [
        {
          kind: "openScope" as const,
          label: unitInformationMessage("a11y.detail.openScope", language),
          icon: createElement(FolderOpenIcon),
          onClick: onOpenScope,
          variant: "contained" as const,
        },
      ]
    : []),
];
