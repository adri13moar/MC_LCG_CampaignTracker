# Manual verification checklist — Campaign 008 run detail

Scope: feature 017, campaign 008 ("Agentes de S.H.I.E.L.D.") evidence, deduction grids, mole reveal,
secrets and scenario fields. Automated tests cover the domain and screen; this checklist covers the
browser behaviour and the visual details that still need a human judge.

Open the app with `npm run dev`, choose campaign `008` and use `Nueva partida` or `Entrar`.

## Automated verification already performed

- [x] `npm run test:ci` — 109 files and 913 tests passed, including the 008 catalogs, field, mole,
  evidence, secrets, scenario field, reversion, section, detail, creation, backup and tab-sync
  suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-11)

- From campaign `008`, `Nueva partida` was enabled and creating a run produced
  `008-CAAM-JUSTICE-001`, which opened its detail with the five source labels.
- The detail rendered the `Evidencias acumuladas` section, 12 secret inputs, 3 deduction grids and
  27 suspicion rows; the mole status read `El topo permanece oculto.`
- Pressing `Revelar` for scenario 1 assigned `Dinero` (`EVD-004`), removed the button for that slot,
  eliminated 9 rows and left `Sospechas restantes: 18`. Each later reveal decreased the remaining
  rows (12, then 8, then 4).
- A secret entry above the `campaignDifficulty` maximum was clamped to `3` on change.
- Scenario 3 blocked `Superado` with `Faltan campos requeridos para completar el escenario: Mejoras
  de Adaptoide.` until an Adaptoid upgrade was checked; scenario 4 blocked it until a surviving
  Thunderbolt was selected; scenario 5 blocked it until `¿Acertó el topo?` was answered.
- `Añadir carta de evidencia` added two random cards to the Scenario 5 card, then disabled itself.
  Adding cards narrowed the deduction to a single row, which revealed the mole immediately:
  `Topo identificado: Directora de operaciones — OPS-009`.
- Completing all five scenarios set the run to `Completada` with the current date; `Reabrir` returned
  it to `En curso`, cleared the end date and demoted scenario 5 to `CURRENT`.
- A `NORMAL` defeat of Baron Zemo set scenario 5 to `FAILED`, kept the campaign `En curso` and
  offered `Reintentar`, which returned it to `CURRENT`. In an `EXPERT` run the same defeat set the
  campaign to `Derrotada` with the current end date and no retry.
- `Abandonar` on a run whose scenario 5 was `FAILED` produced `Abandonada`, not a derived result.
- Reverting scenario 4 from the completed path returned it to `CURRENT`, cleared its evidence card
  and re-enabled `Revelar`, recalculated the grids (1 → 2 remaining rows), reset the Thunderbolt
  selection, copied the scenario 3 secrets and preserved the Scenario 5 cards.
- The mole reveal stayed visible after the reversion (`moleRevealed` is permanent). The identity is
  now resolved from `moleTruth`, so it stays readable even when later evidence changes leave more
  than one suspicion row.
- A forced `QuotaExceededError` on the IndexedDB write switched the detail to the save-error state,
  kept the previous stored value, and recovered through `Reintentar`; reapplying the change
  persisted it.
- A second tab with the same run open reflected a secret change without a manual refresh.
- `Duplicar` created `008-CAAM-JUSTICE-003` preserving the mole reveal, secrets, evidence cards,
  scenario statuses and `En curso` status, with the current start date.
- Keyboard traversal reached every secret input, scenario control and action button with a visible
  focus ring. The accessibility tree exposed the evidence, scenario fields, checkboxes and combos
  with names such as `Director médico, escenario 1` and `¿Acertó el topo?`.

Defects found and fixed during this pass:

- The Scenario 5 evidence list was rendered twice (accumulated section and scenario card). It now
  renders once, inside the Scenario 5 card, next to its `Añadir carta de evidencia` button.
- The 12 secret inputs had no accessible name. Each now carries
  `{director}, escenario {n}`, and the matrix headers use `scope` attributes.
- After a reversion that made several suspicion rows eligible again, the revealed mole degraded to
  `Topo identificado.` without its identity. The status now resolves the truth row from `moleTruth`
  and always shows the identity once revealed.
- `OPERATIONS` was labelled `Oficial táctico jefe` in the secrets matrix but `Directora de
  operaciones` in its grid. The transcribed source value `Directora de operaciones` is now used in
  the matrix, the grid and the mole status.
- The secret inputs measured 30 × 44 px; they now meet the 44 × 44 px touch target from the visual
  spec.

Still manual: an actual screen-reader announcement pass (the accessibility tree was inspected, not
announced by a screen reader). The app currently has no browser import/export UI; the 008 import
format is covered by `backup-008.test.ts`.

## Mobile viewport (360 px wide)

- [x] The detail has no horizontal scrolling and no element crosses the viewport.
- [x] The evidence rows stack in one column and remain legible at this width.
- [x] The secrets matrix scrolls horizontally inside its own container; the inputs stay 44 × 44 px.
- [x] The deduction rows wrap without clipping and remain legible.
- [x] Every visible action button keeps a 44 px touch target.

## Campaign rules

- [x] Creating a 008 run opens its detail with a hidden mole truth and initial evidence.
- [x] Evidence reveal assigns a pool card and recalculates the grids.
- [x] Evidence is unique, locked and returned to the pool on reversion.
- [x] Scenario 5 adds up to two cards and requires the accusation.
- [x] Scenario fields and secrets gate completion and reset correctly.
- [x] The mole is revealed at one remaining row or a failed accusation, permanently.
- [x] A Normal Zemo defeat is retryable; an Expert Zemo defeat sets `LOST`.
- [x] `ABANDONED` wins over the derived status.

## Persistence and lifecycle

- [x] Every 008 change is persisted immediately.
- [x] A forced persistence failure keeps the previous state and allows a retry.
- [x] Another tab's change reloads the open run.
