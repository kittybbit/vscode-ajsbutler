import React, { FC, Fragment, memo, useMemo } from "react";
import Accordion from "@mui/material/Accordion";
import AccordionDetails from "@mui/material/AccordionDetails";
import AccordionSummary from "@mui/material/AccordionSummary";
import Box from "@mui/material/Box";
import Divider from "@mui/material/Divider";
import FormControlLabel from "@mui/material/FormControlLabel";
import IconButton from "@mui/material/IconButton";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import NativeSelect from "@mui/material/NativeSelect";
import Popover from "@mui/material/Popover";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { Table as ReactTable, VisibilityState } from "@tanstack/table-core";
import CloseIcon from "@mui/icons-material/Close";
import ToggleOff from "@mui/icons-material/ToggleOff";
import ToggleOn from "@mui/icons-material/ToggleOn";
import ExpandMore from "@mui/icons-material/ExpandMore";
import Switch from "@mui/material/Switch";
import type { TableRowView } from "./tableViewerData";
import { useMyAppContext } from "../MyContexts";
import { unitInformationMessage } from "../unitInformationLocalization";
import {
  setColumnVisibility,
  setColumnVisibilityProfile,
  type UnitListColumn,
} from "./tableColumnActions";
import { unitListColumnProfiles } from "./tableColumnProfiles";

export { createColumnVisibilityUpdate } from "./tableColumnActions";

type DisplayColumnSelectorProps = {
  table: ReactTable<TableRowView>;
  columnVisibility: VisibilityState;
  anchorEl: HTMLElement | null;
  open: boolean;
  disableRestoreFocus?: boolean;
  immediateClose?: boolean;
  onClose: VoidFunction;
};

export const getVisibleColumnSelectorColumns = (
  table: ReactTable<TableRowView>,
): UnitListColumn[] =>
  table.getAllColumns().filter((column) => column.getCanHide());

const getColumnLabel = (column: UnitListColumn): string =>
  column.columnDef.header as string;

const getHideableSubColumns = (column: UnitListColumn): UnitListColumn[] =>
  column.columns.filter((subColumn) => subColumn.getCanHide());

const hasNestedColumnGroup = (column: UnitListColumn): boolean =>
  column.columns.length > 1;

export const getDisplayColumnSelectorControlLabels = (language: string) => ({
  hideAll: unitInformationMessage(
    "table.columnSelectSidebar.invisibleAll",
    language,
  ),
  showAll: unitInformationMessage(
    "table.columnSelectSidebar.visibleAll",
    language,
  ),
});

const toggleColumnVisibility = (
  column: UnitListColumn,
  table: ReactTable<TableRowView>,
  visible: boolean,
) => setColumnVisibility(table, column, visible);

const isAnyLeafColumnVisible = (column: UnitListColumn): boolean =>
  column.getLeafColumns().some((col) => col.getIsVisible());

const ColumnSwitch: FC<{
  column: UnitListColumn;
  label: string;
  table: ReactTable<TableRowView>;
}> = ({ column, label, table }) => {
  const handleChange = (
    _event: React.ChangeEvent<HTMLInputElement>,
    checked: boolean,
  ) => {
    toggleColumnVisibility(column, table, checked);
  };

  return (
    <FormControlLabel
      control={
        <Switch
          size="small"
          onChange={handleChange}
          checked={isAnyLeafColumnVisible(column)}
        />
      }
      label={<Typography variant="body2">{label}</Typography>}
      sx={{ width: "100%" }}
    />
  );
};

const ColumnSwitchItem: FC<{
  column: UnitListColumn;
  table: ReactTable<TableRowView>;
}> = ({ column, table }) => (
  <ListItem dense>
    <ColumnSwitch
      column={column}
      label={getColumnLabel(column)}
      table={table}
    />
  </ListItem>
);

const NestedColumnGroup: FC<{
  column: UnitListColumn;
  table: ReactTable<TableRowView>;
}> = ({ column, table }) => (
  <>
    <Divider sx={{ marginTop: "0.5em" }}>
      <Typography variant="body2">{getColumnLabel(column)}</Typography>
    </Divider>
    <List sx={{ marginLeft: "0.5em" }}>
      {getHideableSubColumns(column).map((leafColumn) => (
        <ColumnSwitchItem
          key={leafColumn.id}
          column={leafColumn}
          table={table}
        />
      ))}
    </List>
  </>
);

const ColumnDetailItem: FC<{
  column: UnitListColumn;
  table: ReactTable<TableRowView>;
}> = ({ column, table }) =>
  hasNestedColumnGroup(column) ? (
    <NestedColumnGroup column={column} table={table} />
  ) : (
    <ColumnSwitchItem column={column} table={table} />
  );

const ColumnDetail: FC<{
  column: UnitListColumn;
  table: ReactTable<TableRowView>;
}> = ({ column, table }) => {
  const subColumns = getHideableSubColumns(column);

  if (!subColumns.length) return null;

  return (
    <List sx={{ marginLeft: "0.5em" }}>
      {subColumns.map((subColumn) => (
        <Fragment key={subColumn.id}>
          <ColumnDetailItem column={subColumn} table={table} />
        </Fragment>
      ))}
    </List>
  );
};

