import React, {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import type { NavigationRequestDto } from "../../../application/navigation/resolveNavigationTarget";
import {
  toUnitListTableData,
  type UnitListDocumentDto,
} from "../../../application/unit-list/unitListDocument";
import { CHANGE_DOCUMENT } from "../viewerHostMessages";
import {
  createViewerDisplayAcknowledgementRequest,
  createViewerReadyRequest,
  type NavigationTargetView,
} from "../viewerRequestMessages";
import { MyAppContextProvider, useMyAppContext } from "./MyContexts";
import TableContents from "./ajsTable/TableContents";
import FlowContents from "./ajsFlow/FlowContents";
import {
  ViewerAnnouncementHost,
  type ViewerAnnouncementHostHandle,
} from "./shared/viewerAnnouncements";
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
  document?.unitList.units.some(
    (unit) => unit.unitType === "n" && unit.isRootJobnet,
  ) ?? false;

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
  onRevealHandled: EmbeddedViewer["onRevealHandled"];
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
  onRevealHandled,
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
          reveal: active ? reveal : undefined,
          onSelectionChange: rememberSelection(selectedPaths, mode),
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
  buttons: SwitchButtons;
  announce: Announce;
  setMode: (mode: ViewerMode) => void;
  setReveal: (request?: NavigationRequestDto) => void;
};

const toRevealRequest = (path?: string): NavigationRequestDto | undefined =>
  path ? { absolutePath: path } : undefined;

const switchViewerMode = (
  {
    active,
    available,
    buttons,
    announce,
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
  focusSwitch(buttons[nextMode]);
  setReveal(toRevealRequest(path));
  setMode(nextMode);
};

const useUnifiedModes = () => {
  const [mode, setMode] = useReducer(enterMode, initialMode);
  const [reveal, setReveal] = useState<NavigationRequestDto>();
  const clearReveal = useCallback(() => setReveal(undefined), []);
  const state = useUnifiedDocument(clearReveal);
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

const UnifiedViewer = () => {
  const {
    mode,
    setMode,
    state,
    reveal,
    setReveal,
    tableAvailable,
    flowAvailable,
  } = useUnifiedModes();
  const { announcement, announce } = useUnifiedAnnouncements();
  const selectedPaths = useRef<SelectedPaths>({}).current;
  const buttons = useRef<SwitchButtons>({}).current;
  const onSwitch = switchViewerMode.bind(undefined, {
    active: mode.active,
    available: { table: tableAvailable, flow: flowAvailable },
    setMode,
    setReveal,
    buttons,
    announce,
  });
  const modeProps = {
    state,
    activeMode: mode.active,
    reveal,
    selectedPaths,
    onSwitch,
    onRevealHandled: onRevealComplete.bind(undefined, { setReveal, announce }),
  };

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        width: "100%",
        overflow: "hidden",
      }}
    >
      <ViewerAnnouncementHost ref={announcement} />
      <ModeSwitches
        activeMode={mode.active}
        buttons={buttons}
        onSwitch={onSwitch}
        selectedPaths={selectedPaths}
      />
      <Box sx={{ position: "relative", flex: 1, minHeight: 0, minWidth: 0 }}>
        <EmbeddedMode mode="table" {...modeProps} />
        {mode.flowVisited && <EmbeddedMode mode="flow" {...modeProps} />}
      </Box>
    </Box>
  );
};

export const UnifiedViewerApp = () => (
  <MyAppContextProvider>
    <UnifiedViewer />
  </MyAppContextProvider>
);
