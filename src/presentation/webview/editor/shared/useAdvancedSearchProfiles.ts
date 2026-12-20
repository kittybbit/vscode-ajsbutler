import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
  type Dispatch,
  type SetStateAction,
} from "react";
import {
  advancedSearchHistoryLimit,
  advancedSearchQueryKey,
  type AdvancedSearchProfileError,
  type AdvancedSearchProfileOperation,
  type AdvancedSearchProfileRecord,
} from "../../../../application/viewer-search/advancedSearchProfiles";
import type { AdvancedSearchQuery } from "../../../../application/viewer-search/advancedSearchQuery";
import {
  ADVANCED_SEARCH_PROFILE_RESULT,
  type ViewerAdvancedSearchProfileResultMessage,
} from "../../viewerHostMessages";
import { createViewerAdvancedSearchProfileRequest } from "../../viewerRequestMessages";

export const appendAdvancedSearchHistory = (
  previous: readonly AdvancedSearchQuery[],
  query: AdvancedSearchQuery,
): readonly AdvancedSearchQuery[] => {
  const key = advancedSearchQueryKey(query);
  return [
    query,
    ...previous.filter((item) => advancedSearchQueryKey(item) !== key),
  ].slice(0, advancedSearchHistoryLimit);
};

const useSearchHistory = (lastCompleted?: { query: AdvancedSearchQuery }) => {
  const [history, setHistory] = useState<readonly AdvancedSearchQuery[]>([]);
  const recorded = useRef<typeof lastCompleted>(undefined);
  useLayoutEffect(() => {
    if (!lastCompleted || recorded.current === lastCompleted) return;
    recorded.current = lastCompleted;
    setHistory((previous) =>
      appendAdvancedSearchHistory(previous, lastCompleted.query),
    );
  }, [lastCompleted]);
  return { history, clearHistory: () => setHistory([]) };
};

const initialRequestId = (): number => {
  const random = window.crypto.getRandomValues(new Uint32Array(2));
  return random[0] * 1024 + (random[1] & 1023);
};

type ProfileResponse = ViewerAdvancedSearchProfileResultMessage["data"];

type ProfileRequestState = {
  record?: AdvancedSearchProfileRecord;
  error?: AdvancedSearchProfileError;
  busy: boolean;
};
type ProfileRequestStorage = {
  nextId: RefObject<number>;
  pending: RefObject<number | undefined>;
  update: Dispatch<SetStateAction<ProfileRequestState>>;
};

const failRequest = ({ pending, update }: ProfileRequestStorage): void => {
  pending.current = undefined;
  update((state) => ({ ...state, busy: false, error: "unavailable" }));
};

const sendProfileRequest = (
  storage: ProfileRequestStorage,
  operation: AdvancedSearchProfileOperation,
): void => {
  const { nextId, pending, update } = storage;
  if (pending.current !== undefined) return;
  const requestId = ++nextId.current;
  pending.current = requestId;
  update((state) => ({ ...state, busy: true, error: undefined }));
  try {
    window.vscode.postMessage(
      createViewerAdvancedSearchProfileRequest(requestId, operation),
    );
  } catch {
    failRequest(storage);
  }
};

const responseState = (
  state: ProfileRequestState,
  { result }: ProfileResponse,
): ProfileRequestState =>
  result.status === "success"
    ? { record: result.record, busy: false }
    : { ...state, busy: false, error: result.code };

const useProfileReceiver = ({
  pending,
  update,
}: ProfileRequestStorage): void => {
  useLayoutEffect(() => {
    const receive = (_type: string, data: unknown) => {
      const response = data as ProfileResponse;
      if (pending.current !== response.requestId) return;
      pending.current = undefined;
      update((state) => responseState(state, response));
    };
    window.EventBridge.addCallback(ADVANCED_SEARCH_PROFILE_RESULT, receive);
    return () =>
      window.EventBridge.removeCallback(
        ADVANCED_SEARCH_PROFILE_RESULT,
        receive,
      );
  }, [pending, update]);
};

const useRefreshProfiles = (
  open: boolean,
  request: (operation: AdvancedSearchProfileOperation) => void,
  { pending, update }: ProfileRequestStorage,
): void => {
  useLayoutEffect(() => {
    if (open) request({ kind: "list" });
    return () => {
      pending.current = undefined;
      update((state) => ({ ...state, busy: false }));
    };
  }, [open, request, pending, update]);
};

const useProfileRequests = (open: boolean) => {
  const [state, update] = useState<ProfileRequestState>({ busy: false });
  const [firstId] = useState(initialRequestId);
  const nextId = useRef(firstId);
  const pending = useRef<number | undefined>(undefined);
  const storage = { nextId, pending, update };
  const request = useCallback(
    (operation: AdvancedSearchProfileOperation) =>
      sendProfileRequest({ nextId, pending, update }, operation),
    [nextId, pending, update],
  );
  useProfileReceiver(storage);
  useRefreshProfiles(open, request, storage);
  return { ...state, request };
};

export const useAdvancedSearchProfiles = (
  open: boolean,
  lastCompleted?: { query: AdvancedSearchQuery },
) => ({
  ...useProfileRequests(open),
  ...useSearchHistory(lastCompleted),
});
