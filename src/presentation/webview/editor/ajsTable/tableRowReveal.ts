import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import type { Dispatch, MutableRefObject, SetStateAction } from "react";
import type { UnitTreeFocusRequest } from "../shared/UnitTreeSelector";
import { reduceTableRowSelection } from "./navigation";
import type {
  TableGridFocus,
  TableGridFocusRequest,
} from "./tableNavigationModel";
import type { Row } from "@tanstack/table-core";
import type { TableRowView } from "./tableViewerData";
import { parseNavigationRequest } from "../../../../application/navigation/resolveNavigationTarget";

export type TableRowRevealState = {
  handleJump: (id: string) => void;
  revealPath: (absolutePath: string) => void;
  revealUnit: (data: unknown) => boolean;
};

type TableRowRevealContext = {
  rows: ReadonlyArray<Row<TableRowView>>;
  selectRow: (absolutePath: string) => void;
  requestFocus?: (absolutePath: string) => void;
};

const buildRowByIdentity = (
  rows: ReadonlyArray<Row<TableRowView>>,
): Map<string, Row<TableRowView>> => {
  const map = new Map<string, Row<TableRowView>>();
  rows.forEach((row) => {
    map.set(row.original.id, row);
    map.set(row.original.absolutePath, row);
  });
  return map;
};

const buildRowIndexByIdentity = (
  rows: ReadonlyArray<Row<TableRowView>>,
): Map<string, number> => {
  const map = new Map<string, number>();
  rows.forEach((row, index) => {
    map.set(row.original.id, index);
    map.set(row.original.absolutePath, index);
  });
  return map;
};

export const findRowIndexByIdentity = (
  rows: ReadonlyArray<Row<TableRowView>>,
  identity: string | undefined,
): number | undefined => {
  return identity ? buildRowIndexByIdentity(rows).get(identity) : undefined;
};

const selectResolvedRow = (
  identity: string,
  { rows, selectRow, requestFocus }: TableRowRevealContext,
): boolean => {
  const row = buildRowByIdentity(rows).get(identity);
  if (row) {
    selectRow(row.original.absolutePath);
    requestFocus?.(row.original.absolutePath);
    return true;
  }
  return false;
};

export const revealTableRow = (
  data: unknown,
  context: TableRowRevealContext,
): boolean => {
  const result = parseNavigationRequest(data);
  return result.status === "available"
    ? selectResolvedRow(result.request.absolutePath, context)
    : false;
};

export const useTableRowRevealState = (
  selectRow: (absolutePath: string) => void,
  rowsRef: MutableRefObject<ReadonlyArray<Row<TableRowView>>>,
  requestFocus?: (absolutePath: string) => void,
): TableRowRevealState => {
  const handleJump = useCallback(
    (id: string) => {
      selectResolvedRow(id, {
        rows: rowsRef.current,
        selectRow,
        requestFocus,
      });
    },
    [requestFocus, rowsRef, selectRow],
  );
  const revealPath = useCallback(
    (absolutePath: string) => {
      selectResolvedRow(absolutePath, {
        rows: rowsRef.current,
        selectRow,
        requestFocus,
      });
    },
    [requestFocus, rowsRef, selectRow],
  );

  const revealUnit = useCallback(
    (data: unknown): boolean =>
      revealTableRow(data, {
        rows: rowsRef.current,
        selectRow,
        requestFocus,
      }),
    [requestFocus, rowsRef, selectRow],
  );

  return { handleJump, revealPath, revealUnit };
};

type TableRowSelectionDispatch = Dispatch<
  Parameters<typeof reduceTableRowSelection>[1]
>;

const commitTableRowSelection = ({
  absolutePath,
  committedAbsolutePathRef,
  dispatchRowSelection,
  setDetailPaneClosed,
}: {
  absolutePath: string;
  committedAbsolutePathRef: MutableRefObject<string | undefined>;
  dispatchRowSelection: TableRowSelectionDispatch;
  setDetailPaneClosed: Dispatch<SetStateAction<boolean>>;
}): boolean => {
  if (committedAbsolutePathRef.current === absolutePath) return false;
  committedAbsolutePathRef.current = absolutePath;
  setDetailPaneClosed(false);
  dispatchRowSelection({ type: "select", absolutePath });
  return true;
};

const focusedTablePath = (
  focusedGridFocusRef: MutableRefObject<TableGridFocus | undefined>,
): string | undefined =>
  focusedGridFocusRef.current?.kind === "cell"
    ? focusedGridFocusRef.current.absolutePath
    : undefined;

const commitTableFocusedRow = ({
  absolutePath,
  committedAbsolutePathRef,
  commitRowSelection,
  focusedGridFocusRef,
}: {
  absolutePath: string | undefined;
  committedAbsolutePathRef: MutableRefObject<string | undefined>;
  commitRowSelection: (absolutePath: string) => boolean;
  focusedGridFocusRef: MutableRefObject<TableGridFocus | undefined>;
}): string | undefined => {
  const targetPath =
    absolutePath ??
    focusedTablePath(focusedGridFocusRef) ??
    committedAbsolutePathRef.current;
  if (!targetPath) return undefined;
  commitRowSelection(targetPath);
  return targetPath;
};

