# TDD Tasks — Spec 006

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Catalogs and additive data contract (FR-001–FR-005)

- [x] T001 `[R]` Test typed catalogs expose source keys, Spanish labels and `setNumber` order.
- [x] T002 `[G]` Transcribe the seven JSON sources into `campaign-001/data/catalogs.ts`.
- [x] T003 `[R]` Test optional player, scenario and draft fields are accepted by the run model.
- [x] T004 `[G]` Extend `PlayerData`, `CampaignRun` and `ScenarioEntry` helpers.
- [x] T005 `[R]` Test backup validation rejects invalid additive values before import.
- [x] T006 `[G]` Extend `backup-codec.ts` validation and round-trip tests.
- [x] T007 `[V]` Confirm duplication carries the new fields without a schema bump.

## Block 2 — Upgrade drafts and tier (FR-006–FR-020)

- [x] T008 `[R]` Test draft opens with all players unresolved on the granting success.
- [x] T009 `[R]` Test turn order, option removal, skip, finalization and immutability.
- [x] T010 `[R]` Test partial draft state survives reload and tab sync.
- [x] T011 `[G]` Implement the pure draft state machine in `domain/upgrades.ts`.
- [x] T012 `[R]` Test tier BASIC→IMPROVED→BASIC on Scenario 4 conditions.
- [x] T013 `[R]` Test tier stays frozen in terminal status.
- [x] T014 `[G]` Implement tier re-evaluation in `domain/upgrades.ts`.

## Block 3 — Allies and obligations (FR-021–FR-034)

- [ ] T015 `[R]` Test ally add/remove, cap, global uniqueness and `[]` on last removal.
- [ ] T016 `[G]` Implement `domain/allies.ts`.
- [ ] T017 `[R]` Test gating by `scenario3` status and the count-mismatch warning input.
- [ ] T018 `[R]` Test obligation popup data, duplicate prevention and sharing across players.
- [ ] T019 `[R]` Test HP restoration before ending-HP capture and the at-or-above case.
- [ ] T020 `[R]` Test four-obligation limit and Normal-difficulty suppression.
- [ ] T021 `[G]` Implement `domain/obligations.ts`.

## Block 4 — Scenario data and reversion (FR-035–FR-055)

- [ ] T022 `[R]` Test defaults and gating for all seven scenario fields.
- [ ] T023 `[R]` Test weapon cap, counter normalization and active-player filtering.
- [ ] T024 `[G]` Implement `domain/scenario-data.ts`.
- [ ] T025 `[R]` Test each SUCCESSFUL→CURRENT and SUCCESSFUL→PENDING case per scenario.
- [ ] T026 `[R]` Test later SUCCESSFUL scenarios cascade to PENDING with defaults.
- [ ] T027 `[R]` Test obligations survive reversion and the ordering invariant holds.
- [ ] T028 `[R]` Test terminal reversion preserves campaign-001 per-player data.
- [ ] T029 `[G]` Implement `domain/reversion.ts`.

## Block 5 — UI and preview (FR-056–FR-060)

- [ ] T030 `[R]` Test player panels render gated upgrade, ally and obligation controls.
- [ ] T031 `[R]` Test the obligation popup and the four-obligation message.
- [ ] T032 `[R]` Test scenario-data sections respect status gating.
- [ ] T033 `[R]` Test terminal runs disable every new control.
- [ ] T034 `[R]` Test legacy runs show placeholders and do not write on load.
- [ ] T035 `[G]` Extend `createRunDetailScreen` and add preview scenarios.
- [ ] T036 `[V]` Verify keyboard focus, touch targets and 360/640/1024 px manually.

## Block 6 — Final verification

- [ ] T037 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint`, `npm run lint:lang`.
- [ ] T038 `[V]` Complete the browser checklist for Normal, Expert, drafts and reversion.
- [ ] T039 `[V]` Review architecture, security and over-engineering before closing the feature.

## Verification status

All tasks are open. The functional spec is committed at `2a4524d`; plan and data contract are
committed with this file. No production code has been written for Spec 006 yet.
