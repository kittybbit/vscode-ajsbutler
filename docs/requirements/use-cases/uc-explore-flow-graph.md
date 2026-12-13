# UC: Explore Flow Graph

## Goal

Let users search the loaded definition and reveal, select, and focus JP1/AJS
units across Flow scopes while preserving predictable navigation and viewport
state.

## Trigger

- the user expands or collapses a nested jobnet
- the user enters an N or RC unit's internal flow or returns to its containing
  flow scope
- the user searches the loaded definition or navigates between search results
- the user selects or hovers a graph or flow-tree unit
- the user changes relationship focus or collapses supporting panels
- the user chooses a format to save or copy the flow diagram

## Inputs

- graph data for the active root-jobnet scope
- current nested expansion set
- current query, selected unit, hovered unit, and relationship-focus state
- current viewport position and zoom
- an optional validated Semantic Diff overlay for the active before or after
  graph scope

## Outputs

- visible nested-jobnet state
- active N or RC flow scope and a meaningful scope-entry or scope-return focus
  destination
- current search matches and active result
- selected, hovered, and relationship-focused units
- viewport fitting, reveal, or centering requests that preserve the current
  graph scope
- a saved SVG or PNG diagram, or SVG text or PNG image copied to the clipboard

## Rules

- expansion reveals nested jobnets in the same viewer and active graph scope
- expansion supplies the new visible nested set to Build Flow Graph; it does
  not redefine graph placement constraints
- presentation maps those constraints to absolute coordinates, rendered
  bounds, and rendered-surface dimensions while preserving non-overlap,
  unaffected-region stability, and relative positions within repositioned
  subtrees
- when expansion would make a panel's displayed rectangle overlap the displayed
  rectangle of a visible, unexpanded sibling in the same flow scope whose
  starting position is left of or above the panel's owning jobnet, the sibling
  stays in place while the panel and affected units move right or down to clear
  it; this precedence does not apply to other expanded panels or ancestors
- when that sibling starts both left of and above the panel's owning jobnet,
  the shorter clearance wins and the panel moves right when the clearances tie
- units displaced into another settled expanded panel move right or down past
  it while that panel stays in place
- each expanded panel leaves about one em of space around its enclosed
  rendered content, including nested panel bounds, so aligned nested borders
  and representative connections remain visually distinct
- after expansion geometry is available, the viewer can fit the viewport to
  include newly visible rendered bounds
