# UC: View Unit List

## Goal

Show a deterministic, navigable list of JP1/AJS units from a local or imported
definition while keeping parsing and domain interpretation outside the table
presentation.

## Trigger

- the user opens or refreshes the JP1/AJS table viewer

## Inputs

- local or imported JP1/AJS definition content
- current localization context for user-visible labels and formatting

## Outputs

- visible unit rows with stable identity, hierarchy, order, and unit metadata
- parse or normalization errors when the definition cannot be listed safely
- metadata needed for definition display, list-to-flow navigation, and CSV
  export

## Rules

- parsing and normalization stay behind the application boundary
- list output uses stable application-facing data and does not expose parser,
  wrapper, webview, or table-framework types
- the same definition and state produce the same visible units and ordering
- desktop and web viewers consume the same application-facing list shape
- filtering, table-framework integration, and purely visual formatting remain
  presentation responsibilities
- applying a built-in display profile replaces hideable-column visibility
  according to its membership. Each profile keeps the unit name, upper unit's
  complete name, and unit type visible in existing table order; manual group
  and leaf controls remain available
- raw parameter evidence remains distinguishable from effective values
- displayed effective parameter values come from
  [Interpret JP1 Parameters](../domain-rules/interpret-jp1-parameters.md)
- for QUEUE and recovery QUEUE jobs (`qj`, `rq`), transfer source and
  destination values are included in the Unit List projection
- transfer-operation values are not included in the Unit List projection for
  QUEUE and recovery QUEUE jobs (`qj`, `rq`)
- row and field meaning used by CSV export remains stable unless a separate
  behavior change is approved
- keyboard interaction can enter, navigate, select within, and leave the
  virtualized table while preserving a meaningful current cell and stable unit
  selection
- sorting, detail inspection, panel closure, and virtualization preserve or
  restore focus to the selected unit or a defined meaningful fallback
- focus, selection, search-result, and sort state remain distinguishable
  without relying only on color, hover, or tooltip content
- necessary table state and operation outcomes are exposed semantically and
  follow the current localization context

## Consumed Domain Rules

- `JP1-PARAM-SCHEDULE-START-DATE-001`
- `JP1-PARAM-SCHEDULE-WC-WT-001`
- `JP1-PARAM-WAIT-ETS-DEFAULT-001`
- `JP1-PARAM-EVENT-ARRIVAL-DEFAULT-001`
- `JP1-PARAM-FILE-MONITOR-DEFAULT-001`
- `JP1-PARAM-INTERVAL-CONTROL-DEFAULT-001`

## Behavioral Scenarios

```gherkin
Feature: View unit list

Scenario: Valid input produces deterministic visible units
  Given a valid JP1/AJS definition
  When the unit list is opened
  Then root and nested units are shown in deterministic order

Scenario: Invalid input reports errors without a partial list
  Given an invalid JP1/AJS definition
  When the unit list is opened
  Then parse or normalization errors are returned
  And a partial list is not presented as a complete result

Scenario: Representative encodings remain supported
  Given a representative UTF-8 or Shift_JIS JP1/AJS definition
  When the unit list is opened
  Then the expected unit content is shown

Scenario: List rows support related user actions
  Given a visible unit row
  When definition, flow-navigation, or CSV behavior needs its metadata
  Then stable application-facing metadata is available for that action

Scenario: Desktop and web viewers share list behavior
  Given the same JP1/AJS definition
  When desktop and web viewers open the unit list
  Then both can consume the same application-facing result

Scenario: Built-in display profiles apply one-shot column presets
  Given the unit-list display-column controls are open
  When the user selects one of the six built-in profiles
  Then hideable columns in the profile become visible
  And other hideable columns become hidden
  And the unit name, upper unit's complete name, and unit type remain visible
    in existing table order
  And the localized profile prompt is shown again
  And the profile control remains available for another selection
  And users can still change individual or grouped columns manually
  And manual visibility changes do not synchronize the profile control

Scenario: Profile controls remain available while manual columns scroll
  Given the display-column controls are shorter than the complete manual
    column list
  When the user scrolls through the manual column groups
  Then the profile selector and bulk visibility actions remain visible
  And the manual column groups remain reachable

Scenario: Effective schedule monitoring values are displayed
  Given interpreted schedule values under JP1-PARAM-SCHEDULE-WC-WT-001
  When the unit list displays start-condition monitoring
  Then it displays the effective count and time returned by that rule

Scenario: Schedule-date projection preserves interpreted fields
  Given a normalized job group or jobnet with supported, omitted, or
    uninterpretable `sd` values under JP1-PARAM-SCHEDULE-START-DATE-001
  When the unit list displays schedule-date fields
  Then it preserves the existing schedule-date type, year/month, day, order,
    and raw parameter evidence
  And it does not present a partial interpretation for an uninterpretable
    value

Scenario: Wait timeout-action defaults are displayed
  Given interpreted wait-job values under JP1-PARAM-WAIT-ETS-DEFAULT-001
  When the unit list displays the timeout action
  Then it displays the effective value returned by that rule

Scenario: Unit-family defaults are displayed
  Given interpreted values under JP1-PARAM-EVENT-ARRIVAL-DEFAULT-001,
    JP1-PARAM-FILE-MONITOR-DEFAULT-001, or
    JP1-PARAM-INTERVAL-CONTROL-DEFAULT-001
  When the unit list displays the corresponding fields
  Then omitted values use the effective JP1/AJS3 version 13 defaults
  And explicit values remain visible

Scenario: QUEUE transfer fields use the supported parameter set
  Given a QUEUE or recovery QUEUE job with transfer parameters
  When the unit list displays transfer fields
  Then transfer source and destination values are displayed
  And transfer operation values are not displayed

Scenario: Keyboard-only exploration preserves list context
  Given a unit list with content outside the rendered viewport
  When a keyboard-only user navigates, sorts, inspects details, and returns
  Then arrow and page movement changes the provisional grid focus without
    changing the selected unit
  And Enter confirms the focused unit and updates the selected unit once
  And the intended unit and meaningful cell remain selected and focused
  And the user can leave the table through the normal viewer focus order

Scenario: List tree and grid focus handoffs remain predictable
  Given the unit list tree and grid are visible
  When the user presses Enter on an enabled tree row
  Then that unit is selected/revealed and its meaningful grid cell receives
    focus
  When the user presses unmodified L from a grid cell or header
  Then the focused grid unit is committed if it differs from the selected unit
  And focus moves to the corresponding unit-tree row without a second selection
    operation
```

## Acceptance Notes

- definition display, list-to-flow navigation, filtering, and CSV export
  continue to work from stable application-facing list metadata
- representative fixtures should cover UTF-8, Shift_JIS, and large definitions
- keyboard behavior separates provisional grid focus from committed selection;
  Enter confirms a focused row and explicit focus handoffs commit before
  leaving the grid
- keyboard behavior, semantic state, and meaningful focus restoration remain
  usable in supported desktop and web viewers and in high-contrast themes
- Enter from the tree and L from the grid use the same focus-handoff model as
  the flow graph, while grid-specific arrows and H retain their meanings

## Risks Or Edge Cases

- normalization or interpretation drift can change visible values even when
  the table presentation is unchanged
- large definitions must remain listable without moving filtering concerns into
  the use case
- missing source or parameter evidence must not be invented for display
- virtualization or sorting can remove the focused element unless a meaningful
  fallback and stable-identity restoration rule is applied