const ColumnAccordion: FC<{
  column: UnitListColumn;
  table: ReactTable<TableRowView>;
}> = ({ column, table }) => (
  <Accordion disableGutters data-testid={`column-selector-group-${column.id}`}>
    <AccordionSummary expandIcon={<ExpandMore />}>
      <Switch
        size="small"
        onClick={(e) => e.stopPropagation()}
        onChange={(_event, checked) =>
          toggleColumnVisibility(column, table, checked)
        }
        checked={isAnyLeafColumnVisible(column)}
      />
      <Divider
        orientation="vertical"
        flexItem
        sx={{ marginLeft: "0.5em", marginRight: "0.5em" }}
      />
      <Typography variant="body2">{getColumnLabel(column)}</Typography>
    </AccordionSummary>
    <AccordionDetails>
      <ColumnDetail column={column} table={table} />
    </AccordionDetails>
  </Accordion>
);

const applyColumnProfile = (
  table: ReactTable<TableRowView>,
  profileId: string,
): void => {
  const profile = unitListColumnProfiles.find(({ id }) => id === profileId);
  if (profile) setColumnVisibilityProfile(table, profile.columnIds);
};

const DisplayColumnSelector: FC<DisplayColumnSelectorProps> = ({
  table,
  columnVisibility,
  anchorEl,
  open,
  disableRestoreFocus = false,
  immediateClose = false,
  onClose,
}) => {
  console.log("render DisplayColumnSelector.");
  const { lang } = useMyAppContext();
  const controlLabels = getDisplayColumnSelectorControlLabels(lang);
  const profilePrompt = unitInformationMessage(
    "a11y.table.columnProfilePrompt",
    lang,
  );

  const visibleColumns = useMemo(
    () => getVisibleColumnSelectorColumns(table),
    [columnVisibility, table],
  );

  return (
    <Popover
      anchorEl={anchorEl}
      open={open}
      disableRestoreFocus={disableRestoreFocus}
      transitionDuration={immediateClose ? 0 : undefined}
      onClose={onClose}
      anchorOrigin={{ horizontal: "left", vertical: "bottom" }}
      transformOrigin={{ horizontal: "left", vertical: "top" }}
      slotProps={{
        paper: {
          sx: {
            display: "flex",
            flexDirection: "column",
            width: 380,
            maxWidth: "calc(100vw - 2rem)",
            maxHeight: "calc(100vh - 5rem)",
            overflow: "hidden",
            borderRadius: 3,
          },
        },
      }}
    >
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{
          flexShrink: 0,
          borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
          paddingX: 1.5,
          paddingY: 1,
        }}
      >
        <Typography
          variant="caption"
          sx={{ fontWeight: 700, letterSpacing: "0.08em" }}
        >
          {unitInformationMessage("a11y.table.columnsTitle", lang)}
        </Typography>
        <Box sx={{ flexGrow: 1 }} />
        <Stack direction="row" alignItems="center" spacing={0.25}>
          <Tooltip arrow title={controlLabels.hideAll}>
            <IconButton
              aria-label={controlLabels.hideAll}
              size="small"
              onClick={() => table.toggleAllColumnsVisible(false)}
            >
              <ToggleOff fontSize="small" color="disabled" />
            </IconButton>
          </Tooltip>
          <Tooltip arrow title={controlLabels.showAll}>
            <IconButton
              aria-label={controlLabels.showAll}
              size="small"
              onClick={() => table.toggleAllColumnsVisible(true)}
            >
              <ToggleOn fontSize="small" color="primary" />
            </IconButton>
          </Tooltip>
          <IconButton
            aria-label={unitInformationMessage("a11y.table.closeColumns", lang)}
            size="small"
            onClick={onClose}
          >
            <CloseIcon fontSize="small" />
          </IconButton>
        </Stack>
      </Stack>
      <Box
        sx={{
          flexShrink: 0,
          borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
          paddingX: 1.5,
          paddingY: 1,
        }}
      >
        <NativeSelect
          fullWidth
          value=""
          onChange={(event) => applyColumnProfile(table, event.target.value)}
          inputProps={{
            "aria-label": profilePrompt,
          }}
          sx={{
            "& .MuiNativeSelect-select": {
              minHeight: "1.5em",
              padding: "0.5em 2.5em 0.5em 0.75em",
              "&:focus-visible": {
                outline: "2px solid currentColor",
                outlineOffset: 2,
                borderRadius: "2px",
              },
            },
            "@media (forced-colors: active)": {
              "& .MuiNativeSelect-select:focus-visible": {
                outlineColor: "ButtonText",
              },
            },
          }}
        >
          <option value="">{profilePrompt}</option>
          {unitListColumnProfiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {unitInformationMessage(profile.labelKey, lang)}
            </option>
          ))}
        </NativeSelect>
      </Box>
      <Box
        data-testid="column-selector-scroll-region"
        sx={{
          flex: "1 1 auto",
          minHeight: 0,
          overflowY: "auto",
          overscrollBehavior: "contain",
        }}
      >
        <Box sx={{ paddingTop: 1 }}>
          {visibleColumns.map((column) => (
            <ColumnAccordion key={column.id} column={column} table={table} />
          ))}
        </Box>
      </Box>
    </Popover>
  );
};

export default memo(DisplayColumnSelector);
