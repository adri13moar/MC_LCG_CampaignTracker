# TDD Tasks — Spec 017

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Catalogs, fields and truth/grids (F017-FR-008–F017-FR-017)

- [ ] T001 `[R]` Test the 9 evidence cards, 27 grid rows, 10 Thunderbolts and 5 scenario labels in `src/features/campaign-008/domain/catalogs.test.ts`.
- [ ] T002 `[G]` Implement `catalogs.ts` and the `008` registry entry.
- [ ] T003 `[R]` Test field readers/defaults (truth, evidence slots, secrets, scenario fields) in `src/features/campaign-008/domain/run-fields.test.ts`.
- [ ] T004 `[G]` Implement `run-fields.ts` and extend the run types.
- [ ] T005 `[R]` Test deterministic truth generation, hidden/revealed state, grid elimination, single-row reveal, failed accusation and inconsistency in `src/features/campaign-008/domain/mole.test.ts`.
- [ ] T006 `[G]` Implement `mole.ts`.
- [ ] T007 `[R]` Test evidence reveal/pool/lock/removal and scenario 5 additions in `src/features/campaign-008/domain/evidence.test.ts`.
- [ ] T008 `[G]` Implement `evidence.ts`.
- [ ] T009 `[R]` Test secrets ranges, clamping, initialization and copy-on-revert in `src/features/campaign-008/domain/secrets.test.ts`.
- [ ] T010 `[G]` Implement `secrets.ts`.
- [ ] T011 `[R]` Test scenario field setters, required-field messages, scenario 5 gates and confirmation in `src/features/campaign-008/domain/scenario-fields.test.ts`.
- [ ] T012 `[G]` Implement `scenario-fields.ts`.
- [ ] T013 `[R]` Test import validation and the backup round trip in `validation.test.ts` / `backup-008.test.ts`.
- [ ] T014 `[G]` Implement `validation.ts` and register it.

## Block 2 — Reversion, creation and section (F017-FR-018–F017-FR-025)

- [ ] T015 `[R]` Test reversion: evidence returns, secrets copy, scenario 5 cascade, `ABANDONED` precedence and permanence in `reversion.test.ts`.
- [ ] T016 `[G]` Implement `reversion.ts` and `creation.ts`.
- [ ] T017 `[R]` Test the creation initializer with an injectable RNG in `src/features/run-lifecycle/data/creation.integration.test.ts`.
- [ ] T018 `[G]` Call the 008 initializer from `createRun` before persistence.
- [ ] T019 `[R]` Test the section UI: evidence rows/grids/secrets/scenario fields/mole outcome in `campaign-008-section.test.ts`.
- [ ] T020 `[G]` Implement the section and stylesheet.
- [ ] T021 `[R]` Test detail entry, required-field gates, persistence, failed writes, terminal and reversion in `run-detail-screen-008.test.ts`.
- [ ] T022 `[G]` Integrate the section, gates and result branch.
- [ ] T023 `[V]` Run the 008 and 001–006 suites.

## Block 3 — Playability, preview and closure

- [ ] T024 `[R]` Test playability, creation defaults, App navigation and duplication/backup.
- [ ] T025 `[G]` Add 008 to the playable set.
- [ ] T026 `[R]` Test the three 008 seeds and the seeded detail mount.
- [ ] T027 `[G]` Add seeds and preview options.
- [ ] T028 `[V]` Record the browser checklist and update the index/docs.
- [ ] T029 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`.
