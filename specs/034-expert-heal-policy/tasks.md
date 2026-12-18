# TDD Tasks — Spec 034

Legend: `[R]` red tests/specification, `[G]` green implementation, `[V]` verification. All
IDs map to `spec.md` and decisions D-165–D-168.

> **Rule dependency:** Before implementing any campaign policy (002–008, 010), specify that
> campaign's Expert healing handicap in its `spec.md` and `data_spec.md` from its
> `.sources/data/campaigns/` rulebook/sheets or developer clarification. If the sources are
> missing or ambiguous, stop and ask the developer; never copy campaign 001's rules. Record
> any needed developer decision in the decision log and amend the campaign specification.

## Block 1 — Shared contract, generic dialog and player-card control (F034-FR-001, FR-003–008, FR-012–013)

- [ ] T001 `[R]` Move/extend native heal-dialog tests for the shared generic dialog: arbitrary
  explanation and result text, `Cancelar`/`Curar`/`Cerrar`, modal semantics, pending disable,
  cancel/Escape/cancel-event with no confirm, domain failure message, host failure
  `message: null` closing silently, retry and focus restoration.
- [ ] T002 `[G]` Move `heal-dialog.ts` to `src/features/campaign-run-detail/ui/heal-dialog.ts`,
  make explanation/result text generic (`resultText`), keep token styles and update
  `run-detail.css` selectors/panel layout; delete the campaign-local dialog module/tests.
- [ ] T003 `[R]` Add failing contract/control/registry tests using two synthetic campaign
  policies and an unknown identifier: Expert button visibility/style, eligibility disabled
  state, Normal suppression, terminal read-only, latest-run re-read at confirm, single save,
  save failure no success, domain failure message, no random draw on refusal and no fallback
  for unknown ids.
- [ ] T004 `[G]` Add shared contract types in
  `src/features/campaign-run-detail/domain/expert-heal.ts`, shared control in
  `src/features/campaign-run-detail/ui/expert-heal-control.ts`, registry lookup/guard in
  `src/features/campaign-run-detail/ui/campaign-expert-heal-registry.ts`, and wire the shared
  control into the player entry in `run-detail-screen.ts` for all campaigns.
- [ ] T005 `[V]` Run the shared dialog/control/registry tests and fix failures.

## Block 2 — Campaign 001 policy parity (F034-FR-009, FR-011–012, D-168)

- [ ] T006 `[R]` Update campaign 001 UI tests/helpers to the shared player-card `Curar` button
  (keeping all behavior assertions) and add policy tests for eligibility, random selection
  among unassigned obligations, four-obligation limit, printed-HP restoration, exact Spanish
  explanation/result/error copy and non-mutation.
- [ ] T007 `[G]` Implement `src/features/campaign-001/ui/expert-heal-policy.ts` using the
  existing `canHeal`/`addRandomObligation` helpers and catalog labels; register `001`; remove
  the old heal button/random/`getCurrentRun`/dialog wiring from
  `campaign-001/ui/decision-controls.ts` while keeping the obligations list and limit message;
  simplify the campaign 001 extension handlers.
- [ ] T008 `[V]` Run campaign 001 domain/UI, decision-controls and run-detail suites; confirm
  no `Aleatorio`, old heal-dialog path or duplicate `Curar` button remains.

## Block 3 — Campaign 002 Galaxy's Most Wanted policy (F034-FR-007, FR-009–010)

- [ ] T009 `[R]` Amend `specs/campaigns/002-galaxys-most-wanted/spec.md` and `data_spec.md`
  with its Expert healing handicaps, persisted fields and Spanish copy (from sources or
  developer decision); add failing domain/policy tests for eligibility, handicap selection,
  limits, HP/persisted-field changes, refusal without random draw and source non-mutation.
- [ ] T010 `[G]` Implement campaign 002 pure policy + UI adapter and register `002`; update
  run fields/validation/backup/migration only if its approved data_spec requires new fields.
- [ ] T011 `[V]` Run campaign 002 policy/UI integration tests plus shared contract checks.

## Block 4 — Campaign 003 The Mad Titan's Shadow policy (F034-FR-007, FR-009–010)

- [ ] T012 `[R]` Amend `specs/campaigns/003-the-mad-titans-shadow/spec.md` and `data_spec.md`
  with its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/
  policy tests for eligibility, handicap selection, limits, persisted changes, refusal without
  random draw and source non-mutation.
- [ ] T013 `[G]` Implement campaign 003 pure policy + UI adapter and register `003`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [ ] T014 `[V]` Run campaign 003 policy/UI integration tests plus shared contract checks.

