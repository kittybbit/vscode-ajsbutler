import React from "react";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { HeaderSearchField, searchActionSx } from "./HeaderSearchField";
import {
  resolveViewerSearchCopy,
  type HeaderSearchControlProps,
  type HeaderSearchDirection,
  type HeaderSearchNavigationLabels,
  type HeaderSearchResultPosition,
} from "./headerSearchControlModel";
import { useMyAppContext } from "../MyContexts";
import { useHeaderSearchControlState } from "./useHeaderSearchControlState";

type HeaderSearchNavigationProps<TDirection extends HeaderSearchDirection> = {
  resultPosition?: HeaderSearchResultPosition;
  labels: HeaderSearchNavigationLabels;
  onNavigate: (direction: TDirection) => void;
};

const HeaderSearchNavigation = <TDirection extends HeaderSearchDirection>({
  resultPosition,
  labels,
  onNavigate,
}: HeaderSearchNavigationProps<TDirection>) => {
  const canNavigate = (resultPosition?.total ?? 0) > 0;
  return (
    <>
      {resultPosition && (
        <Typography
          variant="caption"
          component="span"
          aria-label={labels.resultAriaLabel(resultPosition)}
          sx={{ minWidth: "2.75rem", textAlign: "center" }}
        >
          {resultPosition.current}/{resultPosition.total}
        </Typography>
      )}
      <Tooltip title={labels.previousTooltip}>
        <span>
          <IconButton
            size="small"
            aria-label={labels.previousAriaLabel}
            onClick={() => onNavigate("previous" as TDirection)}
            disabled={!canNavigate}
            sx={searchActionSx}
          >
            <NavigateBeforeIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>
      <Tooltip title={labels.nextTooltip}>
        <span>
          <IconButton
            size="small"
            aria-label={labels.nextAriaLabel}
            onClick={() => onNavigate("next" as TDirection)}
            disabled={!canNavigate}
            sx={searchActionSx}
          >
            <NavigateNextIcon fontSize="inherit" />
          </IconButton>
        </span>
      </Tooltip>
    </>
  );
};

const PatternModeButton = ({
  label,
  pressed,
  toggle,
}: {
  label: string;
  pressed: boolean;
  toggle: VoidFunction;
}) => (
  <Tooltip title={label}>
    <IconButton
      size="small"
      aria-label={label}
      aria-pressed={pressed}
      onClick={toggle}
      sx={{
        ...searchActionSx,
        "&[aria-pressed=true]": {
          bgcolor: "action.selected",
          color: "primary.main",
        },
      }}
    >
      <Typography
        component="span"
        aria-hidden="true"
        sx={{ fontFamily: "monospace", fontWeight: "bold" }}
      >
        .*
      </Typography>
    </IconButton>
  </Tooltip>
);

export const HeaderSearchControl = <TDirection extends HeaderSearchDirection>(
  props: HeaderSearchControlProps<TDirection>,
) => {
  const { lang = "en" } = useMyAppContext();
  const copy = resolveViewerSearchCopy(props, lang);
  const {
    handleClear,
    handleEnter,
    handleNavigate,
    handleSubmit,
    inputRef,
    setValue,
    value,
  } = useHeaderSearchControlState(props);

  return (
    <HeaderSearchField
      placeholderLabel={copy.placeholder}
      helperText={copy.helperText}
      value={value}
      onValueChange={setValue}
      onEnter={handleEnter}
      onBlur={handleSubmit}
      onClear={handleClear}
      clearDisabled={!value && !props.matchedTargetId}
      inputRef={inputRef}
      actions={
        <>
          {props.onSearchModeChange && (
            <PatternModeButton
              label={copy.patternMode}
              pressed={props.patternMode ?? false}
              toggle={props.onSearchModeChange}
            />
          )}
          <HeaderSearchNavigation
            resultPosition={props.resultPosition}
            labels={copy.navigation}
            onNavigate={handleNavigate}
          />
        </>
      }
      active={props.active}
    />
  );
};
