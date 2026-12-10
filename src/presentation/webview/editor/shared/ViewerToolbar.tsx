import React, { useMemo, type PropsWithChildren } from "react";
import AppBar from "@mui/material/AppBar";
import Stack from "@mui/material/Stack";
import Toolbar from "@mui/material/Toolbar";
import { createTheme, type Theme } from "@mui/material/styles";
import { unitInformationMessage } from "../unitInformationLocalization";
import { createViewerTheme } from "../../shared/viewerTheme";
import type { EmbeddedViewerRegions } from "./embeddedViewer";

const createToolbarTheme = (
  mode: "dark" | "light",
  toolbar: HTMLElement | undefined,
): Theme => {
  const theme = createViewerTheme({ mode });
  if (!toolbar) return theme;
  // Keep tooltips in the mode's hidden/inert region when that mode is inactive.
  return createTheme(theme, {
    components: {
      MuiTooltip: {
        defaultProps: { slotProps: { popper: { container: toolbar } } },
      },
    },
  });
};

export const useViewerToolbarTheme = (
  isDarkMode: boolean | undefined,
  regions?: EmbeddedViewerRegions,
): Theme => {
  const toolbar = regions?.toolbar;
  const mode = isDarkMode ? "dark" : "light";
  return useMemo(() => createToolbarTheme(mode, toolbar), [mode, toolbar]);
};

export const ViewerToolbar = ({
  children,
  wrap = false,
}: PropsWithChildren<{ wrap?: boolean }>) => (
  <AppBar
    position="sticky"
    color="transparent"
    elevation={0}
    sx={{
      flexShrink: 0,
      borderBottom: (theme) => `1px solid ${theme.palette.divider}`,
      backgroundColor: (theme) => `${theme.palette.background.paper}f2`,
      backdropFilter: "blur(10px)",
    }}
  >
    <Toolbar
      sx={{
        gap: 1.25,
        minHeight: "3.5rem",
        flexWrap: wrap ? "wrap" : "nowrap",
      }}
    >
      {children}
    </Toolbar>
  </AppBar>
);

export const ViewerExportControls = ({
  children,
  language,
}: PropsWithChildren<{ language: string }>) => (
  <Stack
    direction="row"
    spacing={1.25}
    role="group"
    aria-label={unitInformationMessage("a11y.viewer.export", language)}
    sx={{ flexShrink: 0 }}
  >
    {children}
  </Stack>
);
