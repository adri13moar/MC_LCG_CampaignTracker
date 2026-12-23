# Implementation Plan — Spec 040

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Screens are plain DOM
factories; tests use Vitest + jsdom and are co-located with their source (for example
`src/features/campaign-003/ui/campaign-003-section.test.ts`). Persistence (IndexedDB behind the
data-access layer) is untouched by this feature.

The campaign 003 section renders scenario option groups (step-1 modal option bodies) through
`appendScenarioOptions`. For campaign-003 scenarios it already builds the campaign-log fieldset
(`fieldset[data-role="campaign-003-flags"]`, legend `Registro de campaña`) with one checkbox per
campaign-log flag. The shared step-1 building blocks in
`src/features/campaign-run-detail/ui/scenario-option-groups.ts` provide `scenarioInstruction(text)`,
which creates a `p[data-role="scenario-instruction"]` element.

This feature makes the existing step-1 instruction copy (scenarios 1–4, verbatim from the campaign
003 contract FR-15–FR-18) render inside the campaign-log fieldset, immediately after its legend,
only for scenarios whose scenario entry is `CURRENT` (run `IN_PROGRESS`), and keeps the fieldset
for scenarios without campaign-log flags (Scenario 5) without any instruction. The copy is static
and independent of checkbox values; no shared building block, flag semantics, persistence or
reversion behavior changes.

### Constitution check

PASS. The change is UI-only in `src/features/campaign-003/ui/campaign-003-section.ts`, reusing
the shared `scenarioInstruction` builder; domain modules stay pure; no new runtime dependency;
strict TypeScript with test-first delivery; technical artefacts in English and player-facing
Spanish copy quoted.

1. **Fieldset for every campaign-003 scenario** (SC-001, US2): `appendScenarioOptions` creates the
   campaign-log fieldset for each campaign-003 scenario key; checkboxes are rendered only for
   scenarios that define campaign-log flags (scenarios 1–4); Scenario 5 keeps the fieldset with
   legend and no checkboxes and no instruction.
2. **Instruction placement and gating** (F040-FR-001, F040-FR-005): for scenarios 1–4 whose
   scenario entry is `CURRENT`, append the instruction paragraph immediately after the legend
   (before the checkboxes) using the shared `scenarioInstruction`; for scenarios that are not
   `CURRENT`, no instruction is rendered; the copy never changes with checkbox values.
3. **Copy fidelity** (F040-FR-002, SC-002): the scenario instruction copy stays the existing
   `STEP_INSTRUCTIONS` map, verbatim from the campaign 003 contract FR-15–FR-18; add a test
   asserting exact equality with the contract texts.

## 2. File layout

- `src/features/campaign-003/ui/campaign-003-section.ts` — modify `appendScenarioOptions` to
  always create the campaign-log fieldset for campaign-003 scenario keys and to append the step-1
  instruction for scenarios 1–4 only when the scenario is `CURRENT`.
- `src/features/campaign-003/ui/campaign-003-section.test.ts` — add tests for fieldset creation
  for flagless scenarios, instruction placement (immediately after the legend), exact copy
  fidelity against the contract, and the CURRENT-only gating.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Campaign-log fieldset for flagless scenarios

- Test that `appendScenarioOptions` for `scenario5` creates
  `fieldset[data-role="campaign-003-flags"]` with legend `Registro de campaña` and renders no
  checkboxes and no `p[data-role="scenario-instruction"]`.
- Implement: remove the early return for scenarios without flags so the fieldset is created for
  every campaign-003 scenario key.

### Block 2 — Instruction gating and placement

- Test that for scenarios 1–4 with the scenario `CURRENT`, the fieldset contains a
  `p[data-role="scenario-instruction"]` immediately after its `legend` (the next element child
  after the legend) with the exact contract text for that scenario; for scenarios 1–4 that are
  not `CURRENT`, no such paragraph is rendered.
- Implement: gate the instruction append on the scenario being `CURRENT` (run `IN_PROGRESS` and
  scenario entry status `CURRENT`, matching the checkbox editability condition).

### Block 3 — Copy fidelity

- Test that each entry of the step-1 copy for scenarios 1–4 equals the corresponding campaign 003
  contract text (FR-15–FR-18) exactly.
- No implementation change expected; the copy already mirrors the contract.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-199 | The campaign-log fieldset is created for every campaign-003 scenario (legend `Registro de campaña`); checkboxes only for scenarios that define campaign-log flags (scenarios 1–4); Scenario 5 keeps the fieldset without checkboxes and without any instruction. |
| D-200 | The step-1 instruction is rendered only when the scenario is `CURRENT` (run `IN_PROGRESS` and scenario entry status `CURRENT`), and only for scenarios 1–4; the paragraph is placed immediately after the fieldset legend. |
| D-201 | The step-1 copy remains the existing `STEP_INSTRUCTIONS` map in the campaign-003 section UI, verbatim from the campaign 003 contract FR-15–FR-18; no new copy source is introduced. |

## 5. Risks and mitigations

- **[Risk: fieldset for flagless scenarios may leak into other campaigns.]** Mitigate: scope all
  fieldset creation to campaign-003 scenario keys via the existing campaign-003 section code;
  tests cover scenario5 and an unknown scenario key.
- **[Risk: instruction placement relative to checkboxes.]** Mitigate: the instruction is appended
  immediately after the legend, before any checkbox, and tests assert the DOM order.
- **[Risk: copy drift from the contract.]** Mitigate: Block 3 asserts exact equality with the
  contract texts (FR-15–FR-18) for all four scenarios.
- **[Risk: instruction may appear for non-CURRENT scenarios.]** Mitigate: Block 2 gates the
  instruction on the scenario being `CURRENT`, matching the checkbox editability condition.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — strict TypeScript and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the updated campaign-003 section tests.
- Manual browser check: open a campaign 003 run, open the scenario success modal step 1 for
  Scenario 1 (CURRENT) and verify the instruction appears after the `Registro de campaña`
  legend with the exact contract text; for Scenario 5 verify no instruction; for a non-CURRENT
  scenario 1–4 verify no instruction.