const resolveTableDetailFocusRevision = (
  currentRevision: number,
  requestedRevision: number,
): number => (currentRevision === requestedRevision ? 0 : currentRevision);

const retainedSelection = (
  path: string | undefined,
  rowsByPath?: ReadonlyMap<string, TableRowView>,
): string | undefined => {
  if (path && rowsByPath && !rowsByPath.has(path)) return undefined;
  return path;
};

export const useTableSelectionActions = ({
  documentRevision,
  rowsByPath,
}: {
  documentRevision: number;
  rowsByPath?: ReadonlyMap<string, TableRowView>;
}) => {
  const [detailPaneClosed, setDetailPaneClosed] = useState(false);
  const [detailFocusRequestRevision, setDetailFocusRequestRevision] =
    useState(0);
  const [restoreGridFocusRequest, setRestoreGridFocusRequest] =
    useState<TableGridFocusRequest>({ revision: 0 });
  const [focusTreeRequest, setFocusTreeRequest] =
    useState<UnitTreeFocusRequest>({ revision: 0 });
  const [storedSelection, dispatchRowSelection] = useReducer(
    reduceTableRowSelection,
    undefined,
  );
  const committedAbsolutePathRef = useRef<string | undefined>(undefined);
  const focusedGridFocusRef = useRef<TableGridFocus | undefined>(undefined);
  const observedDocumentRevisionRef = useRef(0);
  const selectedAbsolutePath = retainedSelection(storedSelection, rowsByPath);
  useEffect(() => {
    if (storedSelection !== selectedAbsolutePath)
      dispatchRowSelection({ type: "documentChanged" });
  }, [selectedAbsolutePath, storedSelection]);
  syncTableDocumentSelection({
    committedAbsolutePathRef,
    documentRevision,
    focusedGridFocusRef,
    observedDocumentRevisionRef,
    selectedAbsolutePath,
  });
  const commitRowSelection = useCallback(
    (absolutePath: string) =>
      commitTableRowSelection({
        absolutePath,
        committedAbsolutePathRef,
        dispatchRowSelection,
        setDetailPaneClosed,
      }),
    [],
  );
  const selectRow = useCallback(
    (absolutePath: string) => commitRowSelection(absolutePath),
    [commitRowSelection],
  );
  const commitFocusedRow = useCallback(
    (absolutePath?: string): string | undefined => {
      return commitTableFocusedRow({
        absolutePath,
        committedAbsolutePathRef,
        commitRowSelection,
        focusedGridFocusRef,
      });
    },
    [commitRowSelection],
  );
  const requestGridFocus = useCallback((absolutePath?: string) => {
    setRestoreGridFocusRequest((request) => ({
      revision: request.revision + 1,
      absolutePath,
    }));
  }, []);
  const closeDetailPane = useCallback(() => {
    const targetPath = commitFocusedRow();
    setDetailPaneClosed(true);
    requestGridFocus(targetPath);
  }, [commitFocusedRow, requestGridFocus]);
  const openDetailPane = useCallback(() => {
    setDetailFocusRequestRevision((revision) => revision + 1);
  }, []);
  const handleDetailFocusRequest = useCallback((revision: number) => {
    setDetailFocusRequestRevision((current) =>
      resolveTableDetailFocusRevision(current, revision),
    );
  }, []);
  const returnToGrid = useCallback(() => {
    const targetPath = commitFocusedRow();
    requestGridFocus(targetPath);
  }, [commitFocusedRow, requestGridFocus]);
  return {
    closeDetailPane,
    commitFocusedRow,
    committedAbsolutePathRef,
    detailFocusRequestRevision,
    detailPaneClosed,
    dispatchRowSelection,
    focusTreeRequest,
    focusedGridFocusRef,
    handleDetailFocusRequest,
    openDetailPane,
    requestGridFocus,
    restoreGridFocusRequest,
    returnToGrid,
    selectRow,
    selectedAbsolutePath,
    setFocusTreeRequest,
  };
};

const syncTableDocumentSelection = ({
  committedAbsolutePathRef,
  documentRevision,
  focusedGridFocusRef,
  observedDocumentRevisionRef,
  selectedAbsolutePath,
}: {
  committedAbsolutePathRef: MutableRefObject<string | undefined>;
  documentRevision: number;
  focusedGridFocusRef: MutableRefObject<TableGridFocus | undefined>;
  observedDocumentRevisionRef: MutableRefObject<number>;
  selectedAbsolutePath: string | undefined;
}): void => {
  if (observedDocumentRevisionRef.current !== documentRevision) {
    observedDocumentRevisionRef.current = documentRevision;
    committedAbsolutePathRef.current = undefined;
    focusedGridFocusRef.current = undefined;
  } else {
    committedAbsolutePathRef.current = selectedAbsolutePath;
  }
};
