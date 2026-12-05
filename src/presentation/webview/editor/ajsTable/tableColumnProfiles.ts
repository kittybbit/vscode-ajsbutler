import type { UnitInformationMessageKey } from "../unitInformationLocalization";

export type UnitListColumnProfile = {
  readonly id: string;
  readonly labelKey: UnitInformationMessageKey;
  readonly columnIds: readonly string[];
};

const coreColumnIds = ["group1.col1", "group1.col2", "group1.col3"] as const;

const createColumnProfile = <const Id extends string>(
  id: Id,
  labelKey: UnitInformationMessageKey,
  additionalColumnIds: readonly string[],
): UnitListColumnProfile & { readonly id: Id } => ({
  id,
  labelKey,
  columnIds: [...coreColumnIds, ...additionalColumnIds],
});

export const unitListColumnProfiles = [
  createColumnProfile(
    "basicInformation",
    "table.columnProfile.basicInformation",
    ["group2.col1"],
  ),
  createColumnProfile(
    "executionEnvironment",
    "table.columnProfile.executionEnvironment",
    [
      "group2.col4",
      "group11.col4",
      "group11.col5",
      "group11.col6",
      "group11.col15",
      "group15.col1",
    ],
  ),
  createColumnProfile(
    "abnormalCompletionAndRetry",
    "table.columnProfile.abnormalCompletionAndRetry",
    [
      "group11.group3.col1",
      "group11.group3.col2",
      "group11.group3.col3",
      "group11.group3.col4",
      "group11.col12",
      "group11.group4.col1",
      "group11.group4.col2",
      "group11.col13",
      "group11.col14",
    ],
  ),
  createColumnProfile("schedule", "table.columnProfile.schedule", [
    "group9.col1",
    "group10.col2",
    "group10.group1.col1",
    "group10.group1.col2",
    "group10.group1.col3",
    "group10.col6",
    "group10.group3.col1",
    "group10.group3.col2",
  ]),
  createColumnProfile("eventJobs", "table.columnProfile.eventJobs", [
    "group13.col1",
    "group13.col2",
    "group13.col3",
    "group13.col4",
    "group13.col5",
    "group13.col6",
    "group13.col7",
    "group13.col8",
    "group13.group1.col1",
    "group13.group1.col2",
  ]),
  createColumnProfile("fileTransfer", "table.columnProfile.fileTransfer", [
    "group15.group1.col1",
    "group15.group1.col2",
    "group15.group1.col3",
    "group15.group2.col1",
    "group15.group2.col2",
    "group15.group2.col3",
    "group15.group3.col1",
    "group15.group3.col2",
    "group15.group3.col3",
    "group15.group4.col1",
    "group15.group4.col2",
    "group15.group4.col3",
  ]),
] as const;
