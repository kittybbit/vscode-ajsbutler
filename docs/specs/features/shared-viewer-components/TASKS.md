# Feature Tasks for Shared Viewer Components

## Agent Brief

- SVC-S1 consolidates shared presentation and unit actions. SVC-S2 adds a
  session-wide search. SVC-S3 routes the common relationship action to the
  existing Flow visualization. See [SVC-1 through SVC-8](SPECS.md#requirements-and-acceptance).
- Preserve the existing runtime/test patch and standalone entry points.
  SVC-S2 deliberately aligns search policy across all entry points.
- SVC-S1 was published after independent review and Completion Approval.
  The post-publication correction passed independent review and received approval.
- SVC-S2 was committed and published after independent review and
  Completion Approval. The post-publication correction also passed its gates.

## Current state

- Lifecycle state: `SLICE_APPROVED`
- Feature kind: transient branch feature
- Base: `main` at `32dd8a6758afa76901ed863bfec8ed345ab0d6d2`
- First approved slice: SVC-S1
- Active slice: SVC-S3 on `codex/shared-viewer-components-relationships`.
- Next gate: SVC-S3 completion commit and layer 3 PR publication.
- Approved replan commit: `63fdddbe7f68aef480de152caf74e75785c4c24e`.
- SVC-S1 independent review: `Ready`, with no actionable findings, on
  substantive snapshot `cf187a77978ccd29a3dbbfb94adba4510846f2784254771ca4bc4702f807f68c`
  and reviewed metadata snapshot
  `51fe631c6e96f713f8e390f1b504b772bb027a504b9c3cf45c02458253f57eb2`.
- Revised plan review: `Ready for approval` on
  `463619727650ad2fd8c1810fb1d1bc67782c558da604bba98220e228a78b6314`.
  No actionable findings remain.
- Existing approved plan commit: `d5d273a80e92f73aac68f3d8297f660871fdd5ed`
- Prior approved plan review: `Ready for approval` on
  `26c0d93b797cc9e60be3bc0417532e44eef593a35192ffaa34d62754af746bfc`;
  see [original plan evidence](/private/tmp/ajsbutler-shared-viewer-plan.BFko4y/manifest.json).
- Prior implementation review: `Ready` on
  `db9dc9b845e3e30c3faea3b0ec69e445e783af7ace2111f4673bfd5fcb124af6`;
  see [implementation evidence](/private/tmp/ajsbutler-shared-viewer-evidence/correction2-final-manifest.json).
  This earlier review preceded the scoped SVC-S1 implementation and approvals.
- Superseded consolidation-only plan was independently `Ready for approval`
  on `f53b4c09e26136f40332a0a0364f10feed97396c29307c35436b463ed4abb3e7`.
  It was neither approved nor committed. See
  [plan evidence](/private/tmp/ajsbutler-shared-viewer-replan/manifest.json).
- Replan trigger: the user requires full search unification and integration
  of operations that can serve both views. Layout and duplicate removal
  alone do not satisfy the clarified feature.
- Revised planning evidence: [discovery and validation manifest](/private/tmp/ajsbutler-unified-search-replan/review-correction-manifest.json).

Apply the [Lifecycle State Contract](../../README.md#lifecycle-state-contract).

## Native Stack References

- Layer 1: SVC-S1 on `codex/shared-viewer-components` targets `main`.
  Layer 2: SVC-S2 on `codex/shared-viewer-components-search` targets layer 1.
  Layer 3: SVC-S3 on `codex/shared-viewer-components-relationships` targets
  layer 2. Each later layer starts from its predecessor's committed and
  published head after required exact-head CI and Cloud gates are green.
  Layer 1 is committed and published on
  [PR #361](https://github.com/kittybbit/vscode-ajsbutler/pull/361)
  at `447211da4238dc69eca566ea1212a079b023dbb7`.
  Verify, CodeQL and Qlty Cloud passed on that exact predecessor head.
  See [current predecessor gates](/private/tmp/ajsbutler-svc-s1-sol/cloud-correction/pr361-447211d-predecessor-gates.json).
  Layer 2 is committed and published on
  [PR #362](https://github.com/kittybbit/vscode-ajsbutler/pull/362) at
  `6ef9f119474eacce74a1747b77a269e091447644`. Verify, Qlty Cloud check,
  and Qlty Cloud fmt passed on that exact head. See
  [SVC-S2 predecessor gates](/private/tmp/ajsbutler-svc-s2-sol/cloud-correction/pr362-predecessor-gates.json).
  Layer 3 publication is pending.
- Following new Human Approval, Main stages only the three reviewed planning
  documents and approved gate annotations for the replan commit on layer 1.
  The existing product, changelog, and test changes remain unstaged. Verify
  the stage set and existing runtime/test hashes before and after the commit.
  Review all accumulated SVC-S1 changes against the replan commit; later
  layers use the exact preceding head.
- Feature Exit verifies the top layer contains all three approved changes.
  Update both README descriptions of current-scope Flow search to the
  same definition-wide policy. Propagate persistent search and
  relationship-focus navigation to the cross-view use case. Update Flow's
  use case for definition-wide result order and presentation-local search
  ownership; distinguish same-scope centering without zoom changes from a
  cross-scope reveal using the existing scope transition. Editing a
  query alone does not open a scope.
  Exact durable closure paths:
  - `README.md`
  - `README.en.md`
  - `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  - `docs/requirements/use-cases/uc-explore-flow-graph.md`

  Record each externally visible change in `CHANGELOG.md` on its layer.
  Propagation and deletion of the selected feature's three planning files
  are on the top layer and require separate closure review and approval.

- Carry approval, review, validation, and closure identities into the PR.
  Retain referenced artifacts beyond feature-folder removal. Refresh
  required GitHub and applicable Cloud checks on the closure head and obtain
  separate Human Merge Approval. Record the observed merge identity in the PR.
  No roadmap change for the delivered scope.

Apply [native stacks](../../README.md#github-standard-stacked-pull-requests).

## Human Approval

- Status: Approved for the revised implementation boundary.
- Approved at: approved in current conversation.
- Prior approval: granted in the current conversation for review identity
  `26c0d93b797cc9e60be3bc0417532e44eef593a35192ffaa34d62754af746bfc`
  and recorded in the original plan commit.
- Approved scope: SVC-S1, SVC-S2, and SVC-S3 with the exact per-slice paths
  below and the revised plan review identity above.
  Completion Approval per layer, closure and merge remain separate gates.

Apply [Human Approval](../../README.md#human-approval) and the
[approval-gated commit policy](../../README.md#approval-gated-commit-policy).

## Implementation Slice SVC-S1: Common Unified Viewer regions

- Lifecycle state: `SLICE_COMMITTED`
- Scope and value: stable viewer regions, shared presentation and common
  actions for List and Flow. Preserve existing search behavior during this
  slice so it is usable before SVC-S2.
- Acceptance: SVC-1 through SVC-5 and SVC-7 in
  [requirements](SPECS.md#requirements-and-acceptance). Only active controls
  are operable. Both views use the shared definitions named in Solution Shape.
- Stack layer: layer 1 above. After approval, verify the complete revised
  slice against the committed replan. Publish after independent review and
  explicit Completion Approval; GitHub and Cloud checks follow publication.
- Dependencies: the existing Unified Viewer handshake and stable-path
  reveal; the existing standalone entries. No new dependencies.

### Solution Shape

- The Unified Viewer presentation owns placement and active-mode exposure.
  Add `UnifiedViewerLayout.tsx` as the private composition for fixed toolbar,
  tree, detail, and central content regions. Share one `ViewerToolbar`
  component for MUI AppBar/Toolbar styling, semantic frame and layout.
  Render it once in the Unified Viewer with the mode-switch group before
  active search and controls. Each standalone header renders that same
  frame inline. Embedded headers supply controls and existing overlay
  ownership through the stable mode regions. Use existing MUI primitives,
  tokens, and regional labels; preserve wrapping and focus order.
- A shared, localized export control group in the toolbar contains the active
  view's copy/save controls. List owns CSV from its current rows and visible
  columns; Flow owns SVG/PNG from rendered nodes, edges, and graph scope.
  Formats, filenames, clipboard and save paths, host/browser fallbacks and
  availability remain adapter inputs. The shared group never invokes an
  inactive producer or constructs a hidden export view.
- Centralize the definition action label, icon, and availability
  presentation in the shared detail action construction. In Unified
  Viewer resolve the selected path against the existing definition DTOs
  and use one shell-owned definition dialog and lifecycle. Keep active
  viewer callbacks for selection and focus return; revision change or
  mode deactivation dismisses the dialog. Standalone retains its current
  local definition action placement and unavailable state.
- Route equivalent Open in List/Flow controls through the same
  mode-target action and stable-path switch at the shell for embedded
  views. Standalone keeps its host counterpart requests. Reuse the
  shared tree and detail controls for collapse and focus return.
  Scope-opening in Flow, table column profiles/counts, and graph viewport,
  minimap and nested-state controls keep their own renderer inputs.
  The current viewers have no equivalent source-jump/copy-path controls
  to consolidate. SVC-S3 addresses selected-unit relationship focus.
- In the embedded header, replace the search field's `32vw` cap with a
  responsive search row that has room for editable text, the result
  counter, previous and next, and clear. Let adjacent toolbar controls
  wrap without shrinking the search below that usable size. Keep the
  existing standalone search sizing.
- List and Flow retain their current controllers and view-model adapters.
  Extend the presentation-only `EmbeddedViewer` composition with stable
  targets for each mode's toolbar, tree, and detail. Use React DOM portals
  from each mode into the fixed layout, preserving its React context and
  component-local search text, tree expansion, and detail collapse.
  Keep existing `HeaderSearchControl`, `UnitTreeSelector`, and
  `SharedUnitDetailPane` in use. Separate mounted mode controls preserve
  mode-local state and can use the same component implementation.
- Share search result-counter formatting and previous/next accessibility
  labels in `headerSearchControlModel.ts`. List and Flow supply their
  existing mode-specific placeholder and helper text, matching logic,
  result order, navigation, and clear actions.
- Share comment, absolute-path and parent row assembly, relationship count
  rows, and the schedule/wait/nested status chip builders in
  `unitDetailPresentation.ts`. Use a small presentation input for common
  fields and existing pane row/chip types. Each mode supplies its current
  parent display value; Flow appends its search/focus chips, and existing
  selectors, labels, and action availability remain with the modes.
- Share the exact root-jobnet check via `unitTreeSelection.ts` in
  `TableContents`, `FlowSelector`, Unified Viewer mode availability,
  initial Flow scope selection, and the Flow toolbar's current-unit label.
  Tree components keep each mode's existing reveal and scope actions;
  the predicate only uses current presentation fields.
- Existing matching semantics, base controls, and display formatting are
  intentionally preserved where they differ. Do not add an orchestration
  service, generic layout framework, shared search controller, or cross-mode
  tree/detail state migration. Sharing another UI primitive would retain
  the duplicated policy and row construction; consolidating the controllers
  would widen state ownership and regression scope.
- Expose only the active mode's content in each common region. Keep
  inactive region content mounted but hidden, inert, and out of layout
  and the accessibility tree. Gate and dismiss body-portaled overlays on
  deactivation so they cannot escape the inactive region or restore focus
  to it. Keep the existing active-mode announcements and avoid moving
  focus away from a successful reveal or the unavailable-target fallback.
- Pass the mode's active flag through its header and the shared search
  control to the document-level Cmd/Ctrl+F listener in
  `HeaderSearchField`. Only the active input may install the listener and
  consume the event. A mounted inactive search field cannot prevent the
  default or focus its input. Standalone headers default to listening.
- Use the existing lazy Flow mount and measurable hidden graph layer in
  the central region. Keep selection/reveal, table virtualization, graph
  fit and viewport state with their mode. The shell coordinates layout;
  it does not translate JP1/AJS semantics or derive search state.
- Mode-local UI callbacks and existing DTOs are the only inputs. No new
  host message, command, outer API, theme system, service, or cross-mode
  controller. Conventional React portals are sufficient for layout
  ownership without moving mode state, adding an effect-based registration
  bus, or recreating components on every switch.
- The zero-exception architecture dependency test covers the cataloged
  rules. Independent review owns composition boundaries, focus/overlay
  lifetimes, framework sufficiency, and qlty disposition.
- Replan if retaining current behavior needs changes outside the listed
  modules, new shared state or JP1/AJS semantics, changed host contracts,
  or a change to validation coverage or the approval boundary.

### Impact and production readiness

- Direct: Unified Viewer region placement, active visibility and focus,
  responsive layout, shared toolbar frame, search navigation presentation,
  detail presentation, and tree root eligibility used by both modes.
- Transitive: standalone entry points consume the same contents; List
  column profiles, CSV, visible counts, virtualized scrolling and keyboard
  focus, and Flow scope, renderer fit, nested expansion, relationship focus,
  minimap and image requests must keep their behavior. Both modes keep
  their definition dialog, current query and result context.
- Edge cases: activate Flow for the first time, switch repeatedly during
  reveal, switch when the target or Flow is unavailable, and replace the
  document while either mode is inactive. Suppress stale selection details
  and overlay actions. Preserve applicable collapse, expansion and valid
  viewport or scroll context. Use the large-fixture round trip to cover
  hidden measurement and virtualized scrolling.
- Compatibility: keep desktop, web and `engines.vscode` `^1.75.0`.
  React portals and MUI stay inside browser-safe presentation. No parser,
  Node, generated output, manifest, bootstrap, domain, or telemetry schema
  change. Localize the export region and common-action labels in existing
  English and Japanese message catalogs.
  Preserve existing mode-specific host message and telemetry behavior.

### Exact proposed paths

Product and user-facing change record:

- `src/presentation/webview/editor/UnifiedViewerApp.tsx`
- `src/presentation/webview/editor/UnifiedViewerLayout.tsx` (new)
- `src/presentation/webview/editor/shared/embeddedViewer.ts`
- `src/presentation/webview/editor/shared/HeaderSearchControl.tsx`
- `src/presentation/webview/editor/shared/HeaderSearchField.tsx`
- `src/presentation/webview/editor/shared/headerSearchControlModel.ts`
- `src/presentation/webview/editor/shared/ViewerToolbar.tsx` (new)
- `src/presentation/webview/editor/shared/unitDetailPresentation.ts` (new)
- `src/presentation/webview/editor/shared/unitTreeSelection.ts`
- `src/presentation/webview/editor/ajsTable/TableContents.tsx`
- `src/presentation/webview/editor/ajsTable/Header.tsx`
- `src/presentation/webview/editor/ajsTable/DisplayColumnSelector.tsx`
- `src/presentation/webview/editor/ajsTable/UnitListDetailPanel.tsx`
- `src/presentation/webview/editor/ajsFlow/FlowContents.tsx`
- `src/presentation/webview/editor/ajsFlow/Header.tsx`
- `src/presentation/webview/editor/ajsFlow/FlowSelector.tsx`
- `src/presentation/webview/editor/ajsFlow/flowHeaderPresentation.ts`
- `src/presentation/webview/editor/ajsFlow/flowNodeDetailPresentation.ts`
- `src/presentation/webview/editor/ajsFlow/FlowNodeDetailPanel.tsx`
- `src/presentation/webview/editor/ajsFlow/useFlowViewerEffects.ts`
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`
- `src/presentation/webview/editor/UnitDefinitionDialog.tsx`
- `CHANGELOG.md`

Restrict the column selector and definition dialog paths to embedded overlay
dismissal/focus handling and Unified dialog ownership. Restrict SVC-S1
search changes to embedded sizing, shortcut eligibility, and canonical
navigation labels/counter formatting. Keep existing matching behavior
in Unified Viewer and both standalone viewers through SVC-S1. SVC-S2
migrates all three entry points to the shared policy.
Restrict the changelog edit to the observable Phase 2 change.

Validation support:

- `src/test/suite/unifiedViewerIntegration.test.tsx`
- `src/test/suite/tableShellIntegration.test.ts`
- `src/test/suite/flowContentsIntegration.test.ts`
- `src/test/support/unifiedViewerWorkbench.ts`
- `src/test/suite/flowNodeDetail.test.ts`
- `src/test/suite/showUnitDefinitionInteraction.test.ts`

SDD record updates during the slice are limited to this feature's
`TASKS.md` and `TRACEABILITY.md`. No other feature is in scope.

### Required validation

- For SVC-5, independently inspect definitions and direct call sites:
  one shared toolbar implementation used by Unified Viewer and both
  standalone headers; one navigation-label/counter builder; one shared
  builder per detail row/count/chip group; one root-jobnet predicate at the
  five named presentation consumers. The duplicate definitions in
  those consumers must be removed. Count feature-specific overlaps disposed
  and verify the remaining mode-specific UI roles; total line count alone
  cannot establish this acceptance.
- Add assertions for a single toolbar frame that retains its identity and
  contains the mode switch and active controls in Unified Viewer, plus
  one inline frame for each standalone path. Exercise common accessible
  navigation labels and result counts alongside mode-specific controls.
  Check shared detail ordering, localized labels, comment fallback,
  zero relationship counts and chip activity, preserving parent values and
  Flow-only affordances. Cover root-jobnet eligibility and use existing
  tree scope activation, keyboard and round-trip tests for distinct mode
  behavior. Assert unchanged copy/save payload and availability for CSV,
  SVG and PNG under the common export group. Exercise identical Unified
  definition enablement, keyboard and pointer action, focus return,
  replacement/dismissal, and mode-target navigation without host requests.
  Keep intermediate independent search state and overlay dismissal coverage
  until superseded by SVC-S2.
- Add integration coverage before the structural change. Exercise common
  region identity across both modes, one accessible tree/search/details
  context, independent search and detail/tree state, active-only actions,
  stale-state prevention on document replacement, and standalone inline
  composition. Preserve existing tests for navigation, counts, scope,
  profiles, clipboard, and export; exercise expected requests without
  changing payloads or sending a standalone navigation request from the
  Unified Viewer.
- After both modes have mounted, use the platform's Cmd/Ctrl+F shortcut
  in each direction of a mode round trip. Verify the active input receives
  focus and the inactive field does not receive a focus request or consume
  the shortcut. Preserve the shortcut in both standalone views.
- Extend the existing shared Workbench exercise to cover active-region
  focus order, collapse/expand and focus return, and overlay isolation.
  At a webview width of 420 CSS px, submit a query with multiple matches
  in each mode. Verify a visible editable input at least 96 CSS px wide,
  a visible result count, and reachable previous, next and clear buttons.
  Exercise keyboard navigation and confirm button activation changes or
  clears the results without clipping or covering the controls. Check the
  common regions in VS Code High Contrast.
  Run with the established automated macOS Desktop Stable, macOS Desktop
  1.75.0, and headless Chromium Web runners. Preserve current viewport,
  large-input, missing-target and keyboard reveal assertions. If a required
  runner cannot execute, record the coverage as Missing and return to Main.
- Run `rtk pnpm run build`, `rtk pnpm exec tsc -p tsconfig.test.json`, and
  `rtk pnpm exec webpack --config webpack.web-test.config.js --mode production`
  with the existing automated suites, including architecture dependency,
  bundle and web smoke. The established `rtk pnpm test` covers those commands
  and all three hosts. Record the three host results and architecture
  outcome separately. Required Verify and Qlty Cloud checks on the published
  PR head are separate from local host validation.
- Capture baseline/final full-repository qlty evidence and final aggregate
  under the [Quality Contract](../../validation.md#quality-contract).
  Run Markdown lint on changed Markdown paths plus link, scope, state,
  traceability, and diff checks. At Feature Exit validate durable documents
  against the acceptance with standard changed-document checks.
- The shared embed composition crosses both mode contents. Review its
  portal, focus and visibility integration specifically. The approved scope
  avoids changes to shared host contracts, extension entry points and
  parser/configuration surfaces.

### Implementation record

- Implemented SVC-1 through SVC-5 and SVC-7 within the approved layer 1
  paths. See [traceability](TRACEABILITY.md) and the
  [validation manifest](/private/tmp/ajsbutler-svc-s1-sol/implementation-manifest.json)
  for the exact changed-path set, including untracked additions.
- Approved comparison commit `63fdddbe7f68aef480de152caf74e75785c4c24e`.
  Substantive snapshot
  `cf187a77978ccd29a3dbbfb94adba4510846f2784254771ca4bc4702f807f68c`.
  This status record has a separate metadata diff and scope validation.
- Solution Shape. One `ViewerToolbar` frames the Unified Viewer and each
  standalone header. The common export group exposes mode-owned commands.
  React portals place the active mode's controls while retaining its
  local state. MUI tooltips stay in that mode's toolbar target. Existing
  profile and graph menus close on deactivation.
- One common search navigation formatter serves the two current searches.
  Three detail builders share unit information rows, relationship counts,
  and status chips. One root-jobnet predicate serves the five planned
  presentation consumers. A shared definition action and mode-target
  action retain the standalone placement and host requests. The shell
  resolves the definition DTO by stable path, owns the dialog lifetime,
  and restores focus on ordinary dismissal. List and Flow retain their
  existing search, tree, detail, viewport, and export producers.
- `rtk pnpm test` passed production build, test TypeScript, web test bundle,
  macOS Desktop Stable, macOS Desktop 1.75.0, and headless Chromium Web.
  Architecture dependency rules reported zero violations. The Workbench
  checks cover 420 CSS px search, High Contrast, state retention, overlay
  isolation, and focus recovery.
- Full Qlty aggregate passed. Full-repository SARIF showed no new or
  worsened findings. The aggregate formatted this approved record path.
  Three unchanged full-scan findings remain in baseline files.
- Production readiness confirmed by independent review. The main risk is
  cross-mode portal visibility, overlay dismissal, and focus ordering.
  The local evidence includes both standalone entries, repeated switches,
  unavailable targets, and revision replacement. Current-head Verify and
  Qlty Cloud checks follow publication.
- Completion Approval: Approved in the current conversation for the exact
  independently reviewed SVC-S1 patch and its 31 paths, including the
  completion commit and PR publication. Main published that approval in
  `d3bd8cc17570c97145b0a0e1da90d2bdb6605910` on
  [PR #361](https://github.com/kittybbit/vscode-ajsbutler/pull/361).

### Post-publication correction

- Qlty Cloud reported four returns in `resolveNextCurrentUnitId` on the
  published head. See the
  [PR finding](https://github.com/kittybbit/vscode-ajsbutler/pull/361#issuecomment-7604057160).
  The Flow resolver now has one exit for the initial root scan. It still
  preserves an existing previous scope, returns no scope when that ID is
  gone, and takes the first eligible root in map order on initial load.
- Solution Shape. Flow keeps the same presentation resolver, validated
  document index, and shared root-jobnet predicate. Acceptance, dependency
  direction, and validation coverage are unchanged.
- The
  [correction manifest](/private/tmp/ajsbutler-svc-s1-sol/cloud-correction/manifest.json)
  records the correction base `d3bd8cc17570c97145b0a0e1da90d2bdb6605910`
  and the substantive snapshot
  `1ec58fc04b9c1318d5c580e1e782e7a897269f7cd34c6ae7a08978806f8c5660`.
  The original approvals, check failure, and review identities are retained.
- Qlty aggregate and the full SARIF comparison passed against the approved
  SVC-S1 baseline. The return-count finding disappeared. The production
  build, test TypeScript, web bundle, macOS Desktop Stable, macOS Desktop
  1.75.0, headless Chromium Web, and zero-violation architecture test passed.
- Independent re-review: `Ready`, with no actionable findings, on the
  substantive snapshot above and reviewed metadata snapshot
  `19e5e796da5713bd2fa8fa17b31fe649859a4ae119957217f0ba5463e05edf56`.
- Scoped Completion Approval was explicitly granted in the current
  conversation for the two reviewed correction paths on the published head,
  including the correction commit and PR #361 update.
  Main committed and published the reviewed correction at
  `447211da4238dc69eca566ea1212a079b023dbb7`. The failed findings on the
  preceding head were superseded by passing exact-head gates above.

## Implementation Slice SVC-S2: Search the loaded definition

- Lifecycle state: `SLICE_COMMITTED`
- Value and acceptance: deliver SVC-6 through one canonical search used by
  Unified Viewer and standalone List/Flow. Unified mode switches share one
  session; standalone panels are independent. Retain SVC-1 through SVC-5
  and SVC-7. Dependency: SVC-S1 committed/published and exact-head gates
  green; no hidden Flow initialization.
- Layer: layer 2 and its comparison base in Native Stack References.
- Keep the three entry points in the same search slice. Introducing the
  canonical matcher without switching all consumers would leave two
  observable search policies. The broad boundary is limited to search
  replacement, navigation wiring, and superseded search fixture contracts.

### SVC-S2 Solution Shape and impact

- Add a pure application search function in `searchDefinitionUnits.ts`.
  Consume the existing unit DTO tree; return ordered stable paths and names.
  Match each literal substring against individual fields, preserving
  internal whitespace and treating punctuation as literal. Visit children in
  input order using an iterative stack and evaluate each stable path at most
  once per query. Consume accepted, validated document data and avoid
  deriving results from TanStack or graph projection state. Bound output
  by the number of units, memoize by document/revision and normalized query,
  and avoid recomputation on a view switch or moving the cursor.
- A single `useViewerSearch.ts` controller owns submitted query and current
  path. Instantiate it once in the Unified shell and once per standalone
  panel. Use the same existing `HeaderSearchControl` in every entry point
  for draft text, shortcut and events; in Unified it stays mounted across
  mode changes. Standalone List uses its normalized List unit tree; Flow
  uses the validated Flow document's complete `rootUnits`. Both DTO inputs
  include the same name/path/comment/parameter fields. Shared query and
  result DTOs need no mode flags, projected-cell data or parser data.
  Enter submits a changed normalized query or moves next on the same one;
  Shift+Enter moves previous for the same query. A changed query selects
  first even with Shift+Enter. Blur submits changes without moving the
  cursor for an unchanged query. Clear and whitespace reset; previous/
  next wrap. Idle, no results, and unavailable targets use distinct
  localized feedback and the existing announcement infrastructure. Share
  document-scope placeholder and result notices across all entry points.
  Standalone headers keep one active field per panel. Embedded List and Flow
  mount no search fields and render only the shell's result projection.
- Use a revision-bound, latest-request stable-path reveal through
  `EmbeddedViewer`. Mode switches with a current result reveal that same
  path when possible, otherwise preserve result, index and graph context
  with an announcement. A deliberate unit selection or counterpart action
  retains existing navigation and does not alter the search cursor. The
  existing Flow resolver may choose a valid descendant jobnet scope for a
  group if the original result can still be revealed in the tree; do not
  substitute the descendant as the search result. Failed reveals never
  skip results. If a List filter hides the target, retain the filter and
  same current result with the unavailable notice. A mode switch with no
  current match keeps existing selection/navigation behavior.
- On a valid revision, recompute using the submitted query, keeping the
  current match if still present; use the first remaining match if the
  current path is removed. Put the result projection and counter on the
  same revision. Suppress stale callbacks and stale detail on document
  replacement; do not steal focus on passive refresh. A delivered
  `CHANGE_DOCUMENT` with `null` clears the accepted document and stale
  matches, retains typed and submitted text, and shows unavailability
  until the next accepted definition. Existing `viewerHostMessages.ts`
  validation and `viewerEventBridge.ts` dispatch reject malformed
  envelopes before delivery; no revision, selection, query, result, or
  cursor changes. Keep transport unchanged. An accepted searchable
  definition remains searchable when its active renderer cannot reveal a
  particular result.
- Pass read-only result membership/current path into List and Flow
  adapters for row selection and node decoration. Table row emphasis is
  based on membership; any cell emphasis only annotates matching display
  text in a matched row and never changes membership. Flow shows matching
  and current nodes only where rendered. Revealing a standalone Flow
  result may move to another scope through the existing resolver. Keeping
  old visible-cell and current-scope engines would produce different
  answers for the same definition, so remove their matching, cursor and
  announcement paths. Retain Flow reveal scope/focus and Table grid focus
  independently of search cursor. Delete retired search-only helpers and
  tests where covered by the shared boundary; keep reducer coverage for
  standalone and embedded host reveal, keyboard, and viewport behavior.
  Avoid package/lockfile and DTO-projection changes unrelated to matching.
- Record a new normalized, nonempty submitted query once via the existing
  cataloged viewer search event for the submission mode. Do not emit on
  switch, refresh, clear or cursor navigation; send no query, path or
  definition content. No host message, lifecycle API, parser, or dependency
  change. Single shared controller in Unified Viewer is needed for one
  cursor and avoids dual matchers synchronizing from incompatible inputs.

### SVC-S2 exact proposed paths

- `src/application/viewer-search/searchDefinitionUnits.ts` (new)
- `src/presentation/webview/editor/shared/useViewerSearch.ts` (new)
- `src/presentation/webview/editor/UnifiedViewerApp.tsx`
- `src/presentation/webview/editor/UnifiedViewerLayout.tsx`
- `src/presentation/webview/editor/shared/embeddedViewer.ts`
- `src/presentation/webview/editor/shared/HeaderSearchControl.tsx`
- `src/presentation/webview/editor/shared/headerSearchControlModel.ts`
- `src/presentation/webview/editor/ajsTable/Header.tsx`
- `src/presentation/webview/editor/ajsTable/TableContents.tsx`
- `src/presentation/webview/editor/ajsTable/VirtualizedTable.tsx`
- `src/presentation/webview/editor/ajsTable/tableSemanticRenderer.tsx`
- `src/presentation/webview/editor/ajsTable/tableModel.ts`
- `src/presentation/webview/editor/ajsTable/tableViewerData.ts`
- `src/presentation/webview/editor/ajsTable/tableSearchController.ts`
- `src/presentation/webview/editor/ajsTable/tableSearchState.ts`
- `src/presentation/webview/editor/ajsTable/globalFilter.ts`
- `src/presentation/webview/editor/ajsFlow/Header.tsx`
- `src/presentation/webview/editor/ajsFlow/FlowContents.tsx`
- `src/presentation/webview/editor/ajsFlow/FlowGraphCanvas.tsx`
- `src/presentation/webview/editor/ajsFlow/flowHeaderPresentation.ts`
- `src/presentation/webview/editor/ajsFlow/flowInteractionController.ts`
- `src/presentation/webview/editor/ajsFlow/flowSearch.ts`
- `src/presentation/webview/editor/ajsFlow/flowSearchState.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowSearchState.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowViewerEffects.ts`
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`
- `CHANGELOG.md`
- `src/test/suite/searchDefinitionUnits.test.ts` (new)
- `src/test/suite/flowInteractionController.test.ts`
- `src/test/suite/flowSearch.test.ts`
- `src/test/suite/flowSearchController.test.ts`
- `src/test/suite/flowSearchState.test.ts`
- `src/test/suite/tableSearchController.test.ts`
- `src/test/suite/tableSearchState.test.ts`
- `src/test/suite/ajsTableGlobalFilter.test.ts`
- `src/test/suite/ajsTableHeader.test.ts`
- `src/test/suite/tableViewerData.test.ts`
- `src/test/suite/flowScopeState.test.ts`
- `src/test/suite/flowViewerController.test.ts`
- `src/test/suite/flowViewerEffects.test.ts`
- `src/test/suite/accessibilityDom.test.tsx`
- `src/test/fixtures/accessibilityDeepTreeBrowser.tsx`
- `src/test/suite/unifiedViewerIntegration.test.tsx`
- `src/test/suite/tableShellIntegration.test.ts`
- `src/test/suite/flowContentsIntegration.test.ts`
- `src/test/support/unifiedViewerWorkbench.ts`

### SVC-S2 required validation

- Pure application boundary: case, trimming, literal punctuation, empty
  query, name/path/comment/parameter matches, field isolation, root and
  child order, one match per path across overlapping fields, duplicate
  handling, and large/deep fixture traversal. Index build remains outside
  mode-switch and navigation work.
- Unified integration: one input and shortcut after both modes mount; same
  query/count/order/current result over both switch directions; next/
  previous wrap and clear; search with columns hidden, filters/sort and
  graph scope changed; target outside graph scope, unsupported target,
  no available Flow view, empty results, rapid request/switch, and valid
  refresh with retained or removed matches. Through the real event bridge,
  deliver a null document and verify stale matches clear with query
  retained and recomputed on recovery; deliver a malformed envelope and
  verify the previous document and search session stay intact. Check existing
  selection focus, inactive overlays, and current-view telemetry counting
  without payload data. Update assertions that previously required two
  mounted search controls; preserve all other still-applicable SVC-S1 contracts.
- Open the same definition through both standalone commands and Unified.
  Assert the same literal fields, ordered results and navigation, including
  across rendered columns and Flow scopes. Verify independent standalone
  panels do not share sessions. Check Flow host reveal still reaches its
  exact target and graph viewport; explicit search navigation retains
  its own cursor. Assert that editing text does not move scope, that a
  same-scope search reveal preserves zoom, and that a cross-scope match
  uses the existing scope transition. Assert all three entry points use the
  common matcher and controller and no superseded matcher remains reachable.
- Run SVC-S1 host/build/architecture and quality validation on this layer's
  patch, including Workbench keyboard/420 CSS px and High Contrast.
  Existing standalone entry points, render behavior and export actions
  remain covered; old result-order and scope assertions are replaced
  with canonical-policy assertions.

### SVC-S2 Implementation record

- Implemented SVC-6 within the approved layer 2 paths. The
  [validation manifest](/private/tmp/ajsbutler-svc-s2-sol/review-correction/implementation-manifest.json)
  indexes the 49 changed paths and the acceptance evidence alongside
  [traceability](TRACEABILITY.md). The comparison base is
  `447211da4238dc69eca566ea1212a079b023dbb7`.
  The substantive snapshot is
  `f331eec8b4613a5b4318cd5f40303d731c1fe03587a2e014d96ec2ceca45b3fd`.
- Solution Shape. The application matcher owns literal unit matching and
  definition pre-order. The presentation search controller owns the
  submitted query, stable-path cursor, result membership and feedback.
  Unified Viewer mounts one control outside the mode-specific toolbars.
  Each standalone panel owns one session. Both renderers project the same
  result membership, and revision-bound requests feed the existing path
  reveal and viewport behavior. The older scope and visible-cell matchers,
  their state and duplicate announcements were removed.
- Builds, test TypeScript, native macOS Desktop Stable, Desktop 1.75.0 and
  headless Chromium Web passed under `rtk pnpm test`. The architecture
  dependency test reported zero violations. The Workbench exercises the
  three viewer commands on equivalent definitions, including keyboard and
  narrow/high-contrast Unified Viewer behavior.
- Qlty aggregate passed. The official full-repository SARIF comparison
  against the exact SVC-S1 head found no new or worsened records.
  Existing Flow reducer complexity and return counts decreased.
- Reveal and viewport behavior during cross-mode and cross-scope navigation
  are the main production risks. The local suite exercises retained scope,
  unrenderable paths, passive refresh and telemetry without content.
  `engines.vscode` remains `^1.75.0`. Verify, CodeQL and Qlty Cloud on
  the exact layer 2 PR head follow publication.
- Independent re-review: `Ready`, with no actionable findings, on
  substantive snapshot `f331eec8b4613a5b4318cd5f40303d731c1fe03587a2e014d96ec2ceca45b3fd`
  and reviewed metadata snapshot
  `699759dcb83aa290c694dd243105aea2bf90b8d24c7d399e56af547544f5d3e3`.
- Completion Approval was granted in the current conversation for the
  exact reviewed 49-path SVC-S2 patch, its completion commit and layer 2 PR
  targeting the branch of PR #361.

### SVC-S2 review corrections

- The initial [implementation evidence](/private/tmp/ajsbutler-svc-s2-sol/implementation-manifest.json)
  remains available. Independent review of the initial patch identified
  collapsed-tree search reveal, standalone Flow dialog lifetime, and
  missing coverage for ordered and rapid search navigation.
- Solution Shape. A Flow job-group search result uses the existing
  exact selector focus request, which opens a collapsed rail and focuses
  the group while retaining its search position. Standalone Flow presents
  a definition dialog only for the accepted revision that opened it.
  Rejected envelopes preserve that revision and its search session.
- Added checks for a focused group at 420 CSS px, standalone dialog
  retention on malformed input and dismissal on replacement or null,
  rapid result/mode changes, refresh preserving a non-first path after
  reordering, List sort and hidden-comment order, and a single Flow search
  event without content. Refreshed the full host, documentation and Qlty
  checks for the corrected substantive snapshot above.

### SVC-S2 post-publication correction

- Main published the approved SVC-S2 implementation at
  `a1e982768361a0c9c3dcf97aeae4dbe36b60ea09` on
  [PR #362](https://github.com/kittybbit/vscode-ajsbutler/pull/362).
  Qlty Cloud flagged 15 returns in
  `reduceFlowInteractionState` on that head.
  See the [PR finding](https://github.com/kittybbit/vscode-ajsbutler/pull/362#issuecomment-7621997739).
- Solution Shape. The exhaustive Flow reducer dispatches once through
  a typed table of its existing 15 handlers. The same controller and
  action types compute the same transitions.
- The [Verify run](https://github.com/kittybbit/vscode-ajsbutler/actions/runs/48792140729/job/150007723242)
  closed the VS Code 1.75.0 window during the Workbench parity test,
  consistent with the smoke watchdog. The Workbench now
  reselects one source tab for all three viewer commands, avoiding
  repeated editor setup while retaining the full result-order assertions.
- The
  [correction manifest](/private/tmp/ajsbutler-svc-s2-sol/cloud-correction/implementation-manifest.json)
  records the focused comparison against the published head and the
  full layer comparison against `447211da4238dc69eca566ea1212a079b023dbb7`.
  The corrected substantive snapshot is
  `dcf834e47542ac0ffbfd74dd7eecf5443653696edec7110768609e27f95ed2ff`.
- Qlty aggregate and official full SARIF passed. The return-count
  and complexity findings disappeared. The production build, test TypeScript, macOS
  Desktop Stable, Desktop 1.75.0, headless Chromium Web and zero-violation
  architecture checks passed on the corrected content.
- Independent re-review: `Ready`, with no actionable findings, on
  substantive snapshot `dcf834e47542ac0ffbfd74dd7eecf5443653696edec7110768609e27f95ed2ff`
  and reviewed metadata snapshot
  `e29024b7b83844658c55a6917a65d728543e788f43fdb8295ec5eed3de464357`.
- Scoped Completion Approval was granted in the current conversation for
  the three reviewed correction paths, correction commit, and PR #362 update.

## Implementation Slice SVC-S3: Open relationship focus from either mode

- Lifecycle state: `SLICE_APPROVED`
- Value and acceptance: SVC-8 adds the common entry action to selected
  List units with usable Flow context and preserves Flow's graph action.
  Keep all earlier acceptance, including any current search result.
- Dependency: SVC-S2 committed/published and exact-head gates green.
  Uses the shared definition/path action boundary from SVC-S1 and
  revision-bound reveal from SVC-S2. Layer 3 owns final integrated head.

### SVC-S3 Solution Shape and impact

- Extend the existing embedded navigation request with one optional intent
  for relationship focus; shell routes the action by selected stable path
  to Flow and owns cancellation on a newer request, document revision,
  or mode deactivation. Reuse the established resolver and reveal
  selection path. Only after exact target selection and matching graph
  node are present in the current scope, request enabled relationship focus
  from the existing Flow state hook. Consume once after scope reset;
  enable idempotently instead of toggling. Confirm completion for the
  latest request only. On failed reveal, absent graph node or unavailable
  Flow, announce once, keep search context, and do not enable focus on any
  other unit. A graph target cannot succeed by merely selecting a fallback
  jobnet or group in the tree.
- The List action uses an exact selected unit and current graph availability
  when known; an unprovable target follows the same unavailable handling,
  without building Flow in the background. Existing standalone List and
  Flow affordances, Flow focus toggles, edge/node filtering and scope
  reset continue. Use the existing graph computation and current selection,
  with no new relationship calculations, host commands, or services.
- The effect starts only in active Flow. Split completion/rejection in
  existing controller/hooks and reuse the existing mount and document
  gates. Keep focus restoration and stale overlay handling. Preserve
  existing user graph scope and input if there is no legal Flow reveal.

### SVC-S3 exact proposed paths

- `src/presentation/webview/editor/UnifiedViewerApp.tsx`
- `src/presentation/webview/editor/shared/embeddedViewer.ts`
- `src/presentation/webview/editor/shared/unitDetailPresentation.ts`
- `src/presentation/webview/editor/ajsTable/TableContents.tsx`
- `src/presentation/webview/editor/ajsTable/UnitListDetailPanel.tsx`
- `src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowFocusModeState.ts`
- `src/presentation/webview/editor/ajsFlow/FlowContents.tsx`
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`
- `CHANGELOG.md`
- `src/test/suite/unifiedViewerIntegration.test.tsx`
- `src/test/suite/tableShellIntegration.test.ts`
- `src/test/suite/flowContentsIntegration.test.ts`
- `src/test/support/unifiedViewerWorkbench.ts`

### SVC-S3 required validation

- Reveal and enable once from a List-selected graph node when Flow mounts
  lazily and when already mounted, including cross-scope selection.
  Assert visible existing relationship effect and current search retention.
  Exercise repeated action, unsupported tree-only target, unavailable
  Flow, document refresh, intervening ordinary reveal, and quick switching.
  Verify disabled or unavailable feedback and no focus effect on another
  unit. Keep standalone and Flow's native toggle behavior.
- Run the same host/build/architecture and quality gate as SVC-S1 against
  the exact layer base; close only after final top-head checks and review.
  All later slices may update only their listed paths and the selected
  feature's `TASKS.md` and `TRACEABILITY.md`.

### SVC-S3 implementation record

- Implemented [SVC-8](TRACEABILITY.md) on the published SVC-S2 head
  `6ef9f119474eacce74a1747b77a269e091447644`. The substantive snapshot is
  `e935f1856c97cb17c9e5f81ccd87b49ea3c40ec580a49e90caf0635d377c4daa`. The
  [implementation manifest](/private/tmp/ajsbutler-svc-s3-sol/review-correction/implementation-manifest.json)
  links the exact review patch, approved paths, host and Qlty artifacts,
  and separately validated gate metadata.
- Solution Shape. The List detail action shares the unit action presentation
  and queues an optional relationship intent with the selected absolute path
  and accepted document revision. Unified Viewer owns the latest request and
  clears it on replacement or deactivation. Active Flow runs the existing
  resolver. It uses its current graph or the existing expanded graph builder
  to verify that the exact target is renderable before applying the reveal.
  The focus hook waits for the exact selected node in the revealed graph
  scope, then enables the existing focus mode once, after scope reset.
  Unavailable targets are announced without moving to a substitute, and
  search state and ordinary navigation use their established paths.
- Direct impact is limited to the Unified shell and its embedded List and
  Flow controllers, shared detail action presentation, localized messages,
  and the changelog. The new integration and Workbench assertions verify
  lazy and mounted Flow, repeat enable, cross-scope selection, dimming of
  unrelated nodes, preserved search, unavailable Flow and tree-only
  targets, rapid cancellation, and standalone controls.
- The substantive patch changes these files.
  - `CHANGELOG.md`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/ajsFlow/useFlowFocusModeState.ts`
  - `src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`
  - `src/presentation/webview/editor/ajsTable/TableContents.tsx`
  - `src/presentation/webview/editor/ajsTable/UnitListDetailPanel.tsx`
  - `src/presentation/webview/editor/shared/embeddedViewer.ts`
  - `src/presentation/webview/editor/shared/unitDetailPresentation.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/flowContentsIntegration.test.ts`
  - `src/test/suite/tableShellIntegration.test.ts`
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`
- The production build, test TypeScript, browser test bundle,
  macOS Desktop Stable and Desktop 1.75.0, and headless Chromium Web
  passed. The architecture dependency test reported zero violations.
  Qlty aggregate passed and the full SARIF comparison had no new or
  worsened findings. See the implementation manifest for the command
  evidence and changed-document checks.
- Graph scope, exact selection and request cancellation are the
  main interaction risks. The tests cover each and verify the existing
  standalone toggles. The VS Code minimum remains `^1.75.0`. Exact-head
  Verify and Qlty Cloud follow publication.
- The first independent review found a gap in post-queue cancellation coverage.
  The Flow integration test now queues a validated cross-scope reveal against
  the prior graph and publishes the exact graph after a newer request, an
  accepted revision, or deactivation. It verifies no enable or completion in
  each case and one enable and completion for the current request. Each
  individual guard removal failed the corresponding assertion in a separate
  in-memory verification. Product behavior is unchanged. The
  [initial implementation evidence](/private/tmp/ajsbutler-svc-s3-sol/implementation-manifest.json)
  remains available.
- Independent re-review: `Ready`, with no actionable findings, on
  substantive snapshot `e935f1856c97cb17c9e5f81ccd87b49ea3c40ec580a49e90caf0635d377c4daa`
  and reviewed metadata snapshot
  `220e115b98545758723d9f2397e9c4a92f6edecbbafaa564c10a2dec6d780fde`.
- Completion Approval was granted in the current conversation for the exact
  reviewed 16-path SVC-S3 patch, its completion commit, and the layer 3 PR
  targeting PR #362's branch.

### Validation index

- Prior scoped worktree and host results remain linked in Current state.
  Preserve relevant tests and use prior results only when checked
  inputs, coverage, comparison base, and tool conditions still match.
- Record each layer's required validation and independent review on its
  exact diff. Run changed-document validation and qlty before review
  according to the applicable surfaces. Each later layer captures baseline
  against its own exact predecessor; no earlier PASS transfers by default.
- Revised Human Approval is recorded and the planning commit is complete.
  Completion and publication proceed by layer after independent review.

Apply the [Evidence Contract](../../evidence.md#evidence-contract) and the
[Correction Loop](../../validation.md#correction-loop-for-deterministic-failures).
