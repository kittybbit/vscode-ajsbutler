# Feature Specification: Test Suite Cleanup

## Purpose

Remove automated UI behavior checks from CI/CD while preserving distinct
non-UI evidence on the supported VS Code hosts. Keep explicit local UI
validation while applying the test pyramid. This is the first feature in
the requested repository-wide test cleanup.

## Source

- The current conversation requests a repository-wide review and removal of
  wasteful tests, removal of automated UI checks from CI/CD, and application
  of the test pyramid to reach an appropriate test volume.
- [Test Organization and Repair](../../validation.md#test-organization-and-repair)
  defines the repository's test ownership and deletion criteria.
- [Product use cases](../../../requirements/use-cases/README.md) and
  [architecture](../../architecture.md) own the contracts under test.

## Requirements and acceptance

- Inventory the tracked test corpus, runners and fixtures. Assess coverage at
  case level for suites that cross the CI/local UI boundary, and record the
  retained test or rule for any case removed while separating those layers.
- Physically remove excess cases and dedicated support that then has no
  consumer. Use the observed contract and meaningful boundary differences
  to decide whether to keep a case. Test slowness or a failed execution
  alone does not establish redundancy. Keep the full architecture catalog
  and coverage for distinct JP1/AJS behavior. The repository-wide removal
  audit remains a required follow-on.
- Place evidence at the cheapest layer that detects the intended regression.
  Fast domain and application cases are the foundation. Keep adapter,
  contract and host cases when a real boundary adds evidence. Keep a small
  local-only UI layer for user behavior that needs rendering or a workbench.
  Eliminate higher-layer repetition and consolidate cases that exercise the
  same rule and path. Preserve distinct JP1/AJS rules, failures, privacy
  behavior, compatibility and supported inputs. Use evidence rather than a
  target ratio or minimum number of deletions.
- Remove automated UI behavior checks from CI/CD. This covers packaged
  workbench automation and DOM tests whose assertions exercise rendering,
  interactions, focus, layout or accessibility behavior. Determine test
  ownership from assertions and entry points. A DOM-backed parser of SVG
  output or an adapter test can still verify a distinct non-UI contract.
  Meaningful remaining UI coverage may run through a separate local entry
  point where the cost and signal warrant it. Include such cases in the
  redundancy audit.
- Keep CI/CD evidence for the production build, type checking, architecture,
  retained non-UI cases, and genuinely distinct Desktop and Web host smoke.
  Non-UI browser or extension-host smoke can activate the extension and
  exercise its contracts in the supported host without driving UI behavior.
  Verify the workflow command and its transitive runners and test selection.
  Compare pre-change and final case counts by layer, host launches and
  phases. Report durations with the runner and conditions when comparable
  measurements are available.

## Decisions and impact

- The CI entry-point change can ship independently. It provides a classified
  inventory and comparable validation for the follow-on case audit. The
  follow-on covers all tracked test families, including retained local UI.
  Its plan must name each proposed deletion, retained contract evidence and
  exact product or support path before edits. An inventory alone cannot
  establish redundancy.
- CI commands, scripts, runners, tests and test-only assets may be affected.
  Requirements and architecture remain the source of observable behavior.
  Evaluate whether durable validation instructions need an update when the
  CI execution contract changes. This intake makes no durable edits.
- The starting Verify workflow runs the full package test command. Its
  Desktop stable runner loads DOM and non-DOM suites together, and its
  Desktop and Web runners drive workbenches after host smoke. Removing a
  single workflow install step would not establish the requested boundary.
- The paused Phase 4 work on PR #366 has its own branch and history. Its
  test additions will need an overlap check when Phase 4 resumes against
  the revised test layout and CI baseline.

## Compatibility

- Keep the existing VS Code 1.75 minimum, Desktop and Web compatibility,
  and observable JP1/AJS behavior. Keep unique boundary evidence for the
  same supported inputs and hosts after the cleanup.

## Non-goals

- Changing production modules, product behavior, dependency versions or
  architecture rules as part of the test cleanup.
- Completing or updating the paused Phase 4 PR in this feature.
