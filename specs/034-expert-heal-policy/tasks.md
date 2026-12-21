# TDD Tasks — Spec 034

Legend: `[R]` red tests/specification, `[G]` green implementation, `[V]` verification. All
IDs map to `spec.md` and decisions D-165–D-168.

> **Rule dependency:** Before implementing any campaign policy (002–008, 010), specify that
> campaign's Expert healing handicap in its `spec.md` and `data_spec.md` from its
> `.sources/data/campaigns/` rulebook/sheets or developer clarification. If the sources are
> missing or ambiguous, stop and ask the developer; never copy campaign 001's rules. Record
> any needed developer decision in the decision log and amend the campaign specification.

## Block 1 — Shared contract, generic dialog and player-card control (F034-FR-001, FR-003–008, FR-012–013)

- [x] T001 `[R]` Move/extend native heal-dialog tests for the shared generic dialog: arbitrary
  explanation and result text, `Cancelar`/`Curar`/`Cerrar`, modal semantics, pending disable,
  cancel/Escape/cancel-event with no confirm, domain failure message, host failure
  `message: null` closing silently, retry and focus restoration.
- [x] T002 `[G]` Move `heal-dialog.ts` to `src/features/campaign-run-detail/ui/heal-dialog.ts`,
  make explanation/result text generic (`resultText`), keep token styles and update
  `run-detail.css` selectors/panel layout; delete the campaign-local dialog module/tests.
- [x] T003 `[R]` Add failing contract/control/registry tests using two synthetic campaign
  policies and an unknown identifier: Expert button visibility/style, eligibility disabled
  state, Normal suppression, terminal read-only, latest-run re-read at confirm, single save,
  save failure no success, domain failure message, no random draw on refusal and no fallback
  for unknown ids.
- [x] T004 `[G]` Add shared contract types in
  `src/features/campaign-run-detail/domain/expert-heal.ts`, shared control in
  `src/features/campaign-run-detail/ui/expert-heal-control.ts`, registry lookup/guard in
  `src/features/campaign-run-detail/ui/campaign-expert-heal-registry.ts`, and wire the shared
  control into the player entry in `run-detail-screen.ts` for all campaigns.
- [x] T005 `[V]` Run the shared dialog/control/registry tests and fix failures.

## Block 2 — Campaign 001 policy parity (F034-FR-009, FR-011–012, D-168)

- [x] T006 `[R]` Update campaign 001 UI tests/helpers to the shared player-card `Curar` button
  (keeping all behavior assertions) and add policy tests for eligibility, random selection
  among unassigned obligations, four-obligation limit, printed-HP restoration, exact Spanish
  explanation/result/error copy and non-mutation.
- [x] T007 `[G]` Implement `src/features/campaign-001/ui/expert-heal-policy.ts` using the
  existing `canHeal`/`addRandomObligation` helpers and catalog labels; register `001`; remove
  the old heal button/random/`getCurrentRun`/dialog wiring from
  `campaign-001/ui/decision-controls.ts` while keeping the obligations list and limit message;
  simplify the campaign 001 extension handlers.
- [x] T008 `[V]` Run campaign 001 domain/UI, decision-controls and run-detail suites; confirm
  no `Aleatorio`, old heal-dialog path or duplicate `Curar` button remains.

## Block 3 — Campaign 002 Galaxy's Most Wanted policy (F034-FR-007, FR-009–010)

- [x] T009 `[R]` Amend `specs/campaigns/002-galaxys-most-wanted/spec.md` and `data_spec.md`
  with its Expert healing handicaps, persisted fields and Spanish copy (from sources or
  developer decision); add failing domain/policy tests for eligibility, handicap selection,
  limits, HP/persisted-field changes, refusal without random draw and source non-mutation.
- [x] T010 `[G]` Implement campaign 002 pure policy + UI adapter and register `002`; update
  run fields/validation/backup/migration only if its approved data_spec requires new fields.
