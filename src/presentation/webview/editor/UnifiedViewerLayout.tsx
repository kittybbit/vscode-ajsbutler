import React, {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Box from "@mui/material/Box";
import Stack from "@mui/material/Stack";
import { createPortal } from "react-dom";
import type { EmbeddedViewerRegions } from "./shared/embeddedViewer";
import { ViewerToolbar } from "./shared/ViewerToolbar";
import { viewerSurfaceSx } from "../shared/viewerTheme";

export type UnifiedViewerMode = "table" | "flow";

export type UnifiedViewerRegions = Readonly<
  Record<UnifiedViewerMode, EmbeddedViewerRegions>
>;

type RegionName = keyof EmbeddedViewerRegions;

type UnifiedViewerLayoutProps = {
  activeMode: UnifiedViewerMode;
  modeSwitches: ReactNode;
  searchControl: ReactNode;
  advancedSearch?: ReactNode;
  children: (regions: UnifiedViewerRegions) => ReactNode;
};

type RegionElements = {
  [Mode in UnifiedViewerMode]: Record<RegionName, HTMLElement | null>;
};

type RegisterRegion = (
  mode: UnifiedViewerMode,
  region: RegionName,
) => (element: HTMLElement | null) => void;

type ModeRegionProps = {
  activeMode: UnifiedViewerMode;
  mode: UnifiedViewerMode;
  register: RegisterRegion;
  region: RegionName;
};

const emptyRegionElements = (): RegionElements => ({
  table: { toolbar: null, tree: null, detail: null },
  flow: { toolbar: null, tree: null, detail: null },
});

const createModeRegions = (elements: RegionElements): UnifiedViewerRegions => ({
  table: {
    toolbar: elements.table.toolbar!,
    tree: elements.table.tree!,
    detail: elements.table.detail!,
  },
  flow: {
    toolbar: elements.flow.toolbar!,
    tree: elements.flow.tree!,
    detail: elements.flow.detail!,
  },
});

const regionStyle = {
  display: "flex",
  minWidth: 0,
  "&[hidden]": { display: "none" },
};
const railStyle = { ...regionStyle, height: "100%" };
const modeRegionStyles = {
  toolbar: {
    ...regionStyle,
    alignItems: "center",
    flex: "1 0 100%",
    flexWrap: "wrap",
    gap: 1.25,
  },
  tree: railStyle,
  detail: railStyle,
} as const;

const ModeRegion = ({
  activeMode,
  mode,
  register,
  region,
}: ModeRegionProps) => {
  const active = mode === activeMode;
  return (
    <Box
      key={`${mode}-${region}`}
      ref={register(mode, region)}
      data-viewer-region-mode={mode}
      aria-hidden={!active}
      inert={!active}
      hidden={!active}
      sx={modeRegionStyles[region]}
    />
  );
};

type ViewerRegionPortalProps = {
  children: ReactNode;
  fallback?: ReactNode;
  target?: HTMLElement;
};

export const ViewerRegionPortal = ({
  children,
  fallback = null,
  target,
}: ViewerRegionPortalProps): ReactNode =>
  target ? createPortal(children, target) : fallback;

type ViewerModeBodyLayoutProps = {
  content: ReactNode;
  detail: ReactNode;
  embedded: boolean;
  tree: ReactNode;
};

const ViewerMainContent = ({ children }: React.PropsWithChildren) => (
  <Box
    sx={{
      flex: 1,
      height: "100%",
      minWidth: 0,
      minHeight: 0,
      overflow: "hidden",
    }}
  >
    {children}
  </Box>
);

export const ViewerModeBodyLayout = ({
  content,
  detail,
  embedded,
  tree,
}: ViewerModeBodyLayoutProps) => (
  <Box sx={viewerSurfaceSx}>
    {embedded ? (
      <ViewerMainContent>{content}</ViewerMainContent>
    ) : (
      <Stack
        direction="row"
        spacing={1.25}
        sx={{ width: "100%", height: "100%", minWidth: 0, minHeight: 0 }}
      >
        {tree}
        <ViewerMainContent>{content}</ViewerMainContent>
        {detail}
      </Stack>
    )}
  </Box>
);

export const UnifiedViewerLayout = ({
  activeMode,
  modeSwitches,
  searchControl,
  advancedSearch,
  children,
}: UnifiedViewerLayoutProps) => {
  const elements = useRef<RegionElements>(emptyRegionElements());
  const [regions, setRegions] = useState<UnifiedViewerRegions>();

  const register = useCallback(
    (mode: UnifiedViewerMode, region: RegionName) =>
      (element: HTMLElement | null): void => {
        elements.current[mode][region] = element;
      },
    [],
  );

  useLayoutEffect(() => {
    setRegions(createModeRegions(elements.current));
  }, []);

  return (
    <Box
      data-testid="unified-viewer-layout"
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        minWidth: 0,
        minHeight: 0,
        overflow: "hidden",
      }}
    >
      <Box data-viewer-region="toolbar" sx={{ flexShrink: 0, minWidth: 0 }}>
        <ViewerToolbar wrap>
          {modeSwitches}
          {searchControl}
          {advancedSearch}
          <ModeRegion
            activeMode={activeMode}
            mode="table"
            register={register}
            region="toolbar"
          />
          <ModeRegion
            activeMode={activeMode}
            mode="flow"
            register={register}
            region="toolbar"
          />
        </ViewerToolbar>
      </Box>
      <Box
        sx={{
          display: "flex",
          flex: 1,
          minWidth: 0,
          minHeight: 0,
          overflow: "hidden",
        }}
      >
        <Box
          data-viewer-region="tree"
          sx={{ flexShrink: 0, height: "100%", minHeight: 0 }}
        >
          <ModeRegion
            activeMode={activeMode}
            mode="table"
            register={register}
            region="tree"
          />
          <ModeRegion
            activeMode={activeMode}
            mode="flow"
            register={register}
            region="tree"
          />
        </Box>
        <Box
          sx={{
            position: "relative",
            flex: 1,
            minWidth: 0,
            minHeight: 0,
            overflow: "hidden",
          }}
        >
          {regions ? children(regions) : null}
        </Box>
        <Box
          data-viewer-region="detail"
          sx={{ flexShrink: 0, height: "100%", minHeight: 0 }}
        >
          <ModeRegion
            activeMode={activeMode}
            mode="table"
            register={register}
            region="detail"
          />
          <ModeRegion
            activeMode={activeMode}
            mode="flow"
            register={register}
            region="detail"
          />
        </Box>
      </Box>
    </Box>
  );
};
