import * as assert from "assert";
import React from "react";
import type { TableRowView } from "../../presentation/webview/editor/ajsTable/tableViewerData";
import { tableColumnDef } from "../../presentation/webview/editor/ajsTable/tableColumnDef";

const rowView = {
  id: "u1",
  absolutePath: "/root/job1",
  group1: {
    name: "job1",
    parentAbsolutePath: "/root",
    unitType: "j",
  },
  group2: {
    comment: "example",
    previousUnits: [],
    nextUnits: [],
  },
  group5: {},
  group6: {
    openDates: [],
    closeDates: [],
  },
  group10: {
    parentRules: [],
    scheduleDateTypes: [],
    scheduleDateYearMonths: [],
    scheduleDateDays: [],
    startTimes: [],
    cycles: [],
    substitutes: [],
    shiftDays: [],
    scheduleByDaysFromStart: [],
    maxShiftableDays: [],
    startRangeTimes: [],
    endRangeTimes: [],
    waitCounts: [],
    waitTimes: [],
  },
} as TableRowView;

suite("Show Unit Definition interaction", () => {
  test("table utility column does not expose row-level dialog or flow actions", () => {
    const utilityColumn = tableColumnDef("en", () => undefined, new Map())[0];
    const renderCell = utilityColumn.cell as (
      props: unknown,
    ) => React.ReactElement;
    const content = renderCell({
      row: { index: 0, original: rowView },
    });

    const props = content.props as { children: React.ReactNode };
    assert.strictEqual(React.Children.count(props.children), 1);
  });
});
