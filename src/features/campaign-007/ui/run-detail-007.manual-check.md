# Manual verification checklist — Campaign 007 run detail

Scope: feature 019, campaign 007 ("La Era de Apocalipsis") side missions, Overseers, the
mission-gated Scenario 5 outcome and the campaign result. Automated tests cover the domain, the
section, the detail path, creation, backup validation and the seeded demos; this checklist records
the browser pass and the visual judgement.

Open the app with `npm run dev`, choose campaign `007` and use `Nueva partida` or `Entrar`.

## Automated verification already performed

- [x] `npm run test:ci` — 116 files and 962 tests passed.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-11)

- Creating a run from `Nueva partida` produced `007-SMPP-JUSTICE-001` and opened its detail with
  `Unus`, `Cuatro Jinetes`, `Apocalipsis`, `Bestia Oscura` and `En Sabah Nur`.
- Creation assigned one random regular mission to Scenario 1 and `Proteger al Profesor` to
  Scenario 5; Scenarios 2–4 stayed unassigned until their turn.
- The section rendered `Misiones secundarias` with the five missions and `Overseers derrotados` with
  the five Spanish checkboxes. Only the mission of the `CURRENT` scenario had its assignment select
  and result checkboxes enabled.
- Moving a current mission to Scenario 5 was rejected with
  `Proteger al Profesor siempre pertenece al escenario 5.` and the select returned to its stored
  value; moving it to Scenario 2 persisted and locked it afterwards.
- Checking `No derrotada` cleared `Derrotada` and the reverse held; toggling `Hombre de Azúcar`
  persisted only that Overseer.
- Every success advanced the marker and assigned a distinct mission to the new current scenario
  (`1→3`, `2→2`, `3→1`, `4→4`, `5→5` in the verified run).
- With the professor mission unresolved, Scenario 5 offered neither result action. Recording
  `Derrotada` showed only `Superado`, and that success stored `Completada`, `campaignResult: "WIN"`
  and the current end date.
- `Reabrir` returned the run to `En curso`, cleared `endDate` and `campaignResult`, and kept the
  professor result; recording `No derrotada` then showed only `Derrota final`, which stored
  `Derrotada`, `campaignResult: "LOST"` and the end date in Normal difficulty.
- `Revertir a pendiente` on Scenario 1 set it to `CURRENT`, cascaded Scenarios 2–5 to `PENDING`,
  unassigned their missions, cleared their results and kept the professor mission on Scenario 5.
- A completed run opened read-only: all 20 section controls were disabled and only `Reabrir` was
  offered.
- At 360 px the page had no horizontal scroll, the mission table scrolled inside its own container,
  every label kept a 44 px touch target and the gold identity stayed legible.
- The accessibility tree exposed `Escenario asignado a {misión}`, `Derrotada en {misión}` and
  `No derrotada en {misión}` with the five Overseer names.

Still manual: an actual screen-reader announcement pass (the accessibility tree was inspected, not
announced by a screen reader).

## Campaign rules

- [x] Creation assigns Scenario 1 its mission and fixes the professor mission to Scenario 5.
- [x] Missions are unique and assigned once per scenario.
- [x] Assignments and results are editable only while their scenario is current.
- [x] Manual reassignment keeps the 1:1 relationship and the professor invariant.
- [x] Mission results are mutually exclusive and both-false means "no result".
- [x] Overseers are independent of mission results.
- [x] Scenario 5 results are gated by the professor mission.
- [x] The campaign result follows the professor mission in both difficulties.
- [x] Reversion cascades, unassigns and preserves the professor mission.

## Persistence and lifecycle

- [x] Every change persisted immediately and survived re-entering the run.
- [x] Reopening a terminal run cleared the derived campaign result.
- [x] Duplicating a run preserves the mission table, Overseers and result (automated test).
- [x] Import rejects broken assignments, ambiguous results and unknown keys (automated test).
