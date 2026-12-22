# Developer Decisions — 2026-12-22 (Campaign 008 step-1 instructions)

This log records the decision that adds explanations to step 1 of the campaign 008 scenario success
modal. It is incorporated into `specs/campaigns/008-agents-of-shield/spec.md` (FR-34–FR-41) and
`visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-198 | Step 1 of the campaign 008 scenario success modal groups the total-threat input, rescued captives, Adaptoid environments, surviving Thunderbolts and the Scenario 5 accusation controls (mole guess, extra attempts, evidence) in native `fieldset`/`legend` groups, each with a `data-role="scenario-instruction"` helper paragraph derived from the Scenario Rewards table. Existing `data-role` names and behavior are unchanged. | The controls were labeled but players could not tell what each value records or how the evidence and accusation interact with the deduction grids. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
