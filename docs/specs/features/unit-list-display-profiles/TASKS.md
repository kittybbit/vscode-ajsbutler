# Feature Tasks: Unit List Display Profiles

## Agent Brief

- Purpose: switch visible unit-list columns for review or investigation.
  See [feature acceptance](SPECS.md#requirements-and-acceptance).
- Approved slice: Slice 1. Slice 1 has Human Approval and awaits the planning commit.
- Decision context: the webview owns profile membership and applies it through
  the existing column visibility state. Start with the [slice](#slice-1-built-in-profiles).
- Validate using the [validation index](#validation-index) and
  [traceability](TRACEABILITY.md).
- Constraints: use existing columns and the current VS Code engine range.
  Preserve manual controls, search behavior, selection, sorting, and CSV.

## Current State

- Lifecycle state: `PLAN_APPROVED`
- Feature kind: transient branch feature
- Comparison base: `main` at `53c90e218094c8335ca0692c7880c1ed95517144`
- Branch: `codex/unit-list-display-profiles`
- Next gate: commit the approved planning package.
- Gate evidence: planning discovery and validation are in
  `/private/tmp/ajsbutler-unit-list-profile-revised-plan.g5mW4D/record.md`.
  Independent plan review returned Ready for approval. The reviewed plan
  manifest SHA-256 is
  `75a8480a7e78d4d68700b6acc215e748045fb80d11884e471619ac78c51a9095`.
  Human Approval is recorded below. The planning commit is pending.

Apply the [Lifecycle State Contract](../../README.md#lifecycle-state-contract).

## Native Stack References

- Layer 1: sole planned PR from `codex/unit-list-display-profiles` to `main`.
  There is no predecessor, and publication is pending. Current branch HEAD
  equals the comparison base. Record the PR URL and base/head at publication.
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
- Approved scope: the reviewed planning package and Slice 1 Built-in Profiles.
- Approved paths: the exact product, test, and evidence paths under
  [Proposed Approval Boundary](#proposed-approval-boundary).

Apply [Human Approval](../../README.md#human-approval) and the
[approval-gated commit policy](../../README.md#approval-gated-commit-policy).

## Implementation Slices

### Slice 1: Built-in Profiles

- Lifecycle state: `PLAN_APPROVED`
- Scope and value: add six on-demand display presets to the existing Display
  Columns popover, alongside the existing show-all and manual controls. This
  slice delivers the complete built-in profile workflow and its regression
  coverage in one PR.
- Acceptance: all four [profile requirements](SPECS.md#requirements-and-acceptance)
  and the [membership](#preset-membership) below.
- Dependency: reviewed, explicitly approved, committed planning package.
  The existing TanStack table, Material UI popover, and localized message
  lookup are sufficient. No predecessor slice or new package is required.
- UI behavior: use a labeled group of Material UI buttons for one-shot profile
  actions in the existing popover. Keep the action focused while the popover
  is open and return focus to the opening control when it closes. The existing
  grid focus model supplies a visible fallback on re-entry. Use existing
  English fallback and Japanese resource lookup. Show All restores visibility.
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
validation results in `TRACEABILITY.md`. The planning commit scope consists of
`SPECS.md`, `TASKS.md`, and `TRACEABILITY.md` in this feature folder. The
planned durable paths above belong to the separate closure gate. Exclude other
paths, including changes to the column definitions and values, focus algorithms,
CSV generation, parse or host contracts, configuration, and dependencies. If
existing behavior requires a fix outside these paths, route it to Main before
changing it.

#### Validation Index

- Identity and result: implementation evidence is pending after the plan gate.
  Retain a readable command and content record for the exact patch.
- Before implementation review, run `rtk pnpm run build` for both production
  targets and the editor bundles, `rtk pnpm exec tsc -p tsconfig.test.json`, and
  `rtk pnpm exec webpack --config webpack.web-test.config.js --mode production`.
  Run the six targeted Mocha suites headlessly from the repository root using
  `bash /private/tmp/ajsbutler-unit-list-profile-revised-plan.g5mW4D/run-targeted.sh`.
  Its temporary setup provides the desktop test runner's JSDOM globals and
  path aliases without loading the extension host. The browser cases use the
  existing accessibility bundle and headless Chromium. The native browser
  launcher requires execution outside the macOS sandbox when it denies the
  Chromium Mach port. The evidence record identifies the verified route and
  setup inputs. All [observable checks](TRACEABILITY.md) and a separate
  architecture dependency result are required before implementation review.
- Run the existing Web host smoke via `rtk node out/test/runWebTest.js` before
  review when the local headless launcher is available. Record its actual
  outcome separately from the shared webview checks. If the local Web smoke
  is unavailable, record the missing result and concrete cause for the
  subsequent Verify run. This isolated presentation change leaves shared
  input contracts, parser, bootstrap, entry points, and host-dependent
  behavior intact. The local build and shared webview tests provide the
  pre-review desktop/web coverage for the changed surface.
- Quality: capture matching pre-edit and final qlty observations using
  `rtk pnpm exec qlty check --all --sarif --no-fix` and
  `rtk pnpm exec qlty smells --all --sarif --no-snippets`; run
  `rtk pnpm run qlty` on the final tree before the final observations.
  Check the aggregate formatting scope and retain the command outputs,
  versions, input manifests and configuration identity outside inspected inputs.
- Scope and docs: validate changed Markdown paths, local links and structure,
  check `rtk git diff --check`, include untracked paths in scope/whitespace
  inspection, and record any missing required evidence.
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
  popover/modal focus and button keyboard behavior. Existing grid fallback,
  search, CSV, and manual controls retain their ownership. No new port,
  storage abstraction, UI lifecycle, or layer-crossing contract is needed.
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
