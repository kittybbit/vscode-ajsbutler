import React, { Fragment, type KeyboardEvent, type ReactNode } from "react";
import NavigateBeforeIcon from "@mui/icons-material/NavigateBefore";
import NavigateNextIcon from "@mui/icons-material/NavigateNext";
import IconButton from "@mui/material/IconButton";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { HeaderSearchField } from "./HeaderSearchField";
import {
  resolveViewerSearchCopy,
  type HeaderSearchControlProps,
  type HeaderSearchDirection,
  type HeaderSearchNavigationLabels,
  type HeaderSearchResultPosition,
} from "./headerSearchControlModel";
import { useMyAppContext } from "../MyContexts";
import { useHeaderSearchControlState } from "./useHeaderSearchControlState";

type HeaderSearchNavigationAdornmentProps<
  TDirection extends HeaderSearchDirection = HeaderSearchDirection,
> = {
  canNavigate: boolean;
  resultPosition?: HeaderSearchResultPosition;
  labels: HeaderSearchNavigationLabels;
  onNavigate: (direction: TDirection) => void;
};

const containNavigationKeyUp = (event: KeyboardEvent): void => {
  if (event.key === "Enter") event.stopPropagation();
};

const HeaderSearchNavigationAdornment = <
  TDirection extends HeaderSearchDirection,
>({
  canNavigate,
  resultPosition,
  labels,
  onNavigate,
}: HeaderSearchNavigationAdornmentProps<TDirection>): ReactNode => (
  <Fragment>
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
          onKeyUp={containNavigationKeyUp}
          disabled={!canNavigate}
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
          onKeyUp={containNavigationKeyUp}
          disabled={!canNavigate}
        >
          <NavigateNextIcon fontSize="inherit" />
        </IconButton>
      </span>
    </Tooltip>
  </Fragment>
);

export const HeaderSearchControl = <
  TDirection extends HeaderSearchDirection = HeaderSearchDirection,
>({
  matchedTargetId,
  resultPosition,
  placeholderLabel,
  labels,
  unavailable,
  onSearchNavigate,
  onSearchSubmit,
  onSearchClear,
  active = true,
  embedded = false,
}: HeaderSearchControlProps<TDirection>) => {
  const { lang = "en" } = useMyAppContext();
  const copy = resolveViewerSearchCopy(
    {
      placeholderLabel,
      labels,
      unavailable,
      matchedTargetId,
      resultPosition,
    },
    lang,
  );
  const {
    handleClear,
    handleEnter,
    handleNavigate,
    handleSubmit,
    inputRef,
    setValue,
    value,
  } = useHeaderSearchControlState({
    onSearchNavigate,
    onSearchSubmit,
    onSearchClear,
  });

  return (
    <HeaderSearchField
      placeholderLabel={copy.placeholder}
      helperText={copy.helperText}
      value={value}
      onValueChange={setValue}
      onEnter={handleEnter}
      onBlur={handleSubmit}
      onClear={handleClear}
      clearDisabled={value.length === 0 && !matchedTargetId}
      inputRef={inputRef}
      sx={
        embedded
          ? {
              width: "min(20rem, 100%)",
              minWidth: "min(20rem, 100%)",
              maxWidth: "100%",
              flex: "0 1 20rem",
            }
          : { width: "20rem", maxWidth: "32vw", flexShrink: 0 }
      }
      endAdornment={
        <HeaderSearchNavigationAdornment
          resultPosition={resultPosition}
          canNavigate={(resultPosition?.total ?? 0) > 0}
          labels={copy.navigation}
          onNavigate={handleNavigate}
        />
      }
      active={active}
    />
  );
};
