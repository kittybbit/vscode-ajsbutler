import React, { FC, memo, useCallback, useEffect, useState } from "react";
import Alert from "@mui/material/Alert";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Snackbar from "@mui/material/Snackbar";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import SaveIcon from "@mui/icons-material/Save";
import DisplaySettingsIcon from "@mui/icons-material/DisplaySettings";
import { Table, VisibilityState } from "@tanstack/table-core";
import type { TableRowView } from "./tableViewerData";
import { useMyAppContext } from "../MyContexts";
import {
  formatUnitInformationMessage,
  unitInformationMessage,
} from "../unitInformationLocalization";
import {
  createUnifiedViewerSaveRequest,
  createViewerCsvExportRequest,
  createViewerSaveRequest,
} from "../../viewerRequestMessages";
import { exportCsvView } from "./exportCsvView";
import DisplayColumnSelector from "./DisplayColumnSelector";
import { ViewerExportControls, ViewerToolbar } from "../shared/ViewerToolbar";
import { HeaderSearchControl } from "../shared/HeaderSearchControl";
import {
  getHeaderSearchNavigationLabels,
  resolveHeaderSearchHelperText,
  type HeaderSearchControlLabels,
} from "../shared/headerSearchControlModel";
import type {
  TableSearchDirection,
  TableSearchResultPosition,
} from "./tableSearchState";

type HeaderProps = {
  embedded?: boolean;
  active?: boolean;
  table: Table<TableRowView>;
  columnVisibility: VisibilityState;
  searchedAbsolutePath?: string;
  searchResultPosition?: TableSearchResultPosition;
  onSearchNavigate: (query: string, direction: TableSearchDirection) => void;
  onSearchSubmit: (query: string) => void;
  onSearchClear: () => void;
  onCopied?: () => void;
  visibleRowCount: number;
  totalRowCount: number;
};

type HeaderSearchFieldProps = Pick<
  HeaderProps,
  | "embedded"
  | "active"
  | "searchedAbsolutePath"
  | "searchResultPosition"
  | "onSearchNavigate"
  | "onSearchSubmit"
  | "onSearchClear"
>;

type HeaderCsvActionsProps = {
  embedded?: boolean;
  table: Table<TableRowView>;
  copyCsvLabel: string;
  saveCsvLabel: string;
  copiedLabel: string;
  onCopied?: () => void;
};

type HeaderColumnSelectorButtonProps = {
  label: string;
  onClick: (event: React.MouseEvent<HTMLElement>) => void;
};

export const formatUnitCountLabel = (
  visibleRowCount: number,
  totalRowCount: number,
  language = "en",
): string =>
  formatUnitInformationMessage("a11y.table.count", language, {
    total: totalRowCount,
    visible: visibleRowCount,
  });

export const getAjsTableHeaderControlLabels = (lang: string) => ({
  columns: unitInformationMessage("table.menu.menuItem1", lang),
  copyCsv: unitInformationMessage("a11y.table.copyCsv", lang),
  saveCsv: unitInformationMessage("a11y.table.saveCsv", lang),
});

const getTableHeaderSearchLabels = (
  language: string,
): HeaderSearchControlLabels => ({
  helperText: {
    noResults: unitInformationMessage("a11y.table.search.noResults", language),
    matched: unitInformationMessage("a11y.table.search.matched", language),
    idle: unitInformationMessage("a11y.table.search.idle", language),
  },
  navigation: getHeaderSearchNavigationLabels(language),
});

export const getAjsTableSearchHelperText = (
  searchedAbsolutePath?: string,
  resultPosition?: TableSearchResultPosition,
  language = "en",
): string =>
  resolveHeaderSearchHelperText(
    searchedAbsolutePath,
    resultPosition,
    getTableHeaderSearchLabels(language).helperText,
  );

const useColumnSelectorState = (active: boolean) => {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  const openColumnSelector = useCallback(
    (event: React.MouseEvent<HTMLElement>) => setAnchor(event.currentTarget),
    [],
  );
  const closeColumnSelector = useCallback(() => setAnchor(null), []);

  useEffect(() => {
    if (!active) closeColumnSelector();
  }, [active, closeColumnSelector]);

  return { anchor, closeColumnSelector, openColumnSelector };
};

const postCsvExportEventSafely = (): void => {
  try {
    window.vscode.postMessage(createViewerCsvExportRequest());
  } catch {
    // Telemetry delivery must not hide a successful clipboard copy.
  }
};

