import React, { FC, memo, useCallback, useEffect, useState } from "react";
import Chip from "@mui/material/Chip";
import IconButton from "@mui/material/IconButton";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import Stack from "@mui/material/Stack";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import UnfoldLess from "@mui/icons-material/UnfoldLess";
import UnfoldMore from "@mui/icons-material/UnfoldMore";
import CenterFocusStrongIcon from "@mui/icons-material/CenterFocusStrong";
import MapOutlinedIcon from "@mui/icons-material/MapOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import SaveAltIcon from "@mui/icons-material/SaveAlt";
import { ViewerExportControls, ViewerToolbar } from "../shared/ViewerToolbar";
import { HeaderSearchControl } from "../shared/HeaderSearchControl";
import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import type {
  FlowSearchDirection,
  FlowSearchResultPosition,
} from "./flowSearchState";
import { unitInformationMessage } from "../unitInformationLocalization";
import type { ViewerResourceStateDto } from "../../viewerHostMessages";
import {
  getCurrentUnitLabel,
  getExpandAllLabel,
  getFlowHeaderSearchLabels,
} from "./flowHeaderPresentation";

type HeaderProps = {
  embedded?: boolean;
  active?: boolean;
  currentUnit?: FlowGraphUnitDto;
  language: string;
  canToggleExpandAllNestedUnits: boolean;
  hasExpandedAllNestedUnits: boolean;
  toggleExpandAllNestedUnits: () => void;
  canEnableFocusMode: boolean;
  focusModeEnabled: boolean;
  toggleFocusMode: () => void;
  showMiniMap: boolean;
  toggleMiniMap: () => void;
  searchedUnitId?: string;
  searchResultPosition?: FlowSearchResultPosition;
  onSearchNavigate: (query: string, direction: FlowSearchDirection) => void;
  onSearchSubmit: (query: string) => void;
  onSearchClear: () => void;
  hasExportableGraph: boolean;
  flowSaveMode?: ViewerResourceStateDto["flowSaveMode"];
  exportStatus: string;
  isPngExporting: boolean;
  onSaveSvg: () => void;
  onCopySvg: () => void;
  onSavePng: () => void;
  onCopyPng: () => void;
};

type HeaderSearchFieldProps = {
  embedded?: boolean;
  active?: boolean;
  language: string;
  searchedUnitId?: string;
  searchResultPosition?: FlowSearchResultPosition;
  onSearchNavigate: (query: string, direction: FlowSearchDirection) => void;
  onSearchSubmit: (query: string) => void;
  onSearchClear: () => void;
};

type CurrentUnitBadgeProps = {
  currentUnit?: FlowGraphUnitDto;
};

type ExpandAllNestedUnitsButtonProps = {
  language: string;
  canToggle: boolean;
  expanded: boolean;
  onToggle: () => void;
};

type RelationshipFocusButtonProps = {
  language: string;
  canEnable: boolean;
  enabled: boolean;
  onToggle: () => void;
};

type MiniMapButtonProps = {
  language: string;
  shown: boolean;
  onToggle: () => void;
};

type FlowSaveMenuProps = Pick<
  HeaderProps,
  | "flowSaveMode"
  | "hasExportableGraph"
  | "isPngExporting"
  | "language"
  | "onSavePng"
  | "onSaveSvg"
> & {
  anchor: HTMLElement | null;
  disableRestoreFocus: boolean;
  onClose: VoidFunction;
  onOpen: (event: React.MouseEvent<HTMLElement>) => void;
  open: boolean;
  transitionDuration?: number;
};

