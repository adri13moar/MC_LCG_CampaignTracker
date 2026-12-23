# Research — Spec 040

No NEEDS CLARIFICATION items remain after the clarification workflow (2026-12-22). Resolved
clarifications:

- Scenario 5 (no campaign-log flags) keeps the campaign-log fieldset (legend `Registro de
  campaña`) but renders no `p[data-role="scenario-instruction"]`.
- The step-1 instruction for Scenarios 1–4 renders only when the scenario is `CURRENT`.

Research findings:

- The exact instruction copy for scenarios 1–4 is defined verbatim in the campaign 003 contract
  (FR-15–FR-18) and matches the existing `STEP_INSTRUCTIONS` map in
  `src/features/campaign-003/ui/campaign-003-section.ts`.
- `scenarioInstruction(text)` in `src/features/campaign-run-detail/ui/scenario-option-groups.ts`
  creates a `p` element with `data-role="scenario-instruction"` and the given text content.
- The campaign-log fieldset for campaign 003 is created in
  `src/features/campaign-003/ui/campaign-003-section.ts` (`appendScenarioOptions`) with
  `data-role="campaign-003-flags"` and legend `Registro de campaña`; checkboxes are rendered only
  for scenarios that define campaign-log flags (scenarios 1–4).
