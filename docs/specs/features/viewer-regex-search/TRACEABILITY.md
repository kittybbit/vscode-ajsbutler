# Viewer regular-expression search traceability

<!-- markdownlint-disable MD013 -->
| Requirement or source | Slice | Test or validation |
| --- | --- | --- |
| [VRS-1](SPECS.md#requirements-and-acceptance) | [S1](TASKS.md#s1-pattern-search-and-shared-search-toolbar) | `searchDefinitionUnits.test.ts` for literal and pattern normalization and `headerSearchField.test.ts` and workbench coverage for toggle semantics, Clear and shortcuts |
| [VRS-2](SPECS.md#requirements-and-acceptance) | S1 | `searchDefinitionUnits.test.ts` for per-field matching and uniqueness/order, workbench checks across List filters, Flow scope and all panels |
| [VRS-3](SPECS.md#requirements-and-acceptance), [viewer navigation](../../../requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md), [Explore Flow Graph](../../../requirements/use-cases/uc-explore-flow-graph.md) | S1 | `unifiedViewerIntegration.test.tsx` for retention, refresh and stale reveal guards and `unifiedViewerWorkbench.ts` for keyboard wrapping, standalone independence and List/Flow reveals |
| [VRS-4](SPECS.md#requirements-and-acceptance) | S1 | Matcher and worker-client failure coverage, shared header localization/announcement tests and workbench invalid versus zero-hit recovery |
| [VRS-5](SPECS.md#requirements-and-acceptance), [compatibility](SPECS.md#compatibility) | S1 | `viewerRegexSearchClient.test.ts` for cancellation, limits, deadlines, cleanup and retry, integration for stale results, `viewerBundle.test.ts` for delivery scope, and bundled-worker workbench evidence on desktop stable, 1.75.0 and Chromium web |
| [VRS-6](SPECS.md#requirements-and-acceptance) | S1 | `unifiedViewerWorkbench.ts` compares exact-base and final edit width and navigation icon/button geometry at 1,200 and 420 CSS px in all four presentations, including reachability, keyboard and high-contrast focus |
| [Privacy boundary](SPECS.md#decisions-and-impact) | S1 | `viewerSearchTelemetry.test.ts` and review of unchanged host message schema and fixed event payload |
<!-- markdownlint-enable MD013 -->
