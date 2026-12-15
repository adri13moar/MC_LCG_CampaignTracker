# TDD Tasks — Spec 025

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Main menu entry and navigation shell (F025-FR-001–F025-FR-004, F021-FR-022)

- [x] T001 `[R]` Extend `src/features/main-menu/ui/main-menu-screen.test.ts` to assert the four entries in the order `Mis partidas`, `Estadísticas`, `Campañas`, `Copia de seguridad`, their accessible names and the new `onSelectBackup` callback, and confirm the tests fail for the missing entry.
- [x] T002 `[G]` Add the `open-backup` entry and `onSelectBackup` dependency to `src/features/main-menu/ui/main-menu-screen.ts`.
- [x] T003 `[R]` Extend `src/features/navigation-shell/domain/trail.test.ts` for the `backup` view trail `Inicio › Copia de seguridad`, and `src/features/navigation-shell/ui/navigation-shell.test.ts` for the back control visible on the backup view; confirm the tests fail for the missing view.
- [x] T004 `[G]` Add `'backup'` to `ShellView` and the top-level trail branch in `src/features/navigation-shell/domain/trail.ts`, and show the back control for the backup view in `src/features/navigation-shell/ui/navigation-shell.ts`.
- [x] T005 `[V]` Run the main-menu, trail and navigation-shell suites and confirm they pass.

## Block 2 — Backup view, export and App wiring (F025-FR-002–F025-FR-012, F025-FR-035–F025-FR-037)

- [x] T006 `[R]` Create `src/features/run-lifecycle/ui/backup-actions.test.ts` asserting that export reads every persisted run and returns the JSON backup without reporting success or writing data.
- [x] T007 `[G]` Refactor `src/features/run-lifecycle/ui/backup-actions.ts` so the export action only reads and encodes runs, and expose the validation error message mapping needed by the view.
- [x] T008 `[R]` Create `src/features/run-lifecycle/ui/backup-screen.test.ts` covering the heading, `Exportar` and `Importar` actions, download filename `marvel-champions-backup-YYYY-MM-DD.json`, envelope with all latest runs, empty-store export, export failure message with no success, live feedback region and absence of automatic actions; confirm the tests fail for the missing screen.
- [x] T009 `[G]` Implement `src/features/run-lifecycle/ui/backup-screen.ts` with the backup view shell, export action, injected `downloadFile` and `readFile` dependencies and default Blob/anchor download helper.
- [x] T010 `[G]` Add `src/features/run-lifecycle/ui/backup-screen.css` using existing tokens and import it from `src/main.ts`.
- [x] T011 `[R]` Extend `src/App.test.ts` for opening `Copia de seguridad` from the main menu, its trail, heading, focus, back control to the main menu and duplicate-activation guard; confirm the tests fail for the missing route.
- [x] T012 `[G]` Add the `backup` view, `showBackup`, main-menu handler and back handling to `src/App.ts`, passing repository, counters, known campaign ids and `today`.
- [x] T013 `[V]` Run the backup action, backup screen and App suites and confirm they pass.

## Block 3 — Import validation and error feedback (F025-FR-013–F025-FR-022)

- [x] T014 `[R]` Extend `src/features/run-lifecycle/ui/backup-screen.test.ts` for the `Importar` action and single-file chooser, invalid JSON, wrong format, unsupported version, malformed envelope and unreadable-file messages, no preview and unchanged local data and counter in every case; confirm the tests fail for the missing import path.
- [x] T015 `[R]` Cover in the screen tests that selecting a new file discards the previous preview or error, and that invalid or unknown-campaign runs in a valid envelope count as discarded instead of rejecting the file.
- [x] T016 `[R]` Extend `src/features/run-lifecycle/ui/backup-actions.test.ts` for a read-only preview action returning error/outcome without repository writes or counter updates.
- [x] T017 `[G]` Implement the read-only preview action in `src/features/run-lifecycle/ui/backup-actions.ts` and the file selection, reading, validation, error display and reset flow in `src/features/run-lifecycle/ui/backup-screen.ts`.
- [x] T018 `[V]` Run the backup action and backup screen suites and confirm they pass.

## Block 4 — Import preview, confirmation and persistence (F025-FR-023–F025-FR-034)

