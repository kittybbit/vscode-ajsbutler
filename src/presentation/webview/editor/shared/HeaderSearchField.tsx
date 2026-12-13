import React, {
  type ChangeEvent,
  type FC,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useId,
} from "react";
import ClearAllIcon from "@mui/icons-material/ClearAll";
import SearchIcon from "@mui/icons-material/Search";
import Box from "@mui/material/Box";
import IconButton from "@mui/material/IconButton";
import InputAdornment from "@mui/material/InputAdornment";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Tooltip from "@mui/material/Tooltip";
import Typography from "@mui/material/Typography";
import { useMyAppContext } from "../MyContexts";
import { unitInformationMessage } from "../unitInformationLocalization";
import {
  focusHeaderSearchFromShortcut,
  formatHeaderSearchPlaceholder,
  isMacBrowserPlatform,
  type HeaderSearchInputRef,
} from "./headerSearchControlModel";

type HeaderSearchFieldProps = {
  value: string;
  placeholderLabel: string;
  helperText: string;
  inputRef: RefObject<HTMLInputElement | null>;
  actions: ReactNode;
  clearDisabled: boolean;
  onValueChange: (value: string) => void;
  onEnter: (shiftKey: boolean) => void;
  onBlur: () => void;
  onClear: () => void;
  active?: boolean;
};

export const searchActionSx = {
  "&:focus-visible, &.Mui-focusVisible": {
    outline: "2px solid var(--vscode-focusBorder, currentColor)",
    outlineOffset: "-3px",
  },
  "@media (forced-colors: active)": {
    "&:focus-visible, &.Mui-focusVisible": { outlineColor: "Highlight" },
  },
};

const getBrowserPlatform = (): string | undefined =>
  typeof navigator === "undefined" ? undefined : navigator.platform;

const useHeaderSearchShortcut = (
  inputRef: HeaderSearchInputRef,
  isMac: boolean,
  active: boolean,
): void => {
  const handleShortcut = useCallback(
    (event: globalThis.KeyboardEvent) =>
      focusHeaderSearchFromShortcut(event, isMac, inputRef),
    [inputRef, isMac],
  );

  useEffect(() => {
    if (!active) return undefined;
    document.addEventListener("keydown", handleShortcut);
    return () => document.removeEventListener("keydown", handleShortcut);
  }, [active, handleShortcut]);
};

const submitOnEnter = (
  onEnter: HeaderSearchFieldProps["onEnter"],
  event: KeyboardEvent<HTMLInputElement>,
): void => {
  if (event.key !== "Enter") return;
  event.preventDefault();
  onEnter(event.shiftKey);
};

const submitOnBlur = (
  onBlur: VoidFunction,
  event: FocusEvent<HTMLInputElement>,
): void => {
  if (!event.relatedTarget?.closest("[data-viewer-search-actions]")) onBlur();
};

export const HeaderSearchField: FC<HeaderSearchFieldProps> = ({
  value,
  placeholderLabel,
  helperText,
  inputRef,
  actions,
  clearDisabled,
  onValueChange,
  onEnter,
  onBlur,
  onClear,
  active = true,
}) => {
  const statusId = useId();
  const isMac = isMacBrowserPlatform(getBrowserPlatform());
  const { lang = "en" } = useMyAppContext();
  const clearLabel = unitInformationMessage("a11y.search.clear", lang);
  useHeaderSearchShortcut(inputRef, isMac, active);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) =>
    onValueChange(event.target.value);

  return (
    <Box
      sx={{
        flex: "1 1 28rem",
        minWidth: "min(100%, 23rem)",
        maxWidth: "100%",
        py: 0.25,
      }}
    >
      <Stack direction="row" alignItems="center" gap={1} flexWrap="wrap">
        <TextField
          size="small"
          variant="standard"
          placeholder={formatHeaderSearchPlaceholder(placeholderLabel, isMac)}
          value={value}
          onChange={handleChange}
          inputRef={inputRef}
          sx={{ flex: "1 1 8rem", minWidth: 0 }}
          slotProps={{
            htmlInput: {
              "aria-label": placeholderLabel,
              "aria-describedby": statusId,
              onKeyUp: submitOnEnter.bind(undefined, onEnter),
              onBlur: submitOnBlur.bind(undefined, onBlur),
            },
            input: {
              sx: { minHeight: "44px" },
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            },
          }}
        />
        <Stack
          direction="row"
          alignItems="center"
          data-viewer-search-actions=""
          flexShrink={0}
          onMouseDown={(event) => event.preventDefault()}
        >
          {actions}
          <Tooltip title={clearLabel}>
            <span>
              <IconButton
                size="small"
                aria-label={clearLabel}
                onClick={onClear}
                disabled={clearDisabled}
                sx={searchActionSx}
              >
                <ClearAllIcon fontSize="inherit" />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      </Stack>
      <Typography id={statusId} variant="caption" component="div">
        {helperText}
      </Typography>
    </Box>
  );
};
