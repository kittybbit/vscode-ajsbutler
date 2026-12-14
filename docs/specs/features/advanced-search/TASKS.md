# Feature Tasks: Advanced Search

## Agent Brief

- Purpose: deliver [AS-1 through AS-4](SPECS.md#as-1-field-and-compound-search)
  in the Unified Viewer with a common definition-wide result.
- Active or approved slice: Slice 1 Verify follow-up independently reviewed.
  Slice 2 awaits exact-head gates.
- Decision context: [specification](SPECS.md), [traceability](TRACEABILITY.md),
  and the paths, constraints and boundary tests below.
- Validate: documentation evidence first, then the selected slice checks and
  [quality procedure](../../validation.md#quality-contract).
- Constraints: preserve the existing basic search, standalone viewers, data
  privacy and VS Code 1.75. Runtime changes require Human Approval of the
  reviewed exact slice paths and the planning commit.

## Current state

- Lifecycle state: SLICE_APPROVED
- Next decision: commit the follow-up and verify the updated Layer 1 PR.
- Layer 1 remains published as [PR #366](https://github.com/kittybbit/vscode-ajsbutler/pull/366).
  Retained completion head: `d971949a8f0bf68817a952386f2a000f7ac00c98`.
  [Verify run 49315829437](https://github.com/kittybbit/vscode-ajsbutler/actions/runs/49315829437)
  failed three attempts on this head. CodeQL and Qlty Cloud passed at that
  head. The reviewed product and its evidence remain at the completion
  head. Reopen only the validation follow-up.
- Gate evidence: the previous implementation review identified a P2 focus
  issue. A parsed regression reproduced it before the fix and passed on the
  amended implementation. Independent plan review was Ready for the amended
  plan SHA-256
  `ce06c44cdb4d585cedb03981bad2555a35b1dd085b56f96d42323d9d864f50c8`.
- Verify follow-up plan independently reviewed at SHA-256
  `4bac45e0aee32f64cbe74be4bdf35a03dbad81d1795ab7d949cad4e71509bf95`
  and committed as `9bc7137c2eb728baa2159688b29370a6b622fce2`.
- Comparison base: `main` at `ba20df6540a4acf509534171aae01a861d8f327f`.
- Local host matrix amendment approved by independent plan review,
  SHA-256 `03af4ecfe8f46b46505d0a8a2b3816fc45d15c459fc6377df49cf7e75dbb0d8a`,
  and committed as `5c3859007b7aade2f5cb4b687d7f514df4c051c5`.
- Focus amendment planning commit: `891a2ce8d24c1bd02765466d78faf09f6d9dc588`.
- Prior approved planning commit: `7c512f95d9722e08d2ab89279a36cd081f6b5634`.
- Prior reviewed plan SHA-256:
  `4b0dd610a674c87e2408adca4d4c6e9be8bbf95d1ca5c6c5ed88ca532a824f94`.

## Human Approval

- Status: Approved
- Approved at: approved in current conversation
- Approved scope: reviewed Phase 4 plan and Slices 1–4, in stack order.
- Approved paths: the exact slice and tracking paths in the amended planning
  commit, including the three Flow reveal paths approved through independent
  plan review under the user’s review-first execution decision.
  The harness path below passed independent amendment review.
  Closure propagation and removal remain subject to Feature Close.
- Execution decision for this feature: a finding-free independent slice
  review authorizes proceeding to commit and PR publication without another
  human approval. The native stack and exact-head checks apply. Consolidate
  remaining human approval at Feature Close.

Apply the [approval contract](../../README.md#human-approval). In every
slice, tracking updates to this `TASKS.md` and `TRACEABILITY.md` are included.
All other paths require the corresponding boundary. No approved parser,
generated artifact, configuration, dependency, CI or architecture-exception
change is anticipated.

## Native stack and validation

<!-- markdownlint-disable MD013 MD060 -->

| Layer | Proposed branch                 | PR target      | Base and head                                                                                            |
| ----- | ------------------------------- | -------------- | -------------------------------------------------------------------------------------------------------- |
| 1     | `codex/advanced-search`         | `main`         | Plan comparison base above. Implementation starts after plan commit. PR and implementation head pending. |
| 2     | `codex/advanced-search-origins` | Layer 1 branch | Layer 1 approved completion head. PR/base/head pending.                                                  |
| 3     | `codex/advanced-search-reuse`   | Layer 2 branch | Layer 2 approved completion head. PR/base/head pending.                                                  |
| 4     | `codex/advanced-search-csv`     | Layer 3 branch | Layer 3 approved completion head. PR/base/head pending.                                                  |

<!-- markdownlint-enable MD013 MD060 -->

- Publish or update each layer after its approved completion commit. Main
  verifies predecessor exact-current-head required GitHub CI/checks and
  applicable Cloud gates under active repository rules before the following
  branch or slice. Record the actual base, head and PR URLs as available.
- Validate the implementation in the existing checkout. For every slice,
  run the changed-surface automation below, `rtk git diff --check`,
  changed Markdown lint, and the [local host matrix](#local-host-matrix).
  Use repository-supported headless/CI execution when a local host is
  unavailable. Run the policy’s baseline/final qlty SARIF observations and
  final `rtk pnpm run qlty` on the matching identities. Confirm unchanged
  `engines.vscode`, browser-safe imports, no unexpected path changes
  and absence of query/definition data in outbound telemetry.
- Validation index until implementation: Missing by design. Each completed
  slice records exact checked identity, coverage, evidence manifest,
  material risks, reviews, approvals, commits and current-head gates
  under the [Evidence Contract](../../evidence.md#evidence-contract).
- Automatic architecture tests verify cataloged layer and dependency
  constraints. The reviewer judges semantic ownership, state reuse,
  framework sufficiency and justification of new boundaries independently.
  Changes to a listed Solution Shape, behavior, material impact,
  validation scope or edit boundary return to Main for replanning.
  Deterministic failures within the boundary follow the
  [Correction Loop](../../validation.md#correction-loop-for-deterministic-failures).

### Local host matrix

Use `rtk pnpm test` by default. It covers production and test bundles,
test typechecking, architecture dependency tests, Desktop stable and
minimum, and bundled Chromium Web, including existing smoke and
workbench exercises.

If the aggregate encounters a nondeterministic harness interruption,
the local matrix may instead use the same complete constituent stages.

```sh
rtk pnpm run build
rtk pnpm exec tsc -p tsconfig.test.json
rtk pnpm exec webpack --config webpack.web-test.config.js --mode production
rtk node ./out/test/runTest.js
rtk node ./out/test/runTest.js --minimum
rtk node ./out/test/runWebTest.js
```

Build, typecheck and bundle before the host runs. Require proof that each
complete stage passed on the same substantive product and test inputs,
configuration, dependencies, toolchain and build outputs. Verify run and
bundle identities before reusing a stage that demonstrably completed in a
failed aggregate. Keep the original selection, cases, deadlines, harness
and workbenches. Retain failed aggregate logs and exits, and record the
alternate matrix result separately. Main records why the interruption
qualifies using the matching full stage passes. Product or semantic test
failures follow the Correction Loop. Missing, ambiguous or failed
constituent evidence cannot pass the matrix.

This alternate path applies to Phase 4 local host validation. The
existing exact-head GitHub Verify, CodeQL and Qlty Cloud requirements and
local Qlty policy still apply.

## Implementation slices

### Slice 1. Field and compound search

- Lifecycle state: SLICE_APPROVED for the Verify follow-up. First native stack layer.
- Acceptance: AS-1. Users can submit fields, All/Any and negated
  conditions from either mode, navigate the same results and turn on
  the List-only matches filter. Basic search, tree navigation, relation
  focus and visible-list operations retain their existing entry points.
  Advanced List filtering applies only for a complete result and does not
  change result membership or the List sorting/column settings. Ordinary
  List Copy CSV and Save CSV both use the table's visible rows and
  columns with the matches filter on or off. When an eligible delayed
  Advanced result first selects a job group in active Flow, keep focus on
  the initiating search control while preserving the current result,
  selected group and resolved jobnet scope. Preserve explicit navigation
  focus and the existing literal and regex paths.
- Solution Shape:
  - Application `viewer-search` owns the typed query (`AdvancedSearchQuery`),
    validation, truth evaluation and result ordering. Use normalized viewer
    root DTOs, existing registered parameter keys, and the existing iterative
    definition pre-order traversal. Expose only the traversal capability
    needed for reuse and retain Phase 3 field and pattern semantics.
    Reuse the domain `isParamSymbol` guard from the query module. The
    selector offers up to 64 distinct registered keys, in first occurrence
    order, from the first 5,000 incremental definition scan steps. An
    accessible text input also accepts any exact registered code even if
    it did not appear. No additional catalog or registry export is needed.
    Find suggestions with the existing incremental scan cadence on open
    and document refresh, and discard old revision suggestions promptly.
    Auto-suggested options are advisory and cannot invalidate typed or
    selected valid keys.
  - Presentation owns the localized MUI query form, current query generation,
    focus, live announcements and start/stop scheduling. Extend `useViewerSearch`
    and its navigation/projection contract for the Unified Viewer so
    `UnifiedViewerApp` has one active publication/reveal path.
    Reuse the existing matched-path projection and current cursor.
    A completed Advanced result additionally permits a List matches filter.
  - Carry an optional preserve-focus flag for automatic asynchronous
    Advanced publication through the existing Unified Viewer reveal request.
    Keep existing path, source, revision and eligibility checks. The
    embedded reveal contract carries the flag into the Flow controller and
    interaction reducer. Preserve selection, expansion and scope resolution.
    For this automatic group reveal, omit the selector focus request.
    Viewport centering for non-group matches and focus behavior for explicit
    reveals, mode switches, Next/Previous, literal and regex remain as before.
  - Bounded literal work uses a local cooperative runner, with no regex
    execution or worker protocol change. Yield after at most 128 scan
    steps or 8 ms per task turn, including parameter visits and traversal
    unwind.
    Throw away unpublished work after 10 seconds, on cancellation, when a
    selected field exceeds 16,384 UTF-16 code units, or beyond 20,000
    results. Keep processing, collection and indexing incremental.
    A new generation or document revision cannot publish stale results.
- Validation focus: application truth-table, retained repeated/empty values,
  and result pre-order plus runner batching, deadline, cap and cancellation
  with a controlled clock. Integration covers mode switches, cursor, filtering/clear,
  reveal and refresh races. Include more keys than the suggestion cap, late
  or stale suggestions, invalid input, and a registered key absent from the
  entire definition. Integration intercepts clipboard and Save messages and
  checks ordinary CSV rows, columns and order with the new filter both on
  and off. Add a keyboard and narrow-width flow through the
  shared desktop minimum/web workbench helper. Exercise delayed Advanced
  submission from a focused form control in active Flow using a parsed
  top-level `g` containing a root `n`. Assert the published match, exact
  group selection, applicable scope and unchanged DOM focus. Exercise the
  explicit result navigation to the group separately and preserve its
  existing tree focus behavior. Use the existing Unified Viewer integration
  and shared workbench paths. Rerun existing literal, regex, List, Flow,
  desktop and web regressions on the amended product identity.
- Exact implementation and validation-support paths:
  - `src/application/viewer-search/advancedSearchQuery.ts` (new)
  - `src/application/viewer-search/searchAdvancedDefinitionUnits.ts` (new)
  - `src/application/viewer-search/searchDefinitionUnits.ts`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/UnifiedViewerLayout.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx` (new)
  - `src/presentation/webview/editor/shared/runAdvancedViewerSearch.ts` (new)
  - `src/presentation/webview/editor/shared/useViewerSearch.ts`
  - `src/presentation/webview/editor/shared/headerSearchControlModel.ts`
  - `src/presentation/webview/editor/ajsTable/TableContents.tsx`
  - `src/presentation/webview/editor/shared/embeddedViewer.ts`
  - `src/presentation/webview/editor/ajsFlow/useFlowViewerController.ts`
  - `src/presentation/webview/editor/ajsFlow/flowInteractionController.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/searchAdvancedDefinitionUnits.test.ts` (new)
  - `src/test/suite/runAdvancedViewerSearch.test.ts` (new)
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`
- Boundary: no effective-value interpretation, persistence, export or a
  standalone advanced control.
- Implemented Solution Shape: application validation and three-valued search
  use the shared definition traversal. Presentation schedules bounded work
  and publishes through the existing path/cursor controller. The existing
  reveal request carries the focus preference into Flow so the reducer
  selects the group and resolves its scope without requesting tree focus.
  Explicit navigation retains its tree focus. List passes filtered rows
  into its existing table and CSV actions.
- Local host matrix: Pass through the approved alternate path. All six
  constituent stages passed with identical source, configuration,
  dependencies and compiled output. This includes the 1,086-test
  Desktop stable suite and architecture catalog, Desktop minimum 1.75.0
  and Chromium Web. Each packaged workbench exercised keyboard operation
  at 420 px. The parsed-group regression verifies search form focus,
  publication, selection, scope and explicit tree focus. The changed
  import, telemetry and ordinary CSV coverage passed. The VS Code engine
  remains `^1.75.0`.
- Full package command: Failed. All four original aggregate statuses and
  logs are retained. Interruptions varied among existing test deadlines,
  a closed minimum host and a detached stable workbench frame. Main
  established alternate eligibility from the complete stage passes,
  1,167 matching compiled outputs and the observed interruptions.
- Quality: Pass. Fresh full-repository Qlty observations against the
  committed local host amendment show zero new or worsened findings.
  The required aggregate exited 0. The
  [validation manifest](/private/tmp/ajs-advanced-search-slice1-host-matrix/manifest.md)
  links the six stages, four aggregate attempts, comparison evidence,
  and checked substantive SHA-256
  `8b0e5890f52d0858a998807df88ed370a6da488ad378d961b9e283535fe4e7f0`.
- Earlier evidence is indexed in the
  [focus validation manifest](/private/tmp/ajs-advanced-search-slice1-focus/manifest.md)
  and [prior validation manifest](/private/tmp/ajs-advanced-search-slice1/manifest.md).
- Readiness gate: independent implementation review and targeted secondary
  review both returned Ready with no findings for patch SHA-256
  `790348a45814f5e59ab301df68e3fb83467879ba1a07b200a1438136bf31b821`.
  The review-first execution decision authorizes the completion commit and
  PR. Layer 2 awaits exact-current-head GitHub verification of Layer 1.

#### Layer 1 Verify follow-up

- Observation: three attempts failed in different existing Desktop stable
  tests at the two-second Mocha deadline. The same Node warning about
  1,000,001 retained performance measures appears in all three failures,
  a successful main Verify run and retained local observations. This
  establishes accumulation in the runner, with its contribution to the
  timeouts still unproven. React DOM development instrumentation writes
  measures, and the repository’s elapsed-time tests use `now()` without
  reading the performance timeline.
- Solution Shape: the Desktop stable Mocha suite owns its test lifecycle.
  Register a root `afterEach` in the existing runner to clear only Node
  performance measure records with `performance.clearMeasures()` from
  `node:perf_hooks`. Run it after case teardown for passing and failing
  cases. Keep measure creation, marks, observers, clocks and failure
  reporting intact. The runner’s test selection, assertions, timeouts,
  smoke entry points and hosted workflow stay the same. The sole added
  implementation path is `src/test/suite/index.ts`. The selected feature
  tracking documents retain their existing evidence role.
- Validation: capture a comparable full Desktop stable baseline on
  `d971949a8f0bf68817a952386f2a000f7ac00c98` or identify retained
  matching baseline inputs and logs. Record the measure warning, exit,
  case count, named timeout outcomes and run metadata. Use a disposable
  Node/Mocha probe to verify cleanup after a failing case, a subsequent
  successful case, mark preservation and continued measurement.
  On the amended patch, require a complete stable suite and packaged
  workbench with all existing 1,086 cases, architecture checks and
  smoke coverage, and check the execute-test-cases log for recurrence of
  the measure-buffer warning. Retain comparison, bundle identities and
  raw exits. Run the unchanged full local host matrix and full Qlty
  baseline/final and aggregate. Record independent review of the exact
  follow-up patch before a focused completion commit on the same PR.
- Stop conditions: if the warning persists in a comparable run, another
  process owns it, or a regression points outside this boundary, return
  the new evidence to Main. Clearing retained measures is successful
  locally when the matched stable run keeps its checks and the warning
  does not recur. Only unchanged exact-new-head Verify, CodeQL and Qlty
  Cloud checks can clear the hosted gate. If Verify still fails, scope
  remains blocked pending diagnosis. Later slices stay at `PLANNED`.

- Implementation: the Desktop stable root teardown clears retained Node
  measure entries after case teardown. The actual-runner probe passed
  for an intentionally failing fixture and the next successful case.
  It verified marks, the clock, observer delivery, case teardown and
  failure propagation. The implementation stayed in the approved path.
- Local validation: Pass. The default full package command exited 0.
  Desktop stable passed all 1,086 cases and its packaged workbench.
  The comparable retained suite had one 1,000,001-measure warning. The current
  suite logged zero. This observation establishes warning behavior.
  Hosted timeout causality remains unproven.
- Quality: Pass. The full Qlty scans removed one existing runner lint
  finding and found zero new or worsened results. The Qlty aggregate
  passed. The [follow-up evidence](/private/tmp/ajs-advanced-search-slice1-verify-stabilization/manifest.md)
  records comparative logs, the current host matrix, exact scope and
  checked substantive SHA-256
  `c8d446062e1999bbebea4acf70b3354d792dcead923c0000c9d717b77cc40fcb`.
- Verify follow-up readiness: independent implementation review returned
  Ready on patch SHA-256
  `b34ed3ef3672fa6633c764f99df7467b4c88ed28be1728bdb0e80ea1afcdd2f7`.
  The focused completion commit and unchanged exact-new-head
  Verify, CodeQL and Qlty Cloud checks are required before Layer 2.

### Slice 2. Parameter presence and origins

- Lifecycle state: PLANNED. Depends on Layer 1.
- Acceptance: AS-2. A user can find an applicable unset field or distinguish
  an explicit, defaulted and inherited parameter, including an inherited
  default. Wrong types, malformed, duplicate or dependency-unknown fields
  cannot establish a negative value match. Localized controls expose valid
  field/operator combinations.
- Solution Shape:
  - Domain `models/parameters` owns pure file-monitoring and `rg` facts
    (`AdvancedSearchParameterFact`) such as declaration and effective origin.
    Reuse `DEFAULTS.Flwc` and `resolveRootJobnetDefaultRawValue`. Move the
    two existing file-monitoring value checks from diagnostic ownership to
    shared parameter ownership with behavior-preserving diagnostic exports.
    Reuse the byte-length predicate after strict quoted decoding for the
    origin fact. Existing diagnostic and semantic-diff entry points keep
    their original raw/unquoted checks and outcomes. Keep typed declaration
    evidence and origin independent, so malformed retained text is present.
  - Application extends `AdvancedSearchQuery` with bounded interpreted
    fields and operator capabilities. Obtain a reliable normalized unit type
    from a single valid retained `ty` matching the DTO. Missing or invalid
    declarations remain unknown. Walk actual parsed group and jobnet
    parent/child edges with ancestry context, verifying declared types and
    identity at each edge. Only a continuous `g` ancestry from a parsed
    top-level group establishes the boundary for the first `n`, and only
    continuous `n` descendants inherit the proved root's state. Detached
    or unsupported chains remain unknown. The normalized root flag and a
    nearest raw-key lookup do not establish root identity. The evaluator
    retains Slice 1 scan limits and true/false/indeterminate behavior.
    The form receives approved field capabilities from application instead
    of reimplementing JP1 rules.
- Validation focus: shared validator characterization, `rg` root/nested
  origin matrix and domain truth predicates for absent/inapplicable/unknown,
  malformed, repeated and invalid `ty`. Include parsed typed group
  root/nonroot cases, a detached root candidate, and a chain with missing
  or unreliable type evidence. Assert the fallback flag cannot prove a
  default or inheritance. Use parsed quoted `flwf` with both escapes, bare
  and empty quoted tokens, and verify retained malformed tokens count as
  present without matching absence or interpreted value predicates.
  Cover a parser-rejected definition as unavailable. Existing diagnostics
  and semantic diff suites cover reused helpers. Exercise grouped inheritance
  and filename presence through the shared host workbench.
- Exact implementation and validation-support paths:
  - `src/domain/models/parameters/fileMonitoringParameterHelpers.ts` (new)
  - `src/domain/models/parameters/advancedSearchParameterFacts.ts` (new)
  - `src/domain/services/diagnostics/MonitoringWaitDiagnosticRules.ts`
  - `src/application/viewer-search/advancedSearchQuery.ts`
  - `src/application/viewer-search/searchAdvancedDefinitionUnits.ts`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/advancedSearchParameterFacts.test.ts` (new)
  - `src/test/suite/searchAdvancedDefinitionUnits.test.ts`
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`
- Boundary: only `flwf`, `flwc`, `rg` gain interpreted capabilities.
  Existing visible List defaults and diagnostics remain compatible. Durable
  publication of the new shared rule belongs to the approved closure patch.

### Slice 3. Named profiles and session history

- Lifecycle state: PLANNED. Depends on Layer 2.
- Acceptance: AS-3. Profiles survive reopening the workspace, can be
  deliberately updated or deleted, and reload only through a valid query
  submission for the current definition. History stays in the live panel.
  Broken storage, rejection, duplicates and multiple panels have predictable
  outcomes. No search content goes into settings, sync, files or telemetry.
- Solution Shape:
  - Application `viewer-search` owns the versioned profile record,
    bounded normalization and update inputs, sharing the query validator.
    Store metadata for name and conditions only, with a hard bound of
    24 profiles and 512 KiB of UTF-8 JSON.
  - Host presentation injects the VS Code workspace `Memento` in bootstrap
    (supported since the minimum). Reuse Unified Viewer request/response
    routing through typed, bounded list/save/delete messages. Use one
    per-activation serialized host store. Apply mutations against the last
    storage state in queue order and acknowledge only a successful write.
    Correlate responses with panel/request. Disposed, old or non-Unified
    requests cannot apply UI state. Round-trip bounds, fail closed for
    unrecognized stored versions, and return localized error codes without
    logging input. No new extension configuration or command.
  - Webview controller owns the in-memory deduped history and profile action
    state. Reload profiles when opening the reuse controls. Use the latest
    acknowledged collection after a mutation. Canonicalize validated
    queries for dedupe without reordering their conditions. A failed write
    leaves the displayed profile set intact. Recall uses the existing
    submission path.
- Validation focus: profile schema and storage isolation, capacity, retry,
  concurrent writes, stale responses, unsupported versions and privacy.
  Verify webview/host protocol validation and desktop/web host reopening
  while keeping automated history session tests in the integration suite.
- Exact implementation and validation-support paths:
  - `src/application/viewer-search/advancedSearchProfiles.ts` (new)
  - `src/presentation/vscode/webview/advancedSearchProfileStore.ts` (new)
  - `src/presentation/vscode/webview/viewerMessageRouting.ts`
  - `src/presentation/webview/viewerHostMessages.ts`
  - `src/presentation/webview/viewerRequestMessages.ts`
  - `src/bootstrap/extension/viewerWiring.ts`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/presentation/webview/editor/shared/useAdvancedSearchProfiles.ts` (new)
  - `src/presentation/webview/editor/shared/useViewerSearch.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/advancedSearchProfiles.test.ts` (new)
  - `src/test/suite/advancedSearchProfileStore.test.ts` (new)
  - `src/test/suite/viewerHostMessages.test.ts`
  - `src/test/suite/viewerRequestMessages.test.ts`
  - `src/test/suite/viewerMessageRouting.test.ts`
  - `src/test/suite/viewerWiring.test.ts`
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`
- Boundary: workspace-scoped explicit named saves with no cross-workspace sync,
  persisted history, or new telemetry contract.

### Slice 4. Current-result CSV

- Lifecycle state: PLANNED. Depends on Layer 3.
- Acceptance: AS-4. Export the complete active result from List or Flow
  in identical fixed order and format. CSV does not depend on presentation
  state and does not leak query text. A stale, pending, unavailable or
  empty result cannot trigger the save request. Ordinary List Copy and Save
  continue to honor visible rows and columns, including the matches filter.
- Solution Shape:
  - Application projects immutable Advanced result identities and unit types
    into the fixed report `exportAdvancedSearchCsv`. Use the existing
    `exportUnitListCsv` row encoding with an opt-in 4 MiB preflight shared
    where quoting, row numbering and record separators already live.
    Count all UTF-8 cell bytes, header bytes, doubled quotes, delimiters, row
    numbers and LF separators before formatting the report. Bound encoding
    work using `TextEncoder.encodeInto` against the remaining byte budget,
    reusing one buffer no larger than the limit. Stop if a cell cannot
    fit or escaping would exceed the remaining budget. Count the formula
    prefix before formatting rather than eagerly copying long cells.
    For the results report, neutralize formula starters `=+-@`, tab, CR and
    LF in unit-name and path cells, including when preceded by whitespace.
    Keep the ordinary List formatter path unbounded as before, without
    formula prefixes or new save validation.
  - Unified Viewer makes the current revision/generation check at the
    explicit Save action and uses
    `createUnifiedViewerSaveRequest("csv", content)`. Existing host Save,
    filesystem and cataloged success telemetry are sufficient. No new host
    route, runtime dependency or duplicated CSV escaper.
- Validation focus: exact cells and order including quotes/newlines,
  formula prefixes, long multibyte Unicode fields, exact-limit and
  one-byte-over output, and rejection before construction or dispatch.
  Exercise both modes, different List sort and columns, and stale/no-match
  actions. Verify distinct advanced output and both ordinary Copy and
  Save CSV payloads with the List matches filter on and off.
  Shared host workbench observes the real webview's save dispatch by
  capturing the CSV SAVE message at the webview boundary. The test intercepts
  the save request, and other messages stay on their normal routes.
- Exact implementation and validation-support paths:
  - `src/application/unit-list/exportUnitListCsv.ts`
  - `src/application/viewer-search/exportAdvancedSearchCsv.ts` (new)
  - `src/application/viewer-search/searchAdvancedDefinitionUnits.ts`
  - `src/presentation/webview/editor/UnifiedViewerApp.tsx`
  - `src/presentation/webview/editor/shared/AdvancedSearchControls.tsx`
  - `src/presentation/webview/editor/shared/useViewerSearch.ts`
  - `src/resource/i18n/message_en.ts`
  - `src/resource/i18n/message_ja.ts`
  - `src/test/suite/exportUnitListCsv.test.ts`
  - `src/test/suite/exportAdvancedSearchCsv.test.ts` (new)
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/support/unifiedViewerWorkbench.ts`
- Boundary: result save only. The boundary reuses the
  current host save and CSV formatter.

## Feature Exit

- Complete cross-slice acceptance and verify desktop and web plus the
  current minimum VS Code engine. Retain review, approval and raw evidence
  references in the layer PRs before removing the feature documents.
- Planned durable propagation, with its own Closure Approval: update
  `docs/requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md`
  for observable search and reuse, add
  `docs/requirements/use-cases/uc-export-advanced-search-csv.md` and index it
  in `docs/requirements/use-cases/README.md`, record shared `rg` definition
  semantics in `docs/requirements/domain-rules/interpret-jp1-parameters.md`,
  and update `README.md` and `CHANGELOG.md` for the shipped workflow.
  The existing CSV use case continues to own visible-list output. The
  repository roadmap has no Phase 4 entry to remove.
- Selected-folder removal boundary:
  `docs/specs/features/advanced-search/SPECS.md`,
  `docs/specs/features/advanced-search/TASKS.md`, and
  `docs/specs/features/advanced-search/TRACEABILITY.md`.
- Top-layer PR and final feature identity are pending. Follow
  [Feature Exit](../../README.md#feature-exit-review-output) and
  [native stacks](../../README.md#github-standard-stacked-pull-requests)
  for independent closure-patch review, explicit Closure Approval, closure
  commit, refreshed exact-head gates and separate Human Merge Approval.
  The final closure and actual merge results belong in the top-layer PR.
