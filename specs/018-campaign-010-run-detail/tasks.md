# TDD Tasks — Spec 018

## Block 1 — Catalog, fields and non-linear state (F018-FR-002–F018-FR-014)

- [ ] T001 `[R]` Test the five scenario/villain catalogs and readers in `catalogs.test.ts` / `run-fields.test.ts`.
- [ ] T002 `[G]` Implement `catalogs.ts`, `run-fields.ts` and the `010` registry entry.
- [ ] T003 `[R]` Test villain uniqueness, ORDER suggestions, random assignment, freezing, attempts, completion and the scenario randomizer in `state.test.ts`.
- [ ] T004 `[G]` Implement `state.ts`.
- [ ] T005 `[R]` Test Kingpin lock/defeat/re-lock and status in `kingpin.test.ts`.
- [ ] T006 `[G]` Implement `kingpin.ts`.
- [ ] T007 `[R]` Test Mary flags, removed cards and Expert failure message data in `extras.test.ts`.
- [ ] T008 `[G]` Implement `extras.ts`.
- [ ] T009 `[R]` Test import validation and the backup round trip in `validation.test.ts` / `backup-010.test.ts`.
- [ ] T010 `[G]` Implement `validation.ts` and register it.

## Block 2 — Creation mode and initializer (F018-FR-003)

- [ ] T011 `[R]` Test the creation form villain-mode control and the 010 initializer in the run-creation and creation-integration suites.
- [ ] T012 `[G]` Add the 010-only `villainMode` input and initializer to `createRun`.
- [ ] T013 `[V]` Run creation and selection suites.

## Block 3 — Section and shared-shell path (F018-FR-001, F018-FR-015–F018-FR-016)

- [ ] T014 `[R]` Test the section grid, villain/attempt controls, randomizer, Kingpin, Mary and removed cards in `campaign-010-section.test.ts`.
- [ ] T015 `[G]` Implement the section, stylesheet and main import.
- [ ] T016 `[R]` Test the 010 detail path: no sequential list, mutations, Kingpin completion, terminal and tab sync in `run-detail-screen-010.test.ts`.
- [ ] T017 `[G]` Add the 010 branch to the shared detail shell.
- [ ] T018 `[V]` Run the 010 and 001–008 detail suites.

## Block 4 — Playability, preview and closure (F018-FR-017–F018-FR-020)

- [ ] T019 `[R]` Test playability, creation defaults, App navigation, duplication/backup and seeds.
- [ ] T020 `[G]` Add 010 to the playable set, seeds and preview.
- [ ] T021 `[V]` Record the browser checklist and update the index/docs.
- [ ] T022 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`.