- [x] T019 `[R]` Extend `src/features/run-lifecycle/ui/backup-screen.test.ts` for preview counts and `importadas`/`ignoradas`/`descartadas` terms, `Confirmar importación` and `Cancelar` actions, cancel and back navigation leaving data unchanged, successful confirmation message and counts, empty backups, duplicate incoming IDs, re-import idempotence, confirmation-time re-merge after external changes, persistence failure with retry and no duplicate writes, and counter/multi-tab outcomes; confirm the tests fail for the missing preview/confirm flow.
- [x] T020 `[R]` Extend `src/features/run-lifecycle/ui/backup-actions.test.ts` for the confirm action writing only new run IDs, never overwriting or deleting local runs, updating counters and returning actual counts; include the failure path.
- [x] T021 `[R]` Update `src/features/run-lifecycle/data/backup.integration.test.ts` and `src/features/run-lifecycle/data/tab-sync.integration.test.ts` to exercise preview → confirm, re-import, failure/retry and multi-tab visibility through the new actions; confirm they fail before implementation.
- [x] T022 `[G]` Implement the confirm action in `src/features/run-lifecycle/ui/backup-actions.ts` and the preview, confirm, cancel, pending-state and confirmation-time merge flow in `src/features/run-lifecycle/ui/backup-screen.ts`.
- [x] T023 `[V]` Run the backup action, backup screen and backup integration suites and confirm they pass.

## Block 5 — Validation and documentation (F025-FR-001–F025-FR-037)

- [x] T024 `[V]` Update `src/features/run-lifecycle/ui/run-lifecycle.manual-check.md` for the `Copia de seguridad` view, export download, import preview/confirmation, error messages and 320 CSS px layout, and confirm specs 004, 021, 025 and the decision log match the implementation.
- [x] T025 `[V]` Run `npm run verify:docs`.
- [x] T026 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`.
- [x] T027 `[V]` Reviewer pass on the diff for security, edge cases and unnecessary complexity.
- [ ] T028 `[V]` Manual browser check: download the backup file, import it, confirm the preview, cancel an import, and verify the 320 CSS px, keyboard and screen-reader behavior.

## Block 6 — Native export destination (F025-FR-009–F025-FR-012, F025-FR-038–F025-FR-041)

- [x] T029 `[R]` Create `src/features/run-lifecycle/ui/backup-delivery.test.ts` covering native save dialog success, cancellation (no fallback), non-cancellation failure falling through, share sheet success with JSON `File`, share cancellation, unsupported file sharing and download fallback; confirm the tests fail for the missing module.
- [x] T030 `[R]` Extend `src/features/run-lifecycle/ui/backup-screen.test.ts` for successful save/share/download delivery reporting the success message, cancellation reporting neither success nor error, and final delivery failure reporting the export error; confirm the tests fail.
- [x] T031 `[G]` Implement `src/features/run-lifecycle/ui/backup-delivery.ts` and wire it into the export path of `src/features/run-lifecycle/ui/backup-screen.ts` with injected dependencies.
- [x] T032 `[V]` Run the delivery, screen and App suites and confirm they pass.
- [x] T033 `[V]` Update `src/features/run-lifecycle/ui/run-lifecycle.manual-check.md` and `plan.md` consistency for save dialog, share sheet and cancellation, and run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`.
- [ ] T034 `[V]` Reviewer pass on the delivery diff, and manual browser check of the save dialog and mobile share sheet.

## Verification status

- Blocks 1–4 (T001–T023) are complete and covered by the automated suites.
- T024–T027 are complete: the manual checklist is updated, specs 004, 021, 025 and the decision log match the implementation, `verify:docs`, `build`, `lint` and `test:ci` pass, and the reviewer pass is done.
- T028 remains open for the human browser check of the download, file picker, 320 CSS px layout, keyboard and screen-reader behavior.
- Block 6 (T029–T033) is complete: the delivery adapter and screen wiring are covered by the automated suites, the manual checklist and `plan.md` match the save dialog, share sheet and cancellation behavior, and `verify:docs`, `build`, `lint` and `test:ci` pass.
- T034 remains open only for the human browser check of the mobile share sheet; the desktop native save dialog was verified manually on 2026-12-15 and the reviewer pass on the delivery diff is complete with no blocking issues.