const FlowSaveMenu: FC<FlowSaveMenuProps> = ({
  anchor,
  disableRestoreFocus,
  flowSaveMode,
  hasExportableGraph,
  isPngExporting,
  language,
  onClose,
  onOpen,
  onSavePng,
  onSaveSvg,
  open,
  transitionDuration,
}) => {
  const label = unitInformationMessage("a11y.flow.controls.saveMenu", language);
  return (
    <>
      <Tooltip title={label}>
        <span>
          <IconButton
            size="small"
            id="flow-save-menu-button"
            aria-label={label}
            aria-controls="flow-save-menu"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={onOpen}
            disabled={!hasExportableGraph || !flowSaveMode}
          >
            <SaveAltIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>
      <Menu
        id="flow-save-menu"
        anchorEl={anchor}
        open={open}
        disableRestoreFocus={disableRestoreFocus}
        transitionDuration={transitionDuration}
        onClose={onClose}
        MenuListProps={{ "aria-labelledby": "flow-save-menu-button" }}
      >
        <MenuItem
          disabled={!hasExportableGraph || !flowSaveMode}
          onClick={() => {
            onClose();
            onSaveSvg();
          }}
        >
          {unitInformationMessage("a11y.flow.controls.saveSvg", language)}
        </MenuItem>
        <MenuItem
          disabled={!hasExportableGraph || !flowSaveMode || isPngExporting}
          onClick={() => {
            onClose();
            onSavePng();
          }}
        >
          {unitInformationMessage("a11y.flow.controls.savePng", language)}
        </MenuItem>
      </Menu>
    </>
  );
};

type FlowCopyMenuProps = Pick<
  HeaderProps,
  | "hasExportableGraph"
  | "isPngExporting"
  | "language"
  | "onCopyPng"
  | "onCopySvg"
> & {
  anchor: HTMLElement | null;
  disableRestoreFocus: boolean;
  onClose: VoidFunction;
  onOpen: (event: React.MouseEvent<HTMLElement>) => void;
  open: boolean;
  transitionDuration?: number;
};

const FlowCopyMenu: FC<FlowCopyMenuProps> = ({
  anchor,
  disableRestoreFocus,
  hasExportableGraph,
  isPngExporting,
  language,
  onClose,
  onCopyPng,
  onCopySvg,
  onOpen,
  open,
  transitionDuration,
}) => {
  const label = unitInformationMessage("a11y.flow.controls.copyMenu", language);
  return (
    <>
      <Tooltip title={label}>
        <span>
          <IconButton
            size="small"
            id="flow-copy-menu-button"
            aria-label={label}
            aria-controls="flow-copy-menu"
            aria-haspopup="menu"
            aria-expanded={open}
            onClick={onOpen}
            disabled={!hasExportableGraph}
          >
            <ContentCopyIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>
      <Menu
        id="flow-copy-menu"
        anchorEl={anchor}
        open={open}
        disableRestoreFocus={disableRestoreFocus}
        transitionDuration={transitionDuration}
        onClose={onClose}
        MenuListProps={{ "aria-labelledby": "flow-copy-menu-button" }}
      >
        <MenuItem
          disabled={!hasExportableGraph}
          onClick={() => {
            onClose();
            onCopySvg();
          }}
        >
          {unitInformationMessage("a11y.flow.controls.copySvg", language)}
        </MenuItem>
        <MenuItem
          disabled={!hasExportableGraph || isPngExporting}
          onClick={() => {
            onClose();
            onCopyPng();
          }}
        >
          {unitInformationMessage("a11y.flow.controls.copyPng", language)}
        </MenuItem>
      </Menu>
    </>
  );
};

const useFlowExportMenuState = (active: boolean) => {
  const [saveMenuAnchor, setSaveMenuAnchor] = useState<HTMLElement | null>(
    null,
  );
  const [copyMenuAnchor, setCopyMenuAnchor] = useState<HTMLElement | null>(
    null,
  );
  const closeSaveMenu = useCallback(() => setSaveMenuAnchor(null), []);
  const closeCopyMenu = useCallback(() => setCopyMenuAnchor(null), []);
  const openSaveMenu = useCallback(
    (event: React.MouseEvent<HTMLElement>) =>
      setSaveMenuAnchor(event.currentTarget),
    [],
  );
  const openCopyMenu = useCallback(
    (event: React.MouseEvent<HTMLElement>) =>
      setCopyMenuAnchor(event.currentTarget),
    [],
  );

  useEffect(() => {
    if (!active) {
      closeSaveMenu();
      closeCopyMenu();
    }
  }, [active, closeCopyMenu, closeSaveMenu]);

  return {
    closeCopyMenu,
    closeSaveMenu,
    copyMenuAnchor,
    copyMenuOpen: active && Boolean(copyMenuAnchor),
    openCopyMenu,
    openSaveMenu,
    saveMenuAnchor,
    saveMenuOpen: active && Boolean(saveMenuAnchor),
  };
};

