# Feature Tasks: Advanced Search

## Agent Brief

- Purpose: deliver [AS-1 through AS-4](SPECS.md#as-1-field-and-compound-search)
  in the Unified Viewer with a common definition-wide result.
- Active or approved slice: Slice 1 local validation method amendment.
  All implementation path boundaries remain in force.
- Decision context: [specification](SPECS.md), [traceability](TRACEABILITY.md),
  and the paths, constraints and boundary tests below.
- Validate: documentation evidence first, then the selected slice checks and
  [quality procedure](../../validation.md#quality-contract).
- Constraints: preserve the existing basic search, standalone viewers, data
  privacy and VS Code 1.75. Runtime changes require Human Approval of the
  reviewed exact slice paths and the planning commit.

## Current state

- Lifecycle state: PLANNED
- Next decision: independent review of the local host execution method.
- Gate evidence: the focus amendment was reviewed and committed at
  `891a2ce8d24c1bd02765466d78faf09f6d9dc588`. The Slice 1 product patch
  `80c56e219c66efa40ad876ee8494d2a1f2710f60c134a7dde15743949918fdc2`
  has complete matched stage passes and failed aggregate runs in the
  [implementation validation manifest](/private/tmp/ajs-advanced-search-slice1-focus/manifest.md).
  The failed aggregate remains recorded separately.
- Comparison base: `main` at `ba20df6540a4acf509534171aae01a861d8f327f`.
- Amended plan identity and documentation evidence: see the plan handoff.

## Human Approval

- Status: Approved
- Approved at: approved in current conversation
- Approved scope: reviewed Phase 4 plan and Slices 1–4, in stack order.
- Approved paths: the exact slice and tracking paths recorded in the
  prior approved planning commit. The three additional Slice 1 paths below
  are pending independent amendment review under the execution decision.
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

| Layer | Proposed branch | PR target | Base and head |
| --- | --- | --- | --- |
| 1 | `codex/advanced-search` | `main` | Plan comparison base above. Implementation starts after plan commit. PR and implementation head pending. |
| 2 | `codex/advanced-search-origins` | Layer 1 branch | Layer 1 approved completion head. PR/base/head pending. |
| 3 | `codex/advanced-search-reuse` | Layer 2 branch | Layer 2 approved completion head. PR/base/head pending. |
| 4 | `codex/advanced-search-csv` | Layer 3 branch | Layer 3 approved completion head. PR/base/head pending. |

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

- Lifecycle state: PLANNED for this amendment. First native stack layer.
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
- Prior evidence: product patch
  `e3191e40711a979ab63d3ee41adeefa953a10fba84076c7d7a8f52703127d0f8`
  passed the listed host and Qlty automation. See the
  [prior validation manifest](/private/tmp/ajs-advanced-search-slice1/manifest.md).
  This evidence remains tied to that patch. The focus finding supersedes
  the prior AS-1 readiness result. Refresh affected evidence on the
  amended implementation before independent re-review.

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
