# Viewer regular-expression search tasks

## Agent Brief

- Purpose is optional regex search and a wider editable field with closer
  Previous and Next icons in the shared search control.
- Approved slice S1 covers [VRS-1 through VRS-6](SPECS.md#requirements-and-acceptance).
  Human Approval is recorded below.
- Read the [design decisions](SPECS.md#decisions-and-impact), approved S1
  boundary and [traceability](TRACEABILITY.md) alongside the validation
  index before reviewing the implementation.
- Use the existing session, reveal, localization and telemetry entry points.
  Keep regex execution off the webview and extension-host UI paths.
- The next operation is publication of S1 and remote checks.

## Current state

- Lifecycle state: SLICE_COMMITTED
- Independent plan verdict: Ready for approval with no findings.
- Approved planning commit: `d2468865a9d53727872a36fc86fb296f9ec7a202`.
- Independent implementation review: Ready with no outstanding findings.
- S1 implementation, review and validation are recorded below.
- Discovery and planning-document validation are in evidence record
  `viewer-regex-search-plan-v1`. See the planning handoff for artifact and
  working-tree manifest. Intake record `viewer-regex-search-intake-v1`
  remains the intake reference.

Apply the [Lifecycle State Contract](../../README.md#lifecycle-state-contract).

## Human Approval

- Status: Approved
- Approved at: approved in current conversation
- Approved scope: S1 for VRS-1 through VRS-6 on the independently reviewed
  plan based on `d6dc21e20a451dc049ac7874f08739cb4c4f0057`.
- Approved paths: the exact [S1 approval boundary](#approved-implementation-boundary).
- The current conversation authorizes proceeding on clean independent review
  through implementation, completion commit and PR publication without another
  approval request. Collect the human decision at Feature Exit.

Apply [Human Approval](../../README.md#human-approval) and the
[approval-gated commit policy](../../README.md#approval-gated-commit-policy).

## Native Stack References

- Layer 1 S1 is the bottom and top layer. Target `main` at comparison base
  `d6dc21e20a451dc049ac7874f08739cb4c4f0057`. Working branch
  `codex/viewer-regex-search` starts at that commit. Predecessor and PR head
  are absent. The approved planning commit is recorded above. The PR URL,
  completion commit and required GitHub and Cloud results are pending.
- Main publishes or updates the one layer PR after the approved completion
  commit. Keep the reviewed layer identity and exact PR head with its gate
  evidence.
- Feature Exit prepares propagation and removal in the same PR. Record the
  projected final snapshot, reviewed patch, closure commit, fresh current-head
  gates, exact Human Merge Approval and verified merge there. Preserve access
  to evidence after removing the feature documents.

Apply [native stacks](../../README.md#github-standard-stacked-pull-requests).

## Implementation Slices

### S1. Pattern search and shared search toolbar

- Lifecycle state: SLICE_COMMITTED
- Scope and value cover a working optional regex search from the shared header,
  with space for entered patterns and visible search state in all viewer
  presentations. The mode button, count, actions and feedback share the same
  layout. One vertical slice supports reviewing and validating their fit
  together on both hosts.
- Acceptance covers [VRS-1 through VRS-6](SPECS.md#requirements-and-acceptance)
  and retains the existing literal, selection, scope and reveal rules.
- Dependencies are the committed literal search and viewer navigation from
  Shared Viewer Components, local Web Workers and the existing MUI/webpack
  toolchain. No earlier slice or new library is required.
- Material risks are pathological patterns, stale reveals, large DTOs and
  match sets, packaged worker loading under webview CSP, English/Japanese
  alignment and narrow toolbars. Validate the behavior in the shipped viewer
  rather than using a harness-only worker or rendered mock as host evidence.

#### Solution Shape

- **Application matching.** `src/application/viewer-search` owns query
  normalization, pre-order traversal, path identity, field order and matching
  semantics. Reuse the existing literal API for its callers. Let the worker
  invoke host-neutral regex compilation/evaluation on flat fields with the
  same matching contract. Evaluate each raw field with the compiled `iu`
  pattern. Use a lazy traversal that can yield within wide sibling lists
  and long parameter lists. Skip duplicate paths as in the literal matcher,
  while still visiting their children. Keep the application free of Worker,
  timers, React, VS Code and Node APIs.
- **Webview worker.** `viewerRegexSearchWorker.ts` is the presentation
  worker entry. `viewerRegexSearchClient.ts` owns the typed private
  worker messages and manages preparation, cancellation, resource limits
  and result delivery. Transfer ordered flat fields with unit identity
  tokens. Send one batch at a time, with at most 64 field entries and
  65,536 UTF-16 code units of field text per ordinary batch. A longer
  permitted field travels alone. Pack and consume batches cooperatively,
  including yield points during traversal and result indexing. Return matched
  tokens per batch and resolve them to existing unit identities. Keep only
  complete results at publication and avoid duplicating nested definition DTOs
  or cloning a whole-result message. Use one running job per panel.
- **Worker lifecycle.** Start the 10-second deadline with submission, including
  startup, batching and result construction. Time out on the webview side,
  check the elapsed deadline before accepting results, terminate the worker
  and discard partial state. Guard all asynchronous
  stages and publish only the current job. Terminate on cancellation,
  completion, timeout, startup/transport failure, or unmount. Release the
  blob URL and timers, cancel any in-flight source load and allow a later
  job to create a fresh worker. Static packaged worker code alone is fetched.
  The pattern is data. There is no UI-thread regex fallback.
- **Host and build.** Add a browser-worker target to the webpack editor build
  selection used by all, desktop, web and editor. Emit one classic worker
  bundle `out/viewerRegexSearchWorker.js` with a one-chunk limit and no
  runtime imports. Use VS Code's `asWebviewUri` for that packaged asset
  and expose its URI in the mounted document for the three viewer types only.
  Restrict `connect-src` to that worker asset and allow `worker-src blob:`
  for those panels. Fetch the asset, check the response and create a blob
  worker. Keep script permissions, unrelated panel CSP and
  `engines.vscode` unchanged. The
  [VS Code Web Worker guide](https://code.visualstudio.com/api/extension-guides/webview#_using-web-workers)
  describes the blob and single-file constraints.
- **Session and reveal.** `useViewerSearch` owns mode, submitted query,
  request generation, cursor, current match projection, status and existing
  telemetry dispatch. Include roots and accepted revision in publication and
  reveal guards. Invalidate synchronously for a mode change, Clear, draft
  edit during pending work or newer submission. On refresh, clear old
  projection and pending reveal before accepting new results, keep the last
  current path privately for the rerun, and avoid a new focus move. Coalesce
  repeat input/blur while the same search is pending. Keep a deliberately
  repeated submission able to recover from worker failure or limits. Publish
  results and optionally request the existing reveal only for the current
  job. Detect any Unified view switch during the job so that completion cannot
  reclaim focus. Keep existing first-submit and wrapping behavior for
  completed searches. Continue to reject stale reveal completions.
- **Presentation.** The existing header keeps its draft and keyboard/focus
  handlers. Wire a pressed-state MUI button with localized label and tooltip
  and associate visible status with the input. Reuse the viewer live
  announcement host for pending, invalid, limit, unavailable and completed
  states. Keep the input shortcut and Clear refocus. Avoid submitting the
  old mode when the input blurs to the mode toggle, and keep Enter/Space
  activation on toolbar buttons distinct from input submission.
  Use MUI flex/wrap, make the actual input grow, group Previous and Next
  with no gap between their hit boxes and keep their focus indicators.
  Let the standalone toolbar wrap its adjacent groups as needed.
- **Boundary rationale.** Native regex supplies the syntax and matching.
  Its evaluation cannot be interrupted on the calling thread. The browser
  Worker supplies isolation and termination. The transport exists to bound
  webview work, expire jobs and handle lifecycle and failure, so a generic
  application port, custom regex engine and new dependency add no value.
  The webview imports application contracts and matching. VS Code mounts the
  static asset and controls CSP. Application imports no presentation code.
  The architecture test checks catalogued rules. Reviewers verify ownership,
  batching, deadlines, reveal guards, CSP confinement and qlty findings.
- **Replanning triggers.** A new owner or dependency, reduced field or host
  coverage, changed syntax or limits, changed reveal/focus behavior, broader
  CSP or a changed validation or path boundary returns to Main before editing
  beyond this plan. Report unavailable required validation as Missing.

#### Impact and validation

- Direct surfaces are the application matcher, shared search state/control,
  host worker delivery, webpack, viewer-local English/Japanese feedback and
  toolbar wrapping. Transitive surfaces are highlighting, keyboard focus,
  accepted-definition refresh, List filters, Flow scope and Unified mode
  switches. Existing parser, document payload/routing, standalone panel
  identity, extension API, and telemetry schema are outside the change.
- **Matcher.** Exercise unchanged literal semantics, only one result per
  path in definition pre-order, raw individual name/path/comment/parameter
  values, case, Unicode, whitespace, anchors, escapes, invalid syntax, zero
  hits, duplicate traversal and no cross-field matches.
- **Job boundary.** Test invalid, over-limit, timeout and worker startup or
  transport failure as distinct from zero hits. Cover bounded batch and
  oversized-field behavior, one in-flight batch, cancellation mid-projection,
  mid-delivery and after result, worker/URL/timer cleanup and retry. Exercise
  a loaded definition with at least 5,000 searchable fields. Use a fake
  worker and controlled time for deterministic lifetime checks. Include a
  real expensive pattern in the workbench evidence to detect synchronous
  evaluation or a hung webview.
- **Session and UI.** Cover submission, repeated Enter and Shift+Enter,
  independent buttons, disabled navigation without accepted hits, keyboard
  toggle, localized visible and announced feedback, Clear refocus and
  preserved mode. Test fast and delayed submissions, mode and draft changes,
  accepted refresh retaining the current path and reselecting first or none
  when it disappears, empty and restored definitions, old revision and
  result completions, same-generation List/Flow switch and preservation of
  unrelated focus. Keep existing filter/scope/reveal and telemetry regression
  coverage. Verify only the existing fixed telemetry payload is emitted.
- **Workbench geometry.** Use the same automated measurement routine on the
  base product and the final product at exact webview widths of 1,200 CSS px
  and 420 CSS px. Measure Unified List, Unified Flow, standalone List and
  standalone Flow using the same host, zoom, theme, locale and valid result
  count. Record rendered input content width after padding, Previous and
  Next SVG edge gap and center-to-center pitch on their common row, each
  button's hit box, clipping and visibility. At 1,200 px require at least
  24 CSS px more editable width than base in each presentation. At 420 px
  require at least 96 CSS px and
  visibility and reachability of the query, regex toggle, count and actions.
  In both sizes reduce both icon measurements by at least 1 CSS px,
  preserve or increase each button's base width and height, and require
  disjoint hit boxes. At narrow widths verify distinct keyboard activation
  and visible focus in standard and high-contrast themes. Capture the base
  measurements before runtime edits using the same fixture and geometry
  probe. Retain raw before/after values and host versions in slice evidence.
- **Build and compatibility.** Run the production build and test TypeScript
  compile, the architecture dependency test with zero exceptions, affected
  suites and the repository's desktop stable, desktop 1.75.0 and Chromium
  web automation through `rtk pnpm test` on a headless/CI runner. Exercise
  real packaged regex success on all three supported viewer panels,
  invalid-pattern recovery, responsiveness, and the shared geometry in
  the workbench suite. Verify the VSIX file list includes the single worker
  bundle. Verify the panel HTML restricts worker delivery to the three
  viewer types. Preserve literal recovery if worker startup fails.
- **Quality.** Apply the
  [Qlty Quality Contract](../../validation.md#quality-contract) to the exact
  base and final product inputs, with full-repository `check` and `smells`
  SARIF, inventory and final aggregate. Run Markdown lint for feature docs
  touched during delivery and `rtk git diff --check`. Built artifacts are
  validation outputs and remain untracked. Parser-specific and WebAPI host
  boundary tests beyond aggregate coverage have no direct impact.
- Production readiness depends on supported hosts successfully loading the
  packaged worker, current queries recovering from failed jobs, and
  baseline/final width, icon and responsiveness evidence.

#### Approved implementation boundary

Product and build paths:

- `src/application/viewer-search/searchDefinitionUnits.ts`
- `src/presentation/webview/editor/shared/useViewerSearch.ts`
- `src/presentation/webview/editor/shared/viewerRegexSearchClient.ts`
- `src/presentation/webview/editor/shared/viewerRegexSearchWorker.ts`
- `src/presentation/webview/editor/shared/headerSearchControlModel.ts`
- `src/presentation/webview/editor/shared/useHeaderSearchControlState.ts`
- `src/presentation/webview/editor/shared/HeaderSearchControl.tsx`
- `src/presentation/webview/editor/shared/HeaderSearchField.tsx`
- `src/presentation/webview/editor/shared/ViewerToolbar.tsx`
- `src/presentation/webview/editor/UnifiedViewerApp.tsx`
- `src/presentation/webview/editor/UnifiedViewerLayout.tsx`
- `src/presentation/webview/editor/ajsTable/Header.tsx`
- `src/presentation/webview/editor/ajsFlow/Header.tsx`
- `src/presentation/vscode/webview/constant.ts`
- `src/presentation/vscode/webview/reactPanel.tsx`
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`
- `webpack.config.js`

Validation paths:

- `src/test/suite/searchDefinitionUnits.test.ts`
- `src/test/suite/viewerRegexSearchClient.test.ts`
- `src/test/suite/headerSearchField.test.ts`
- `src/test/suite/unifiedViewerIntegration.test.tsx`
- `src/test/suite/viewerSearchTelemetry.test.ts`
- `src/test/suite/viewerBundle.test.ts`
- `src/test/support/unifiedViewerWorkbench.ts`

S1 may update the selected feature's `TASKS.md` and `TRACEABILITY.md`
solely for state and evidence. Parser, normalized DTO schema, navigation
subsystems, dependency manifest and lockfile, unrelated tests and CSP,
telemetry schema, tracked build outputs and durable documents are excluded.

#### Validation index

- Evidence record `viewer-regex-search-implementation-v1` binds the approved
  base, exact substantive and metadata patches, changed paths, and observed
  results. [Traceability](TRACEABILITY.md) maps each requirement to its checks.
- The matcher owns the shared field contract and ordered path identity.
  The webview owns bounded worker transport, cancellation and current-job
  publication. The Viewer retains the existing reveal and telemetry paths.
- All four presentations passed the paired 1,200 and 420 CSS px measurements.
  At 420 px the editable field is 132 px. The icon edge gap and pitch decreased
  by 2 px and button targets remain 44 × 44 px. The workbench checked separate
  keyboard activation and visible focus in both themes.
- VS Code resource authorities can contain a plus sign, which CSP cannot
  express as an exact hostname. The policy uses the VS Code resource-service
  suffix with the exact worker path in that case. Supported hosts loaded the
  packaged worker and blocked a neighboring asset. Redirects are disabled.
- The complete `rtk pnpm test` matrix passed, including 1,074 stable
  tests, zero architecture violations, and the three supported workbench
  hosts. The VSIX worker listing and final qlty aggregate passed. Both
  full-repository qlty scans have complete baseline and final SARIF and
  analyzed-path inventories. The evidence records unchanged baseline
  findings and raw outcomes.
- Independent review returned Ready on complete patch SHA-256
  `7d2e887bd33dc582a5520113a2819562c2239692c70dfd5d856ab1b9122afe92`.
  The current conversation authorizes the completion commit and PR after
  the clean re-review. GitHub and Cloud checks follow publication.

Apply the [Evidence Contract](../../evidence.md#evidence-contract),
[Correction Loop](../../validation.md#correction-loop-for-deterministic-failures)
and [Solution Shape](../../architecture.md#solution-shape).

## Planned Feature Exit

Evaluate the durable documentation gate for the following exact planned
propagation paths. Durable edits need the Feature Exit and closure gates.

- `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  owns the persistent search mode, matching and invalid/recovery contract.
- `docs/requirements/use-cases/uc-explore-flow-graph.md` references the shared
  contract from its Flow search rules and retains the Flow reveal behavior.
- `README.md` describes literal default, regex toggle, pattern syntax and
  recovery alongside the existing search usage.
- `CHANGELOG.md` records regex search and toolbar changes as visible behavior.

There is no matching roadmap entry. After all slice gates, validate and
review the projected top-layer patch and approve removal of these exact
temporary paths with the closure commit:

- `docs/specs/features/viewer-regex-search/SPECS.md`
- `docs/specs/features/viewer-regex-search/TASKS.md`
- `docs/specs/features/viewer-regex-search/TRACEABILITY.md`

Apply [Feature Exit](../../README.md#feature-exit-review-output) and the
[Durable Documentation Gate](../../README.md#durable-documentation-gate).
