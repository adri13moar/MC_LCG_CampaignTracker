# Data Model — Spec 040

Entities and rules:

- **Campaign-003 scenario** (`scenario1`–`scenario5`): identified by key; each has an optional
  status (`CURRENT`, …). The scenario's campaign-log flags are read from its entry; a missing
  flag reads as `false`.
- **Campaign-003 flag** (`Campaign003FlagField`): one of `hasCosmoBeenAdded`,
  `hasSecurityBreachBeenAdded`, `hasShawarmaBeenAdded`, `hasBlackSwanBeenAdded`,
  `isAvengersTowerDamaged`, `hasZapBeenAdded`, `isInfinityGauntlet1BCompleted`,
  `hasNornStoneBeenAdded`, `hasOdinBeenAdded`; each belongs to exactly one scenario
  (`scenario1`–`scenario4`) and has a Spanish label.
- **Campaign-log fieldset** (`fieldset[data-role="campaign-003-flags"]`): rendered in the
  scenario success modal step 1 option groups for campaign-003 scenarios; legend text
  `Registro de campaña`; child order: `legend`, then (for scenarios 1–4 that are `CURRENT`) the
  `p[data-role="scenario-instruction"]`, then one label per campaign-log flag (checkbox input
  with `data-role="campaign-003-flag"` and `data-field="<flag>"`).
- **Scenario instruction** (`p[data-role="scenario-instruction"]`): rendered only for scenarios
  1–4 that are `CURRENT`; its text equals the exact contract text for that scenario (FR-15–FR-18).

Validation rules:

- A flag is editable only when the run status is `IN_PROGRESS` and the scenario entry status is
  `CURRENT` (existing `setCampaign003Flag` guard).
- The scenario instruction is static: it does not depend on checkbox values (all unchecked,
  all checked, or reversion changes leave it unchanged).
- The scenario instruction is absent for scenarios without campaign-log flags (Scenario 5) and
  for scenarios that are not `CURRENT`.
