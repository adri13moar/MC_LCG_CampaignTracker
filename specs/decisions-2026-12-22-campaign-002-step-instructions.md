# Developer Decisions — 2026-12-22 (Campaign 002 step-1 instructions)

This log records the decision that adds explanations to step 1 of the campaign 002 scenario success
modal. It is incorporated into `specs/campaigns/002-galaxys-most-wanted/spec.md` (FR-31–FR-35) and
`visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-196 | Step 1 of the campaign 002 scenario success modal groups the units input, the Headhunter checkbox, the Scenario 4 evasion counters and the Expert eliminated-players list in native `fieldset`/`legend` groups, each with a `data-role="scenario-instruction"` helper paragraph derived from the Scenario Rewards table and the rulebook's elimination rule. Existing `data-role` names and editability behavior are unchanged. | The controls were labeled but players could not tell which victory conditions produce each unit or when the Headhunter box and evasion counters apply. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
