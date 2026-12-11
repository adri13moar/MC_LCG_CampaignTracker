# TDD Tasks — Spec 019

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Catalogs, fields and rules (F019-FR-001–F019-FR-007)

- [x] T001 `[R]` Test the five mission labels, five Overseers and five scenario labels in `campaign-007/data/catalogs.test.ts`.
- [x] T002 `[G]` Implement `data/catalogs.ts` and the `007` registry entry.
- [x] T003 `[R]` Test field readers and defaults (missions, overseers, campaign result) in `domain/run-fields.test.ts`.
- [x] T004 `[G]` Implement `domain/run-fields.ts` and `Campaign007RunFields`.
- [x] T005 `[R]` Test assignment on advance, the manual-edit guard and result mutual exclusivity in `domain/missions.test.ts`.
- [x] T006 `[G]` Implement `domain/missions.ts`.
- [x] T007 `[R]` Test the Scenario 5 gate and the campaign outcome in `domain/outcome.test.ts`.
- [x] T008 `[G]` Implement `domain/outcome.ts`.

## Block 2 — Creation, reversion and import (F019-FR-001–F019-FR-002, FR-011–FR-014)

- [x] T009 `[R]` Test the initializer (scenario 1 mission, professor on 5, empty Overseers) in `domain/creation.test.ts`.
- [x] T010 `[G]` Implement `domain/creation.ts` and call it from `createRun`.
- [x] T011 `[R]` Test revert, cascade with unassignment and reopen preservation in `domain/reversion.test.ts`.
- [x] T012 `[G]` Implement `domain/reversion.ts`.
- [x] T013 `[R]` Test import validation and the backup round trip in `run-lifecycle/data/backup-007.test.ts`.
- [x] T014 `[G]` Implement `domain/validation.ts` and register it in the codec.

## Block 3 — Section and detail path (F019-FR-003–F019-FR-012)

- [x] T015 `[R]` Test the section: mission rows, assignment dropdown, result checkboxes, Overseers and editability in `ui/campaign-007-section.test.ts`.
- [x] T016 `[G]` Implement the section, stylesheet and main import.
- [x] T017 `[R]` Test the detail path: mounting, result gating, outcome, reversion and terminal read-only in `campaign-run-detail/ui/run-detail-screen-007.test.ts`.
- [x] T018 `[G]` Integrate the section, the result policy and the 007 post-steps.
- [x] T019 `[V]` Run the 007 suites plus 001–010 detail regressions.

## Block 4 — Playability, preview and closure (F019-FR-015)

- [x] T020 `[R]` Test playability, creation defaults and the seeded preview runs.
- [x] T021 `[G]` Add `007` to the playable set and the preview options.
- [x] T022 `[V]` Record the browser checklist and update the index/docs.
- [x] T023 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`.

## Post-implementation review (2026-12-11)

The browser pass found and fixed three issues before closure: the campaign result was not cleared
when a terminal run was reopened, an invalid mission reassignment left the stale value in the
dropdown, and an unassigned mission rendered an empty select instead of `Sin asignar`.
