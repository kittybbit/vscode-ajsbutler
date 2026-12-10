import {
  Dispatch,
  MutableRefObject,
  SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  type ValidatedFlowGraphDocument,
  validateFlowGraphDocument,
} from "../../../../application/flow-graph/flowGraphDocument";
import type { UnitDefinitionDialogDto } from "../../../../application/unit-definition/buildUnitDefinition";
import { toUnitDefinitionByPath } from "../../../../application/unit-definition/unitDefinitionDocument";
import {
  parseNavigationRequest,
  type NavigationRequestDto,
} from "../../../../application/navigation/resolveNavigationTarget";
import {
  CHANGE_DOCUMENT,
  REVEAL_UNIT,
  type ViewerHostMessageType,
} from "../../viewerHostMessages";
import {
  createViewerDisplayAcknowledgementRequest,
  createViewerReadyRequest,
} from "../../viewerRequestMessages";

import { isRootJobnetUnit } from "../shared/unitTreeSelection";

type UseFlowScopeResetParams = {
  documentIdentity?: object;
  currentUnitId?: string;
  resetScope: () => void;
  enabled?: boolean;
};

export const useFlowScopeReset = ({
  documentIdentity,
  currentUnitId,
  resetScope,
  enabled = true,
}: UseFlowScopeResetParams) => {
  useEffect(() => {
    if (enabled) resetScope();
  }, [documentIdentity, currentUnitId, enabled, resetScope]);
};

type UseFlowDocumentSubscriptionParams = {
  enabled?: boolean;
  previousUnitIdRef: MutableRefObject<string | undefined>;
  setFlowDocument: Dispatch<
    SetStateAction<ValidatedFlowGraphDocument | undefined>
  >;
  setCurrentUnitId: Dispatch<SetStateAction<string | undefined>>;
  setUnitDefinitionByPath: Dispatch<
    SetStateAction<ReadonlyMap<string, UnitDefinitionDialogDto>>
  >;
};

export const resolveNextCurrentUnitId = (
  nextDocument: ValidatedFlowGraphDocument | undefined,
  prevUnitId: string | undefined,
): string | undefined => {
  if (!nextDocument) {
    return undefined;
  }
  if (prevUnitId) {
    return nextDocument.index.unitById.get(prevUnitId)?.id;
  }
  let rootJobnetId: string | undefined;
  for (const unit of nextDocument.index.unitById.values()) {
    if (isRootJobnetUnit(unit)) {
      rootJobnetId = unit.id;
      break;
    }
  }
  return rootJobnetId;
};

export const resolveFlowDocumentChange = (
  data: unknown,
  previousUnitId: string | undefined,
) => {
  const validation = data ? validateFlowGraphDocument(data) : undefined;
  const flowDocument =
    validation?.status === "available" ? validation : undefined;
  return {
    flowDocument,
    currentUnitId: resolveNextCurrentUnitId(flowDocument, previousUnitId),
    unitDefinitionByPath: toUnitDefinitionByPath(data),
  };
};

const resolveFlowDisplayResult = (data: unknown): "success" | "failed" =>
  resolveFlowDocumentChange(data, undefined).flowDocument
    ? "success"
    : "failed";

const postFlowDisplayAcknowledgement = (result: "success" | "failed"): void => {
  try {
    window.vscode.postMessage(
      createViewerDisplayAcknowledgementRequest(result),
    );
  } catch {
    // The host resolves an absent acknowledgement at panel disposal.
  }
};

const subscribeFlowMessage = (
  type: ViewerHostMessageType,
  callback: (type: string, data: unknown) => void,
): VoidFunction => {
  window.EventBridge.addCallback(type, callback);
  return () => window.EventBridge.removeCallback(type, callback);
};

const postFirstFlowDisplayResult = (
  displayResult: "success" | "failed" | undefined,
  acknowledgedRef: { current: boolean },
): void => {
  if (displayResult === undefined || acknowledgedRef.current) return;
  acknowledgedRef.current = true;
  postFlowDisplayAcknowledgement(displayResult);
};

