# TDD Tasks — Spec 018

## Block 1 — Catalog, fields and non-linear state (F018-FR-002–F018-FR-014)

- [x] T001 `[R]` Test the five scenario/villain catalogs and readers in `state.test.ts`.
- [x] T002 `[G]` Implement `catalogs.ts`, `run-fields.ts` and the `010` registry entry.
- [x] T003 `[R]` Test villain uniqueness, ORDER suggestions, random assignment, freezing, attempts, completion and the scenario randomizer in `state.test.ts`.
- [x] T004 `[G]` Implement `state.ts`.
- [x] T005 `[R]` Test Kingpin lock/defeat/re-lock and status in `state.test.ts`.
- [x] T006 `[G]` Implement `kingpin.ts`.
- [x] T007 `[R]` Test Mary flags, removed cards and Expert failure message data in `state.test.ts`.
- [x] T008 `[G]` Implement `extras.ts`.
- [x] T009 `[R]` Test import validation and the backup round trip in `backup-010.test.ts`.
- [x] T010 `[G]` Implement `validation.ts` and register it.

## Block 2 — Creation mode and initializer (F018-FR-003)

- [x] T011 `[R]` Test the creation form villain-mode control and the 010 initializer in the run-creation and creation-integration suites.
- [x] T012 `[G]` Add the 010-only `villainMode` input and initializer to `createRun`.
- [x] T013 `[V]` Run creation and selection suites.

## Block 3 — Section and shared-shell path (F018-FR-001, F018-FR-015–F018-FR-016)

- [x] T014 `[R]` Test the section grid, villain/attempt controls, randomizer, Kingpin, Mary and removed cards in `campaign-010-section.test.ts`.
- [x] T015 `[G]` Implement the section, stylesheet and main import.
- [x] T016 `[R]` Test the 010 detail path: no sequential list, mutations, Kingpin completion, terminal and tab sync in `run-detail-screen-010.test.ts`.
- [x] T017 `[G]` Add the 010 branch to the shared detail shell.
- [x] T018 `[V]` Run the 010 and 001–008 detail suites.

## Block 4 — Playability, preview and closure (F018-FR-017–F018-FR-020)

- [x] T019 `[R]` Test playability, creation defaults, App navigation, duplication/backup and seeds.
- [x] T020 `[G]` Add 010 to the playable set, seeds and preview.
- [x] T021 `[V]` Record the browser checklist and update the index/docs.
- [x] T022 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`.

- [x] T023 `[V]` Complete the remaining manual visual and accessibility pass: full legibility,
      keyboard focus order, screen reader labels, a forced save failure, multi-tab synchronization
      and browser duplication. Import stays covered by `backup-010.test.ts` because the app has no
      import UI.
