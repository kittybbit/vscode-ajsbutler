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
import {
  toUnitListTableData,
  type UnitListDocumentDto,
} from "../../../application/unit-list/unitListDocument";
import { exportAdvancedSearchCsv } from "../../../application/viewer-search/exportAdvancedSearchCsv";
import { toUnitDefinitionByPath } from "../../../application/unit-definition/unitDefinitionDocument";
import type { UnitDefinitionDialogDto } from "../../../application/unit-definition/buildUnitDefinition";
import { CHANGE_DOCUMENT } from "../viewerHostMessages";
import {
  createViewerDisplayAcknowledgementRequest,
  createUnifiedViewerSaveRequest,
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
import type {
  EmbeddedViewer,
  ViewerPathReveal,
  ViewerRevealCompletion,
} from "./shared/embeddedViewer";
import {
  AdvancedSearchControls,
  useAdvancedSearchEditor,
} from "./shared/AdvancedSearchControls";
import { HeaderSearchControl } from "./shared/HeaderSearchControl";
import { useAdvancedSearchProfiles } from "./shared/useAdvancedSearchProfiles";
import { useViewerSearch, type ViewerSearch } from "./shared/useViewerSearch";
import { unitInformationMessage } from "./unitInformationLocalization";

type ViewerMode = NavigationTargetView;
type DocumentState = {
  document: UnitListDocumentDto | null | undefined;
  revision: number;
};
type SelectedPaths = Partial<Record<ViewerMode, string>>;
type SwitchButtons = Partial<Record<ViewerMode, HTMLButtonElement | null>>;
type Announce = (
  key:
    | "unified.modeUnavailable"
    | "unified.targetUnavailable"
    | "unified.relationshipFocusUnavailable",
) => void;
type SwitchMode = (mode: ViewerMode, absolutePath?: string) => void;
type QueueReveal = (request?: ViewerPathReveal) => void;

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
  document?.unitList.units.some((unit) => unit && isRootJobnetUnit(unit)) ??
  false;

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
  searchPath?: string;
};

