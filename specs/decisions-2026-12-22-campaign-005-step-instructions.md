# Developer Decisions — 2026-12-22 (Campaign 005 step-1 instructions)

This log records the decision that adds explanations to step 1 of the campaign 005 scenario success
modal. It is incorporated into `specs/campaigns/005-mutant-genesis/spec.md` (FR-21–FR-26) and
`visual_spec.md`.

| ID | Decision | Rationale |
|---|---|---|
| D-197 | Step 1 of the campaign 005 scenario success modal groups the side-scheme defeat record, role upgrades, Jubilee in-play/removed checkboxes, captured allies and the removed-allies note in native `fieldset`/`legend` groups, each with a `data-role="scenario-instruction"` helper paragraph derived from the Scenario Rewards table and the role/Jubilee rules. Existing `data-role` names, labels and locking behavior are unchanged. | The controls were labeled but players could not tell what each checkbox unlocks, when role upgrades are retired, or what the Jubilee and ally records imply for later scenarios. |

### Verification note

`npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` must pass after the
implementation.
