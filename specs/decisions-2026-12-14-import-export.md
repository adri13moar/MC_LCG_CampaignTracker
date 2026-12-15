# Developer Decisions — 2026-12-14 (Feature 025)

This log records the decisions that define feature 025, the player-facing import and export
flow. They are incorporated into `specs/025-import-export/spec.md` and amend
`specs/004-run-lifecycle-and-backup/spec.md` and `specs/021-main-menu/spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-112 | Export and import live in a new main-menu destination titled `Copia de seguridad`, added as the fourth main-menu card after `Campañas`. | Backup actions apply to all local runs and do not belong inside the read-only run lists; a dedicated top-level destination keeps the main-menu contract explicit and amends D-96. |
| D-113 | Import validates the selected file first, then shows a preview with the numbers of runs that will be imported, ignored and discarded, and writes only after the player confirms. Invalid files are rejected before any preview. Cancelling or leaving the view leaves local data untouched. | The merge is non-destructive but not undoable from the UI, so the player should see the outcome before data changes, while invalid files never reach local storage. |
| D-114 | Export always writes one file containing all persisted runs of every campaign; no per-run export is offered. Spec 004 is amended so the read-mode run view no longer offers export. | One complete backup is easier to reason about and matches F004-FR-021; a partial backup could restore an inconsistent set of runs. |
| D-115 | Spec 025 owns the player-facing export/import flow and its UI; spec 004 keeps the backup behavioral rules and points to spec 025 for the surface. | Separating the run lifecycle contract from the screen workflow avoids duplicating requirements while preserving the backup wire format and merge rules. |
