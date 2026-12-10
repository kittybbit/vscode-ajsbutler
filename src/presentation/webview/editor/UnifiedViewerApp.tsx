import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import { ThemeProvider } from "@mui/material/styles";
import type { NavigationRequestDto } from "../../../application/navigation/resolveNavigationTarget";
import {
  toUnitListTableData,
  type UnitListDocumentDto,
} from "../../../application/unit-list/unitListDocument";
import { toUnitDefinitionByPath } from "../../../application/unit-definition/unitDefinitionDocument";
import type { UnitDefinitionDialogDto } from "../../../application/unit-definition/buildUnitDefinition";
import { CHANGE_DOCUMENT } from "../viewerHostMessages";
import {
  createViewerDisplayAcknowledgementRequest,
  createViewerReadyRequest,
  type NavigationTargetView,
} from "../viewerRequestMessages";
import { MyAppContextProvider, useMyAppContext } from "./MyContexts";
import TableContents from "./ajsTable/TableContents";
import FlowContents from "./ajsFlow/FlowContents";
import UnitDefinitionDialog from "./UnitDefinitionDialog";
import {
  UnifiedViewerLayout,
  type UnifiedViewerRegions,
} from "./UnifiedViewerLayout";
import {
  ViewerAnnouncementHost,
  type ViewerAnnouncementHostHandle,
} from "./shared/viewerAnnouncements";
import { isRootJobnetUnit } from "./shared/unitTreeSelection";
import { useViewerToolbarTheme } from "./shared/ViewerToolbar";
import type { EmbeddedViewer } from "./shared/embeddedViewer";
import { unitInformationMessage } from "./unitInformationLocalization";

type ViewerMode = NavigationTargetView;
type DocumentState = {
  document: UnitListDocumentDto | null | undefined;
  revision: number;
};
type SelectedPaths = Partial<Record<ViewerMode, string>>;
type SwitchButtons = Partial<Record<ViewerMode, HTMLButtonElement | null>>;
type Announce = (
  key: "unified.modeUnavailable" | "unified.targetUnavailable",
) => void;
type SwitchMode = (mode: ViewerMode, absolutePath?: string) => void;

const initialDocument: DocumentState = { document: undefined, revision: 0 };
const modes = ["table", "flow"] as const;

const replaceDocument = (
  previous: DocumentState,
  document: UnitListDocumentDto | null,
): DocumentState => ({ document, revision: previous.revision + 1 });

const subscribeToUnifiedDocument = ({
  clearReveal,
  receive,
  ready,
}: {
  clearReveal: VoidFunction;
  receive: (document: UnitListDocumentDto | null) => void;
  ready: { current: boolean };
}): VoidFunction => {
  const receiveDocument = (_type: string, data: unknown) => {
    clearReveal();
    receive(data as UnitListDocumentDto | null);
  };
  window.EventBridge.addCallback(CHANGE_DOCUMENT, receiveDocument);
  if (!ready.current) {
    ready.current = true;
    window.vscode.postMessage(createViewerReadyRequest());
  }
  return () =>
    window.EventBridge.removeCallback(CHANGE_DOCUMENT, receiveDocument);
};

const useUnifiedDocument = (clearReveal: VoidFunction): DocumentState => {
  const [state, receive] = useReducer(replaceDocument, initialDocument);
  const ready = useRef(false);
  useEffect(
    () => subscribeToUnifiedDocument({ clearReveal, receive, ready }),
    [clearReveal],
  );
  return state;
};

const postDisplayResult = (available: boolean): void => {
  try {
    window.vscode.postMessage(
      createViewerDisplayAcknowledgementRequest(
        available ? "success" : "failed",
      ),
    );
  } catch {
    // The host handles a missing acknowledgement at panel disposal.
  }
};

const useDisplayAcknowledgement = (
  revision: number,
  tableAvailable: boolean,
): void => {
  const displayed = useRef(false);
  useEffect(() => {
    if (revision === 0 || displayed.current) return;
    displayed.current = true;
    postDisplayResult(tableAvailable);
  }, [revision, tableAvailable]);
};

const canShowFlow = (document: DocumentState["document"]): boolean =>
  document?.unitList.units.some(isRootJobnetUnit) ?? false;

const canShowTable = (document: DocumentState["document"]): boolean =>
  Boolean(document && toUnitListTableData(document));

const useUnifiedAnnouncements = () => {
  const { lang } = useMyAppContext();
  const announcement = useRef<ViewerAnnouncementHostHandle>(null);
  const revision = useRef(0);
  const announce: Announce = (key) => {
    announcement.current?.announce({
      eventKey: String(++revision.current),
      message: unitInformationMessage(key, lang),
    });
  };
  return { announcement, announce };
};

const visibilityStyles = {
  visible: { visibility: "visible", opacity: 1, pointerEvents: "auto" },
  // React Flow nodes can set their own visibility within this layer.
  hidden: { visibility: "hidden", opacity: 0, pointerEvents: "none" },
} as const;

