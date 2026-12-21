import React, { useId, useLayoutEffect, useRef, useState } from "react";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import {
  advancedSearchConditionLimit,
  advancedSearchFields,
  advancedSearchOperators,
  advancedSearchOrigins,
  interpretedParameterKeys,
  type AdvancedSearchCondition,
  type AdvancedSearchQuery,
} from "../../../../application/viewer-search/advancedSearchQuery";
import { searchActionSx } from "./HeaderSearchField";
import { useMyAppContext } from "../MyContexts";
import { unitInformationMessage } from "../unitInformationLocalization";
import type { FlowGraphUnitDto } from "../../../../application/flow-graph/flowGraphDocument";
import { startAdvancedSearchSuggestions } from "./runAdvancedViewerSearch";
import type { ViewerSearch } from "./useViewerSearch";

type Translate = (key: Parameters<typeof unitInformationMessage>[0]) => string;

type DraftRow = AdvancedSearchCondition & { id: number };

const newCondition = (id: number): DraftRow => ({
  id,
  field: "name",
  operator: "contains",
  parameterKey: "",
  operand: "",
  negated: false,
});

const selectProps = { select: { native: true } } as const;

type ConditionEditorProps = {
  row: DraftRow;
  label: string;
  translate: Translate;
  suggestionsId: string;
  change: (changes: Partial<AdvancedSearchCondition>) => void;
  remove?: VoidFunction;
};

const retainedChoice = <T extends string>(
  choices: readonly T[],
  value: T,
): T => (choices.includes(value) ? value : (choices[0] ?? value));

const fieldChange = (
  row: DraftRow,
  field: AdvancedSearchCondition["field"],
): Partial<AdvancedSearchCondition> => ({
  field,
  parameterKey: retainedChoice(
    interpretedParameterKeys(field),
    row.parameterKey,
  ),
  operator: retainedChoice(advancedSearchOperators(field), row.operator),
  operand: field === "parameterOrigin" ? advancedSearchOrigins[0] : row.operand,
});

type ConditionInputProps = Pick<
  ConditionEditorProps,
  "translate" | "change"
> & {
  condition: AdvancedSearchCondition;
};

const InterpretedParameter = ({
  condition,
  translate,
  change,
}: ConditionInputProps) => {
  const keys = interpretedParameterKeys(condition.field);
  if (!keys.length) return null;
  return (
    <TextField
      select
      size="small"
      label={translate("advancedSearch.parameterKey")}
      value={condition.parameterKey}
      slotProps={selectProps}
      onChange={(event) => change({ parameterKey: event.target.value })}
    >
      {keys.map((key) => (
        <option key={key} value={key}>
          {key}
        </option>
      ))}
    </TextField>
  );
};

const ConditionOperand = ({
  condition,
  translate,
  change,
}: ConditionInputProps) => {
  if (condition.field === "parameterPresence") return null;
  if (condition.field === "parameterOrigin")
    return (
      <TextField
        select
        size="small"
        label={translate("advancedSearch.originValue")}
        value={condition.operand}
        slotProps={selectProps}
        onChange={(event) => change({ operand: event.target.value })}
      >
        {advancedSearchOrigins.map((origin) => (
          <option key={origin} value={origin}>
            {translate(`advancedSearch.${origin}`)}
          </option>
        ))}
      </TextField>
    );
  return (
    <TextField
      size="small"
      label={translate("advancedSearch.operand")}
      value={condition.operand}
      onChange={(event) => change({ operand: event.target.value })}
      sx={{ flex: "1 1 8rem", minWidth: "min(100%, 8rem)" }}
    />
  );
};

const ConditionEditor = ({
  row,
  label,
  translate,
  suggestionsId,
  change,
  remove,
}: ConditionEditorProps) => (
  <Box
    component="fieldset"
    sx={{
      display: "flex",
      flexWrap: "wrap",
      alignItems: "flex-start",
      gap: 0.75,
      m: 0,
      minWidth: 0,
      border: 1,
      borderColor: "divider",
      borderRadius: 1,
    }}
  >
    <Typography component="legend" variant="caption">
      {label}
    </Typography>
    <TextField
      select
      size="small"
      label={translate("advancedSearch.field")}
      value={row.field}
      onChange={(event) =>
        change({
          ...fieldChange(
            row,
            event.target.value as AdvancedSearchCondition["field"],
          ),
        })
      }
      slotProps={selectProps}
    >
      {advancedSearchFields.map((field) => (
        <option key={field} value={field}>
          {translate(`advancedSearch.${field}`)}
        </option>
      ))}
    </TextField>
    {row.field === "parameterText" && (
      <TextField
        size="small"
        label={translate("advancedSearch.parameterKey")}
        helperText={translate("advancedSearch.parameterTextHelp")}
        sx={{ maxWidth: "100%" }}
        value={row.parameterKey}
        onChange={(event) => change({ parameterKey: event.target.value })}
        slotProps={{ htmlInput: { list: suggestionsId, autoComplete: "off" } }}
      />
    )}
    <InterpretedParameter
      condition={row}
      translate={translate}
      change={change}
    />
    <TextField
      select
      size="small"
      label={translate("advancedSearch.operator")}
      value={row.operator}
      onChange={(event) =>
        change({
          operator: event.target.value as AdvancedSearchCondition["operator"],
        })
      }
      slotProps={selectProps}
    >
      {advancedSearchOperators(row.field).map((operator) => (
        <option key={operator} value={operator}>
          {translate(`advancedSearch.${operator}`)}
        </option>
      ))}
    </TextField>
    <ConditionOperand condition={row} translate={translate} change={change} />
    <FormControlLabel
      control={
        <Checkbox
          size="small"
          checked={row.negated}
          onChange={(_, checked) => change({ negated: checked })}
        />
      }
      label={translate("advancedSearch.negate")}
    />
    {remove && (
      <Button size="small" onClick={remove} sx={searchActionSx}>
        {translate("advancedSearch.remove")}
      </Button>
    )}
  </Box>
);

