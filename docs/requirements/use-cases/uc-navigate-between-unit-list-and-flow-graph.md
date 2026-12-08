# UC: Navigate Between Unit List And Flow Graph

## Goal

Let users move from a unit in one viewer to the corresponding unit in the
other viewer when that view is available, including switching modes in one
Unified Viewer panel.

## Trigger

- the user invokes a jump action from the unit-list for a selected unit
- the user invokes a jump action from the flow-graph for a selected unit
- the user switches modes in the Unified Viewer

## Inputs

- selected unit identity
- current document or definition context
- availability of the counterpart viewer and target unit scope
- current mode and display context when switching in a Unified Viewer panel

## Outputs

- the counterpart viewer opens or focuses the corresponding unit, or the
  Unified Viewer switches modes in the same panel
- the destination view reveals the corresponding unit when available
- if the counterpart viewer is unavailable, the current viewer state is kept
  stable and the action fails predictably

## Rules

- navigation must be based on stable unit identity or path, not transient UI
  row or graph-node implementation details
- list and flow viewers should not require direct imports of each other's
  internal component state
- desktop and web hosts should be able to use the same application-facing
  navigation contract
- navigation may be offered only when the counterpart view exists for the same
  document context
- if navigation changes the visible graph bounds or selected row, the target
  viewer should preserve its normal focus and fit behavior
- switching between List and Flow in the Unified Viewer should keep each mode's
  applicable display context for the live panel
- flow-to-unit-list and unit-list-to-flow navigation should open the counterpart
  viewer when it is available for the same document but not already open, then
  reveal the target unit after the viewer is ready
- when unit-list-to-flow navigation starts from a job group, the target flow
  viewer should resolve the active flow scope to a descendant root jobnet while
  still revealing or highlighting the original job group when possible

## Behavioral Scenarios (Gherkin)

```gherkin
Feature: Navigate between unit list and flow graph

Scenario: Jump from unit list to matching flow scope
  Given a selected unit in the unit-list viewer
  And a flow graph can be built for the same document context
  When the user invokes jump to flow graph
  Then the flow graph opens or focuses the matching unit scope

Scenario: Jump from a job group to a root-jobnet flow scope
  Given a selected job group in the unit-list viewer
  And the job group has a descendant root jobnet
  When the user invokes jump to flow graph
  Then the flow graph opens or focuses that root-jobnet scope
  And the original job group remains the revealed target when possible

Scenario: Jump from flow graph to matching unit row
  Given a selected unit in the flow-graph viewer
  And a unit-list view can be built for the same document context
  When the user invokes jump to unit list
  Then the unit-list viewer opens or focuses the matching unit row

Scenario: Switch modes in the Unified Viewer
  Given a JP1/AJS definition is open in the Unified Viewer
  And a unit is selected in List
  When the user switches to Flow
  Then the same panel shows Flow for the same definition
  And the corresponding unit is revealed when available
  When the user switches back to List
  Then List retains its applicable display context

Scenario: Counterpart viewer is unavailable
  Given a selected unit in one viewer
  And the counterpart viewer cannot be opened for that context
  When the user invokes cross-view navigation
  Then the current viewer state remains stable
  And the action fails predictably
```

## Acceptance Notes

- navigation uses stable application-facing identity without reconstructing
  parser-adjacent or presentation-specific objects

## Risks Or Edge Cases

- some units might not have a meaningful flow scope or list row under the same
  presentation rules
- navigation semantics can drift if unit identity differs between list and flow
  DTO mappings
- a job group with no descendant root jobnet cannot produce a meaningful flow
  scope without a separate job-group layout behavior decision
