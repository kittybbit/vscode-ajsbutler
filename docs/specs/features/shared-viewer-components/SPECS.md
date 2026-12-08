# Feature Specification for Shared Viewer Components

## Purpose

Give the Unified Viewer one layout for the unit tree, unit details, and
toolbar. Users can switch between List and Flow and find these controls in
the same places. The active mode supplies the content and actions appropriate
to the JP1/AJS unit or jobnet in view.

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
  toolbar. Keep the search control in a consistent location with its active
  mode label, results, and navigation. Keep List's columns, row counts, and CSV
  actions and Flow's scope, graph controls, and image actions available with
  their existing meaning and availability. Controls from the inactive mode
  are absent from the focus sequence and cannot invoke an action.
- **SVC-4. Compatibility.** Keep the standalone List and Flow commands and
  their behavior. Repeated mode switches retain applicable display context,
  resolve selection using the same unit identity or absolute path, and keep
  keyboard focus usable. Preserve the current mode and announce the failure
  when Flow is unavailable. On definition replacement, shared regions show
  only context that is valid for the new document.

## Decisions and impact

- Reuse the existing `UnitTreeSelector`, `SharedUnitDetailPane`, and
  `HeaderSearchControl`. At intake, each embedded mode mounts its own tree,
  detail pane, and header. Their common layout belongs to the Unified Viewer
  presentation. List and Flow keep ownership of their mode-specific state,
  labels, actions, semantics, and export requests.
- Keep JP1/AJS identity and root-jobnet scope rules intact. The unit tree,
  details, and toolbar consume the presentation DTOs and existing mode
  behavior. This feature requires no parser, application port, host protocol,
  or telemetry catalog change.
- Review related use cases for durable shared-layout behavior and evaluate
  README and changelog updates for the visible change. The current roadmap
  has no entry for this transient feature.

## Compatibility

- Keep `engines.vscode` at `^1.75.0` and retain desktop and web behavior.
- Preserve focus order, mode announcements, keyboard access at narrow panel
  widths, and existing VS Code theme support, including high contrast.

## Non-goals

- Unified search state, results, or matching rules. The toolbars retain the
  independent search contexts until Phase 3.
- Regular expressions, field-specific search, and search profiles.
- New multi-view synchronization, split-editor behavior, new graph scopes,
  or export formats.
