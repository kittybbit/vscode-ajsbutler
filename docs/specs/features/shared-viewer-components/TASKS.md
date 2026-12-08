# Feature Tasks for Shared Viewer Components

## Agent Brief

- Slice SVC-S1 gives List and Flow fixed toolbar, unit-tree, and detail
  regions in one Unified Viewer. See [SVC-1 through SVC-4](SPECS.md#requirements-and-acceptance).
- Preserve JP1/AJS selection and scope rules, per-mode display and search
  state, and standalone behavior. Use the slice boundaries and checks below.
- Human Approval covers SVC-S1. Begin implementation after the plan commit.

## Current state

- Lifecycle state: `PLAN_APPROVED`
- Feature kind: transient branch feature
- Base: `main` at `32dd8a6758afa76901ed863bfec8ed345ab0d6d2`
- Next gate: commit the approved planning package.
- Plan review: `Ready for approval` on
  `26c0d93b797cc9e60be3bc0417532e44eef593a35192ffaa34d62754af746bfc`.
  No actionable findings remain. Plan commit is pending.
- Planning evidence: [validation manifest](</private/tmp/ajsbutler-shared-viewer-plan.BFko4y/manifest.json>).

Apply the [Lifecycle State Contract](../../README.md#lifecycle-state-contract).

## Native Stack References

- Layer 1: SVC-S1 on `codex/shared-viewer-components`, targeting `main`
  at the comparison base above. No predecessor PR. Plan commit, layer
  head, PR URL, and current-head check results pending.
- Final feature identity: layer 1 plus the reviewed closure projection on
  the same branch and PR. The top-layer head and closure identity are pending.
- Feature Exit: evaluate cross-mode acceptance and evidence, then propagate
  the visible workflow to the first three paths below. The visible change
  also requires a changelog entry in SVC-S1. The closure projection includes
  these durable paths and exact temporary removals, subject to independent
  closure-patch review and Closure Approval:
  - `README.md`
  - `README.en.md`
  - `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  - remove `docs/specs/features/shared-viewer-components/SPECS.md`
  - remove `docs/specs/features/shared-viewer-components/TASKS.md`
  - remove `docs/specs/features/shared-viewer-components/TRACEABILITY.md`
- Carry approval, review, validation, and closure identities into the PR.
  Retain referenced artifacts beyond feature-folder removal. Refresh
  required GitHub and applicable Cloud checks on the closure head and obtain
  separate Human Merge Approval. Record the observed merge identity in the PR.
  No roadmap change for the delivered scope.

Apply [native stacks](../../README.md#github-standard-stacked-pull-requests).

## Human Approval

- Status: Approved
- Approved at: approved in current conversation
- Approved scope: reviewed SVC-S1 and its exact product, validation-support,
  and slice-record paths below. Closure paths require separate approval.

Apply [Human Approval](../../README.md#human-approval) and the
[approval-gated commit policy](../../README.md#approval-gated-commit-policy).

## Implementation Slice SVC-S1: Common Unified Viewer regions

- Lifecycle state: `PLAN_APPROVED`
- Scope and value: common positions for the mode switch and toolbar
  controls, unit tree, and unit details, with selection, focus, and
  mode-local behavior preserved when switching. The three regions share
  one composition so that the switch changes their active mode together.
- Acceptance: [SVC-1 through SVC-4](SPECS.md#requirements-and-acceptance);
  see [traceability](TRACEABILITY.md). In each mode, its keyboard-accessible
  controls occupy the same shell regions and no inactive menu, dialog, or
  action can receive focus or intercept input.
- Stack layer: layer 1 above. Compare implementation with its committed
  planning head. Publish after the independent review and explicit
  Completion Approval. Current-head GitHub and Cloud checks are pending.
- Dependencies: the existing Unified Viewer handshake and stable-path
  reveal; the existing standalone entries. No new dependencies.

### Solution Shape

- The Unified Viewer presentation owns placement and active-mode exposure.
  Add `UnifiedViewerLayout.tsx` as the private composition for fixed toolbar,
  tree, detail, and central content regions. Render the mode-switch group
  in that toolbar ahead of active search and controls. Use existing MUI
  primitives, tokens, and existing regional labels. Keep the toolbar usable
  when it wraps, and keep tree/detail responsive collapse behavior.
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
  The standalone branches keep rendering their own controls inline.
  Keep the existing shared search, tree, and detail components in use.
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
  responsive layout, and header/body composition used by both modes.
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
  Node, generated output, manifest, localization catalog, bootstrap,
  domain, use-case implementation, or telemetry schema change.
  Preserve existing mode-specific host message and telemetry behavior.

### Exact proposed paths

Product and user-facing change record:

- `src/presentation/webview/editor/UnifiedViewerApp.tsx`
- `src/presentation/webview/editor/UnifiedViewerLayout.tsx` (new)
- `src/presentation/webview/editor/shared/embeddedViewer.ts`
- `src/presentation/webview/editor/shared/HeaderSearchControl.tsx`
- `src/presentation/webview/editor/shared/HeaderSearchField.tsx`
- `src/presentation/webview/editor/shared/headerSearchControlModel.ts`
- `src/presentation/webview/editor/ajsTable/TableContents.tsx`
- `src/presentation/webview/editor/ajsTable/Header.tsx`
- `src/presentation/webview/editor/ajsTable/DisplayColumnSelector.tsx`
- `src/presentation/webview/editor/ajsFlow/FlowContents.tsx`
- `src/presentation/webview/editor/ajsFlow/Header.tsx`
- `src/presentation/webview/editor/UnitDefinitionDialog.tsx`
- `CHANGELOG.md`

Restrict the column selector and definition dialog paths to embedded overlay
dismissal/focus handling if needed. Restrict the shared search changes to
embedded sizing and shortcut eligibility. Keep the existing matching,
result navigation and default standalone behavior.
Restrict the changelog edit to the observable Phase 2 change.

Validation support:

- `src/test/suite/unifiedViewerIntegration.test.tsx`
- `src/test/suite/tableShellIntegration.test.ts`
- `src/test/suite/flowContentsIntegration.test.ts`
- `src/test/support/unifiedViewerWorkbench.ts`

SDD record updates during the slice are limited to this feature's
`TASKS.md` and `TRACEABILITY.md`. No other feature is in scope.

### Required validation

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

### Validation index

- Implementation identity, evidence, and verdict: pending.
- Review, Completion Approval, and completion commit: pending.
- Required GitHub and Qlty Cloud results for the published head: pending.
- Pending results have no Pass evidence. The implementation agent owns
  artifact production, with raw files and commands linked here.

Apply the [Evidence Contract](../../evidence.md#evidence-contract) and the
[Correction Loop](../../validation.md#correction-loop-for-deterministic-failures).
