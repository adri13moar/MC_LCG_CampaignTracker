# TDD Tasks — Spec 016

## Block 1 — Catalogs, fields, validation and backup (F016-FR-005, F016-FR-013–F016-FR-017, F016-FR-025–F016-FR-026, F016-FR-036–F016-FR-038)

- [ ] T001 `[R]` Test the five scenario labels, seven Marauders and six side-scheme rows in `src/features/campaign-006/domain/catalogs.test.ts`.
- [ ] T002 `[G]` Implement `catalogs.ts` and the `006` registry entry.
- [ ] T003 `[R]` Test optional field readers/defaults and the fixed side-scheme table in `src/features/campaign-006/domain/run-fields.test.ts`.
- [ ] T004 `[G]` Implement `run-fields.ts` and extend the run types.
- [ ] T005 `[R]` Test import validation and the backup round trip in `src/features/campaign-006/domain/validation.test.ts` and `src/features/run-lifecycle/data/backup-006.test.ts`.
- [ ] T006 `[G]` Implement `validation.ts` and register it in the backup codec.
## Block 2 — Marauders, side schemes, Morlocks/Hope and reversion (F016-FR-013–F016-FR-033)

- [ ] T007 `[R]` Test Marauder slots, uniqueness, reset and the injectable randomizer in `src/features/campaign-006/domain/marauders.test.ts`.
- [ ] T008 `[G]` Implement `marauders.ts`.
- [ ] T009 `[R]` Test side-scheme assignment, achievement, locking and reset in `src/features/campaign-006/domain/side-schemes.test.ts`.
- [ ] T010 `[G]` Implement `side-schemes.ts`.
- [ ] T011 `[R]` Test Morlocks and Hope damage validation/reset in `src/features/campaign-006/domain/morlocks.test.ts`.
- [ ] T012 `[G]` Implement `morlocks.ts`.
- [ ] T013 `[R]` Test reopen/reset with side-scheme locks, Hope reset and randomizer reset in `src/features/campaign-006/domain/reversion.test.ts`.
- [ ] T014 `[G]` Implement `reversion.ts`.
- [ ] T015 `[V]` Run the domain and backup suites.
## Block 3 — Section UI (F016-FR-013–F016-FR-033, F016-FR-039)

- [ ] T016 `[R]` Test the run-level section: Marauders, reset, randomizer, Morlocks, Hope and side schemes; and the scenario reversion actions in `src/features/campaign-006/ui/campaign-006-section.test.ts`.
- [ ] T017 `[G]` Implement `campaign-006-section.ts`, `campaign-006.css` and the `main.ts` import.
- [ ] T018 `[V]` Run the section suite and token checks.
## Block 4 — Detail integration (F016-FR-001–F016-FR-012)

- [ ] T019 `[R]` Test entry/render/no mutation, the scenario 1 block, persistence, failed writes, tab sync, Expert `LOST`, no Normal defeat and terminal read-only in `src/features/campaign-run-detail/ui/run-detail-screen-006.test.ts`.
- [ ] T020 `[G]` Integrate the run-level section, scenario reversion, success block and result branch.
- [ ] T021 `[V]` Run the 006 and 001–005 detail suites.
## Block 5 — Playability, creation and import (F016-FR-034–F016-FR-038)

- [ ] T022 `[R]` Test playability, creation defaults, App navigation and duplication/backup.
- [ ] T023 `[G]` Add 006 to the playable set and fixtures.
- [ ] T024 `[V]` Run creation, selection, App and backup suites.
## Block 6 — Preview, manual verification and docs (F016-FR-039–F016-FR-040)

- [ ] T025 `[R]` Test the three 006 seeds and the seeded detail mount.
- [ ] T026 `[G]` Add the seeds and preview options.
- [ ] T027 `[V]` Record the browser checklist in `src/features/campaign-006/ui/run-detail-006.manual-check.md`.
- [ ] T028 `[V]` Update the index, decision log and docs; run `spec:index`.
- [ ] T029 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`.
