# Requirements Traceability: Unit List Display Profiles

All checks are planned for [Slice 1](TASKS.md#slice-1-built-in-profiles).

<!-- markdownlint-disable MD013 MD060 -->

| Requirement | Planned evidence |
| --- | --- |
| PROFILES-01 | `tableColumnDef.test.ts` verifies exact preset membership against actual leaf IDs, no duplicates, identity and utility columns, and natural column order. |
| PROFILES-02 | `ajsTableHeader.test.ts` covers exact visibility replacement, hideability, and reapplication after manual edits. `accessibilityDom.test.tsx` exercises the popover with manual group/leaf controls and Show All. |
| PROFILES-03 | `accessibilityDom.test.tsx` checks EN/JA labels and uses the existing bundled browser fixture to verify keyboard activation, visible focus in forced-colors mode, and focus return. `tableShellIntegration.test.ts` checks opening defaults, preservation of sort, query, selected unit and tree scope, visible-cell search behavior, and return to a meaningful grid cell after a previously focused column is hidden. Existing detail/reveal regressions run as part of the same suite. |
| PROFILES-04 | `tableShellIntegration.test.ts` proves both CSV actions consume the effective visible exportable columns in table order after a preset and a manual edit. Existing CSV escaping and adapter tests still apply. |
| Compatibility | Before implementation review, both production bundles and test TypeScript, plus host-free Mocha suites including the shared webview behavior, headless keyboard tests and the architecture dependency gate. Record local headless Web smoke separately when runnable. After publication, Verify runs the full Desktop stable/minimum and headless Web chain on the PR head. Record the actual results and unchanged engine range. |

<!-- markdownlint-enable MD013 MD060 -->
