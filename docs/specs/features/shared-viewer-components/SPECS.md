# Feature Specification for Shared Viewer Components

## Purpose

Give the Unified Viewer one layout for the unit tree, unit details, and
toolbar. Share the equivalent List and Flow presentation implementations
behind these regions so common behavior can be maintained in one place.
Users retain one search across modes and can use the same unit actions
wherever they select a JP1/AJS unit. The active mode supplies controls
that operate on its table or graph.

## Source

- [機能提案整理, Phase 2](chatgpt-conversation://6b06ed52-17a8-83e8-867a-586ae2c6cb07)
- [Navigate Between Unit List And Flow Graph](../../../requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md)
- [View Unit List](../../../requirements/use-cases/uc-view-unit-list.md)
- [Explore Flow Graph](../../../requirements/use-cases/uc-explore-flow-graph.md)

## Requirements and acceptance

- **SVC-1. Unit tree.** In the Unified Viewer, use a single unit-tree region
  for List and Flow with consistent placement and keyboard interaction.
  Selecting a unit continues to reveal its List row or its Flow target under
  the active mode's scope rules. A List job group with a descendant root
  jobnet continues to open that jobnet in Flow while retaining the original
  target when possible. Preserve the applicable expansion and selection
  context when returning to a mode.
- **SVC-2. Unit details.** Use one detail region in the Unified Viewer.
  Show the active mode's detail for the current selection when available,
  retaining its definition, navigation, and relationship actions. Collapse,
  close, and focus-return operations continue to work. An unavailable detail
  must leave the region empty or closed, with no stale unit data or actions.
- **SVC-3. Toolbar.** Put the mode switch and active mode controls in the common
  toolbar. Keep the search at a consistent location. Group copy/save
  controls in one export region for the active view. List supplies CSV for
  its current tabular data and columns; Flow supplies SVG/PNG for its
  current graph. Keep List's column/row controls and Flow's scope and graph
  controls available with their existing meaning and availability. Controls
  from the inactive mode cannot receive focus or invoke an action.
- **SVC-4. Compatibility.** Keep the standalone List and Flow entry points,
  selection, graph, table and export workflows. Apply the search changes in
  SVC-6 to both entry points. Repeated switches retain display context,
  resolve selection using the same unit identity or absolute path, and keep
  keyboard focus usable. Preserve the current mode and announce the failure
  when Flow is unavailable. On definition replacement, shared regions show
  only context that is valid for the new document.
- **SVC-5. Shared implementation.** Unified Viewer uses one toolbar frame
  containing the mode switch and controls supplied by the active mode. Both
  standalone views reuse the same toolbar implementation. List and Flow use
  the same search-navigation labels and result-counter formatting, common
  detail rows and status-chip builders, and root-jobnet predicate where the
  tree or toolbar already tests that condition. Each mode keeps its
  existing scope rules, parent-detail formatting, and mode-specific labels
  and controls.
- **SVC-6. Unified search.** Unified Viewer and standalone List/Flow use
  the same search implementation and policy. One field owns the search
  session per panel. Unified Viewer keeps that session across mode switches;
  standalone panels each have their own session. Trim submitted text and
  match a case-insensitive literal substring of a unit name, absolute path,
  comment, or definition parameter value.
  Return one result per absolute path in definition pre-order, independent
  of List columns, sort and filters or the current Flow scope. A new
  nonempty query selects the first result; next/previous wrap within the
  same ordered results. Empty input and Clear remove the search. Show the
  query, result count and current match consistently when switching modes.
  Use the existing path reveal rules to reach a result, including units in
  other Flow scopes. Where the active mode cannot reveal a result, keep it
  in the same position and offer a localized notice; navigation and mode
  switching remain usable. On a refreshed definition, recompute the same
  query, preserve the current path if it still matches and otherwise use
  the first remaining match or no results. A delivered unavailable
  definition clears results and retains the query. A malformed envelope
  rejected at the event boundary leaves the accepted session unchanged.
  Never reveal stale results.
- **SVC-7. Common unit actions.** Use one implementation for definition
  action presentation and mode-target navigation controls, plus the
  existing common tree/detail collapse and focus-return controls. In
  Unified Viewer the same definition availability rule applies in either
  mode. Standalone viewers retain their existing definition affordances
  and navigation destinations. Exports share an entry region and keep
  their active-view inputs and output formats.
- **SVC-8. Relationship focus.** From a selected unit in List, offer the
  same relationship-focus operation as Flow when applicable. Reveal that
  unit in Flow and enable the existing graph visualization there. Keep
  search context when transferring. If the exact unit cannot be rendered
  and focused, announce unavailability and never enable focus on a
  substitute unit. The graph-specific on/off behavior stays in Flow.

## Decisions and impact

- Reuse the existing `UnitTreeSelector`, `SharedUnitDetailPane`, and
  `HeaderSearchControl`. The Unified Viewer presentation owns the shared
  layout and the Unified search session. List and Flow retain tree expansion,
  detail collapse, and renderer state after switching modes.
- The canonical search replaces standalone List's visible-cell/projection
  matching and standalone Flow's current-scope matching. Localized display
  labels and formatted column values are not separate searchable fields.
  This can change which results appear and their order. Search from Flow
  can reveal a result in another graph scope, but editing text does not
  change scope until a result is explicitly revealed.
- Keep JP1/AJS identity and root-jobnet scope rules intact. Use the validated
  document DTO and existing mode navigation adapters. No parser, application
  port, host protocol, or telemetry catalog change.
- Review related use cases for durable shared-layout behavior and evaluate
  README and changelog updates for the visible change. The current roadmap
  has no entry for this transient feature.

## Compatibility

- Keep `engines.vscode` at `^1.75.0` and retain desktop and web behavior.
- Preserve focus order, mode announcements, keyboard access at narrow panel
  widths, and existing VS Code theme support, including high contrast.

## Non-goals

- Search outside the current loaded definition or share a search session
  between viewer panels.
- Regular expressions, field-specific search, and search profiles.
- New multi-view synchronization, split-editor behavior, new graph scopes,
  or export formats.
- Requiring one mounted tree or detail instance across modes, or merging
  distinct List and Flow controllers.
