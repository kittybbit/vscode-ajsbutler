# Requirements Traceability: Advanced Search

<!-- markdownlint-disable MD013 MD060 -->

| Requirement | Slice | Planned test or validation |
| --- | --- | --- |
| [AS-1](SPECS.md#as-1-field-and-compound-search), field selection, case, empty/repeated values, AND/OR and negation | 1 | `searchAdvancedDefinitionUnits.test.ts`: field catalog, retained text, truth tables, validation, pre-order and one result per path. |
| AS-1, parameter-key suggestions and valid absent keys | 1 | `searchAdvancedDefinitionUnits.test.ts`, `runAdvancedViewerSearch.test.ts`, `unifiedViewerIntegration.test.tsx`: capped discovery, refresh races, known absent keys and unregistered input. |
| AS-1, responsive search, atomic results and refresh | 1 | `runAdvancedViewerSearch.test.ts`: yielding, cancellation, deadlines and caps; `unifiedViewerIntegration.test.tsx`: stale generations and revisions, failure versus zero results, draft retention and focus. |
| AS-1, automatic Flow group reveal retains keyboard focus | 1 | `unifiedViewerIntegration.test.tsx` and `unifiedViewerWorkbench.ts`: delayed Advanced result for a parsed group containing a root jobnet preserves focus, selection, scope and match. Explicit result navigation retains its tree focus. |
| AS-1, List and Flow, filter, navigation and compatibility | 1 | `unifiedViewerIntegration.test.tsx`, `unifiedViewerWorkbench.ts`: same result and cursor in both modes, keyboard/narrow widths, unavailable target feedback, existing basic search and ordinary List Copy/Save payloads with the matches filter on and off. |
| [AS-2](SPECS.md#as-2-definition-presence-and-effective-origins), definition presence distinct from value origin | 2 | `advancedSearchParameterFacts.test.ts`, `searchAdvancedDefinitionUnits.test.ts`: file-monitoring applicability/default, root/nested generation count, all origin states, presence, malformed/duplicate values and three-valued composition. |
| AS-2, product contracts and compatibility | 2 | `searchAdvancedDefinitionUnits.test.ts`, `unifiedViewerWorkbench.ts`: parsed grouped root and nested units, detached or unproved ancestry, quoted/escaped versus bare or malformed fields, and unavailable parse. Existing monitoring diagnostics and semantic diff suites preserve shared validator behavior. |
| [AS-3](SPECS.md#as-3-query-reuse), profiles and data boundaries | 3 | `advancedSearchProfiles.test.ts`, `advancedSearchProfileStore.test.ts`, the viewer message/routing/wiring suites: validation, workspace scope, request correlation, mutation order, failed writes and privacy. |
| AS-3, visible profile and history reuse | 3 | `unifiedViewerIntegration.test.tsx`, `unifiedViewerWorkbench.ts`: named recall on reopen, delete/update, history dedupe, retention and clear, failure and current-definition reevaluation. |
| [AS-4](SPECS.md#as-4-csv-of-search-results), exact CSV row set, format and transport | 4 | `exportUnitListCsv.test.ts`, `exportAdvancedSearchCsv.test.ts`, `unifiedViewerIntegration.test.tsx`, `unifiedViewerWorkbench.ts`: exact UTF-8 count and byte bound before rendering or dispatch, formula and multiline escaping, stale/empty cases, identical List/Flow report and both ordinary List exports with the filter on and off. |
| [Compatibility and non-goals](SPECS.md#compatibility-and-non-goals) | 1–4 | Production bundles; architecture dependency tests; Desktop stable/minimum and Web automation; check telemetry message shapes and unchanged engine. |

<!-- markdownlint-enable MD013 MD060 -->
