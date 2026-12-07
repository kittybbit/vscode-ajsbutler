# Feature Specification: Unified Viewer

## Purpose

Inspect one JP1/AJS definition in a single VS Code Webview and switch between
List and Flow without reopening the definition or losing the work done in
either mode. This feature covers Phase 1 of the viewer proposal.

## Source

- [機能提案整理, Phase 1: Unified Viewer](https://chatgpt.com/share/6b15f6f8-b2ac-83ec-8fa7-6d9bf94fa697)
- [Navigate between unit list and flow graph](../../../requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md)
- [View unit list](../../../requirements/use-cases/uc-view-unit-list.md),
  [explore flow graph](../../../requirements/use-cases/uc-explore-flow-graph.md),
  and [export unit list CSV](../../../requirements/use-cases/uc-export-unit-list-csv.md)

## Requirements and acceptance

- **UV-1 · Switch modes in place.** List and Flow show the same definition
  context in one Webview panel. The user can switch in either direction using
  keyboard or pointer. Open the Unified Viewer from its command for the
  active JP1/AJS definition. A new panel starts in List. Reopening its command
  for the same live definition panel reveals that panel. Existing independent
  List and Flow entry points and their counterpart actions remain available.
- **UV-2 · Carry the selected unit.** Switch using a document-scoped stable
  unit identity or path, so sorting, scrolling, and changing graph scope do
  not change the target. Flow opens and focuses the applicable scope using
  existing navigation rules for jobnets, nested units, and start-condition
  scopes. With multiple roots, a unit resolves within its own hierarchy.
  For a job group with descendant root jobnets, use the first in stable tree
  order and reveal the group where supported. List reveals the corresponding
  row when available. An unavailable target, including a job group without a
  resolvable Flow scope, follows existing availability and fallback behavior
  while preserving the definition context and restorable mode state. When
  reveal is unavailable, keep or show the valid mode context and announce the
  unavailable target accessibly. Keyboard focus stays on the visible switch
  or follows the receiving mode's normal focus behavior for a valid reveal.
- **UV-3 · Keep mode context.** Returning to List restores scroll, column
  visibility and widths, sort, and applicable List context such as profile,
  filter, and search state. Returning to Flow restores current jobnet, zoom,
  viewport, nested expansion, and applicable search state. When the incoming
  selection needs a different scope or position, the mode uses its normal
  reveal and focus behavior and keeps the other applicable display state.
  On document refresh, keep context that remains valid, discard stale
  selections and targets, and use the mode's normal fallback when a retained
  scope no longer exists.
- **UV-4 · Preserve mode workflows.** The existing List and Flow renderers
  retain their search behavior, keyboard and focus behavior, and mode-specific
  actions. This includes List profiles and CSV export, and Flow graph
  exploration and export.

## Decisions and impact

- Use a lightweight shell around the existing distinct List and Flow
  renderers. The renderers keep their mode-specific behavior and use the
  existing stable-unit navigation semantics.
- The Webview owns the active mode and the renderers own their display state
  for this live panel and definition. Mode and selection state have no
  restoration contract after panel disposal or across an IDE restart.
- The durable counterpart navigation use case will need to account for
  switching within one panel alongside the independent entry points.
  Evaluate README usage guidance and record the new user-facing workflow in
  the changelog when delivered. The current roadmap and WebAPI beta feature
  have no overlapping work item.

## Compatibility

- Preserve the repository's JP1/AJS interpretation of definition hierarchy,
  unit identity, and navigation scope.
- Support VS Code Desktop and Web within the existing `engines.vscode`
  contract of `^1.75.0`. Keep shared code browser-safe.

## Non-goals

- Unified search queries or results, regex search, or field search.
- A common tree, detail pane, or toolbar beyond the control needed to switch
  modes.
- New split-opening behavior, synchronization between separate panels, or
  Semantic Diff integration.