const noSuggestions: readonly string[] = [];

type SuggestionDocument = {
  revision: number;
  rootUnits?: readonly FlowGraphUnitDto[];
  acceptedRevision: React.RefObject<number>;
};

type Suggestions = {
  revision: number;
  keys: readonly string[];
};

const discoverSuggestions = (
  { revision, rootUnits, acceptedRevision }: Required<SuggestionDocument>,
  publish: (suggestions: Suggestions) => void,
): VoidFunction => {
  const job = startAdvancedSearchSuggestions(rootUnits);
  let current = true;
  const isCurrent = () => current && revision === acceptedRevision.current;
  void job.result.then((result) => {
    if (isCurrent() && result.status === "complete")
      publish({ revision, keys: result.keys });
  });
  return () => {
    current = false;
    job.cancel();
  };
};

const useSuggestions = ({
  revision,
  rootUnits,
  acceptedRevision,
}: SuggestionDocument): readonly string[] => {
  const [suggestions, setSuggestions] = useState<Suggestions>();
  useLayoutEffect(
    () =>
      rootUnits &&
      discoverSuggestions(
        { revision, rootUnits, acceptedRevision },
        setSuggestions,
      ),
    [acceptedRevision, revision, rootUnits],
  );
  return suggestions?.revision === revision ? suggestions.keys : noSuggestions;
};

const listMatchFilter = (
  { advanced, projection }: ViewerSearch,
  enabled: boolean,
): ViewerSearch["projection"]["matchedPaths"] | undefined =>
  enabled && advanced.complete ? projection.matchedPaths : undefined;

export const useAdvancedSearchEditor = (
  search: ViewerSearch,
  input: SuggestionDocument,
) => {
  const [open, setOpen] = useState(false);
  const [filter, changeFilter] = useState(false);
  const suggestions = useSuggestions({
    ...input,
    rootUnits: open ? input.rootUnits : undefined,
  });
  const {
    clear: clearSearch,
    complete: canFilter,
    submit,
    navigate,
  } = search.advanced;
  const clear = (): void => {
    clearSearch();
    changeFilter(false);
  };
  return {
    open,
    toggle: () => {
      clear();
      setOpen(!open);
    },
    clear,
    submit,
    navigate,
    suggestions,
    filterPaths: listMatchFilter(search, filter),
    canFilter,
    changeFilter,
  };
};

type AdvancedSearchControlsProps = Pick<ViewerSearch, "controls"> & {
  advanced: ReturnType<typeof useAdvancedSearchEditor>;
  listActive: boolean;
};

type SearchActionsProps = AdvancedSearchControlsProps & {
  translate: Translate;
  clear: VoidFunction;
};

const searchStatus = (
  controls: ViewerSearch["controls"],
  translate: Translate,
): string | undefined => {
  if (controls.unavailable)
    return translate(`a11y.search.${controls.unavailable}`);
  if (controls.resultPosition?.total === 0)
    return translate("a11y.search.noResults");
  return undefined;
};

const SearchActions = ({
  advanced,
  controls,
  listActive,
  translate,
  clear,
}: SearchActionsProps) => {
  const position = controls.resultPosition;
  const hasResults = Boolean(position?.total);
  return (
    <Box
      sx={{ display: "flex", gap: 0.5, flexWrap: "wrap", alignItems: "center" }}
    >
      <Button
        size="small"
        type="submit"
        variant="contained"
        sx={searchActionSx}
      >
        {translate("advancedSearch.submit")}
      </Button>
      <Button size="small" onClick={clear} sx={searchActionSx}>
        {translate("advancedSearch.clear")}
      </Button>
      <Button
        size="small"
        sx={searchActionSx}
        disabled={!hasResults}
        onClick={() => advanced.navigate("previous")}
        aria-label={translate("a11y.search.previous")}
      >
        {translate("advancedSearch.previous")}
      </Button>
      <Button
        size="small"
        sx={searchActionSx}
        disabled={!hasResults}
        onClick={() => advanced.navigate("next")}
        aria-label={translate("a11y.search.next")}
      >
        {translate("advancedSearch.next")}
      </Button>
      {position && (
        <Typography
          variant="caption"
          aria-label={`${position.current} / ${position.total}`}
        >
          {position.current}/{position.total}
        </Typography>
      )}
      {listActive && (
        <FormControlLabel
          control={
            <Checkbox
              size="small"
              sx={searchActionSx}
              disabled={!advanced.canFilter}
              checked={Boolean(advanced.filterPaths)}
              onChange={(_, checked) => advanced.changeFilter(checked)}
            />
          }
          label={translate("advancedSearch.onlyMatches")}
        />
      )}
      <Typography variant="caption">
        {searchStatus(controls, translate)}
      </Typography>
    </Box>
  );
};