const HeaderSearchField: FC<HeaderSearchFieldProps> = ({
  embedded,
  active,
  searchedAbsolutePath,
  searchResultPosition,
  onSearchNavigate,
  onSearchSubmit,
  onSearchClear,
}) => {
  const { lang = "en" } = useMyAppContext();
  return (
    <HeaderSearchControl<TableSearchDirection>
      matchedTargetId={searchedAbsolutePath}
      resultPosition={searchResultPosition}
      placeholderLabel={unitInformationMessage(
        "a11y.table.search.placeholder",
        lang,
      )}
      labels={getTableHeaderSearchLabels(lang)}
      embedded={embedded}
      active={active}
      onSearchNavigate={onSearchNavigate}
      onSearchSubmit={onSearchSubmit}
      onSearchClear={onSearchClear}
    />
  );
};

const HeaderColumnSelectorButton: FC<HeaderColumnSelectorButtonProps> = ({
  label,
  onClick,
}) => (
  <Tooltip title={label}>
    <IconButton size="small" aria-label={label} onClick={onClick}>
      <DisplaySettingsIcon fontSize="inherit" />
    </IconButton>
  </Tooltip>
);

const createTableCsvSaveRequest = (csv: string, embedded?: boolean) =>
  embedded
    ? createUnifiedViewerSaveRequest("csv", csv)
    : createViewerSaveRequest(csv);

const HeaderCsvActions: FC<HeaderCsvActionsProps> = ({
  embedded,
  table,
  copyCsvLabel,
  saveCsvLabel,
  copiedLabel,
  onCopied,
}) => {
  const [open, setOpen] = useState(false);

  const handleCopy = useCallback(async () => {
    const csv = exportCsvView(table);
    try {
      await navigator.clipboard.writeText(csv);
      postCsvExportEventSafely();
      setOpen(true);
      onCopied?.();
    } catch {
      // A rejected clipboard write is not a completed export.
    }
  }, [onCopied, table]);

  const handleSave = useCallback(() => {
    window.vscode.postMessage(
      createTableCsvSaveRequest(exportCsvView(table), embedded),
    );
  }, [embedded, table]);

  return (
    <>
      <Tooltip title={copyCsvLabel}>
        <IconButton aria-label={copyCsvLabel} size="small" onClick={handleCopy}>
          <ContentCopyIcon fontSize="inherit" />
        </IconButton>
      </Tooltip>
      <Tooltip title={saveCsvLabel}>
        <IconButton aria-label={saveCsvLabel} size="small" onClick={handleSave}>
          <SaveIcon fontSize="inherit" />
        </IconButton>
      </Tooltip>
      <Snackbar
        sx={{ position: "absolute" }}
        open={open}
        autoHideDuration={2500}
        onClose={() => setOpen(false)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: "center",
        }}
      >
        <Alert severity="info" variant="filled" aria-hidden="true">
          {copiedLabel}
        </Alert>
      </Snackbar>
    </>
  );
};

const Header: FC<HeaderProps> = ({
  embedded,
  active = true,
  table,
  columnVisibility,
  searchedAbsolutePath,
  searchResultPosition,
  onSearchNavigate,
  onSearchSubmit,
  onSearchClear,
  onCopied,
  visibleRowCount,
  totalRowCount,
}) => {
  console.log("render Header.");

  const { lang } = useMyAppContext();
  const controlLabels = getAjsTableHeaderControlLabels(lang);

  const {
    anchor: columnSelectorAnchor,
    closeColumnSelector,
    openColumnSelector,
  } = useColumnSelectorState(active);

  const controls = (
    <>
      <HeaderSearchField
        embedded={embedded}
        active={active}
        searchedAbsolutePath={searchedAbsolutePath}
        searchResultPosition={searchResultPosition}
        onSearchNavigate={onSearchNavigate}
        onSearchSubmit={onSearchSubmit}
        onSearchClear={onSearchClear}
      />
      <HeaderColumnSelectorButton
        label={controlLabels.columns}
        onClick={openColumnSelector}
      />
      <Stack flexGrow={1} />
      <ViewerExportControls language={lang}>
        <HeaderCsvActions
          embedded={embedded}
          table={table}
          copyCsvLabel={controlLabels.copyCsv}
          saveCsvLabel={controlLabels.saveCsv}
          copiedLabel={unitInformationMessage("a11y.table.copied", lang)}
          onCopied={onCopied}
        />
      </ViewerExportControls>
      <Chip
        size="small"
        variant="outlined"
        label={formatUnitCountLabel(visibleRowCount, totalRowCount, lang)}
      />
    </>
  );
  const columnSelector = (
    <DisplayColumnSelector
      table={table}
      columnVisibility={columnVisibility}
      anchorEl={columnSelectorAnchor}
      open={Boolean(columnSelectorAnchor) && active}
      disableRestoreFocus={!active}
      immediateClose={!!embedded && !active}
      onClose={closeColumnSelector}
    />
  );
  return (
    <>
      {embedded ? controls : <ViewerToolbar>{controls}</ViewerToolbar>}
      {columnSelector}
    </>
  );
};
export default memo(Header);
