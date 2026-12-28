# Change Log

## Unreleased

- Added **View: Open Independent JP1/AJS Unified Viewer** to open another
  panel for the same definition with its own search and display state.

- Added Advanced Search to Unified Viewer with up to 12 combined conditions,
  declaration and effective-value filters for supported JP1 parameters, match
  filtering and highlighting, session history, workspace-saved searches, and
  CSV export of all matches from either view.

- Added the **View: Open JP1/AJS Unified Viewer** command. Switch between
  List and Flow in one panel with a common toolbar, export controls, unit tree,
  and detail region. Each view keeps its display context and reveals the
  selected unit when available.

- Search the loaded definition by unit name, absolute path, comment, or
  parameter value in Unified Viewer and standalone List and Flow. Unified Viewer
  keeps the query and current result when switching views. Flow can reveal
  matches in other graph scopes.

- Added optional regular-expression search to the shared viewer toolbar while
  keeping literal search as the default. Improved the search field's editing
  space and brought Previous and Next closer together. Invalid patterns show
  accessible feedback and can be corrected without losing the input or mode.

- Select **Focus relationships** in Unified Viewer's List unit details to
  open the selected unit in Flow with relationship focus enabled. The
  current search query and result stay in place.

- Added six built-in unit-list display profiles for basic information,
  execution environment, abnormal completion and retry, schedules, event jobs,
  and file transfer. The profile and bulk visibility controls stay available
  while users scroll through manual column settings. Applying a profile resets
  the selector prompt; manual column changes remain available and CSV continues
  to use the visible columns.

## [1.19.0] - 2026-11-28

- Added SVG and PNG choices to the Flow Viewer Save and Copy menus. Exports
  include the full active flow scope and its current nested expansion. Desktop
  saves through the VS Code destination picker; Web downloads through the
  browser. SVG is copied as text and PNG as an image when clipboard access is
  available.
- Fixed inline Flow expansion so jobnet panels move clear of units on the left
  or above, and nested panel borders and connections are easier to distinguish.

## [1.18.0] - 2026-10-24

- Reduced telemetry to seven aggregate events for activation, viewer-open
  completion, committed searches, successful CSV and Semantic Diff exports,
  and terminal WebAPI import and Semantic Diff results. Removed detailed
  diagnostic, hover, rendering, navigation, performance, and workflow-step
  collection; no definition or search content is collected.

- Semantic Diff compares definition attributes without execution-date simulation
  or a Schedule Impact Calendar. JSON output uses schema version 2.

- Corrected UTF-16 source ranges and semantic diagnostic highlights for AJS
  definitions containing supplementary Unicode characters.
- Fixed the first Flow opening from Semantic Diff Explorer so validated diff
  marks appear without repeating the action.
- Unified Semantic Diff Explorer MUI filter menus
  and opaque scrolling surfaces across themes and narrow layouts.
- Added consistent before/after comparison layouts to Semantic Diff Explorer.
- Kept each result label/value fact on its own readable row and simplified
  Explorer detail presentation.
- Improved Semantic Diff Explorer result
  readability with shared MUI sections, metadata, status, and empty-state
  presentation.
- Fixed Semantic Diff false-positive candidate changes when repeated nested
  `g`/`mg` job groups have distinct canonical paths, while preserving
  conservative ambiguity for duplicate paths.
- Improved Semantic Diff with the `Compare Definition` workflow: choose a
  definition file or an optional Git `HEAD` source and open one reusable
  Explorer context. Git access is feature
  detected, uses the captured commit and decoded provider output, and degrades
  safely when the Git API or repository is unavailable; no Git executable,
  direct `.git` access, or implicit report copy is used.
- Added a read-only Semantic Diff Explorer with summary cards, hierarchical
  change review, confirmation-required filtering, exact before/after source
  navigation, and existing Flow Viewer focus/highlight integration. The
  Explorer is keyboard-accessible, preserves non-color state cues in
  high-contrast modes, and reports an explicit empty result when the
  confirmation-required filter has no matches. Reports remain available
  through the Explorer's explicit Output action, and copy or save operations
  remain explicit.
- Added Summary, Full, Audit, and deterministic JSON Semantic Diff outputs,
  with Full as the default human-readable mode and explicit Markdown copy and
  output save actions.
- Improved Semantic Diff Markdown reports so English and Japanese output
  explains typed identity rules, strategies, canonical fields, and all
  ambiguous candidates while preserving raw JP1/AJS values safely.
- Added evidence-based Semantic Diff review recommendations for supported
  start-condition, external-wait-target,
  execution-user-type, and JP1 resource-group changes; unsupported runtime,
  account, permission, authorization, and contention facts remain explicit as
  unverified.

## [1.17.0] - 2026-08-09

- Improved viewer opening failure handling so unavailable editors and host
  panel errors show safe messages without leaking raw exceptions or leaving a
  partially mounted panel.
