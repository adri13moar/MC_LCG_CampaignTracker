# TDD Tasks — Spec 017

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Catalogs, fields and truth/grids (F017-FR-008–F017-FR-017)

- [x] T001 `[R]` Test the 9 evidence cards, 27 grid rows, 10 Thunderbolts and 5 scenario labels in `src/features/campaign-008/domain/run-fields.test.ts`.
- [x] T002 `[G]` Implement `catalogs.ts` and the `008` registry entry.
- [x] T003 `[R]` Test field readers/defaults (truth, evidence slots, secrets, scenario fields) in `src/features/campaign-008/domain/run-fields.test.ts`.
- [x] T004 `[G]` Implement `run-fields.ts` and extend the run types.
- [x] T005 `[R]` Test deterministic truth generation, hidden/revealed state, grid elimination, single-row reveal, failed accusation and inconsistency in `src/features/campaign-008/domain/mole.test.ts`.
- [x] T006 `[G]` Implement `mole.ts`.
- [x] T007 `[R]` Test evidence reveal/pool/lock/removal and scenario 5 additions in `src/features/campaign-008/domain/evidence.test.ts`.
- [x] T008 `[G]` Implement `evidence.ts`.
- [x] T009 `[R]` Test secrets ranges, clamping, initialization and copy-on-revert in `src/features/campaign-008/domain/fields.test.ts`.
- [x] T010 `[G]` Implement `secrets.ts`.
- [x] T011 `[R]` Test scenario field setters, required-field messages, scenario 5 gates and confirmation in `src/features/campaign-008/domain/fields.test.ts`.
- [x] T012 `[G]` Implement `scenario-fields.ts`.
- [x] T013 `[R]` Test import validation and the backup round trip in `src/features/run-lifecycle/data/backup-008.test.ts`.
- [x] T014 `[G]` Implement `validation.ts` and register it.

## Block 2 — Reversion, creation and section (F017-FR-018–F017-FR-025)

- [x] T015 `[R]` Test reversion: evidence returns, secrets copy, scenario 5 cascade, `ABANDONED` precedence and permanence in `src/features/campaign-008/domain/fields.test.ts`.
- [x] T016 `[G]` Implement `reversion.ts` and `creation.ts`.
- [x] T017 `[R]` Test the creation initializer with an injectable RNG in `src/features/run-lifecycle/data/creation.integration.test.ts`.
- [x] T018 `[G]` Call the 008 initializer from `createRun` before persistence.
- [x] T019 `[R]` Test the section UI: evidence rows/grids/secrets/scenario fields/mole outcome in `campaign-008-section.test.ts`.
- [x] T020 `[G]` Implement the section and stylesheet.
- [x] T021 `[R]` Test detail entry, required-field gates, Expert defeat and Normal retry in `src/features/campaign-run-detail/ui/run-detail-screen-008.test.ts`; the 008 result policy in `src/features/campaign-run-detail/domain/scenario-policies.test.ts`; persistence and failed writes in `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`; reversion in `src/features/campaign-008/domain/fields.test.ts`.
- [x] T022 `[G]` Integrate the section, gates and result branch.
- [x] T023 `[V]` Run the 008 and 001–006 suites.

## Block 3 — Playability, preview and closure

- [x] T024 `[R]` Test playability, creation defaults, App navigation and duplication/backup.
- [x] T025 `[G]` Add 008 to the playable set.
- [x] T026 `[R]` Test the three 008 seeds and the seeded detail mount.
- [x] T027 `[G]` Add seeds and preview options.
- [x] T028 `[V]` Record the browser checklist and update the index/docs.
- [x] T029 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`; confirm no router, dependency, generic engine, schema or PWA change (F017-FR-030).

- [x] T030 `[V]` Complete the manual visual and accessibility pass: the full deduction and mole
      reveal, scenario field gates, secrets, reversion, browser creation/duplication, keyboard focus,
      screen reader names, a forced save failure, multi-tab synchronization and the 360 px layout
      (F017-FR-007). Import stays covered by `backup-008.test.ts` because the app has no import UI.
- [x] T031 `[R]` Test that an 008 evidence/mole/status mutation publishes to another tab and reloads
      the open run (F017-FR-007) in `src/features/run-lifecycle/data/tab-sync.integration.test.ts`.