/** Acknowledge the first document result only after the React state commits. */
export const useFlowDisplayAcknowledgement = (enabled = true): void => {
  const [displayResult, setDisplayResult] = useState<
    "success" | "failed" | undefined
  >();
  const acknowledgedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return undefined;
    return subscribeFlowMessage(CHANGE_DOCUMENT, (_type, data) =>
      setDisplayResult(resolveFlowDisplayResult(data)),
    );
  }, [enabled]);

  useEffect(() => {
    postFirstFlowDisplayResult(displayResult, acknowledgedRef);
  }, [displayResult]);
};

const postFlowReadyOnce = (readyPosted: { current: boolean }): void => {
  if (readyPosted.current) return;
  readyPosted.current = true;
  window.vscode.postMessage(createViewerReadyRequest());
};

export const useFlowDocumentSubscription = ({
  enabled = true,
  previousUnitIdRef,
  setFlowDocument,
  setCurrentUnitId,
  setUnitDefinitionByPath,
}: UseFlowDocumentSubscriptionParams) => {
  const readyPosted = useRef(false);
  useEffect(() => {
    if (!enabled) return undefined;
    const changeDocumentFn = (_type: string, data: unknown) => {
      const nextState = resolveFlowDocumentChange(
        data,
        previousUnitIdRef.current,
      );
      setFlowDocument(() => nextState.flowDocument);
      setUnitDefinitionByPath(() => nextState.unitDefinitionByPath);
      setCurrentUnitId(() => nextState.currentUnitId);
    };
    const unsubscribe = subscribeFlowMessage(CHANGE_DOCUMENT, changeDocumentFn);
    postFlowReadyOnce(readyPosted);
    return unsubscribe;
  }, [
    enabled,
    previousUnitIdRef,
    setFlowDocument,
    setCurrentUnitId,
    setUnitDefinitionByPath,
  ]);
};

type UseRevealUnitSubscriptionParams = {
  enabled?: boolean;
  handleRevealUnit: (request: NavigationRequestDto) => void;
};

const handleFlowRevealMessage = (
  handleRevealUnit: UseRevealUnitSubscriptionParams["handleRevealUnit"],
  _type: string,
  data: unknown,
): void => {
  const result = parseNavigationRequest(data);
  if (result.status === "available") handleRevealUnit(result.request);
};

export const useRevealUnitSubscription = ({
  enabled = true,
  handleRevealUnit,
}: UseRevealUnitSubscriptionParams) => {
  useEffect(() => {
    if (!enabled) return undefined;
    return subscribeFlowMessage(
      REVEAL_UNIT,
      handleFlowRevealMessage.bind(undefined, handleRevealUnit),
    );
  }, [enabled, handleRevealUnit]);
};

type FlowViewerOverflowElements = {
  body: HTMLElement;
  bodyOverflow: string;
  documentElement: HTMLElement;
  documentElementOverflow: string;
  root: HTMLElement | null;
  rootHeight: string;
  rootOverflow: string;
};

const getFlowViewerOverflowElements = (): FlowViewerOverflowElements => {
  const root = document.getElementById("root");
  return {
    body: document.body,
    bodyOverflow: document.body.style.overflow,
    documentElement: document.documentElement,
    documentElementOverflow: document.documentElement.style.overflow,
    root,
    rootHeight: root?.style.height ?? "",
    rootOverflow: root?.style.overflow ?? "",
  };
};

const applyFlowViewerOverflow = ({
  body,
  documentElement,
  root,
}: FlowViewerOverflowElements) => {
  documentElement.style.overflow = "hidden";
  body.style.overflow = "hidden";
  if (root) {
    root.style.overflow = "hidden";
    root.style.height = "100%";
  }
};

const resetFlowViewerOverflow = ({
  body,
  bodyOverflow,
  documentElement,
  documentElementOverflow,
  root,
  rootHeight,
  rootOverflow,
}: FlowViewerOverflowElements) => {
  documentElement.style.overflow = documentElementOverflow;
  body.style.overflow = bodyOverflow;
  if (root) {
    root.style.overflow = rootOverflow;
    root.style.height = rootHeight;
  }
};

export const useFlowViewerOverflow = (enabled = true) => {
  useEffect(() => {
    if (!enabled) return undefined;
    const elements = getFlowViewerOverflowElements();
    applyFlowViewerOverflow(elements);
    return () => resetFlowViewerOverflow(elements);
  }, [enabled]);
};
