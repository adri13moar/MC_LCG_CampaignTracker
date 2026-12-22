# Developer Decisions — 2026-12-22 (Campaign 003 step-1 instructions)

This log records the decision that adds explanations to step 1 of the campaign 003 scenario success
modal. It is incorporated into `specs/campaigns/003-the-mad-titans-shadow/spec.md` (FR-15–FR-19)
and `visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-194 | Step 1 of the campaign 003 scenario success modal renders one helper paragraph (`data-role="scenario-instruction"`) inside the existing `campaign-003-flags` fieldset, after its legend, explaining the victory condition of each campaign-log checkbox for Scenarios 1–4. Card names are transcribed verbatim from `rulebook_es.pdf`; in-app labels are unchanged. Scenario 5 renders no instruction. | The checkboxes are labeled but players could not tell which tabletop condition triggers each one; the conditional victory rules were only visible in the rulebook. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
