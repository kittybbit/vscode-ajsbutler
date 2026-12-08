# Requirements Traceability for Shared Viewer Components

<!-- markdownlint-disable MD013 MD060 -->

| Requirement | Slice | Planned validation |
| ----------- | ----- | ------------------ |
| SVC-1 · Unit tree | [SVC-S1](TASKS.md#implementation-slice-svc-s1-common-unified-viewer-regions) | Unified Viewer integration verifies the common tree region, per-mode expansion, selection, and job-group-to-root-jobnet reveal. Workbench verifies keyboard operation and focus. |
| SVC-2 · Unit details | SVC-S1 | Unified Viewer integration checks common placement, active selection/details, detail actions and dismissal, and document replacement. Workbench verifies collapse and return focus. Table and Flow integration retain standalone detail coverage. |
| SVC-3 · Toolbar | SVC-S1 | Unified Viewer integration checks the common toolbar, mode-local search, active-only Cmd/Ctrl+F after each switch, controls and action routing. Table and Flow integration retain standalone shortcuts and column, CSV and image behavior. Workbench exercises focus, overlays, usable result controls at 420 CSS px, and high contrast. |
| SVC-4 · Compatibility | SVC-S1 | Unified Viewer integration retains both direction reveals, lazy Flow, unsupported destination, and document replacement. Desktop Stable, Desktop 1.75.0, and Web run the shared Workbench round trip. The production build, architecture and bundle checks cover the existing entry points and dependency boundary. |

<!-- markdownlint-enable MD013 MD060 -->

Acceptance definitions are in [SPECS.md](SPECS.md#requirements-and-acceptance).
Implementation and host check results are pending.
