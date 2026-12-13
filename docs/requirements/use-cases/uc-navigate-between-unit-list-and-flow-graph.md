# UC: Navigate Between Unit List And Flow Graph

## Goal

Let users move between unit list and flow graph, keep search consistent across
modes, and focus a selected unit's relationships in Flow when available,
including switching modes in one Unified Viewer panel.

## Trigger

- the user invokes a jump action from the unit-list for a selected unit
- the user invokes a jump action from the flow-graph for a selected unit
- the user switches modes in the Unified Viewer
- the user searches or navigates between search results
- the user opens relationship focus from a selected unit in Unified Viewer List

## Inputs

- selected unit identity
- current document or definition context
- availability of the counterpart viewer and target unit scope
- current mode and display context when switching in a Unified Viewer panel
- search query, ordered matches, and current result for the loaded definition
- the selected unit and current Flow graph availability for relationship focus

## Outputs

- the counterpart viewer opens or focuses the corresponding unit, or the
  Unified Viewer switches modes in the same panel
- the current query, ordered results, and current match, or a cleared result
  state when the loaded definition is unavailable
- the destination reveals the requested unit when available, or provides an
  unavailable notice when it cannot
- relationship focus in Flow for the exact selected List unit when available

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
- List and Flow search the same loaded definition. Literal search is the
  default: trim the query and match a case-insensitive substring in unit name,
  absolute path, comment, or definition parameter value. Regular-expression
  mode uses ECMAScript pattern source as entered, including case, escapes, and
  meaningful whitespace, with fixed case-insensitive Unicode (`iu`) matching.
  Users enter no slash delimiters or separate flags
- evaluate each unit name, absolute path, comment, and definition parameter
  value individually against its source text in either mode. Return one result
  per absolute path in definition pre-order, independent of visible List
  columns, sort or filters, and current Flow scope
- the selected mode applies on submission. Changing mode cancels a pending
  search and clears its submitted results, cursor, and feedback while
  preserving the input draft
- a new successful search starts at the first result; next and previous wrap
  through the same ordered results. Clearing search removes the input, results,
  and feedback while retaining the selected mode; submitting empty input also
  clears the search
- an invalid pattern keeps its input, selected mode, and viewer context while
  showing localized feedback announced to assistive technology. It clears the
  match count and current match and disables result navigation; this state is
  distinct from a valid search with no matches. A later successful submission
  restores normal result navigation
- while a regular-expression search is pending, keep the viewer usable so users
  can edit or clear the input and switch views. Publish or reveal results only
  for the current search and accepted definition. Superseded searches or
  definitions cannot publish results or trigger a reveal
- pattern and field limits or an expired search deadline show localized
  failure feedback without publishing partial results. An unavailable worker
  has separate localized feedback. Users can clear, retry, change the pattern,
  or return to literal search
- at narrow widths, keep the query field usable and the mode toggle, result
  count, and actions visible, reachable, and distinct. Keep keyboard operation
  and visible focus usable, and let Previous and Next activate independently
  while preserving search navigation behavior
- the Unified Viewer keeps one query and result cursor across List and Flow
  mode switches; switching does not advance that cursor. Next and Previous
  advance it explicitly. Separately opened List and Flow viewers each keep
  their own search session
- on an accepted definition refresh, rerun the submitted search without moving
  focus, retaining the current path when it still matches and otherwise
  selecting the first remaining result or clearing the cursor. If the loaded
  definition becomes unavailable, remove results while keeping the input and
  selected mode
- when switching modes in the Unified Viewer, reveal the current search result
  if one exists; otherwise use the selected unit in the active mode. If the
  destination is available but cannot reveal that target, notify the user and
  keep mode switching and search navigation usable without focusing a
  substitute. If the destination mode itself is unavailable, keep the current
  mode and announce that state
- navigating to a Flow search result in the active scope centers that unit
  without changing zoom. A result in another scope uses the existing Flow scope
  transition to reveal that unit. Editing the query without submitting or
  navigating to a result does not change Flow scope
- from a selected unit's details in Unified Viewer List, relationship focus
  switches to Flow, reveals the exact selected unit, and enables the existing
  graph relationship emphasis while preserving the search session. If Flow is
  unavailable or the exact unit cannot be rendered, announce the failure and
  do not focus another unit
- ignore a pending relationship-focus request when its document revision is
  no longer current, Flow is deactivated, or newer navigation supersedes it;
  enable focus only after the exact graph node is present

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
  And no search result is current
  When the user switches to Flow
  Then the same panel shows Flow for the same definition
  And the selected unit is the reveal target when available
  When the user switches back to List
  Then List retains its applicable display context

Scenario: Counterpart viewer is unavailable
  Given a selected unit in one viewer
  And the counterpart viewer cannot be opened for that context
  When the user invokes cross-view navigation
  Then the current viewer state remains stable
  And the action fails predictably

Scenario: Unified search remains available across modes
  Given a loaded definition and search results in the Unified Viewer
  And one result is current
  When the user switches between List and Flow
  Then the query, result count, and current match remain unchanged
  And the destination first tries to reveal the current result
  And switching modes does not advance the result cursor
  And separately opened List and Flow viewers keep independent search sessions

Scenario: Search navigation advances the current result
  Given multiple results for the current query
  When the user navigates to the next result
  Then the current result advances in definition pre-order and wraps at the end

Scenario: Mode switch reports an unavailable target and remains usable
  Given a destination mode is available but cannot reveal the current target
  When the user switches modes
  Then the destination mode opens and reports that the target is unavailable
  And the query and current search result remain unchanged
  And the user can continue switching modes and navigating search results
  And a substitute unit is not focused

Scenario: A List filter hides the current search result
  Given a current search result is excluded by the active List filters
  And the List mode is available
  When the user switches from Flow to List
  Then List opens and reports that the current result cannot be revealed
  And the query and current result remain unchanged
  And no substitute unit is focused
  And the user can continue navigating search results and switching modes

Scenario: Relationship focus opens the exact List selection in Flow
  Given a selected unit in Unified Viewer List that has a renderable Flow node
  And a search query is active
  When the user opens relationship focus from the unit details
  Then Flow reveals that exact unit and enables its existing relationship focus
  And the query and current search result remain available
  And unrelated graph nodes and edges remain visible with weaker emphasis

Scenario: Relationship focus cannot substitute a different Flow unit
  Given a selected unit in Unified Viewer List that cannot be rendered in Flow
  When the user opens relationship focus from the unit details
  Then the viewer reports that relationship focus is unavailable
  And it does not enable focus on a different unit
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
