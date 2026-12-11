import { useMemo } from "react";
import { type Table as ReactTable, useReactTable } from "@tanstack/react-table";
import {
  getCoreRowModel,
  type Row,
  getSortedRowModel,
  type SortingState,
  type VisibilityState,
} from "@tanstack/table-core";
import { tableColumnDef, tableDefaultColumnDef } from "./tableColumnDef";
import type { ViewerPathReveal } from "../shared/embeddedViewer";
import type { TableRowView } from "./tableViewerData";

export type TableModelSetupContext = {
  rowViews: TableRowView[] | undefined;
  lang: string;
  handleJump: (id: string) => void;
  rowViewByPath: ReadonlyMap<string, TableRowView>;
  sorting: SortingState;
  setSorting: React.Dispatch<React.SetStateAction<SortingState>>;
  columnVisibility: VisibilityState;
  setColumnVisibility: React.Dispatch<React.SetStateAction<VisibilityState>>;
};

export const useTableModelSetup = ({
  rowViews,
  lang,
  handleJump,
  rowViewByPath,
  sorting,
  setSorting,
  columnVisibility,
  setColumnVisibility,
}: TableModelSetupContext): ReactTable<TableRowView> => {
  const columns = useMemo(
    () => tableColumnDef(lang, handleJump, rowViewByPath),
    [lang, handleJump, rowViewByPath],
  );
  return useReactTable<TableRowView>({
    columns,
    data: rowViews ?? [],
    state: { columnVisibility, sorting },
    getCoreRowModel: getCoreRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    defaultColumn: tableDefaultColumnDef,
    debugAll: DEVELOPMENT,
  });
};

type TableSearchRevealContext = {
  currentPath?: string;
  rows: React.RefObject<ReadonlyArray<Row<TableRowView>>>;
  selectRow: (path: string) => void;
  revealUnit: (data: unknown) => boolean;
};

const selectVisibleSearchResult = (
  { currentPath, rows, selectRow }: TableSearchRevealContext,
  path: string,
): boolean => {
  const visible =
    currentPath === path &&
    rows.current.some((row) => row.original.absolutePath === path);
  if (visible) selectRow(path);
  return visible;
};

export const revealCurrentTablePath = (
  context: TableSearchRevealContext,
  request: ViewerPathReveal,
): boolean =>
  request.source === "navigation"
    ? context.revealUnit(request)
    : selectVisibleSearchResult(context, request.absolutePath);
