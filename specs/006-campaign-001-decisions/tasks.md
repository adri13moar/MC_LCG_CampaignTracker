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

- [x] T015 `[R]` Test ally add/remove, cap, global uniqueness and `[]` on last removal.
- [x] T016 `[G]` Implement `domain/allies.ts`.
- [x] T017 `[R]` Test gating by `scenario3` status and the count-mismatch warning input.
- [x] T018 `[R]` Test obligation popup data, duplicate prevention and sharing across players.
- [x] T019 `[R]` Test HP restoration before ending-HP capture and the at-or-above case.
- [x] T020 `[R]` Test four-obligation limit and Normal-difficulty suppression.
- [x] T021 `[G]` Implement `domain/obligations.ts`.

## Block 4 — Scenario data and reversion (FR-035–FR-055)

- [x] T022 `[R]` Test defaults and gating for all seven scenario fields.
- [x] T023 `[R]` Test weapon cap, counter normalization and active-player filtering.
- [x] T024 `[G]` Implement `domain/scenario-data.ts`.
- [x] T025 `[R]` Test each SUCCESSFUL→CURRENT and SUCCESSFUL→PENDING case per scenario.
- [x] T026 `[R]` Test later SUCCESSFUL scenarios cascade to PENDING with defaults.
- [x] T027 `[R]` Test obligations survive reversion and the ordering invariant holds.
- [x] T028 `[R]` Test terminal reversion preserves campaign-001 per-player data.
- [x] T029 `[G]` Implement `domain/reversion.ts`.

## Block 5 — UI and preview (FR-056–FR-060)

- [x] T030 `[R]` Test player panels render gated upgrade, ally and obligation controls.
- [x] T031 `[R]` Test the obligation popup and the four-obligation message.
- [x] T032 `[R]` Test scenario-data sections respect status gating.
- [x] T033 `[R]` Test terminal runs disable every new control.
- [x] T034 `[R]` Test legacy runs show placeholders and do not write on load.
- [x] T035 `[G]` Extend `createRunDetailScreen` and add preview scenarios.
- [x] T036 `[V]` Verify keyboard focus, touch targets and 360/640/1024 px manually.

## Block 6 — Final verification

- [x] T037 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint`, `npm run lint:lang`.
- [x] T038 `[V]` Complete the browser checklist for Normal, Expert, drafts and reversion.
- [x] T039 `[V]` Review architecture, security and over-engineering before closing the feature.

## Verification status

All implementation blocks are complete. The functional spec is committed at `2a4524d`; plan
and data contract are committed with this file. Automated validation (T037) passes and a direct
architecture, persistence and accessibility review (T039) found no blocking issues; the
reviewer subagent was unavailable. FR-043 is applied as the narrow exception to FR-056:
terminal runs keep Scenario 4 data editable while the basic-upgrade tier stays frozen. The manual
browser checks (T036 and T038) were completed on 2026-12-11; that pass also fixed the missing
`Este aliado ya está seleccionado por otro jugador` explanation next to a disabled ally option.
