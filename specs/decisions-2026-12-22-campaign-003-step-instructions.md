# Developer Decisions — 2026-12-22 (Campaign 003 step-1 instructions)

This log records the decision that adds explanations to step 1 of the campaign 003 scenario success
modal. It is incorporated into `specs/campaigns/003-the-mad-titans-shadow/spec.md` (FR-15–FR-19)
and `visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-194 | Step 1 of the campaign 003 scenario success modal renders one helper paragraph (`data-role="scenario-instruction"`) inside the existing `campaign-003-flags` fieldset, after its legend, explaining the victory condition of each campaign-log checkbox for Scenarios 1–4. Card names are transcribed verbatim from `rulebook_es.pdf`; in-app labels are unchanged. Scenario 5 renders no instruction. | The checkboxes are labeled but players could not tell which tabletop condition triggers each one; the conditional victory rules were only visible in the rulebook. |
| D-199 | The campaign-log fieldset is created for every campaign-003 scenario key (legend `Registro de campaña`); checkboxes are rendered only for scenarios that define campaign-log flags (Scenarios 1–4); Scenario 5 keeps the fieldset without checkboxes and without any instruction. | Scenario 5 previously rendered no fieldset at all, so the modal lacked the campaign-log group on the final scenario; keeping the legend makes the fieldset consistent across scenarios without inventing flags. |
| D-200 | The step-1 instruction is rendered only when the scenario is `CURRENT` (run `IN_PROGRESS` and scenario entry status `CURRENT`), and only for Scenarios 1–4; the paragraph is placed immediately after the fieldset legend, before the checkboxes. | The helper describes what to record *now*; showing it for `SUCCESSFUL`/`PENDING` scenarios added noise and implied the flags were still editable. |
| D-201 | The step-1 copy remains the existing `STEP_INSTRUCTIONS` map in the campaign 003 section UI, verbatim from the campaign 003 contract FR-15–FR-18; no new copy source is introduced. | The contract text is already transcribed and tested for exact equality; a second copy source would drift from the printed tabletop log. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