- [x] T011 `[V]` Run campaign 002 policy/UI integration tests plus shared contract checks.

## Block 4 — Campaign 003 The Mad Titan's Shadow policy (F034-FR-007, FR-009–010)

- [x] T012 `[R]` Amend `specs/campaigns/003-the-mad-titans-shadow/spec.md` and `data_spec.md`
  with its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/
  policy tests for eligibility, handicap selection, limits, persisted changes, refusal without
  random draw and source non-mutation.
- [x] T013 `[G]` Implement campaign 003 pure policy + UI adapter and register `003`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [x] T014 `[V]` Run campaign 003 policy/UI integration tests plus shared contract checks.

## Block 5 — Campaign 004 Sinister Motives policy (F034-FR-007, FR-009–010)

- [x] T015 `[R]` Amend `specs/campaigns/004-sinister-motives/spec.md` and `data_spec.md` with
  its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy
  tests for eligibility, handicap selection, limits, persisted changes, refusal without random
  draw and source non-mutation.
- [x] T016 `[G]` Implement campaign 004 pure policy + UI adapter and register `004`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [x] T017 `[V]` Run campaign 004 policy/UI integration tests plus shared contract checks.

## Block 6 — Campaign 005 Mutant Genesis policy (F034-FR-007, FR-009–010)

- [x] T018 `[R]` Amend `specs/campaigns/005-mutant-genesis/spec.md` and `data_spec.md` with its
  Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy tests
  for eligibility, handicap selection, limits, persisted changes, refusal without random draw
  and source non-mutation.
- [x] T019 `[G]` Implement campaign 005 pure policy + UI adapter and register `005`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [x] T020 `[V]` Run campaign 005 policy/UI integration tests plus shared contract checks.

## Block 7 — Campaign 006 Next Evolution policy (F034-FR-007, FR-009–010)

- [x] T021 `[R]` Amend `specs/campaigns/006-next-evolution/spec.md` and `data_spec.md` with its
  Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy tests
  for eligibility, handicap selection, limits, persisted changes, refusal without random draw
  and source non-mutation.
- [x] T022 `[G]` Implement campaign 006 pure policy + UI adapter and register `006`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [x] T023 `[V]` Run campaign 006 policy/UI integration tests plus shared contract checks.

## Block 8 — Campaign 007 Age of Apocalypse policy (F034-FR-007, FR-009–010)

- [x] T024 `[R]` Amend `specs/campaigns/007-age-of-apocalypse/spec.md` and `data_spec.md` with
  its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy
  tests for eligibility, handicap selection, limits, persisted changes, refusal without random
  draw and source non-mutation.
- [x] T025 `[G]` Implement campaign 007 pure policy + UI adapter and register `007`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [x] T026 `[V]` Run campaign 007 policy/UI integration tests plus shared contract checks.

## Block 9 — Campaign 008 Agents of S.H.I.E.L.D. policy (F034-FR-007, FR-009–010)

- [x] T027 `[R]` Amend `specs/campaigns/008-agents-of-shield/spec.md` and `data_spec.md` with
  its Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy
  tests for eligibility, handicap selection, limits, persisted changes, refusal without random
  draw and source non-mutation.
- [x] T028 `[G]` Implement campaign 008 pure policy + UI adapter and register `008`; update
  campaign fields/validation/backup/migration only if its approved data_spec requires them.
- [x] T029 `[V]` Run campaign 008 policy/UI integration tests plus shared contract checks.

## Block 10 — Campaign 010 Fear No Evil policy (F034-FR-007, FR-009–010)

- [x] T030 `[R]` Amend `specs/campaigns/010-fear-no-evil/spec.md` and `data_spec.md` with its
  Expert healing handicaps, persisted fields and Spanish copy; add failing domain/policy tests
  for eligibility, handicap selection, limits, persisted changes, refusal without random draw
  and non-mutation.
- [x] T031 `[G]` Implement campaign 010 pure policy + UI adapter and register `010`, covering
  its inline-HP player-card layout without duplicating controls.
