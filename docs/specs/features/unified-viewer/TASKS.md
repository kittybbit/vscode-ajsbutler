# Feature Tasks: Unified Viewer

## Agent Brief

- Purpose: switch between List and Flow in one live panel and keep applicable
  unit selection and display context.
- Active slice: UV-S1, approved. Start implementation after the plan commit.
- Read the [specification](SPECS.md), [coverage map](TRACEABILITY.md), and the
  slice's approval boundary before editing runtime or validation inputs.
- Keep the independent viewers, their transport behavior, and their host
  capabilities. Reuse the existing application resolver and renderer logic.

## Current state

- Lifecycle state: `PLAN_APPROVED`.
- Next gate: commit the approved planning package.
- Plan review: Ready for approval on
  `80ec19c3d359137111bebec4a5d5f68ef312d12673e1a2a764c9ce49d003ae4d`.
- Gate evidence: [intake source](SPECS.md#source). The planning manifest records
  the comparison base, discovery inputs, and documentation validation.
  `/var/folders/3q/dr8_rqv55dq0bxqcydxq0kww0000gn/T/unified-viewer-plan-review.kI30A6grvi/manifest.json`

## Human Approval

- Status: Approved
- Approved at: approved in current conversation
- Approved scope: the reviewed UV-S1 implementation slice.
- Approved paths: the exact product, validation-support, and slice evidence
  paths listed in [Approval boundary](#approval-boundary).

The exact proposed paths are listed under
[Approval boundary](#approval-boundary). Apply the
[approval-gated commit policy](../../README.md#approval-gated-commit-policy).

## Native stack references

- Layer 1 / top: UV-S1 on `codex/unified-viewer` targeting `main`, comparison
  base `5444b9e2903034cea148b79295098082562a4d62` (`origin/main` at planning).
  Predecessor: none. Planning commit, completion head, PR URL and exact-head
  checks: pending.
- Final feature head and closure patch: pending. Update the same PR after the
  approved closure commit, verify its required GitHub and applicable Cloud
  gates, and record the merge result in that PR. Follow the
  [native stack contract](../../README.md#github-standard-stacked-pull-requests).

## UV-S1: Inspect one definition in List and Flow

- Lifecycle state: `PLAN_APPROVED`.
- Value and acceptance: deliver [UV-1 through UV-4](SPECS.md#requirements-and-acceptance)
  through the same panel. One layer lets reviewers verify real round trips,
  state retention, and the unchanged independent viewers before publication.
  Exposing the command before those behaviors would leave an incomplete viewer.
- Dependencies: the committed approved plan, existing List and Flow
  renderers, Webview host transport, and existing repository test runners.
  No new package or predecessor layer.

### Solution Shape

- **Entry and document lifecycle.** Contribute
  `open.ajsbutler.unifiedViewer` as `View: Open JP1/AJS Unified Viewer` for the
  active JP1/AJS editor. Bootstrap adds a third view type to the existing
  preview command, URI-keyed store, panel factory, and document update wiring.
  The VS Code presentation adapter maps the view type to its entry bundle
  and sends updated resources on a unified panel theme change without replacing
  its HTML. The existing independent command, panel-ready counterpart action,
  and theme behavior stay intact. Use the existing `^1.75.0` engine and
  host APIs. The contributed command supplies the entry point.
- **Mode and renderer boundary.** One React shell subscribes to the existing
  validated document message and owns the unified ready/display handshake,
  active mode, and a pending stable-path reveal. One resource provider serves
  both modes. The shell gives each renderer the same current document and
  delegates selection, reveal, display state, and focus to that renderer.
  Reuse the standalone contents and their controllers through a small
  presentation-only embedding contract for document, activity, selection,
  and reveal. This contract earns its boundary by coordinating the same
  renderers in independent and shared panel contexts without reading internal
  TanStack or XyFlow state from the shell. Standalone shells keep their
  transport subscriptions.
- **State and interaction.** Initialize Flow on first use, then retain each
  visited renderer's local state with React. The unified shell owns Webview
  root size, overflow, switch placement, and the embedded content bounds.
  Its embedded renderers size to those bounds. Flow's existing
  `useFlowViewerOverflow` effect on the document, body, and root is scoped to
  standalone Flow. The hidden mode is unavailable to pointer and keyboard
  interaction. Use browser visibility and layout and React component
  identity, with renderer-specific focus and layout safeguards so hidden
  work cannot disturb active focus, List virtualization, or Flow viewport
  sizing. Keep current List
  width/layout semantics, sort, scroll, visibility/profile, and mode-local
  search/filter behavior. Keep Flow scope, viewport/zoom, nested expansion,
  and mode-local search behavior where applicable. Update hidden modes from
  the current document without replaying stale requests. Validate paths and
  retained scopes on refresh, including when a parse result is unavailable.
  Theme changes and revealing the same live panel preserve usable context.
  The panel factory's existing lifetime bounds state. No Extension Host
  session, serialization, restart recovery, or duplicate parser model.
- **Reveal and fallback.** Application `resolveFlowNavigationTarget` keeps
  stable document-path, hierarchy, job-group, and start-condition semantics.
  The List row reveal and Flow interaction controller apply their existing
  rules in the receiving mode. Both the switch and the existing contextual
  counterpart actions in the unified panel reach that in-panel coordination.
  Apply reveal after the current document and receiving mode are ready. A
  valid reveal can move the scope or viewport where necessary. Preserve
  other applicable context. Keep the valid receiver state and announce an
  unavailable target through the existing announcement component. If the
  destination mode itself cannot display the definition, keep the current
  context and announce the failure. For keyboard operation, leave focus on
  the switch unless a valid reveal moves it to visible receiving content.
- **Export and privacy.** Shared presentation transport distinguishes CSV and
  SVG save requests explicitly for the unified panel. The existing legacy
  string payload keeps its original routing on independent panels; a tagged
  request is validated and routed only for the unified panel. Use the current
  CSV and SVG handlers, the validated Desktop PNG route, and the existing Web
  Flow download mode. Enable the same local blob image capability already
  scoped to Flow for unified Flow PNG rendering. Keep the catalog and
  telemetry payloads unchanged. Reuse cataloged explicit search and CSV
  actions with their existing mode meaning, and emit no standalone viewer
  open event for a unified panel or its in-panel switches.
- **Review judgment.** The architecture test covers its existing zero-exception
  rules. Independent review evaluates renderer ownership, sufficiency of
  React and host reuse, preserved transport/telemetry meaning, and the qlty
  comparison. Lack of a shared active-mode/ready owner today justifies the
  unified shell. Lack of an export format in the existing shared-panel
  `SAVE` payload justifies the scoped transport distinction. Replan before
  introducing another owner or material abstraction, changing a shared use
  case, adding persistence, or moving any approved boundary.

### Approval boundary

Proposed product and configuration paths:

- `package.json`
- `webpack.config.js`
- `src/bootstrap/extension/viewerWiring.ts`
- `src/presentation/vscode/webview/WebviewMediator.ts`
- `src/presentation/vscode/webview/constant.ts`
- `src/presentation/vscode/webview/messageHandlers.ts`
- `src/presentation/vscode/webview/reactPanel.tsx`
- `src/presentation/vscode/webview/viewerMessageRouting.ts`
- `src/presentation/webview/viewerRequestMessages.ts`
- `src/presentation/webview/editor/unifiedViewer.tsx` (new entry)
- `src/presentation/webview/editor/UnifiedViewerApp.tsx` (new mode shell)
- `src/presentation/webview/editor/shared/embeddedViewer.ts` (new
  presentation contract)
- `src/presentation/webview/editor/ajsTable/TableContents.tsx`
- `src/presentation/webview/editor/ajsTable/Header.tsx`
- `src/presentation/webview/editor/ajsTable/VirtualizedTable.tsx`
- `src/presentation/webview/editor/ajsTable/tableRowReveal.ts`
- `src/presentation/webview/editor/ajsTable/tableSearchController.ts`
- `src/presentation/webview/editor/ajsFlow/FlowContents.tsx`
- `src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowViewerEffects.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowSearchState.ts`
- `src/presentation/webview/editor/ajsFlow/useFlowViewportAdapter.ts`
- `src/presentation/webview/editor/ajsFlow/flowInteractionController.ts`
- `src/presentation/webview/editor/ajsFlow/useNestedExpansionState.ts`
- `src/presentation/webview/editor/ajsFlow/flowImageExportActions.ts`
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`
- `CHANGELOG.md` (one Unreleased workflow entry required for this slice)

Proposed validation-support paths:

- `src/test/suite/packageManifest.test.ts`
- `src/test/suite/viewerBundle.test.ts`
- `src/test/suite/viewerWiring.test.ts`
- `src/test/suite/viewerRequestMessages.test.ts`
- `src/test/suite/viewerMessageRouting.test.ts`
- `src/test/suite/webviewMediator.test.ts`
- `src/test/suite/tableShellIntegration.test.ts`
- `src/test/suite/flowContentsIntegration.test.ts`
- `src/test/suite/unifiedViewerIntegration.test.tsx` (new)
- `src/test/suite/extension.test.ts`
- `src/test/suite/webSmoke.ts`
- `src/test/support/unifiedViewerWorkbench.ts` (new shared browser scenario)
- `src/test/support/flowImageWebSmoke.ts`
- `src/test/runTest.ts`

Slice evidence annotations belong in
`docs/specs/features/unified-viewer/TASKS.md` and
`docs/specs/features/unified-viewer/TRACEABILITY.md`. Exclude changes to
application navigation, parser and domain behavior, telemetry catalog, package
dependencies and lockfiles, generated artifacts, CI and quality configuration,
test fixtures, and other viewers/use cases. Stop and route any necessary path
or boundary expansion through Main before editing. See
[non-goals](SPECS.md#non-goals).

### Validation and production readiness

- Add or update nearest boundary tests before modifying each affected runtime
  boundary. Map pass evidence to [UV-1 through UV-4](TRACEABILITY.md). Cover an
  active definition with several hierarchies, nested jobnets and start
  conditions, a job group with and without a resolvable scope, unavailable rows,
  document edits that remove a selection or saved scope, and invalid document
  delivery. Retain the resolver, Flow scope/viewport, keyboard, table profile
  and search, image/CSV export, telemetry, and architecture suites.
- Add actual Webview interaction in the existing Playwright Desktop and Web
  runners. Reuse the existing Flow smoke data where sufficient and use
  in-memory JP1/AJS input in the shared scenario to provide enough List rows
  to scroll when needed. Cover first List display,
  keyboard and pointer round trips within the same panel, valid target focus,
  and switch focus when there is no reveal. With no incoming selection to
  reveal, scroll List away from its initial position, first mount Flow, pan
  and zoom away from its initial viewport, then return to List and back to
  Flow. Assert the retained List scroll and Flow viewport translation and
  zoom against values measured before leaving each mode. Assert that the
  first Flow mount and return to List preserve the shell layout, List
  content bounds, and usable switch focus. Check the hidden mode is out of
  keyboard navigation.
  Use app-level integration for detailed state, refresh, and unavailable
  target combinations. Test independent panel and export paths at the
  host boundary and preserve existing host smokes.
- Run `rtk pnpm test` with the repository's headless/CI runner. It builds the
  production Desktop, Web, and Webview bundles, compiles tests, and runs
  Desktop stable, Desktop 1.75.0, and Chromium Web. On Linux use the existing
  Verify workflow's `xvfb-run -a pnpm test` invocation through `rtk proxy`.
  Record each host outcome and name the
  `architectureDependencyRules.test.ts` result in the evidence. Inspect
  new production imports for Node built-ins, the VS Code engine/API usage,
  and validation of new request variants. Record missing required host
  coverage as Missing and route it through Main.
- Check that opening in List does not initialize Flow or duplicate host
  document requests. Exercise a representative larger definition using
  existing generated or in-memory test data and verify bounded mounted
  renderers, stale reveal cancellation, and no hidden-mode focus or
  viewport overwrite. Retaining visited components increases memory
  relative to a single mode. Reuse virtualization and avoid repeated
  parsing/graph layout on switches with unchanged inputs. The standalone
  viewers and malformed input paths remain regression baselines.
- Apply the full-repository [qlty Quality Contract](../../validation.md#quality-contract)
  for the approved base and stabilized slice. Run both official SARIF commands
  from the [execution procedure](../../validation.md#execution-procedure) on
  each snapshot and the final `rtk pnpm run qlty` aggregate. Record
  identities, same tool/configuration/selection, counts, complete output,
  and findings. Finish with exact-path diff, whitespace, and changed-doc
  Markdown lint/links/scope checks.
- Validation evidence, implementation review, Completion Approval, focused
  commit, and current-head PR checks: pending. Retain exact patch identities,
  commands, per-check results, and raw references under the
  [Evidence Contract](../../evidence.md#evidence-contract).

## Feature Exit boundary

- Propagate the shipped behavior to
  `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  and add concise command usage to `README.md` and `README.en.md`. The slice's
  `CHANGELOG.md` entry records the new workflow. No roadmap or other use case
  needs an update for this phase.
- The separate closure approval covers those durable paths and removal of
  `docs/specs/features/unified-viewer/SPECS.md`,
  `docs/specs/features/unified-viewer/TASKS.md`, and
  `docs/specs/features/unified-viewer/TRACEABILITY.md`. Preserve evidence
  references in the top-layer PR before removal. The closure patch uses that
  same PR and requires applicable independent review and refreshed
  exact-head gates before separate Human Merge Approval.
