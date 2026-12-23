# TDD Tasks — Spec 040

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`. Check items only after the corresponding test/command
has actually run.

<!-- Canonical project shape: blocks replace the upstream Setup / Foundational /
     User Story phases. Order blocks by dependency and risk, name each block
     after the slice it delivers, and finish with one verification block. -->

## Block 1 — Campaign-log fieldset for every campaign-003 scenario (SC-001, US2, F040-FR-003)

- [x] T001 `[R]` Test in `src/features/campaign-003/ui/campaign-003-section.test.ts` that
  `appendScenarioOptions` for `scenario5` (a campaign-003 scenario without campaign-log
  flags) creates `fieldset[data-role="campaign-003-flags"]` with legend
  `Registro de campaña`, renders no `[data-role="campaign-003-flag"]` checkboxes and no
  `p[data-role="scenario-instruction"]`.
- [x] T002 `[R]` Test in `src/features/campaign-003/ui/campaign-003-section.test.ts` that
  `appendScenarioOptions` with an unknown scenario key renders no campaign-003 fieldset.
- [x] T003 `[G]` Implement in `src/features/campaign-003/ui/campaign-003-section.ts` the
  creation of the campaign-log fieldset for every campaign-003 scenario key (use
  `isCampaign003ScenarioKey` from `src/features/campaign-003/domain/scenarios.ts`), removing
  the early return that skipped scenarios without campaign-log flags; checkboxes are still
  rendered only for scenarios that define campaign-log flags
  (data-model.md — Campaign-log fieldset).

## Block 2 — Instruction gating and placement (F040-FR-001, F040-FR-005, SC-001, SC-003, US1)

- [x] T004 `[R]` Test in `src/features/campaign-003/ui/campaign-003-section.test.ts` that
  for scenarios 1–4 whose scenario entry status is `CURRENT` (run `IN_PROGRESS`), the
  campaign-log fieldset contains a `p[data-role="scenario-instruction"]` immediately
  after its `legend` (the next element child after the legend) with the exact contract
  text for that scenario, and that the flag checkbox labels follow the instruction
  (data-model.md — Campaign-log fieldset child order).
- [x] T005 `[R]` Test in `src/features/campaign-003/ui/campaign-003-section.test.ts`
  that for scenarios 1–4 that are not `CURRENT` no `p[data-role="scenario-instruction"]`
  is rendered, that Scenario 5 renders none, that the instruction text is unchanged
  regardless of checkbox values (all unchecked, all checked or reversion changes),
  and that the shared Expert ending-HP helper from feature 030 still applies where the
  scenario rules define it.
- [x] T006 `[G]` Implement in `src/features/campaign-003/ui/campaign-003-section.ts`
  the gating of the instruction append on the scenario entry status being `CURRENT`
  (run `IN_PROGRESS`, matching the flag editability condition), reusing
  `scenarioInstruction` from `src/features/campaign-run-detail/ui/scenario-option-groups.ts`,
  and the placement immediately after the legend (data-model.md — Campaign-log fieldset
  child order; data-model.md — Scenario instruction).

## Block 3 — Copy fidelity (F040-FR-002, SC-002)

- [x] T007 `[R]` Test in `src/features/campaign-003/ui/campaign-003-section.test.ts`
  that each entry of the step-1 copy for scenarios 1–4 equals the corresponding
  campaign 003 contract text (FR-15–FR-18) exactly, sourced from
  `specs/campaigns/003-the-mad-titans-shadow/spec.md` (data-model.md — Scenario
  instruction).

## Block N — Validation and documentation (FNNN-FR-0NN–FNNN-FR-0NN)

- [x] T008 `[V]` Update `specs/README.md` and the decision log, and run `npm run spec:index`.
- [x] T009 `[V]` Run `npm run verify:docs`.
- [x] T010 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no runtime dependency, router or second persistence mechanism was introduced.
