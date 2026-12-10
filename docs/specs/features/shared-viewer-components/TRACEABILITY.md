# Requirements Traceability for Shared Viewer Components

<!-- markdownlint-disable MD013 MD060 -->

| Requirement | Slice | Existing regression and revised validation |
| ----------- | ----- | ------------------------------------------ |
| SVC-1 · Unit tree | [SVC-S1](TASKS.md#implementation-slice-svc-s1-common-unified-viewer-regions) | Unified Viewer integration covers stable regions and path reveals. Workbench `exerciseModeRoundTripState` verifies an expanded, non-selected branch and visible child on return. Retain keyboard/scope tests for both modes and exercise root-jobnet eligibility. |
| SVC-2 · Unit details | SVC-S1 | Cover stale detail and definition-dialog dismissal, detail collapse, focus return, and expansion through mode changes. Existing List/Flow detail suites exercise common rows, counts and chips with distinct parent formatting and Flow details. |
| SVC-3 · Toolbar | SVC-S1, SVC-S2 | Verify one stable Unified toolbar containing switch and active controls, one inline toolbar in each standalone, and one persistent Unified search after SVC-S2. Exercise 420 CSS px usable search, keyboard order, inactive overlays, High Contrast and output-group routing. |
| SVC-4 · Compatibility | All slices | Preserve lazy Flow, both reveal directions, unavailable destinations, handshake, replacement, and current viewport. Build, architecture and bundle checks cover entry points and dependencies. Desktop Stable, Desktop 1.75.0, and headless Chromium Web run the shared Workbench checks. |
| SVC-5 · Shared implementation | SVC-S1 | Inspect shared toolbar, search navigation labels/counter, detail rows/counts/chips, and tree root-jobnet eligibility at their definitions and both-mode consumers; verify duplicate definitions are removed and exercise the associated cases from SVC-1 through SVC-4. |
| SVC-6 · Unified search | [SVC-S2](TASKS.md#implementation-slice-svc-s2-search-the-loaded-definition) | App test checks fields, literal/case/whitespace matching, stable document order, duplicate handling and deep traversal. Unified integration/Workbench check a single field, switch continuity, same-scope zoom and cross-scope reveal, valid refresh, delivered null and recovery, malformed envelope preserving the session, unavailable targets, keyboard, wrap-around, clear, and telemetry without content. Assert the same search results and navigation in both standalone commands and Unified, with standalone sessions isolated per panel. |
| SVC-7 · Common unit actions | SVC-S1 | Verify a single definition action implementation and dialog in Unified Viewer, common enabled/disabled behavior, revision/overlay cleanup, mode-target routing by path, and standalone affordances. Both modes use the common export group with unchanged active-view requests and payloads; column and graph operations keep renderer-specific behavior. |
| SVC-8 · Relationship focus | [SVC-S3](TASKS.md#implementation-slice-svc-s3-open-relationship-focus-from-either-mode) | Unified integration and Workbench exercise exact List selection → lazy/already-active Flow reveal → existing relationship focus. Verify repeat enable, scope changes, missing/unsupported targets, revision and request cancellation, unchanged search context, and native standalone Flow toggles. |

<!-- markdownlint-enable MD013 MD060 -->

Acceptance definitions are in [SPECS.md](SPECS.md#requirements-and-acceptance).
Validation and patch identities are recorded in [TASKS.md](TASKS.md).
