# Developer Decisions — 2026-12-22 (Feature 039 amendment)

This log records the decision that narrows the campaign 001 reward copy of feature 039. It is
incorporated into `specs/039-scenario-rewards/spec.md` (F039-FR-016–022, 034–036) and the campaign
001 spec reference.

| ID | Decision | Rationale |
|---|---|---|
| D-192 | The reward step renders only reward entries that require a player decision in the app (Scenario 1 TECHNOLOGY and Scenario 2 basic ALTERATION upgrade choices) or a manual tabletop step the app cannot perform (Scenario 5 Expert encounter card, Scenario 5 campaign conclusion). Bookkeeping already captured by the step 1 controls (experimental weapons, delay counters, rescued allies, engaged players, removed allies, Expert remaining Health) and outcomes the app applies automatically (defeated-player exclusion, superior-tier upgrade, Expert campaign loss) are no longer restated. Scenarios whose catalogue becomes empty (3 and 4) keep the single-step success dialog. | The developer reported that repeating instructions the app already automates ("anota el nombre de los accesorios…", "anota la salud…") adds noise to the success flow; the player only needs to be told what to decide. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
amendment.
