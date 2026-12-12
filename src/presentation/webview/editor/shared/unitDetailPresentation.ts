import { createElement } from "react";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";
import DescriptionIcon from "@mui/icons-material/Description";
import TableChartIcon from "@mui/icons-material/TableChart";
import { unitInformationMessage } from "../unitInformationLocalization";
import type {
  SharedUnitDetailPaneAction,
  SharedUnitDetailPaneChip,
  SharedUnitDetailPaneRow,
} from "./SharedUnitDetailPane";

type UnitInfo = {
  comment?: string;
  absolutePath: string;
  parent: string;
};

type RelationshipCounts = {
  predecessorCount: number;
  successorCount: number;
  upstreamCount: number;
  downstreamCount: number;
};

type StatusFlags = {
  hasSchedule: boolean;
  hasWaitedFor: boolean;
  canExpandNested: boolean;
};

export const buildUnitDetailRows = (
  { comment, absolutePath, parent }: UnitInfo,
  language: string,
): SharedUnitDetailPaneRow[] => [
  {
    label: unitInformationMessage("a11y.detail.comment", language),
    value: comment || "—",
  },
  {
    label: unitInformationMessage("a11y.detail.absolutePath", language),
    value: absolutePath,
  },
  {
    label: unitInformationMessage("a11y.detail.parentUnit", language),
    value: parent,
  },
];

export const buildUnitRelationshipRows = (
  counts: RelationshipCounts,
  language: string,
): SharedUnitDetailPaneRow[] => [
  {
    label: unitInformationMessage("a11y.detail.predecessors", language),
    value: counts.predecessorCount,
  },
  {
    label: unitInformationMessage("a11y.detail.successors", language),
    value: counts.successorCount,
  },
  {
    label: unitInformationMessage("a11y.detail.upstream", language),
    value: counts.upstreamCount,
  },
  {
    label: unitInformationMessage("a11y.detail.downstream", language),
    value: counts.downstreamCount,
  },
];

export const buildUnitStatusChips = (
  flags: StatusFlags,
  language: string,
): SharedUnitDetailPaneChip[] => [
  {
    active: flags.hasSchedule,
    label: unitInformationMessage("a11y.detail.schedule", language),
  },
  {
    active: flags.hasWaitedFor,
    label: unitInformationMessage("a11y.detail.waitedFor", language),
  },
  {
    active: flags.canExpandNested,
    label: unitInformationMessage("a11y.detail.nestedExpandable", language),
  },
];

export const buildDefinitionDetailAction = (
  available: boolean,
  onClick: VoidFunction,
  language: string,
): SharedUnitDetailPaneAction => ({
  label: unitInformationMessage("a11y.detail.openDefinition", language),
  icon: createElement(DescriptionIcon),
  onClick,
  disabled: !available,
});

export const buildRelationshipFocusDetailAction = (
  onClick: VoidFunction,
  language: string,
): SharedUnitDetailPaneAction => ({
  label: unitInformationMessage("a11y.detail.focusRelationships", language),
  icon: createElement(CenterFocusStrongIcon),
  onClick,
});

const detailModeActions = {
  table: { label: "a11y.detail.openUnitList", icon: TableChartIcon },
  flow: { label: "a11y.detail.openFlow", icon: AccountTreeIcon },
} as const;

export const buildDetailModeAction = (
  target: keyof typeof detailModeActions,
  onClick: VoidFunction,
  language: string,
): SharedUnitDetailPaneAction => {
  const { label, icon } = detailModeActions[target];
  return {
    label: unitInformationMessage(label, language),
    icon: createElement(icon),
    onClick,
  };
};