const HeaderSearchField: FC<HeaderSearchFieldProps> = ({
  embedded,
  active,
  language,
  searchedUnitId,
  searchResultPosition,
  onSearchNavigate,
  onSearchSubmit,
  onSearchClear,
}) => (
  <HeaderSearchControl<FlowSearchDirection>
    matchedTargetId={searchedUnitId}
    resultPosition={searchResultPosition}
    placeholderLabel={unitInformationMessage(
      "a11y.flow.search.placeholder",
      language,
    )}
    labels={getFlowHeaderSearchLabels(language)}
    embedded={embedded}
    active={active}
    onSearchNavigate={onSearchNavigate}
    onSearchSubmit={onSearchSubmit}
    onSearchClear={onSearchClear}
  />
);

const ExpandAllNestedUnitsButton: FC<ExpandAllNestedUnitsButtonProps> = ({
  language,
  canToggle,
  expanded,
  onToggle,
}) => (
  <Tooltip title={getExpandAllLabel(expanded, language)}>
    <span>
      <IconButton
        size="small"
        aria-label={getExpandAllLabel(expanded, language)}
        onClick={onToggle}
        disabled={!canToggle}
      >
        {expanded ? (
          <UnfoldLess fontSize="inherit" />
        ) : (
          <UnfoldMore fontSize="inherit" />
        )}
      </IconButton>
    </span>
  </Tooltip>
);

const RelationshipFocusButton: FC<RelationshipFocusButtonProps> = ({
  language,
  canEnable,
  enabled,
  onToggle,
}) => (
  <Tooltip
    title={
      enabled
        ? unitInformationMessage(
            "a11y.flow.controls.exitRelationships",
            language,
          )
        : unitInformationMessage(
            "a11y.flow.controls.focusRelationships",
            language,
          )
    }
  >
    <span>
      <IconButton
        size="small"
        aria-label={
          enabled
            ? unitInformationMessage(
                "a11y.flow.controls.exitRelationships",
                language,
              )
            : unitInformationMessage(
                "a11y.flow.controls.focusRelationships",
                language,
              )
        }
        aria-pressed={enabled}
        color={enabled ? "primary" : "default"}
        onClick={onToggle}
        disabled={!canEnable}
      >
        <CenterFocusStrongIcon fontSize="inherit" />
      </IconButton>
    </span>
  </Tooltip>
);

const MiniMapButton: FC<MiniMapButtonProps> = ({
  language,
  shown,
  onToggle,
}) => {
  const label = unitInformationMessage(
    shown ? "a11y.flow.controls.hideMinimap" : "a11y.flow.controls.showMinimap",
    language,
  );
  return (
    <Tooltip title={label}>
      <IconButton
        size="small"
        aria-label={label}
        aria-pressed={shown}
        color={shown ? "primary" : "default"}
        onClick={onToggle}
      >
        <MapOutlinedIcon fontSize="inherit" />
      </IconButton>
    </Tooltip>
  );
};