- Improved viewer message handling so invalid requests and resource,
  refresh, navigation, and save failures produce safe fallback messages, while
  telemetry failures no longer interrupt viewer interactions.
- Added keyboard data-grid navigation and logical table semantics to the unit
  list, including stable cell focus across sorting, virtualized rows, search,
  detail-pane closure, definition-dialog return, and H, D, R, and Escape
  shortcuts for header and detail-pane round trips.
- Improved unit-list keyboard selection so arrow and page movement changes only
  provisional focus; Enter confirms the focused row, and explicit tree, detail,
  reveal, and grid-exit handoffs commit selection once before leaving the grid.
- Added read-only flow-node keyboard navigation using rendered spatial
  direction for arrow movement, N/RC flow-scope entry and return, and
  nested-jobnet expansion while preserving normal Tab traversal and viewport
  zoom.
- Added flow-viewer D, L, R, and Escape focus continuity for node details,
  selector scope actions, saved graph-node return, and missing-target fallback.
- Added shared unit-tree keyboard navigation with roving row focus, visible
  row Up/Down movement, Right/Left expand and parent navigation, Home/End
  boundaries, Enter/Space selection, and tree semantics in both viewers.
- Added equivalent viewer focus handoffs: Enter from a flow-tree row focuses
  the selected graph node, Enter from a list-tree row restores the selected
  grid cell, and L moves from either list-grid surface to its unit-tree row.
- Restored keyboard reachability for flow-tree sibling root-jobnet scopes:
  arrows can focus an out-of-scope eligible row and Alt+Enter opens that scope
  without selecting the disabled row.
- First-level flow-tree groups outside the active scope are also reachable with
  the arrow keys without becoming selectable or changing graph scope.
- Corrected flow-node action activation and graph Tab entry so native action
  buttons activate once, interactive descendants do not trigger graph
  traversal, and the graph surface remains a programmatic fallback.
- Added localized accessible names, state announcements, and React Flow
  keyboard instructions for English and Japanese, while preserving native
  link and button activation during viewer movement.
- Added non-color focus, selection, search, relationship, and scope cues for
  light, dark, and high-contrast themes in the list and flow viewers.
- Fixed list and flow searches being cleared immediately after submission,
  restoring list match cues and flow-node search highlighting.
- Aligned supported runtime semantic diagnostics with JP1/AJS3 version 13,
  including yearly schedule cycle ranges and complete file-monitoring condition
  forms, and measuring governed quoted file-name limits without serialization
  quotes, with QUEUE jobs included in end-judgment and retry checks and
  transfer-file parameters constrained by job context, and repeated event
  filters measured in their complete canonical form.
- Added a JP1/AJS semantic diff command that compares the active definition
  with a selected before definition, displays the Markdown report in VS Code,
  and copies the report only through an explicit copy action.
- Added a JP1/AJS editor-title entry for the semantic diff command.
- Added confirmation-required semantic diff report notes for supported
  condition, wait, timeout-removal, and conditional-relation changes.

## [1.16.0]

- Expanded privacy-conscious telemetry to include anonymous extension
  lifecycle, viewer readiness or close, viewer action, search outcome, and
  diagnostic, hover, performance, and WebAPI import workflow metadata.
- Improved viewer commands so table and flow viewers open in the active editor
  pane.
- Improved flow viewer investigation and node actions, including focused node
  details, relationship navigation, panel behavior, and minimap/search
  interaction refinements.
- Improved unit-list usability around search, navigation, detail display, and
  responsive viewer controls.
- Updated dependencies and package metadata to resolve dependency and security
  maintenance items.

## [1.15.1]

- Excluded local agent cache files from the published extension package.

## [1.15.0]

- Added broader editor diagnostics for JP1/AJS definition parameters, including
  job retry and end judgment settings, event sending and receiving jobs,
  schedule rules, file monitoring, transfer jobs, and execution-interval
  controls.
- Improved the flow viewer so selectable flow scopes are limited to root
  jobnets, and revealing a job group opens the first root jobnet while keeping
  the target highlighted.
- Stabilized expanded flow graph layout and search behavior for nested jobnets.
- Improved JP1/AJS WebAPI import beta handling for desktop-only execution,
  credential storage, HTTP status mapping, and malformed responses.
- Updated dependencies and security overrides.

## [1.14.0]

- Added read-only JP1/AJS WebAPI import as a beta command.
- Improved JP1/AJS3 version 13 parameter handling so table output and defaults
  better match the official definition reference.

## [1.13.1]

- Fixed flow-view nested expand/collapse layout so expanded panels stay
  compact, revealed children stay anchored near their parent, and surrounding
  nodes move with predictable offsets.
- Fixed collapse behavior so nested descendant expansion state is cleared when
  a parent jobnet is collapsed.

