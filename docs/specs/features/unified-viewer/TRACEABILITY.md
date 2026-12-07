# Requirements Traceability: Unified Viewer

<!-- markdownlint-disable MD013 -->

| Requirement or source | Slice | Test or validation |
| --- | --- | --- |
| [UV-1 · Switch modes in place](SPECS.md#requirements-and-acceptance) | [UV-S1](TASKS.md#uv-s1-inspect-one-definition-in-list-and-flow) | Package manifest, viewer bundle and wiring tests for the additive command, one active panel per definition and independent counterpart panel behavior. Desktop stable, Desktop 1.75.0 and Web workbench runs for first List display and keyboard/pointer round trips without new Webview panels. |
| [UV-2 · Carry the selected unit](SPECS.md#requirements-and-acceptance) | [UV-S1](TASKS.md#uv-s1-inspect-one-definition-in-list-and-flow) | Unified viewer integration for stable-path selection after sort/scroll/scope changes, nested jobnet and start-condition reveal, multiple roots, job-group fallback, unavailable scopes/rows and resulting focus/announcement. Existing `revealUnit.test.ts` provides resolver coverage. |
| [UV-3 · Keep mode context](SPECS.md#requirements-and-acceptance) | [UV-S1](TASKS.md#uv-s1-inspect-one-definition-in-list-and-flow) | Unified viewer integration for List layout, profile/visibility, sort and search, Flow scope, nested expansion and search, and receiving reveal precedence. Include valid and stale state on refresh, theme resource updates and reset after disposal. Desktop stable, Desktop 1.75.0 and Web workbench tests compare List scroll and Flow pan/zoom before and after a same-panel round trip without an incoming reveal. Verify the first Flow mount and return preserve List bounds and visible focus. |
| [UV-4 · Preserve mode workflows](SPECS.md#requirements-and-acceptance) | [UV-S1](TASKS.md#uv-s1-inspect-one-definition-in-list-and-flow) | List and Flow integration tests for profiles, search and graph actions. Viewer request, routing and wiring tests for typed unified CSV/SVG saves, existing Desktop PNG and Web download capabilities, malformed messages and unchanged standalone routing and telemetry. Architecture and Desktop/Web build and host tests. |
| [Navigate between unit list and flow graph](../../../requirements/use-cases/uc-navigate-between-unit-list-and-flow-graph.md) | [UV-S1](TASKS.md#uv-s1-inspect-one-definition-in-list-and-flow) | Resolver and viewer wiring regressions, plus unified and independent navigation outcomes above. |

<!-- markdownlint-enable MD013 -->