const ModeContent = ({
  active,
  mode,
  children,
}: React.PropsWithChildren<{ active: boolean; mode: ViewerMode }>) => (
  <Box
    data-viewer-mode={mode}
    inert={!active}
    aria-hidden={!active}
    sx={{
      position: "absolute",
      inset: 0,
      ...visibilityStyles[active ? "visible" : "hidden"],
      overflow: "hidden",
    }}
  >
    {children}
  </Box>
);

type ModeSwitchProps = {
  activeMode: ViewerMode;
  buttons: SwitchButtons;
  onSwitch: SwitchMode;
  selectedPaths: SelectedPaths;
};

const ModeSwitch = ({
  activeMode,
  buttons,
  onSwitch,
  selectedPaths,
  target,
}: ModeSwitchProps & { target: ViewerMode }) => {
  const { lang } = useMyAppContext();
  const rememberButton = (button: HTMLButtonElement | null) => {
    buttons[target] = button;
  };
  const switchMode = () => onSwitch(target, selectedPaths[activeMode]);
  return (
    <Button
      ref={rememberButton}
      size="small"
      variant={target === activeMode ? "contained" : "text"}
      aria-pressed={target === activeMode}
      onClick={switchMode}
    >
      {unitInformationMessage(`unified.${target}`, lang)}
    </Button>
  );
};

const ModeSwitches = (props: ModeSwitchProps) => {
  const { lang } = useMyAppContext();
  return (
    <Box
      role="group"
      aria-label={unitInformationMessage("unified.modes", lang)}
      sx={{ display: "flex", gap: 0.5, p: 0.5 }}
    >
      {modes.map((mode) => (
        <ModeSwitch key={mode} target={mode} {...props} />
      ))}
    </Box>
  );
};

const rememberSelection =
  (paths: SelectedPaths, mode: ViewerMode) =>
  (path: string | undefined): void => {
    paths[mode] = path;
  };

type RevealStateSetter = React.Dispatch<
  React.SetStateAction<NavigationRequestDto | undefined>
>;

const clearHandledReveal = (
  request: NavigationRequestDto,
  pending: NavigationRequestDto | undefined,
): NavigationRequestDto | undefined =>
  pending === request ? undefined : pending;

const onRevealComplete = (
  { setReveal, announce }: { setReveal: RevealStateSetter; announce: Announce },
  request: NavigationRequestDto,
  available: boolean,
): void => {
  setReveal(clearHandledReveal.bind(undefined, request));
  if (!available) announce("unified.targetUnavailable");
};

type EmbeddedModeProps = {
  state: DocumentState;
  mode: ViewerMode;
  activeMode: ViewerMode;
  reveal?: NavigationRequestDto;
  selectedPaths: SelectedPaths;
  onSwitch: SwitchMode;
  onOpenDefinition: EmbeddedViewer["onOpenDefinition"];
  onRevealHandled: EmbeddedViewer["onRevealHandled"];
  regions: UnifiedViewerRegions;
};

const otherMode = { table: "flow", flow: "table" } as const;
const modeContents = { table: TableContents, flow: FlowContents } as const;

const EmbeddedMode = ({
  state,
  mode,
  activeMode,
  reveal,
  selectedPaths,
  onSwitch,
  onOpenDefinition,
  onRevealHandled,
  regions,
}: EmbeddedModeProps) => {
  const active = mode === activeMode;
  const Contents = modeContents[mode];
  const onOpenCounterpart = onSwitch.bind(undefined, otherMode[mode]);
  return (
    <ModeContent mode={mode} active={active}>
      <Contents
        embedding={{
          ...state,
          active,
          regions: regions[mode],
          reveal: active ? reveal : undefined,
          onSelectionChange: rememberSelection(selectedPaths, mode),
          onOpenDefinition,
          onOpenCounterpart,
          onRevealHandled,
        }}
      />
    </ModeContent>
  );
};

type ModeState = { active: ViewerMode; flowVisited: boolean };
const initialMode: ModeState = { active: "table", flowVisited: false };

const enterMode = (current: ModeState, active: ViewerMode): ModeState => ({
  active,
  flowVisited: current.flowVisited || active === "flow",
});

const focusSwitch = (button?: HTMLButtonElement | null): void => {
  button?.focus({ preventScroll: true });
};

type ModeSwitchContext = {
  active: ViewerMode;
  available: Readonly<Record<ViewerMode, boolean>>;
  announce: Announce;
  dismissDefinition: VoidFunction;
  setMode: (mode: ViewerMode) => void;
  setReveal: (request?: NavigationRequestDto) => void;
};

const toRevealRequest = (path?: string): NavigationRequestDto | undefined =>
  path ? { absolutePath: path } : undefined;