## Block 5 — Campaign 004 Sinister Motives policy (F034-FR-007, FR-009–010)

- [ ] T015 `[R]` Amend `specs/campaigns/004-sinister-motives/spec.md` and `data_spec.md` with
  its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy
  tests for eligibility, handicap selection, limits, persisted changes, refusal without random
  draw and source non-mutation.
- [ ] T016 `[G]` Implement campaign 004 pure policy + UI adapter and register `004`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [ ] T017 `[V]` Run campaign 004 policy/UI integration tests plus shared contract checks.

## Block 6 — Campaign 005 Mutant Genesis policy (F034-FR-007, FR-009–010)

- [ ] T018 `[R]` Amend `specs/campaigns/005-mutant-genesis/spec.md` and `data_spec.md` with its
  Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy tests
  for eligibility, handicap selection, limits, persisted changes, refusal without random draw
  and source non-mutation.
- [ ] T019 `[G]` Implement campaign 005 pure policy + UI adapter and register `005`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [ ] T020 `[V]` Run campaign 005 policy/UI integration tests plus shared contract checks.

## Block 7 — Campaign 006 Next Evolution policy (F034-FR-007, FR-009–010)

- [ ] T021 `[R]` Amend `specs/campaigns/006-next-evolution/spec.md` and `data_spec.md` with its
  Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy tests
  for eligibility, handicap selection, limits, persisted changes, refusal without random draw
  and source non-mutation.
- [ ] T022 `[G]` Implement campaign 006 pure policy + UI adapter and register `006`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [ ] T023 `[V]` Run campaign 006 policy/UI integration tests plus shared contract checks.

## Block 8 — Campaign 007 Age of Apocalypse policy (F034-FR-007, FR-009–010)

- [ ] T024 `[R]` Amend `specs/campaigns/007-age-of-apocalypse/spec.md` and `data_spec.md` with
  its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy
  tests for eligibility, handicap selection, limits, persisted changes, refusal without random
  draw and source non-mutation.
- [ ] T025 `[G]` Implement campaign 007 pure policy + UI adapter and register `007`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [ ] T026 `[V]` Run campaign 007 policy/UI integration tests plus shared contract checks.

## Block 9 — Campaign 008 Agents of S.H.I.E.L.D. policy (F034-FR-007, FR-009–010)

- [ ] T027 `[R]` Amend `specs/campaigns/008-agents-of-shield/spec.md` and `data_spec.md` with
  its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy
  tests for eligibility, handicap selection, limits, persisted changes, refusal without random
  draw and source non-mutation.
- [ ] T028 `[G]` Implement campaign 008 pure policy + UI adapter and register `008`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [ ] T029 `[V]` Run campaign 008 policy/UI integration tests plus shared contract checks.

## Block 10 — Campaign 010 Fear No Evil policy (F034-FR-007, FR-009–010)

- [ ] T030 `[R]` Amend `specs/campaigns/010-fear-no-evil/spec.md` and `data_spec.md` with its
  Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy tests
  for eligibility, handicap selection, limits, persisted changes, refusal without random draw
  and non-mutation.
- [ ] T031 `[G]` Implement campaign 010 pure policy + UI adapter and register `010`, covering
  its inline-HP player-card layout without duplicating controls.
- [ ] T032 `[V]` Run campaign 010 policy/UI integration tests plus shared contract checks.

## Block 11 — Cross-campaign contract, documentation and closure (F034-FR-002, FR-009–014)

- [ ] T033 `[R]/[G]` Complete the shared contract suite across every active campaign policy
  (`001`–`008`, `010`) plus an unknown identifier; enforce registry completeness with
  `Record<ActiveCampaignId, ExpertHealPolicy>` and remove any temporary partial registry or
  placeholder policy; verify uniform result shapes, refusal without randomness, non-mutation
  and no fallback.
- [ ] T034 `[V]` Amend `specs/campaigns/001-the-rise-of-red-skull/` (spec/data/visual),
  `specs/006-campaign-001-decisions/spec.md`, `specs/033-expert-heal-obligation/spec.md`,
  `specs/campaigns/data_spec.md`, all campaign specs from Blocks 3–10 and `specs/README.md`;
  remove stale campaign-001-local heal code/CSS/references; update this task list.
- [ ] T035 `[V]` Manual preview verification on campaign 001 and at least one other active
  campaign: `Curar` enabled/disabled states, confirmation/result dialog, cancel/Escape,
  persisted handicap/HP state and 360 px responsive layout; record notes in this task file.
- [ ] T036 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint` and
  `npm run verify:docs`; run `@reviewer` over the final diff and resolve blocking findings.
