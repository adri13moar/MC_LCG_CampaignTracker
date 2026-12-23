# Quickstart — Spec 040

Validation scenarios (run with `npm run test:ci`; the new assertions live in
`src/features/campaign-003/ui/campaign-003-section.test.ts`):

1. **Scenarios 1–4, CURRENT**: render a campaign 003 run with scenarios 1–4 `CURRENT`; for each
   scenario 1–4, assert the campaign-log fieldset contains a `p[data-role="scenario-instruction"]`
   immediately after its `legend` (the next child after the legend) with the exact contract text
   for that scenario; assert the flag checkboxes follow.
2. **Scenario 5**: assert the campaign-log fieldset for Scenario 5 contains no
   `p[data-role="scenario-instruction"]` and no checkboxes.
3. **Scenarios 1–4 not CURRENT**: assert no `p[data-role="scenario-instruction"]` is rendered for
   those scenarios, even though the contract copy exists.
4. **Copy fidelity**: assert each scenario instruction text equals the contract text (FR-15–FR-18)
   exactly.
5. **Static copy**: assert the instruction text is unchanged when all flags are unchecked, all
   checked, or after a reversion.

Prerequisites: Node.js with npm; dependencies installed via `npm install` if needed.
