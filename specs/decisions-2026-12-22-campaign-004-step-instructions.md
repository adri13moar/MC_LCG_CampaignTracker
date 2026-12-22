# Developer Decisions — 2026-12-22 (Campaign 004 step-1 instructions)

This log records the decision that adds explanations to step 1 of the campaign 004 scenario success
modal and aligns two player-facing labels with the Spanish rulebook. It is incorporated into
`specs/campaigns/004-sinister-motives/spec.md` (FR-33, FR-42–FR-47), `data_spec.md` and
`visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-195 | Step 1 of the campaign 004 scenario success modal groups every control in a native `fieldset`/`legend` with a `data-role="scenario-instruction"` helper paragraph derived from the Scenario Rewards table and the Conditions box. The player-facing labels for `wakingNightmareCount` and the derived threat are renamed to the rulebook Spanish names: `Pesadilla viviente` (was `Pesadilla despierta`) and `Amenaza en «La luz al final del túnel»` (was `Amenaza en "Light at the End"`). | Players could not tell what the calculator conditions, the community service dropdown, the waking-nightmare count or the derived threat meant or when to record them; the two labels disagreed with the Spanish rulebook and campaign sheet. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