## [1.13.0]

- Expanded the flow viewer with inline nested jobnet expansion, including
  deeper nested scopes and more stable re-layout behavior.
- Added current-scope flow search that preserves space-containing queries,
  highlights all visible matches, and expands the ancestor hierarchy needed to
  reveal them while keeping focus on the first chosen result.
- Added explicit bridge actions between the unit list and flow viewer when the
  counterpart viewer is already open.

## [1.12.0]

- Refreshed the flow viewer presentation so the current node, ancestor chain,
  and root jobnet are easier to distinguish.
- Fixed flow-view layout overflow so the webview fits the available panel area
  without stray window scrollbars.
- Restored table-view scrolling behavior after the webview layout changes and
  corrected extra right-side whitespace in table-scroll mode.
- Continued aligning the repository with Specification-Driven Development by
  recording the remaining runtime-boundary and flow-graph follow-up decisions.

## [1.11.4]

- Introduced Specification-Driven Development documents under `docs/specs/` and
  aligned repository planning around `PLANS.md`.
- Added Codex repository guidance in `AGENTS.md`.
- Introduced a normalized AJS model and migrated unit-list and flow-graph
  application slices toward it.
- Extracted application-facing use cases for CSV export, unit definition,
  editor feedback, and telemetry boundaries.
- Added repeatable web-extension verification with `npm run test:web` and GitHub
  Actions automation.
- Refactored the table view so column groups consume application row/view data
  instead of direct `UnitEntity` wrapper accessors.
- Consolidated SDD use-case documents under `docs/specs/use-cases/`.

## [1.11.3]

- Update packages.

## [1.11.2]

- Update packages.

## [1.11.1]

- Fixed incorrect CSV output for the “Jump to Unit” entry.

## [1.11.0]

- Update packages.
- Refactored AjsFlowViewer.
- Added a feature to jump to the corresponding row when clicking the Previous unit.
- Added support for switching the current theme.
- Fixed MiniMap position in FlowView so it remains unaffected by sidebar visibility.
- Add telemetry events.

## [1.10.0]

- Refactored the application structure.
- WebviewPanel now closes automatically when the associated file is renamed.
- Update packages.

## [1.9.3]

- Fixed missing disposal of Diagnostic.
- Update packages.

## [1.9.2]

- Update packages.

## [1.9.1]

- Added the static analysis tool Qlty.

## [1.9.0]

- Added support for telemetory.
- The size of the extension has been reduced.

## [1.8.1]

- Incorporate Copilot’s feedback into the source code.
- Add parameter keys to Antlr and strictly modify the definitions.

## [1.8.0]

- Added Diagnostics API supports.
- Refactored AjsFlowViewer.

## [1.7.5]

- Revert the React version from 19 to 18.

## [1.7.4]

- Update packages.
- Refactored AjsTableViewer.
- Refactored AjsFlowViewer.
- Refactored csv export.
- Refactored UnitEntity.

## [1.7.3]

- Modified the object display format in AjsFlowViewer to make it more user-friendly.
- Refactored parameter.

## [1.7.2]

- Refactored FlowContents.
- Refactored custom nodes in React Flow.
- Refactored DisplayColumnSelector.
- Refactored UnitEntityDialog.
- Refactored TableContents.
- Refactored event.
- Refactored G
  - Refactored the week symbol properties for improved clarity.
- Fix and refactored J
  - Fixed the issue with the sd2 property.
  - Refactored the topN property for improved clarity.

## [1.7.1]

- Minor changes to AjsFlowView
- Refactored AjsTableViewr.

## [1.7.0]

- Added a feature to display in flow style.

## [1.6.0]

- The job list is now visible while the DisplayColumnSelector is active.
- Refactored AjsTableViewer.
- Refactored event handling.

## [1.5.4]

- Refactoring completed.
- Fixed several bugs.

## [1.5.3]

- Extended backward compatibility for Visual Studio Code from v1.82.0 to v1.75.0.
- Changed the package name from component to ui-component.
- Fixed several bugs.

## [1.5.2]

- Fixed the header position.

## [1.5.1]

- Changed the header position from sticky to fixed.

## [1.5.0]

- Resolved the flashing issue during the display of UnitEntityDialog.
- Adapted to the interface changes in the onRenderCallback.

## [1.4.0]

- Improved display performance.
- Refactoring completed.

## [1.3.0]

- Added support for web extensions.
- Fixed several bugs.

## [1.2.0]

- Updated so that all columns are included in the global filter.
- Changed the menu title.
- Refactoring and corrected a typo.

## [1.1.0]

- Extended backward compatibility for Visual Studio Code from v1.84.0 to v1.82.0.
- Added support for saving in CSV format.
- Changed the font color for default and inherited values to distinguish them
  from configured settings.

## [1.0.0]

- Initial release.