- Flow search covers the loaded definition, with one result per absolute path
  in definition pre-order, including units outside the active scope. Its
  literal default, regular-expression mode, matching fields, invalid-pattern
  feedback, and recovery rules follow [Navigate Between Unit List And Flow
  Graph](uc-navigate-between-unit-list-and-flow-graph.md#rules)
- the active viewer presentation owns the search session. Unified Viewer keeps
  its session across List and Flow mode switches; standalone Flow owns its own
  session and uses the same matching policy
- search may reveal collapsed ancestors required to display a matching unit
- all visible matches are highlighted and one current result is distinct
- next and previous navigate through all loaded-definition results predictably
- a graph result in the current Flow scope is centered without changing zoom;
  a graph result in another scope is revealed through the existing Flow scope
  transition. Editing a query alone does not change the active scope
- for a graph-ineligible result, Flow reveals the exact tree item when
  available. If Flow cannot reveal the exact result, the active scope remains
  unchanged and the viewer reports that the target is unavailable
- scope, selected unit, active search result, and hovered unit remain distinct
  concepts
- selecting a node exposes lightweight relationship and status context without
  automatically opening unit-definition details
- selecting an in-scope flow-tree row centers the unit without changing zoom
- visible root-jobnet scope rows outside the active scope remain focusable in
  the flow tree but are not selectable; Alt+Enter explicitly opens the focused
  eligible scope
- visible first-level group rows outside the active scope remain focusable for
  sibling-tree navigation but are not selectable or graph scopes
- flow-tree and graph selection and hover remain synchronized
- synchronized selection or hover does not implicitly change graph scope
- relationship focus preserves unrelated nodes and edges with weaker emphasis
  instead of removing them
- supporting tree and detail panels may collapse responsively or explicitly
  without clearing selection, hiding access to their actions, or overlaying the
  graph
- keyboard interaction can move to the center-to-center nearest rendered node
  above, below, left, or right of the current node without depending on
  predecessor or successor relationships; equal distances prefer the upper
  then left candidate
- Enter on a focused N or RC node with internal units opens that unit as the
  active flow scope; it does not select a child by parser or rendered order
- Escape from a nested N or RC flow scope returns to the nearest containing N
  or RC scope; a root-jobnet scope has no Escape target
- after Enter, the opened scope's rendered root node is selected and focused;
  after Escape, the scope that was left is selected and focused in its
  containing scope
- Enter and Escape use the existing flow-scope transition behavior, while
  Shift+Down and Shift+Up remain same-scope inline nested-jobnet expansion and
  collapse operations
- root-jobnet scope selection, detail inspection, and return preserve a
  meaningful selected node and focus destination
- from a focused graph node, unmodified D focuses its detail pane and
  unmodified L focuses the flow selector at the current scope root, falling
  back to the first eligible root jobnet
- from an enabled in-scope flow-tree row, unmodified Enter selects and focuses
  the corresponding graph node without opening a scope; Space remains
  selection-only and Alt+Enter remains the explicit scope action
- from the flow selector, unmodified Escape returns focus to the saved graph
  node without changing scope; from the detail pane, unmodified R returns
  focus without closing it and Escape closes the pane or first closes its
  definition dialog
- selection, relationship, search-result, and scope state remain available
  without relying only on graph lines, position, hover, color, or tooltip
  content
- necessary graph state and operation outcomes are exposed semantically and
  follow the current localization context
- Semantic Diff overlays add review state to existing graph nodes and
  relations by their actual graph IDs; they do not change ordinary graph
  construction, search, scope, or keyboard behavior
- overlay state is available through visible text, patterns, a legend, DOM
  semantics, and high-contrast styling; relation edges remain non-focusable
- when duplicate relation edges match one semantic relation, every matching
  edge is highlighted and focus uses the lowest occurrence ordinal while the
  duplicate count is announced
- graph rerendering or scope changes restore focus to the corresponding unit or
  a defined meaningful fallback
- search matching and result order stay consistent with List; Flow does not
  maintain a separate scope-only search policy or cursor
- Save and Copy each offer SVG and PNG choices. Selecting a choice captures
  the current graph and starts only that operation; opening or dismissing a
  menu does not export or change graph state. Users can open, navigate,
  select, and dismiss each menu with the keyboard; Escape restores focus to
  the invoking control
- saved and copied diagrams include the full active flow scope and its
  currently expanded nested jobnets, including content outside the viewport.
  They exclude viewer controls and transient search, Semantic Diff, hover,
  selection, and focus emphasis, and leave exploration state unchanged
- Desktop saves use VS Code's destination picker and reject overwriting the
  source definition. Web saves use browser-managed downloads
- SVG copy writes standalone SVG source as text. PNG copy writes an
  `image/png` item when the host supports and permits image clipboard access.
  Missing or denied clipboard access and export failures receive localized
  feedback; save remains available when clipboard access is unavailable
- PNG output has dimension and size limits. When a diagram exceeds those
  limits, PNG export reports a localized failure and SVG remains available

## Behavioral Scenarios

```gherkin
Feature: Explore flow graph

Scenario: Nested jobnet expands in the current scope
  Given a visible nested jobnet
  When the user expands it
  Then its graph is revealed without changing the active root-jobnet scope
  And presentation realizes the graph placement constraints without overlap
  And the viewer can include the newly visible rendered bounds

Scenario: Expansion clears units that intrude from the left or above
  Given expansion would make the nested panel's displayed rectangle overlap a
    visible sibling's displayed rectangle
  And the sibling is unexpanded, in the same flow scope, and starts left of or
    above the panel's owning jobnet
  When the user expands the jobnet
  Then the sibling stays in place
  And the panel and any affected units move right or down until the overlap is
    cleared
  And other expanded panels and ancestors do not trigger this left or above
    precedence
  And when the sibling starts both left of and above the panel's owning jobnet,
    the shorter clearance is used, with right preferred on a tie
  And a panel reached by a displaced unit stays in place while that unit moves
    past it

Scenario: Nested expanded panels retain visual clearance
  Given nested jobnets with the same X or Y position
  When the user expands them
  Then about one em of space remains between each panel and its enclosed
    rendered content
  And nested panel borders and representative connections remain visually
    distinct

Scenario: Search reveals a collapsed descendant match
  Given a matching unit below collapsed ancestor jobnets in the active scope
  When the submitted query selects that unit
  Then the required ancestors are revealed
  And all visible matches are highlighted

Scenario: Search navigation preserves zoom and scope
  Given a user-selected zoom level and current and next results in the active scope
  When the user navigates to the next result
  Then the current result is distinct and centered
  And zoom and active graph scope remain unchanged

Scenario: Search navigation reveals a result in another scope
  Given a loaded-definition result with a graph node in another Flow scope
  When the user navigates to that result
  Then the existing Flow scope transition reveals the exact unit
  And the submitted query and total result count remain available

Scenario: Editing a query does not change Flow scope
  Given a query that will match a unit in another Flow scope
  When the user edits the query without submitting or navigating to a result
  Then the active Flow scope remains unchanged

Scenario: Selected node exposes context without opening definition
  Given a visible graph node
  When the user selects it
  Then relationship and status context is available
  And unit-definition details remain closed until explicitly requested

Scenario: Flow-tree selection preserves zoom
  Given an in-scope flow-tree row and a rendered graph unit
  When the user selects the row
  Then the graph centers the corresponding unit
  And the zoom level remains unchanged

Scenario: Flow-tree navigation opens a sibling scope explicitly
  Given the active root-jobnet and another visible eligible root-jobnet scope
  When the user moves focus to the sibling scope with Up, Down, Home, or End
  Then the sibling row remains disabled for selection
  When the user presses Alt+Enter
  Then the sibling root-jobnet becomes the active flow scope
  And its graph is rendered and focused after the scope is ready

Scenario: Graph and flow tree synchronize interaction
  Given the graph and flow tree are visible
  When the user selects or hovers a unit in either surface
  Then the corresponding unit is emphasized in the other surface
  And active scope changes only through an explicit scope action

Scenario: Relationship focus preserves the graph
  Given a selected unit with related and unrelated graph elements
  When relationship focus is enabled
  Then upstream and downstream elements are distinguishable
  And unrelated elements remain visible with weaker emphasis

Scenario: Supporting panels collapse without losing state
  Given a selected unit and visible supporting panels
  When the viewport narrows or the user collapses a panel
  Then its actions remain accessible without overlaying the graph
  And the selected unit remains selected

Scenario: Keyboard navigation follows rendered spatial direction
  Given a selected flow node and other rendered flow nodes
  When the user presses an unmodified arrow key
  Then the nearest node in that rendered direction is selected and focused
  And equal center-to-center distances prefer the upper then left node
  And an unavailable direction leaves selection and focus unchanged

Scenario: Keyboard navigation enters an internal flow scope
  Given a focused N or RC node with internal units
  When the user presses Enter
  Then that unit becomes the active flow scope
  And its rendered root node is selected and focused after the graph is ready

Scenario: Keyboard navigation returns to a containing flow scope
  Given an active nested N or RC flow scope
  When the user presses Escape from a focused graph node
  Then the nearest containing N or RC scope becomes active
  And the scope that was left is selected and focused

Scenario: Flow detail and selector shortcuts preserve graph focus
  Given a focused graph node and its current flow scope
  When the user presses D or L
  Then D focuses the selected node detail heading or first enabled action
  And L focuses the current scope root in the flow selector
  When the user presses R in details
  Then focus returns to the saved graph node without closing details
  When the user presses Escape in details or the selector
  Then the active region closes or returns focus without changing graph scope

Scenario: Flow tree and graph focus handoffs match list-view semantics
  Given a focused flow graph node and its unit-tree row
  When the user presses unmodified L from the graph or Enter from an enabled
    in-scope tree row
  Then focus moves between the graph node and the flow selector's defined
    target row without changing the selected unit or flow scope

Scenario: Semantic Diff overlay preserves accessible Flow exploration
  Given the active Flow graph has a validated Semantic Diff overlay
  When the reviewer opens the graph or moves its focus
  Then added, removed, changed, and confirmation-required states are exposed
  through text and non-color cues
  And ordinary search, nesting, scope, and keyboard behavior remain unchanged

Scenario: Save or copy the full active flow in the selected format
  Given an active flow scope with expanded nested jobnets and content outside
    the viewport
  When the user selects SVG or PNG from Save or Copy
  Then only the selected operation runs using the current graph
  And the output includes the full active scope and current expansion
  And the viewer's scope, expansion, selection, and viewport remain unchanged
  And the output excludes viewer controls and transient emphasis

Scenario: Copy reports unavailable clipboard formats
  Given an active flow and a host without the selected clipboard capability
  When the user selects SVG text or a PNG image from Copy
  Then localized feedback reports that copying is unavailable
  And no diagram is serialized or rasterized for the unavailable choice
  And available save and copy choices remain usable

Scenario: Duplicate semantic relation targets remain distinguishable
  Given multiple formal Flow edges match one Semantic Diff relation pair
  When the reviewer focuses that relation from the Explorer
  Then every matching edge receives the semantic state
  And focus selects the lowest occurrence ordinal and announces the count
```

## Acceptance Notes

- desktop and web viewers preserve the same exploration semantics
- viewport behavior uses presentation-computed geometry and does not own graph
  placement constraints
- keyboard behavior, semantic state, and meaningful focus restoration remain
  usable in supported desktop and web viewers and in high-contrast themes

## Risks Or Edge Cases

- a scope-root match can obscure a more useful descendant match unless current-
  result selection remains predictable
- very deep expansion can require viewport refitting while preserving user zoom
  during later navigation
- selection synchronization can cause accidental scope changes unless scope
  actions remain explicit
- graph rerendering or scope changes can lose focus unless stable unit identity
  and a defined fallback are preserved
- Enter and Escape can race asynchronous scope rendering unless focus targets
  are resolved only after the destination graph is ready
