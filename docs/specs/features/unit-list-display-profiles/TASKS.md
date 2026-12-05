# Feature Tasks: Unit List Display Profiles

## Agent Brief

- Purpose: switch visible unit-list columns for review or investigation.
  See [feature acceptance](SPECS.md#requirements-and-acceptance).
- Active slice: Slice 1 (Built-in Profiles). The approved fixed-controls plan
  is committed. The reviewed implementation has Completion Approval.
- Decision context: the webview owns profile membership and applies it through
  the existing column visibility state. Start with the [slice](#slice-1-built-in-profiles).
- Validate using the [validation index](#validation-index) and
  [traceability](TRACEABILITY.md).
- Constraints: use existing columns and the current VS Code engine range.
  Preserve manual controls, search behavior, selection, sorting, and CSV.

## Current State

- Lifecycle state: `SLICE_APPROVED`
- Feature kind: transient branch feature
- Comparison base: `main` at `53c90e218094c8335ca0692c7880c1ed95517144`
- Branch: `codex/unit-list-display-profiles`
- Current layer head: approved fixed-controls plan commit
  `f4fe723b7095887fe8a71c11660302e78ac08257`. The uncommitted implementation
  contains ten product/test paths: the six approved UI delta paths updated in
  place and four unchanged paths carried forward from the reviewed patch. The
  final patch manifest and validation evidence are recorded in
  `/private/tmp/ajsbutler-unit-list-profile-fixed-controls-implementation-f4fe723/final/record.md`.
- Readiness: approved behavior and boundary checks are complete. The aggregate
  quality command passes. The full-repository check retains the same three
  findings as the clean-plan baseline; details and SARIF are in the evidence
  record.
- Implementation review: Ready on final reviewed manifest SHA-256
  `a887f584d478e816f02702683e4758ab6f6b4ccf477dd7261edb4607c52cf961`.
- Completion Approval: Approved in current conversation for the exact
  reviewed Slice 1 patch and paths in the final evidence record.
- Next gate: completion commit, then PR publication.
- Current replan evidence:
  `/private/tmp/ajsbutler-unit-list-profile-fixed-controls-replan.KL5Plj/record.md`.
  The record binds the plan-only patch to HEAD and the unchanged implementation
  to its separate manifest. Independent review returned Ready on plan
  manifest SHA-256
  `5140f048eb9cbfbf7c72b4b60af3d7dc6f93c3f169b97b82864602240745b5a8`.
- Prior Slice 1 review: Ready on manifest SHA-256
  `274c987e0b9129763804c9e56890a27b27e7791a2bb4b2f40fbb5a5498a00789`.
  See `/private/tmp/ajsbutler-unit-list-profile-corrections-cfccf3cc/metadata-p3/record.md`
  and `completion-review-gate.patch` in the same evidence directory. Completion
  Approval was pending when the user requested the UI change. The revised
  implementation has since passed independent review.

Apply the [Lifecycle State Contract](../../README.md#lifecycle-state-contract).

## Native Stack References

- Layer 1: sole planned PR from `codex/unit-list-display-profiles` to `main`.
  There is no predecessor, and publication is pending. Record the PR URL and
  base/head at publication.
- Final feature identity: layer 1 including the approved closure patch. The
  final commit and PR checks are pending implementation and Feature Exit.
- Feature Exit: propagate the current user workflow into `README.md`, the
  sustained behavior contract into
  `docs/requirements/use-cases/uc-view-unit-list.md`, and the user-visible
  addition into `CHANGELOG.md` under Unreleased. The CSV use case already
  states the visibility rule. The roadmap has no matching item to update.
- The same PR carries the planned closure updates and removal of exactly
  `docs/specs/features/unit-list-display-profiles/SPECS.md`,
  `docs/specs/features/unit-list-display-profiles/TASKS.md`, and
  `docs/specs/features/unit-list-display-profiles/TRACEABILITY.md` after the
  closure review and approval gates. Record the projected final identity,
  evidence, checks, approval references, and merge result in that PR.

Apply [native stacks](../../README.md#github-standard-stacked-pull-requests).

## Human Approval

- Status: Approved
- Approved at: approved in current conversation
- Approved scope: the reviewed fixed-controls UI replan, including the
  localized action prompt and return to the unselected state after applying.
- Approved paths: the planning package and exact UI delta paths in the
  [proposed approval boundary](#proposed-approval-boundary).
- Prior approvals: the original plan manifest SHA-256
  `75a8480a7e78d4d68700b6acc215e748045fb80d11884e471619ac78c51a9095`
  received independent Ready and explicit Human Approval, recorded in
  `b024d845d4d93d5e4674a66cd37368a825eec87b`. The formatter replan manifest
  SHA-256 `c067bc0d69bd90b63518502e9ff5efd6f731bc1f9f37db1f86e08dab7fecc84e`
  received independent Ready and explicit Human Approval for the table
  formatting and quality evidence refresh. Main committed that package at
  the current layer head. These approvals identify the frozen implementation
  lineage. The fixed-controls delta was separately approved.

Apply [Human Approval](../../README.md#human-approval) and the
[approval-gated commit policy](../../README.md#approval-gated-commit-policy).

## Implementation Slices

### Slice 1: Built-in Profiles

- Lifecycle state: `SLICE_APPROVED`
- Scope and value: add six on-demand display presets to the existing Display
  Columns popover, alongside the existing show-all and manual controls. This
  slice delivers the complete built-in profile workflow and its regression
  coverage in one PR.
- Acceptance: all four [profile requirements](SPECS.md#requirements-and-acceptance)
  and the [membership](#preset-membership) below.
- Dependency: reviewed, explicitly approved, committed planning package.
  The existing TanStack table, Material UI popover, and localized message
  lookup are sufficient. No predecessor slice or new package is required.
- UI behavior: keep the display-columns heading on the left and group the
  labeled Show All and Hide All actions on the right beside Close, which is
  rightmost. Put one compact profile dropdown in the same fixed top area.
  Keep the popover constrained to the viewport with the fixed area outside a
  flexing, internally scrolling body that contains only manual accordions.
  At 420 × 220 the whole fixed area remains reachable and the clipped body
  can scroll. Profile choice applies once and restores the localized prompt
  without moving focus or closing the popover. After a manual change, the
  user can choose the same profile again. Closing restores focus to the
  opener. Keep the existing grid fallback and English/Japanese localization.
- Impact: preset application makes one replacement of controlled column
  visibility. Grid cells, highlights, focus candidates, and CSV columns use
  the visible columns. Search matches on submission use the existing visible
  cells and path rules. The preset preserves the stored query and current
  results until the normal search controls change them. Sort (including a
  hidden sort key), selection, tree scope, column order, and unit data stay
  intact.
- Production readiness: all built-ins include core identity and keep the
  non-hideable row number. Verify against actual table columns to catch renamed
  IDs, ensure nested groups are handled as leaves, and avoid stale manual
  visibility in a new preset. Changing presets visits the columns only. Large
  lists retain their existing row projection and virtualization. No storage,
  Node capability, host command, or telemetry event is introduced. Existing
  `engines.vscode` remains `^1.75.0`.

#### Preset Membership

Every profile shows `group1.col1`, `group1.col2`, and `group1.col3` in table
order and retains `#`, which is already non-hideable. Below are the additional
leaf IDs. Column labels and values still come from the existing definitions.

- Basic information: `group2.col1` (comment).
- Execution environment: `group2.col4` (agent), `group11.col4`–`group11.col6`
  (environment and work path), `group11.col15` (runtime user), and `group15.col1`
  (execution user type).
- Abnormal completion and retry: `group11.group3.col1`–`group11.group3.col4`
  (end judgment), `group11.col12` (retry enablement), `group11.group4.col1`,
  `group11.group4.col2` (return code bounds), `group11.col13`, and
  `group11.col14` (attempt count and interval).
- Schedule: `group9.col1` (start condition), `group10.col2` (execution dates),
  `group10.group1.col1`–`group10.group1.col3` (start date), `group10.col6`
  (start time), and `group10.group3.col1`, `group10.group3.col2` (start condition
  monitoring).
- Event jobs: `group13.col1`–`group13.col8` (wait, monitor, and event-reception
  settings) plus `group13.group1.col1`, `group13.group1.col2` (file conditions).
- File transfer: `group15.group1.col1`–`group15.group1.col3`,
  `group15.group2.col1`–`group15.group2.col3`,
  `group15.group3.col1`–`group15.group3.col3`, and
  `group15.group4.col1`–`group15.group4.col3` (source, destination, and
  auto-delete where applicable for each transfer slot).

#### Proposed Approval Boundary

Product and localization paths:

- `src/presentation/webview/editor/ajsTable/DisplayColumnSelector.tsx`
- `src/presentation/webview/editor/ajsTable/tableColumnActions.ts`
- `src/presentation/webview/editor/ajsTable/tableColumnProfiles.ts` (new)
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`

Validation paths, using existing suites:

- `src/test/suite/ajsTableHeader.test.ts`
- `src/test/suite/tableColumnDef.test.ts`
- `src/test/suite/accessibilityDom.test.tsx`
- `src/test/suite/tableShellIntegration.test.ts`
- `src/test/fixtures/accessibilityDeepTreeBrowser.tsx`

Record slice evidence and gate state in `TASKS.md` and affected mapping or
validation results in `TRACEABILITY.md`. The replan commit scope consists of
`SPECS.md`, `TASKS.md`, and `TRACEABILITY.md` in this feature folder. Stage
only these three paths and confirm the frozen product and test paths are
absent from the index. The planned durable paths above belong to the separate
closure gate. Exclude other
paths, including changes to the column definitions and values, focus algorithms,
CSV generation, parse or host contracts, configuration, and dependencies. If
existing behavior requires a fix outside these paths, route it to Main before
changing it.

#### Replan Delta

The user asked for bulk and profile actions to stay in view while scrolling
through manual choices and for a more compact profile control. Retain the
existing profile catalog, visibility update, and unit-list behavior. The delta
edits only these paths within the existing implementation boundary:

- `src/presentation/webview/editor/ajsTable/DisplayColumnSelector.tsx`
- `src/resource/i18n/message_en.ts`
- `src/resource/i18n/message_ja.ts`
- `src/test/fixtures/accessibilityDeepTreeBrowser.tsx`
- `src/test/suite/accessibilityDom.test.tsx`
- `src/test/suite/tableShellIntegration.test.ts`

The selective replan commit contains only this feature's three Markdown files.
The other previously reviewed product and test paths remain frozen. Verify
the new UI delta against the frozen product/test manifest and review the whole
final Slice 1 implementation patch before the completion gate.

#### Validation Index

- Prior evidence: the reviewed manifest and its P2 substantive and P3
  documentation evidence remain available through the prior Slice 1 review
  record. The refreshed clean-plan baseline and final results for this patch
  are recorded in
  `/private/tmp/ajsbutler-unit-list-profile-fixed-controls-implementation-f4fe723/final/record.md`.
  Reuse individual results only for checks with unchanged inputs, tools,
  dependencies, configuration, and coverage.
- Build both production targets and editor bundles with `rtk pnpm run build`.
  Compile test TypeScript with `rtk pnpm exec tsc -p tsconfig.test.json` and
  the browser fixtures with
  `rtk pnpm exec webpack --config webpack.web-test.config.js --mode production`.
  Run the six headless suites from the repository root with
  `bash /private/tmp/ajsbutler-unit-list-profile-revised-plan.g5mW4D/run-targeted.sh`.
  Retain the architecture result separately. Run the headless Web smoke with
  `rtk node out/test/runWebTest.js`. Use approved headless execution outside
  the macOS sandbox if it denies the Chromium Mach port. The existing Verify
  job supplies full Desktop stable/minimum and Web coverage after publication.
- At 420 × 220 use the existing real Chromium fixture to verify the manual
  body actually overflows and scrolls. While it scrolls, assert that the
  panel's heading, bulk actions, close action, and dropdown retain their
  viewport bounds and stay actionable. Check the bulk controls' order and
  visibility, real keyboard profile selection, forced-colors focus indicator,
  retained focus after applying, repeat selection after a manual change, and
  focus return when closing. The component and shell tests verify both bulk
  actions, localized prompt and labels, profile/no-profile transitions,
  manual controls, list context, and Copy/Save CSV. See
  [traceability](TRACEABILITY.md). Its current mappings already identify the
  fixed dropdown and the browser and shell regressions, so the UI delta does
  not require a separate mapping change.
- Quality: after approved replan commit, capture a refreshed full baseline
  on the clean actual commit in this checkout. Preserve and hash the pending
  product/test patch including its untracked file before any temporary
  isolation and again after restoration. Reconfirm the aggregate's changed
  formatter candidates using nonmutating checks with debug driver-selection
  logs. Preflight must identify actual paths and output status. Route any
  remaining unapproved write through Main before running the aggregate.
  Keep formatted planning docs inside the selective replan commit.
- Run the original commands from the approved quality procedure. The baseline
  and final observations use `rtk pnpm exec qlty check --all --sarif --no-fix`
  and `rtk pnpm exec qlty smells --all --sarif --no-snippets`. On the final
  tree, run `rtk pnpm run qlty` before both final observations. Capture
  complete SARIF, analyzed-path inventories/counts, config and dependency
  hashes, tool version, status, and snapshot identities. Use debug
  driver-selection logs and an uncached diagnostic check when the normal
  check logs show cached targets and omit selection facts. Use the supported
  smells command with its debug selection log. Compare current baseline and
  final observations, retaining the prior records for their original base and
  content. Refresh checks if the aggregate changes their inspected inputs.
- Scope and docs: validate changed Markdown paths, local links and structure,
  check `rtk git diff --check`, include untracked paths in scope/whitespace
  inspection, and record any missing required evidence.
- Implementation results: the production build, Web fixture bundle, test
  TypeScript, six targeted suites (69 passing), and headless Web smoke passed.
  The 420 × 220 Chromium regression confirms fixed controls stay in view while
  manual accordions scroll, keyboard profile selection and reapplication work,
  forced-colors focus is visible, and closing restores the opener. The
  standard Qlty aggregate passes. Full-repository check exit 1 contains only
  the three findings present in the clean-plan baseline: Prettier findings in
  `docs/specs/README.md` and `docs/specs/evidence.md`, plus the existing unused
  ESLint-disable finding in `src/test/suite/index.ts`. Final check SARIF has
  three results; full smells reports 110 with the same per-rule counts as the
  baseline. See the implementation evidence record for exact commands,
  inventories, hashes, and output.
- Review and gates: independent implementation review, explicit Completion
  Approval, then Main's completion commit and PR publication. The PR-only
  Verify workflow runs the complete `pnpm test` chain, including Desktop
  stable and 1.75.0 under `xvfb-run` and headless Web. Record actual Verify,
  required GitHub checks and applicable Cloud gates on the current PR head
  after publication and before integration. Refresh affected required checks
  at the closure head before the separate merge gate. Use only automated
  headless or CI runners.

Apply the [Evidence Contract](../../evidence.md#evidence-contract) and
[Correction Loop](../../validation.md#correction-loop-for-deterministic-failures).

#### Solution Shape

- Owner: `presentation/webview/editor/ajsTable` owns named preset membership,
  its translation to the current TanStack leaf-column visibility state, and
  the popover behavior. `resource/i18n` supplies English and Japanese text.
  The associated tests stay on the table presentation boundary.
- Abstraction and framework use: a static named data catalog records the
  membership invariant once. Reuse current `tableColumnActions` for the
  visibility update and TanStack's `getAllLeafColumns`, hideability, and
  controlled `setColumnVisibility` for application. Material UI handles the
  popover and opener focus restoration. Use a native select with Material UI
  styling, preferably the existing NativeSelect or a small form field in
  native mode. Native option navigation and commit behavior suit six choices
  in a short viewport and avoid a nested custom menu or focus trap. Its empty
  localized prompt represents a one-shot action. Reuse the same profile
  handler so table visibility remains the sole state for which columns show.
  The fixed top controls and single scrolling accordion body are sibling
  regions within the existing popover, keeping their layout ownership local.
  Existing grid fallback, search, CSV, and manual controls retain their
  ownership.
- Names and dependency direction: use the existing `DisplayColumnSelector`
  and `tableColumnActions` entry points and an internal table profile catalog.
  The catalog uses stable leaf IDs and localization keys. The presentation
  imports resources and external UI/table libraries under its existing rules.
  Neither presentation nor test data changes the JP1/AJS field contracts.
- The architecture dependency test verifies the enforced import/catalog rules.
  Review judges the placement of the membership/visibility invariant, reuse
  of the framework, and whether the catalog and tests earn their boundaries.
- Route to Main for Replanning if semantic ownership, framework choice,
  current behavior, applicable coverage, or the approval boundary must change.

Apply [Solution Shape](../../architecture.md#solution-shape).