- [x] T032 `[V]` Run campaign 010 policy/UI integration tests plus shared contract checks.

## Block 11 — Cross-campaign contract, documentation and closure (F034-FR-002, FR-009–014)

- [x] T033 `[R]/[G]` Complete the shared contract suite across every active campaign policy
  (`001`–`008`, `010`) plus an unknown identifier; enforce registry completeness with
  `Record<ActiveCampaignId, ExpertHealPolicy>` and remove any temporary partial registry or
  placeholder policy; verify uniform result shapes, refusal without randomness, non-mutation
  and no fallback.
- [x] T034 `[V]` Amend `specs/campaigns/001-the-rise-of-red-skull/` (spec/data/visual),
  `specs/006-campaign-001-decisions/spec.md`, `specs/033-expert-heal-obligation/spec.md`,
  `specs/campaigns/data_spec.md`, all campaign specs from Blocks 3–10 and `specs/README.md`;
  remove stale campaign-001-local heal code/CSS/references; update this task list.
- [x] T035 `[V]` Manual preview verification on campaign 001 and at least one other active
  campaign: `Curar` enabled/disabled states, confirmation/result dialog, cancel/Escape,
  persisted handicap/HP state and 360 px responsive layout; record notes in this task file.
- [x] T036 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint` and
  `npm run verify:docs`; run `@reviewer` over the final diff and resolve blocking findings.

> Review closure: `npm run test:ci` (177 files, 2756 tests), `npm run build`,
> `npm run lint` and `npm run verify:docs` all pass. The read-only `@reviewer` pass reported
> no blocking findings; non-blocking notes (campaign 008 heal at the secret cap clamps by
> documented D-172/tests design, campaign 002 reader signature differs from 003–007, optional
> shared helper for duplicated eligibility/readers) were reviewed and require no code change.

## Manual verification notes (T035)

Verified locally against the Vite dev server preview page (`/preview.html`) using Chrome
DevTools MCP on 2026-12-21:

- **Campaign 001 Expert (`Run detail — 1 player (Expert)`)**: Scenario 1 `CURRENT` showed the
  shared `Curar` button inside `[data-role="expert-heal-panel"]` outside the obligation panel,
  visible and disabled. Recording Scenario 1 `SUCCESSFUL` with ending HP 6 advanced Scenario 2
  to `CURRENT`, set `HP actual: 6` and enabled `Curar`. Activation opened `[data-role="heal-dialog"]`
  with title `Curar`, explanation `Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán sus puntos de vida.` and `Cancelar`/`Curar`. `Cancelar` and Escape closed it with
  HP unchanged at 6. Confirming restored `HP actual: 10`, showed `Obligación añadida: Algoritmo de Zola` with `Cerrar`, listed `Algoritmo de Zola` in the obligation panel and left `Curar`
  disabled. Closing the dialog removed it.
- **Campaign 002 Expert (`Run detail 002 — Expert economy`)**: After marking Scenario 4
  `SUCCESSFUL` with ending HP 5/4, Scenario 5 became `CURRENT`, both players showed damaged HP
  and enabled `Curar`; Player 1 had 1 available unit and Player 2 had 3. The dialog showed the
  campaign 002 explanation `Se restará 1 unidad de las unidades disponibles del jugador para curar al héroe hasta sus puntos de vida impresos.`; cancel made no change, and confirming
  Player 1 restored `HP actual: 10`, changed units to `Unidades consumidas: 3` /
  `Unidades disponibles: 0`, showed `Unidad gastada: puntos de vida restaurados a 10.`,
  disabled Player 1's `Curar`, and left Player 2's HP/units/button unchanged.
- **360 px responsive layout**: With a 360x740 emulated viewport on the campaign 002 Expert
  screen, `scrollWidth === clientWidth === 360` (no horizontal overflow), the
  `[data-role="expert-heal-panel"]` measured 318.4 px wide within the viewport, and the `Curar`
  button remained 44 px high and visible.