type ConditionRowsProps = {
  rows: DraftRow[];
  translate: Translate;
  suggestionsId: string;
  change: (row: DraftRow, changes: Partial<AdvancedSearchCondition>) => void;
  remove: (row: DraftRow) => void;
};

const removeRowAction = (
  count: number,
  remove: ConditionRowsProps["remove"],
  row: DraftRow,
): VoidFunction | undefined =>
  count > 1 ? remove.bind(undefined, row) : undefined;

const ConditionRows = ({
  rows,
  translate,
  suggestionsId,
  change,
  remove,
}: ConditionRowsProps) =>
  rows.map((row, index) => (
    <ConditionEditor
      key={row.id}
      row={row}
      label={`${translate("advancedSearch.condition")} ${index + 1}`}
      translate={translate}
      suggestionsId={suggestionsId}
      change={change.bind(undefined, row)}
      remove={removeRowAction(rows.length, remove, row)}
    />
  ));

const changeCondition = (
  rows: DraftRow[],
  row: DraftRow,
  changes: Partial<AdvancedSearchCondition>,
): DraftRow[] =>
  rows.map((item) => (item === row ? { ...row, ...changes } : item));

const useRestoreAddConditionFocus = (rows: readonly DraftRow[]) => {
  const add = useRef<HTMLButtonElement>(null);
  const focusAdd = useRef(false);
  useLayoutEffect(() => {
    if (focusAdd.current) add.current?.focus({ preventScroll: true });
    focusAdd.current = false;
  }, [rows]);
  return { add, focusAdd };
};

export const AdvancedSearchControls = (props: AdvancedSearchControlsProps) => {
  const { advanced } = props;
  const { lang } = useMyAppContext();
  const translate: Translate = (key) => unitInformationMessage(key, lang);
  const [rows, setRows] = useState(() => [newCondition(0)]);
  const [combine, setCombine] = useState<AdvancedSearchQuery["combine"]>("all");
  const nextId = useRef(1);
  const { add, focusAdd } = useRestoreAddConditionFocus(rows);
  const suggestionsId = useId();
  const changeRows = (next: DraftRow[]): void => {
    setRows(next);
    advanced.clear();
  };
  const clear = (): void => {
    setCombine("all");
    setRows([newCondition(0)]);
    advanced.clear();
  };
  if (!advanced.open) return null;
  return (
    <Box
      component="form"
      aria-label={translate("advancedSearch.title")}
      onSubmit={(event) => {
        event.preventDefault();
        advanced.submit({ conditions: rows, combine });
      }}
      sx={{
        display: "grid",
        flex: "1 0 100%",
        boxSizing: "border-box",
        gap: 0.75,
        p: 0.75,
        maxHeight: "min(45vh, 22rem)",
        overflow: "auto",
        minWidth: 0,
      }}
    >
      <datalist id={suggestionsId}>
        {advanced.suggestions.map((key) => (
          <option key={key} value={key} />
        ))}
      </datalist>
      <Box sx={{ display: "flex", gap: 0.5, flexWrap: "wrap" }}>
        <TextField
          select
          size="small"
          label={translate("advancedSearch.combine")}
          value={combine}
          slotProps={selectProps}
          onChange={(event) => {
            setCombine(event.target.value as AdvancedSearchQuery["combine"]);
            advanced.clear();
          }}
        >
          <option value="all">{translate("advancedSearch.all")}</option>
          <option value="any">{translate("advancedSearch.any")}</option>
        </TextField>
        <Button
          ref={add}
          size="small"
          sx={searchActionSx}
          disabled={rows.length === advancedSearchConditionLimit}
          onClick={() => changeRows([...rows, newCondition(nextId.current++)])}
        >
          {translate("advancedSearch.add")}
        </Button>
      </Box>
      <ConditionRows
        rows={rows}
        translate={translate}
        suggestionsId={suggestionsId}
        change={(row, changes) =>
          changeRows(changeCondition(rows, row, changes))
        }
        remove={(row) => {
          focusAdd.current = true;
          changeRows(rows.filter((item) => item !== row));
        }}
      />
      <SearchActions {...props} translate={translate} clear={clear} />
    </Box>
  );
};