const ModeSwitch = ({
  activeMode,
  buttons,
  onSwitch,
  selectedPaths,
  searchPath,
  target,
}: ModeSwitchProps & { target: ViewerMode }) => {
  const { lang } = useMyAppContext();
  const rememberButton = (button: HTMLButtonElement | null) => {
    buttons[target] = button;
  };
  const switchMode = () =>
    onSwitch(target, searchPath ?? selectedPaths[activeMode]);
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

type EmbeddedModeProps = {
  state: DocumentState;
  mode: ViewerMode;
  activeMode: ViewerMode;
  reveal?: ViewerPathReveal;
  search: EmbeddedViewer["search"];
  filterPaths?: EmbeddedViewer["search"]["matchedPaths"];
  selectedPaths: SelectedPaths;
  onSwitch: SwitchMode;
  onOpenDefinition: EmbeddedViewer["onOpenDefinition"];
  onFocusRelationships: EmbeddedViewer["onFocusRelationships"];
  isCurrentReveal: EmbeddedViewer["isCurrentReveal"];
  onRevealHandled: EmbeddedViewer["onRevealHandled"];
  regions: UnifiedViewerRegions;
};

const otherMode = { table: "flow", flow: "table" } as const;

const EmbeddedMode = ({
  state,
  mode,
  activeMode,
  reveal,
  search,
  filterPaths,
  selectedPaths,
  onSwitch,
  onOpenDefinition,
  onFocusRelationships,
  isCurrentReveal,
  onRevealHandled,
  regions,
}: EmbeddedModeProps) => {
  const active = mode === activeMode;
  const embedding: EmbeddedViewer = {
    ...state,
    active,
    regions: regions[mode],
    reveal: active ? reveal : undefined,
    search,
    onSelectionChange: rememberSelection(selectedPaths, mode),
    onOpenDefinition,
    onOpenCounterpart: onSwitch.bind(undefined, otherMode[mode]),
    onFocusRelationships,
    isCurrentReveal,
    onRevealHandled,
  };
  return (
    <ModeContent mode={mode} active={active}>
      {mode === "table" ? (
        <TableContents embedding={embedding} filterPaths={filterPaths} />
      ) : (
        <FlowContents embedding={embedding} />
      )}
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
  unavailableMessage: Parameters<Announce>[0];
  dismissDefinition: VoidFunction;
  setMode: (mode: ViewerMode) => void;
  revealPath: (path?: string) => void;
};

const switchViewerMode = (
  {
    active,
    available,
    announce,
    unavailableMessage,
    dismissDefinition,
    setMode,
    revealPath,
  }: ModeSwitchContext,
  nextMode: ViewerMode,
  path?: string,
): void => {
  if (nextMode === active) return;
  if (!available[nextMode]) {
    announce(unavailableMessage);
    return;
  }
  dismissDefinition();
  revealPath(path);
  setMode(nextMode);
};

const useUnifiedModes = (dismissDefinition: VoidFunction) => {
  const [mode, enter] = useReducer(enterMode, initialMode);
  const viewEpoch = useRef(0);
  const setMode = (next: ViewerMode) => {
    viewEpoch.current += 1;
    enter(next);
  };
  const acceptedRevision = useRef(0);
  const [reveal, setReveal] = useState<ViewerPathReveal>();
  const latestReveal = useRef<ViewerPathReveal | undefined>(undefined);
  const queueReveal = useCallback((request?: ViewerPathReveal) => {
    latestReveal.current = request;
    setReveal(request);
  }, []);
  const clearDocumentInteractions = useCallback(() => {
    acceptedRevision.current += 1;
    queueReveal();
    dismissDefinition();
  }, [dismissDefinition, queueReveal]);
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
    queueReveal,
    latestReveal,
    viewEpoch,
    acceptedRevision,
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

type UnifiedNavigation = {
  search: ViewerSearch;
  switchToMode: Record<ViewerPathReveal["source"], SwitchMode>;
  onFocusRelationships: EmbeddedViewer["onFocusRelationships"];
  isCurrentReveal: EmbeddedViewer["isCurrentReveal"];
  onRevealHandled: ViewerRevealCompletion;
};

type UnifiedNavigationInput = {
  announce: Announce;
  announcement: React.RefObject<ViewerAnnouncementHostHandle | null>;
  dismissDefinition: VoidFunction;
  language: string;
  modes: ReturnType<typeof useUnifiedModes>;
};

const requestViewerPathReveal = (
  {
    queue,
    ...request
  }: Omit<ViewerPathReveal, "absolutePath"> & {
    queue: QueueReveal;
  },
  absolutePath?: string,
  options?: Pick<ViewerPathReveal, "preserveFocus">,
): void =>
  queue(absolutePath ? { ...request, absolutePath, ...options } : undefined);

const useUnifiedSearch = ({
  announcement,
  language,
  modes,
}: Pick<
  UnifiedNavigationInput,
  "announcement" | "language" | "modes"
>): ViewerSearch => {
  const {
    state,
    mode,
    queueReveal,
    latestReveal,
    viewEpoch,
    acceptedRevision,
  } = modes;
  const request = requestViewerPathReveal.bind(undefined, {
    queue: queueReveal,
    revision: state.revision,
    source: "search",
  });
  return useViewerSearch({
    rootUnits: state.document?.rootUnits,
    revision: state.revision,
    mode: mode.active,
    language,
    announcement,
    viewEpoch,
    isAcceptedRevision: (revision) => revision === acceptedRevision.current,
    onReveal: (path, options) => {
      if (path || latestReveal.current?.source === "search")
        request(path, options);
    },
  });
};

const reportUnifiedReveal = (
  {
    search,
    announce,
  }: Pick<UnifiedNavigation, "search"> & { announce: Announce },
  request: ViewerPathReveal,
  available: boolean,
): void => {
  if (request.source === "search") {
    search.reportReveal(request, available);
  } else if (!available) {
    announce(
      revealUnavailableMessage(request.intent, "unified.targetUnavailable"),
    );
  }
};

const revealUnavailableMessage = (
  intent: ViewerPathReveal["intent"],
  fallback: Parameters<Announce>[0],
): Parameters<Announce>[0] =>
  intent === "relationshipFocus"
    ? "unified.relationshipFocusUnavailable"
    : fallback;

const createModeSwitch = (
  { modes, announce, dismissDefinition }: UnifiedNavigationInput,
  request: Pick<ViewerPathReveal, "source" | "intent">,
): SwitchMode => {
  const { mode, state, tableAvailable, flowAvailable, setMode, queueReveal } =
    modes;
  return switchViewerMode.bind(undefined, {
    active: mode.active,
    available: { table: tableAvailable, flow: flowAvailable },
    setMode,
    revealPath: requestViewerPathReveal.bind(undefined, {
      queue: queueReveal,
      revision: state.revision,
      ...request,
    }),
    announce,
    unavailableMessage: revealUnavailableMessage(
      request.intent,
      "unified.modeUnavailable",
    ),
    dismissDefinition,
  });
};

const useUnifiedNavigation = (
  input: UnifiedNavigationInput,
): UnifiedNavigation => {
  const { modes, announce } = input;
  const { latestReveal, queueReveal } = modes;
  const search = useUnifiedSearch(input);
  const isCurrentReveal: EmbeddedViewer["isCurrentReveal"] = (request) =>
    latestReveal.current === request;
  return {
    search,
    switchToMode: {
      search: createModeSwitch(input, { source: "search" }),
      navigation: createModeSwitch(input, { source: "navigation" }),
    },
    onFocusRelationships: createModeSwitch(input, {
      source: "navigation",
      intent: "relationshipFocus",
    }).bind(undefined, "flow"),
    isCurrentReveal,
    onRevealHandled: (request, available) => {
      if (!isCurrentReveal(request)) return;
      queueReveal();
      reportUnifiedReveal({ search, announce }, request, available);
    },
  };
};

const UnifiedSearchToolbar = ({
  controls,
  advanced,
}: {
  controls: ViewerSearch["controls"];
  advanced: ReturnType<typeof useAdvancedSearchEditor>;
}) => {
  const { lang } = useMyAppContext();
  return (
    <>
      {!advanced.open && <HeaderSearchControl {...controls} />}
      <Button
        size="small"
        aria-expanded={advanced.open}
        onClick={advanced.toggle}
      >
        {unitInformationMessage(
          (["advancedSearch.title", "advancedSearch.backToBasic"] as const)[
            Number(advanced.open)
          ],
          lang,
        )}
      </Button>
    </>
  );
};

const saveAdvancedSearchCsv = (
  capture: ViewerSearch["advanced"]["captureResults"],
  language: string,
): string | undefined => {
  const result = exportAdvancedSearchCsv(capture());
  if (result.status !== "complete")
    return unitInformationMessage(
      `advancedSearch.csv.${result.status}`,
      language,
    );
  window.vscode.postMessage(
    createUnifiedViewerSaveRequest("csv", result.content),
  );
  return undefined;
};

const UnifiedViewer = () => {
  const { isDarkMode, lang } = useMyAppContext();
  const theme = useViewerToolbarTheme(isDarkMode);
  const definition = useUnifiedDefinitionDialog();
  const modeState = useUnifiedModes(definition.dismiss);
  const { mode, state, reveal } = modeState;
  const definitions = useMemo(
    () => toUnitDefinitionByPath(state.document),
    [state.document],
  );
  const { announcement, announce } = useUnifiedAnnouncements();
  const selectedPaths = useRef<SelectedPaths>({}).current;
  const buttons = useRef<SwitchButtons>({}).current;
  useFocusActiveMode(mode.active, buttons);
  const navigation = useUnifiedNavigation({
    announce,
    announcement,
    dismissDefinition: definition.dismiss,
    language: lang,
    modes: modeState,
  });
  const { search, switchToMode, ...revealActions } = navigation;
  const advanced = useAdvancedSearchEditor(search, {
    revision: state.revision,
    rootUnits: state.document?.rootUnits,
    acceptedRevision: modeState.acceptedRevision,
  });
  const profiles = useAdvancedSearchProfiles(
    advanced.open,
    search.advanced.lastCompleted,
  );
  const currentMatch = search.projection.currentPath;

  const modeProps = {
    state,
    activeMode: mode.active,
    reveal,
    search: search.projection,
    filterPaths: advanced.filterPaths,
    selectedPaths,
    onSwitch: switchToMode.navigation,
    onOpenDefinition: (path: string) => definition.open(definitions.get(path)),
    ...revealActions,
  };

  return (
    <ThemeProvider theme={theme}>
      <ViewerAnnouncementHost ref={announcement} />
      <UnifiedViewerLayout
        activeMode={mode.active}
        searchControl={
          <UnifiedSearchToolbar
            controls={search.controls}
            advanced={advanced}
          />
        }
        advancedSearch={
          <AdvancedSearchControls
            advanced={advanced}
            controls={search.controls}
            profiles={profiles}
            saveCsv={() =>
              saveAdvancedSearchCsv(search.advanced.captureResults, lang)
            }
            listActive={mode.active === "table"}
          />
        }
        modeSwitches={
          <ModeSwitches
            activeMode={mode.active}
            buttons={buttons}
            onSwitch={
              currentMatch ? switchToMode.search : switchToMode.navigation
            }
            selectedPaths={selectedPaths}
            searchPath={currentMatch}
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