const CurrentUnitBadge: FC<CurrentUnitBadgeProps & { language: string }> = ({
  currentUnit,
  language,
}) => {
  const currentUnitLabel = getCurrentUnitLabel(currentUnit, language);
  if (!currentUnitLabel) {
    return null;
  }
  return (
    <Stack
      direction="row"
      spacing={0.75}
      alignItems="center"
      sx={{ minWidth: 0, marginLeft: "auto" }}
    >
      <Tooltip title={currentUnit?.absolutePath ?? currentUnit?.name}>
        <Typography variant="body2" noWrap sx={{ maxWidth: "16rem" }}>
          {currentUnit?.name}
        </Typography>
      </Tooltip>
      <Chip
        size="small"
        label={currentUnitLabel}
        color={currentUnit?.isRootJobnet ? "primary" : "default"}
        variant="outlined"
      />
    </Stack>
  );
};

const Header: FC<HeaderProps> = ({
  embedded,
  active = true,
  currentUnit,
  language,
  canToggleExpandAllNestedUnits,
  hasExpandedAllNestedUnits,
  toggleExpandAllNestedUnits,
  canEnableFocusMode,
  focusModeEnabled,
  toggleFocusMode,
  showMiniMap,
  toggleMiniMap,
  searchedUnitId,
  searchResultPosition,
  onSearchNavigate,
  onSearchSubmit,
  onSearchClear,
  hasExportableGraph,
  flowSaveMode,
  exportStatus,
  isPngExporting,
  onSaveSvg,
  onCopySvg,
  onSavePng,
  onCopyPng,
}) => {
  const {
    closeCopyMenu,
    closeSaveMenu,
    copyMenuAnchor,
    copyMenuOpen,
    openCopyMenu,
    openSaveMenu,
    saveMenuAnchor,
    saveMenuOpen,
  } = useFlowExportMenuState(active);
  const transitionDuration = active ? undefined : 0;

  console.log("render Header.");

  const controls = (
    <>
      <HeaderSearchField
        embedded={embedded}
        active={active}
        language={language}
        searchedUnitId={searchedUnitId}
        searchResultPosition={searchResultPosition}
        onSearchNavigate={onSearchNavigate}
        onSearchSubmit={onSearchSubmit}
        onSearchClear={onSearchClear}
      />
      <ExpandAllNestedUnitsButton
        language={language}
        canToggle={canToggleExpandAllNestedUnits}
        expanded={hasExpandedAllNestedUnits}
        onToggle={toggleExpandAllNestedUnits}
      />
      <RelationshipFocusButton
        language={language}
        canEnable={canEnableFocusMode}
        enabled={focusModeEnabled}
        onToggle={toggleFocusMode}
      />
      <MiniMapButton
        language={language}
        shown={showMiniMap}
        onToggle={toggleMiniMap}
      />
      <ViewerExportControls language={language}>
        <FlowSaveMenu
          anchor={saveMenuAnchor}
          open={saveMenuOpen}
          onOpen={openSaveMenu}
          onClose={closeSaveMenu}
          disableRestoreFocus={!active}
          transitionDuration={transitionDuration}
          language={language}
          hasExportableGraph={hasExportableGraph}
          flowSaveMode={flowSaveMode}
          isPngExporting={isPngExporting}
          onSaveSvg={onSaveSvg}
          onSavePng={onSavePng}
        />
        <FlowCopyMenu
          anchor={copyMenuAnchor}
          open={copyMenuOpen}
          onOpen={openCopyMenu}
          onClose={closeCopyMenu}
          disableRestoreFocus={!active}
          transitionDuration={transitionDuration}
          language={language}
          hasExportableGraph={hasExportableGraph}
          isPngExporting={isPngExporting}
          onCopySvg={onCopySvg}
          onCopyPng={onCopyPng}
        />
      </ViewerExportControls>
      <CurrentUnitBadge currentUnit={currentUnit} language={language} />
      <Typography
        variant="caption"
        role="status"
        aria-live="polite"
        sx={{ minWidth: 0, maxWidth: "12rem" }}
      >
        {exportStatus}
      </Typography>
    </>
  );
  return embedded ? controls : <ViewerToolbar>{controls}</ViewerToolbar>;
};
export default memo(Header);