const switchViewerMode = (
  {
    active,
    available,
    announce,
    dismissDefinition,
    setMode,
    setReveal,
  }: ModeSwitchContext,
  nextMode: ViewerMode,
  path?: string,
): void => {
  if (nextMode === active) return;
  if (!available[nextMode]) {
    announce("unified.modeUnavailable");
    return;
  }
  dismissDefinition();
  setReveal(toRevealRequest(path));
  setMode(nextMode);
};

const useUnifiedModes = (dismissDefinition: VoidFunction) => {
  const [mode, setMode] = useReducer(enterMode, initialMode);
  const [reveal, setReveal] = useState<NavigationRequestDto>();
  const clearDocumentInteractions = useCallback(() => {
    setReveal(undefined);
    dismissDefinition();
  }, [dismissDefinition]);
  const state = useUnifiedDocument(clearDocumentInteractions);
  const tableAvailable = useMemo(
    () => canShowTable(state.document),
    [state.document],
  );
  const flowAvailable = useMemo(
    () => canShowFlow(state.document),
    [state.document],
  );
  useDisplayAcknowledgement(state.revision, tableAvailable);
  return {
    mode,
    setMode,
    state,
    reveal,
    setReveal,
    tableAvailable,
    flowAvailable,
  };
};

type DefinitionRequest = {
  data: UnitDefinitionDialogDto;
  opener: Element | null;
};

const restoreDefinitionOpener = (opener: Element | null | undefined): void => {
  if (
    opener instanceof HTMLElement &&
    opener.isConnected &&
    !opener.closest("[inert]")
  ) {
    opener.focus({ preventScroll: true });
  }
};

const useUnifiedDefinitionDialog = () => {
  const [request, setRequest] = useState<DefinitionRequest>();
  const restoreFocus = useRef<Element | null | undefined>(null);
  const dismiss = useCallback(() => {
    restoreFocus.current = null;
    setRequest(undefined);
  }, []);
  const open = (data: UnitDefinitionDialogDto | undefined) => {
    if (data) setRequest({ data, opener: document.activeElement });
  };
  const close = () => {
    restoreFocus.current = request?.opener;
    setRequest(undefined);
  };

  useEffect(() => {
    restoreDefinitionOpener(restoreFocus.current);
    restoreFocus.current = null;
  }, [request]);

  return { data: request?.data, open, close, dismiss };
};

const useFocusActiveMode = (
  active: ViewerMode,
  buttons: SwitchButtons,
): void => {
  const previous = useRef(active);
  useLayoutEffect(() => {
    if (previous.current === active) return;
    previous.current = active;
    focusSwitch(buttons[active]);
  }, [active, buttons]);
};

const UnifiedViewer = () => {
  const { isDarkMode } = useMyAppContext();
  const theme = useViewerToolbarTheme(isDarkMode);
  const definition = useUnifiedDefinitionDialog();
  const {
    mode,
    setMode,
    state,
    reveal,
    setReveal,
    tableAvailable,
    flowAvailable,
  } = useUnifiedModes(definition.dismiss);
  const definitions = useMemo(
    () => toUnitDefinitionByPath(state.document),
    [state.document],
  );
  const { announcement, announce } = useUnifiedAnnouncements();
  const selectedPaths = useRef<SelectedPaths>({}).current;
  const buttons = useRef<SwitchButtons>({}).current;
  useFocusActiveMode(mode.active, buttons);
  const onSwitch = switchViewerMode.bind(undefined, {
    active: mode.active,
    available: { table: tableAvailable, flow: flowAvailable },
    setMode,
    setReveal,
    announce,
    dismissDefinition: definition.dismiss,
  });
  const modeProps = {
    state,
    activeMode: mode.active,
    reveal,
    selectedPaths,
    onSwitch,
    onOpenDefinition: (path: string) => definition.open(definitions.get(path)),
    onRevealHandled: onRevealComplete.bind(undefined, { setReveal, announce }),
  };

  return (
    <ThemeProvider theme={theme}>
      <ViewerAnnouncementHost ref={announcement} />
      <UnifiedViewerLayout
        activeMode={mode.active}
        modeSwitches={
          <ModeSwitches
            activeMode={mode.active}
            buttons={buttons}
            onSwitch={onSwitch}
            selectedPaths={selectedPaths}
          />
        }
      >
        {(regions) => (
          <Box
            sx={{ position: "absolute", inset: 0, minWidth: 0, minHeight: 0 }}
          >
            <EmbeddedMode mode="table" regions={regions} {...modeProps} />
            {mode.flowVisited && (
              <EmbeddedMode mode="flow" regions={regions} {...modeProps} />
            )}
          </Box>
        )}
      </UnifiedViewerLayout>
      <UnitDefinitionDialog
        dialogData={definition.data}
        disableRestoreFocus
        onClose={definition.close}
      />
    </ThemeProvider>
  );
};

export const UnifiedViewerApp = () => (
  <MyAppContextProvider>
    <UnifiedViewer />
  </MyAppContextProvider>
);
