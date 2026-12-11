# Manual verification checklist — Campaign 008 run detail

Scope: feature 017, campaign 008 ("Agentes de S.H.I.E.L.D.") evidence, deduction grids, mole reveal,
secrets and scenario fields. Automated tests cover the domain and screen; this checklist covers the
browser behaviour and the visual details that still need a human judge.

Open `http://localhost:5173/`, choose campaign `008` and use `Nueva partida` or `Entrar`.

## Automated verification already performed

- [x] `npm run test:ci` — the 008 catalogs, field, mole, evidence, secrets, scenario field, reversion,
  section, detail, creation, backup and tab-sync suites passed.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-10)

- From campaign `008`, `Nueva partida` was enabled and creating a run produced
  `008-CAAM-JUSTICE-001`, which opened its detail with the five source labels.
- The detail rendered the `Evidencias acumuladas` section, 12 secret inputs, 3 deduction grids and
  27 suspicion rows; the mole status read `El topo permanece oculto.`
- Pressing `Revelar` for scenario 1 assigned `Viaje` (`EVD-008`), removed the button for that slot,
  eliminated 9 rows and left `Sospechas restantes: 18`.
- At 360 px the detail had no horizontal overflow and the 008 theme applied (`data-campaign="008"`).

Still manual: the full deduction and mole reveal, scenario field gates, secrets clamping, the
scenario 5 accusation, reversion, creation/duplication/import through the browser, visual
legibility, screen reader, a forced save failure and multi-tab synchronization.

## Mobile viewport (360 px wide)

- [x] The detail has no horizontal scrolling.
- [ ] The evidence rows, secrets table and deduction rows remain legible at this width.

## Campaign rules

- [x] Creating a 008 run opens its detail with a hidden mole truth and initial evidence.
- [x] Evidence reveal assigns a pool card and recalculates the grids.
- [ ] Evidence is unique, locked and returned to the pool on reversion.
- [ ] Scenario 5 adds up to two cards and requires the accusation.
- [ ] Scenario fields and secrets gate completion and reset correctly.
- [x] The mole is revealed at one remaining row or a failed accusation, permanently.
- [ ] A Normal Zemo defeat is retryable; an Expert Zemo defeat sets `LOST`.
- [ ] `ABANDONED` wins over the derived status.

## Persistence and lifecycle

- [x] Every 008 change is persisted immediately.
- [ ] A forced persistence failure keeps the previous state and allows a retry.
- [ ] Another tab's change reloads the open run.
