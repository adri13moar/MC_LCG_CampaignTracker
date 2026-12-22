# Developer Decisions — 2026-12-21 (Feature 039)

This log records the decisions that define feature 039, the two-step scenario success flow with a
scenario reward step and the campaign 001 reward catalogue, upgrade choices and read-only summary.
They are incorporated into `specs/039-scenario-rewards/spec.md` and its implementation plan.

| ID | Decision | Rationale |
|---|---|---|
| D-189 | The success modal becomes a two-step flow (`Registro del escenario` → `Recompensas del escenario`) sharing one in-memory draft and one save; step 2 is opt-in per campaign through the reward hook. | The developer asked for scenario rewards to be recorded as part of the success flow without a second write, while campaigns without reward content keep the existing single-step dialog. |
| D-190 | Reward instructions render in the modal reward step and as a read-only `[data-role="scenario-rewards-summary"]` block on `SUCCESSFUL` rows, from one catalogue. | One catalogue keeps the instructions shown at completion identical to the historical summary and avoids duplicating the Spanish reward text. |
| D-191 | Campaign 001 TECHNOLOGY/basic ALTERATION upgrade choices move from the player-panel draft into the reward step; the panel is read-only except legacy open drafts, which stay resolvable. | The developer wanted upgrade picks recorded with the scenario result; keeping legacy drafts resolvable avoids stranding runs created before the change. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
feature implementation and documentation amendments.
