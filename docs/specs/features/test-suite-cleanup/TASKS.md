# Feature Tasks: Test Suite Cleanup

## Agent Brief

- Purpose: establish the CI/local UI boundary for the test pyramid. See the
  [acceptance](SPECS.md#requirements-and-acceptance).
- Active scope: review the durable test-policy addition at Feature Exit.
- Decision context: [test ownership](../../validation.md#test-organization-and-repair),
  [changed-surface policy](../../validation.md#validation-by-changed-surface),
  and [traceability](TRACEABILITY.md).
- Validate: complete baseline/final host, coverage and Qlty evidence for the
  approved paths. See the slice validation below.
- Constraints: preserve distinct host and product evidence. Phase 4 PR #366
  is outside the feature, pending overlap assessment when that work resumes.

## Current state

- Lifecycle state: PLANNED
- Next decision: independent review of the expanded Feature Exit scope.
- Slice 1 is published as [PR #367](https://github.com/kittybbit/vscode-ajsbutler/pull/367)
  at `fa825c973690e3b53b8e2e13acd93370bcc8278e`. Its existing evidence and
  GitHub gates remain applicable to the corresponding identities.
- Comparison base: `main` at `ba20df6540a4acf509534171aae01a861d8f327f`.
- Approved plan commit: `89a94a2505444d22ee34693de29b1c4417671339`.
- Gate evidence: independent review Ready with no findings on plan
  SHA-256 `96d467149607999b1d8adf31def43c7eb305f5663bb0fcb6a800473bdba3abee`.

## Human Approval

- Status: Approved under the user’s review-first execution decision
- Approved at: authorized in current conversation
- Approved scope: non-UI CI, explicit local UI, and the evidenced case change.
- Approved paths: the exact Slice 1 paths below.

Apply the user’s review-first direction to this request. Finding-free
independent review authorizes proceeding through the commit and PR gates.
Human approval is consolidated at Feature Close. The follow-on audit has
its own reviewed boundaries.

## Native stack and validation

- One layer, branch `codex/test-suite-cleanup`, targeting `main`. Record
  actual PR and commit identities after publication. There is no dependent
  implementation branch in this feature.
- Follow [native stacks](../../README.md#github-standard-stacked-pull-requests)
  and the [Evidence Contract](../../evidence.md#evidence-contract).
  Retain exact-head GitHub checks and applicable Cloud gates.
- For the implementation, verify the old and new runner selection and
  inputs. Run the Quality Contract baseline/final observations with matching
  full-repository selection and final `rtk pnpm run qlty`. Keep logs,
  analyzed inputs, findings and exact identities. Relevant product testing
  is documented below. No coverage or configuration exception is planned.

## Slice 1. Non-UI CI and explicit local UI

- Lifecycle state: SLICE_COMMITTED
- Outcome: the existing Verify workflow runs only the non-UI test matrix.
  The build, syntax/type checks, complete architecture catalog, supported
  Desktop/API and browser/API smoke remain. Contributors can run remaining
  UI checks explicitly. The CI path removes the packaged workbench launches
  and product-rendering cases as executions. Tests that prove different
  local behavior remain available pending the follow-on audit.
- Solution Shape:
  - Package command `pnpm test` remains the canonical CI and local non-UI
    command. Factor shared build plus test typecheck into one preparation
    script. Build only the named `web-test` fixture for the CI path using
    the existing Webpack configuration. Desktop stable runs the core Mocha
    suite, and Desktop 1.75.0 and Chromium Web run the bundled host smoke.
    Preserve test exit propagation and the current Desktop target options.
  - The Desktop suite selects `suite/**/*.test.js` under compiled
    `out/test` for its core path and `ui/**/*.test.js` for explicit local
    UI. Reuse existing aliases, globals and setup/teardown. File ownership
    and the entry point are explicit. A scenario may use a synthetic DOM
    to probe state, messages or failures without testing a product control
    or rendered behavior. Test suffixes and package imports alone do not
    determine ownership.
  - The architecture catalog's raw-parser test helper guard scans
    `src/test/suite` and `src/test/ui` recursively for `.test.ts` and
    `.test.tsx`, the source counterparts of both runner selections.
    Compare normalized repository-relative paths against the same six
    approved raw-helper importers, which all stay in `src/test/suite`.
    Reuse the existing import-reference analysis to recognize the helper
    from nested relative paths and named aliases. Reject a raw-capable
    opaque import rather than treating it as a normalized-only import.
    Keep every other architecture rule and existing exception boundary.
  - Package command `pnpm run test:ui` runs shared preparation, then builds
    only the named accessibility fixture. A dedicated local runner uses
    the UI Mocha entry in Desktop stable and drives the existing packaged
    Desktop stable, Desktop minimum and Web workbench checks outside the
    default path. Move the Desktop Playwright launcher out of the core
    entry. Use the existing Web workbench support from the local runner.
    Keep unique clipboard, actual focus/rendering, export and source
    preservation assertions. Do not make a second host launch part of
    `pnpm test`. The local UI sizes and duplicate levels are inputs to the
    case audit, with the most expensive checks explicit and opt-in.
  - Keep native binary Webview transport in Desktop stable core by moving
    the existing raw message probe from the workbench entry to a test-only
    support module invoked from the core entry. The browser bundle retains
    its own binary probe. Neither inspects rendered controls. The transport
    checks exercise different hosts. Remove the workbench entry's unused
    full-suite fallback and smoke-only flag once ownership is explicit.
  - Keep Web command registration, diagnostics, hover, binary transport and
    semantic capture/freshness/rollback in the host bundle. Move the ending
    real active-tab title assertion to the local Web workbench already
    opening the Flow view. Core may show a document to set up diagnostics
    or hover and may create a Webview to test raw transport. Navigation,
    active tab state and displayed titles belong to local UI.
  - Verify retains Xvfb and Chromium installation because the official
    `@vscode/test-web` runner launches a browser for extension-host tests.
    Keep the workflow job and required checks. Clarify step names and
    continue calling `xvfb-run -a pnpm test`. CI does not launch the local
    runner, browser accessibility fixture or packaged workbench.
- Implemented Solution Shape:
  - Package scripts own preparation, named fixture selection and test order.
    The shared Desktop Mocha runner owns setup, cleanup and failure handling.
    Its two extension-host entries select one positive root each. Existing
    Mocha globbing, VS Code SDKs and Playwright own discovery and host launches.
  - The local runner owns packaged Desktop and Web workbench orchestration.
    Test support owns the Desktop signal protocol and binary probe as separate
    host boundaries. The core entry runs the native binary probe after the
    suite. Web keeps the corresponding bundled-host probe.
  - The repository architecture test owns the raw-parser importer check across
    both source roots and reuses the existing import reference collector and
    production dependency catalog.
- UI ownership decisions:
  - Move complete suites when their tested boundary is rendered
    application behavior. This covers accessibility DOM, Explorer
    components and DOM, shared result presentation, Table shell,
    Unified Viewer and the viewer filter control. Preserve the product
    assertions in the new local location.
  - Split the real Flow graph/tree/header and SVG/PNG control integration
    cases from `flowContentsIntegration.test.ts`. Keep its two
    relationship-reveal completion/staleness cases as synthetic hook
    callback contracts with no product controls.
  - Move only the overflow CSS/DOM lifecycle case from
    `flowViewerEffects.test.ts`. Keep its mocked viewport, subscription
    and readiness protocol probes. Keep synthetic state probes in
    `flowScopeState.test.ts`, `flowViewerController.test.ts`,
    `flowViewportAdapter.test.ts` and `semanticDiffExplorerThemeContext.test.tsx`.
    Keep bootstrap failure/privacy and standalone SVG XML assertions in
    core. A DOM fixture used as an adapter or serializer probe is allowed.
  - Move the two actual tab cases out of `extension.test.ts`. Keep
    command registration, diagnostics and hover. In
    `showUnitDefinitionInteraction.test.ts`, move the actual utility-cell
    output case and retain the pure projection, keyboard and privacy
    cases. Replace the standalone React prop assertion with observable
    focus behavior in the existing local Table shell integration case.
    Focus its standalone definition opener, open the dialog, verify focus
    enters the dialog, close it, and verify that focus returns to the same
    opener. The standalone dialog uses MUI restoration. The Unified
    Viewer owns its own restoration and keeps separate coverage.
- Exact implementation and validation-support paths:
  - `package.json`
  - `.github/workflows/verify.yml`
  - `src/test/runTest.ts`
  - `src/test/runWebTest.ts`
  - `src/test/runUiTest.ts` (new)
  - `src/test/suite/index.ts`
  - `src/test/suite/desktopTestEntry.ts`
  - `src/test/suite/architectureDependencyRules.test.ts`
  - `src/test/ui/desktopUiTestEntry.ts` (new)
  - `src/test/support/flowImageDesktopSmoke.ts`
  - `src/test/support/flowImageDesktopWorkbench.ts` (new)
  - `src/test/support/desktopWebviewTransport.ts` (new)
  - `src/test/support/flowImageWebSmoke.ts`
  - `src/test/suite/webSmoke.ts`
  - `src/test/suite/extension.test.ts`
  - `src/test/ui/extensionTabs.test.ts` (new)
  - `src/test/suite/flowContentsIntegration.test.ts`
  - `src/test/ui/flowContentsIntegration.test.ts` (new)
  - `src/test/suite/flowViewerEffects.test.ts`
  - `src/test/ui/flowViewerEffects.test.ts` (new)
  - `src/test/suite/showUnitDefinitionInteraction.test.ts`
  - `src/test/ui/showUnitDefinitionInteraction.test.ts` (new)
  - `src/test/suite/accessibilityDom.test.tsx`
  - `src/test/ui/accessibilityDom.test.tsx` (new, moved from suite)
  - `src/test/suite/semanticDiffExplorerComponents.test.tsx`
  - `src/test/ui/semanticDiffExplorerComponents.test.tsx` (new, moved)
  - `src/test/suite/semanticDiffExplorerDom.test.tsx`
  - `src/test/ui/semanticDiffExplorerDom.test.tsx` (new, moved)
  - `src/test/suite/sharedResultPresentation.test.tsx`
  - `src/test/ui/sharedResultPresentation.test.tsx` (new, moved)
  - `src/test/suite/tableShellIntegration.test.ts`
  - `src/test/ui/tableShellIntegration.test.ts` (new, moved)
  - `src/test/suite/unifiedViewerIntegration.test.tsx`
  - `src/test/ui/unifiedViewerIntegration.test.tsx` (new, moved)
  - `src/test/suite/viewerFilterSelect.test.tsx`
  - `src/test/ui/viewerFilterSelect.test.tsx` (new, moved)
  - `docs/specs/features/test-suite-cleanup/TASKS.md`
  - `docs/specs/features/test-suite-cleanup/TRACEABILITY.md`
- Boundaries: production, generated artifacts, dependencies, build targets,
  host versions, underlying product assertions, default test timeouts and
  CI branch rules stay within their current contracts. Reuse the existing
  Webpack names and UI helpers. Any required additional repository path or
  semantic deletion returns to Main before editing.
- Validation:
  - Retain the old successful main Verify evidence and exact inputs.
    Capture case identities and counts by domain/application, adapter/core
    presentation, host API and UI layers, host launches, bundle targets and
    major phases before and after. Record differences in hosts, toolchain
    and environment when comparing timing. Identify file moves and explicit
    deletions separately from test executions no longer selected by CI.
  - On the final candidate run `rtk pnpm test` end to end with
    production builds, typecheck, full architecture, Desktop stable,
    Desktop 1.75.0 and Chromium Web. Record expanded core selection and
    every executed launcher. Verify the browser host retains real smoke
    and binary transport and the Desktop stable core retains its probe.
    Trace Verify through the package scripts, compiled entries, bundle
    names and test manifests. No default run may execute local UI files,
    Playwright workbench paths, or the browser accessibility fixture.
  - Independently run `rtk pnpm run test:ui` using supported headless or
    virtual-display execution. Confirm the moved suites are selected
    only there, both entry points propagate failures and the retained
    packaged workbench behavior still runs. Retain existing CI-owned
    contract cases unchanged. Record actual pass or missing coverage.
  - Run Markdown lint for changed Markdown, `rtk git diff --check`, the
    existing architecture checks and full Qlty baseline/final plus the
    aggregate. Verify the exact PR head's existing GitHub and Cloud checks.
    Confirm the same six allowed paths and coverage of nested TS and TSX
    tests in both roots. Use an isolated negative probe for an unapproved
    raw import in a nested UI TSX test. The default run still executes
    the entire architecture catalog.
- Evidence and gates:
  - The [retained manifest](/private/tmp/ajs-test-cleanup-impl.wThEcj/manifest.json)
    indexes the approved and changed paths, input identities, checks,
    before/after case lists, launchers and time observations.
  - The successful [baseline Verify run](https://github.com/kittybbit/vscode-ajsbutler/actions/runs/49116435915)
    used the same tree as the selected comparison base. Its 1,074 passing
    Mocha cases include 81 UI cases. The local final default command
    passed 993 cases from 158 core files and the three required hosts.
    The local UI command passed 80 cases from 11 files and the packaged
    Desktop stable, Desktop minimum and Web workbenches. An existing
    test now covers observable focus behavior in place of one old prop case.
  - Architecture and isolated entry checks passed. The architecture
    guard retained the six raw-helper importers and rejected nested
    aliased raw access and opaque access. Both entries surfaced an
    isolated injected failure from their selected root.
  - Full Qlty comparison found no added or worsened findings. The
    aggregate passed. The manifest records the two unrelated baseline
    formatting notes and the confirmed nondeterministic duplicate metric.
  - The manifest records local host timings and earlier retries. The
    exact-head GitHub Verify and Qlty Cloud remain publication gates.
    Independent implementation review precedes the completion gate.

## Follow-on case audit

- The requested repository-wide reduction remains open. Use the complete
  tracked inventory and the CI/local split as its starting point.
  Inventorying or moving a test does not establish semantic redundancy.
- Audit whole slices of the pyramid by observed contract, initial and
  adverse input, and assertions. Start with expensive integration and
  optional UI repetitions, and compare each candidate with cheaper
  application/domain or boundary evidence. Assess the remainder of the
  tracked corpus, including fixtures and support, before exit. Track
  intentional overlaps such as transport on different extension hosts,
  visibility only in a real browser and distinct JP1/AJS input families.
- Examples to verify before deletion planning: the standalone Semantic
  Diff command-name literal compared with manifest and activation tests,
  repeated `ViewerFactory` existing-panel setups, and the large
  plain-row CSV example compared with exact CSV contract cases. These are
  candidate findings, with no edit authority in this feature.
- Main owns the handoff for that audit. Record case disposition, kept
  evidence or non-contract rationale, and orphaned support. Open a
  separate exact scoped plan after determining the deletion set. Do not
  grant blanket approval over the test tree. Full cleanup still requires
  independent review of the substantive reduction and before/after
  pyramid evidence.

## Feature Exit

- Check this feature's CI boundary and coverage, record the downstream
  repository-wide audit as unfinished, and preserve the Phase 4 overlap
  follow-up while PR #366 is paused.
- Planned durable propagation: update `CONTRIBUTING.md` for the default and
  optional commands, host matrix and Chromium/Xvfb prerequisites.
  Update `docs/specs/validation.md` in its existing test organization and
  validation sections with these concise rules:
  - Test execution and pass/fail are deterministic runner and assertion
    results. Model inference or judgment cannot execute or decide a test.
    Independent SDD review assesses behavior, coverage, scope and evidence.
  - Apply the test pyramid and minimize the number of tests. Prefer one
    lowest meaningful layer per contract. Add a case only for a distinct,
    uncovered observable contract or material risk, with reviewable
    justification. Remove redundancy and artificial permutations while
    preserving distinct contracts, without fixed ratios or quotas.
  - CI/CD runs the non-UI matrix, including distinct Desktop/Web host
    contracts, build, type and architecture checks. Run necessary local
    UI tests primarily through deterministic DOM and accessibility
    assertions. Visual checks are development-only and excluded from
    CI/CD and required SDD test evidence.
    Validate the durable edits under the policy/document changed-surface
    tier, with Markdown lint, local links, policy consistency and diff
    checks. The addition describes the implemented CI boundary and test
    design policy. Reuse existing product evidence where its identity and
    inputs remain valid.
- Record the outstanding audit in `docs/specs/roadmap.md` at closure if a
  separate feature has yet to take ownership.
- Planned temporary removal paths after Closure Approval:
  `docs/specs/features/test-suite-cleanup/SPECS.md`,
  `docs/specs/features/test-suite-cleanup/TASKS.md` and
  `docs/specs/features/test-suite-cleanup/TRACEABILITY.md`.
- Retain old/new evidence and the follow-on owner in the top PR before
  feature document removal. Follow [Feature Exit](../../README.md#feature-exit-review-output)
  and [native stacks](../../README.md#github-standard-stacked-pull-requests).
