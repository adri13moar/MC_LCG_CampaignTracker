# Contract — Scenario Run Wizard and Card Summary

UI and DOM contract for the three-step scenario run flow, its row entry and the read-only
`SUCCESSFUL` card summary. Follows existing dialog, theme and accessibility patterns from features
029, 036 and 039.

## 1. Row entry contract

- `CURRENT` row, migrated campaign, ready presentation:
  - primary action `data-action="start-scenario"` labelled `Iniciar escenario`;
  - activating opens the wizard with the row's scenario and an opener reference for focus return;
  - no instructions or summaries render on the row.
- `CURRENT` row, presentation access error:
  - renders `data-role="scenario-run-error"` with a visible European Spanish message in place of the
    action;
  - no wizard opens and no write occurs;
  - the rest of the run detail stays usable.
- `CURRENT` row, non-migrated campaign: existing behavior unchanged (`data-action="succeed"` label
  `Superado`, legacy modal; campaign 010 grid unchanged).
- `FAILED`, `PENDING`, `SUCCESSFUL` actions, `Fallido` handling, retry and reversion controls are
  unchanged; terminal runs render read-only without `Iniciar escenario`, wizard or reversion.

## 2. Dialog contract

- Native `<dialog data-role="scenario-run-wizard">`, `aria-modal="true"`, opened through
  `openThemedDialog(dialog, campaignId)`.
- Dialog title element referenced by `aria-labelledby` shows the scenario name; each rendered step
  owns an `<h3 data-role="scenario-run-step-heading">` with the localized step label (`Preparación`,
  `Victoria`, `Elecciones de jugadores`).
- Steps appear in that fixed order, skipping steps with no visible content:
  - `Preparación`: at least one difficulty-visible `setup` instruction;
  - `Victoria`: at least one difficulty-visible `victory` instruction;
  - `Elecciones de jugadores`: at least one election choice for the scenario.
- If no step is visible, the dialog renders no step heading and `Superado` is the only gate action.
- Step body containers expose `data-role="scenario-run-step"` and `data-step` with `setup`,
  `victory` or `players`.
- Actions container `data-role="scenario-run-actions"`:
  - `Cancelar`: `data-action="wizard-cancel"`, always present (disabled while confirming);
  - `Atrás`: `data-action="wizard-back"`, absent on the first rendered step; returns to the previous
    rendered step with the draft preserved;
  - `Continuar`: `data-action="next-step"`, only on a non-last rendered step; advances without
    persisting;
  - `Superado`: `data-action="wizard-confirm"`, only on the last rendered step (or the empty-step
    fallback); validates and confirms once.
- Message container `data-role="scenario-run-message"`; blocked/validation text uses
  `data-role="scenario-run-blocked"`.
- Focus contract:
  - opening focuses the first interactive control of the step body, else the step heading, else
    `Cancelar`;
  - advancing or going back focuses the same way for the new step and restores prior focus when a
    re-render keeps the same step;
  - closing returns focus to the opener when connected, otherwise the existing breadcrumb/view-content
    fallback.

## 3. Step content contract

### `Preparación`

- Read-only: renders difficulty-filtered `setup` instruction copy and computed values.
- Computed values come from `perPlayerTotal`/`derivedValue` bindings resolved from persisted run
  data; no persisted input controls are rendered.
- `perPlayerTotal` renders inline at the `{per-player}` token; `derivedValue` renders as a read-only
  `data-role="scenario-computed-value"` element after the instruction copy showing
  `{label}: {value}` from the campaign resolver (campaign 001: `contadores de Demora: 1`). An
  instruction entry carries at most one binding.

### `Victoria`

- Renders difficulty-filtered `victory` instruction copy (including election instruction copy) and
  all outcome recording controls implemented by the campaign adapter (`counter`, `checkbox`,
  `playerPicker`, and existing pool/election choices required by campaign rules except election
  controls routed to step 3).
- Expert ending-HP inputs render at the top of the step when the campaign extension declares
  `expertHpEditing: 'success-dialog'` and the run is Expert, preserving existing labels, input roles
  and validation message.
- Control edits mutate only the in-memory draft and request a re-render of the active step; no write
  or re-render of other steps occurs.
- Election controls (`playerChoice`, `poolAddition`) never render in this step.

### `Elecciones de jugadores`

- Renders only per-player election controls for election bindings of the scenario, preserving
  existing uniqueness, skip and no-selection rules (for campaign 001, TECHNOLOGY and basic ALTERATION
  upgrade selects with the value `No seleccionar` for no selection).
- Recording controls and non-election instructions never render in this step.
- A player leaving the no-selection option keeps the existing upgrade field unassigned on save.

## 4. Confirmation contract

- `Superado` flow, in order: resolve ending-HP inputs when applicable; check external block; run
  campaign in-modal validation; show the existing European Spanish message in-step and stay open on
  failure; otherwise mark confirming, disable action buttons, call the host confirm callback once
  with the draft, and close the dialog when the callback settles.
- External prerequisite: gate button disabled with the existing message visible in
  `data-role="scenario-run-blocked"` and repeated as its `title`.
- `Cancelar` or Escape while not confirming closes the dialog, discards the draft and performs no
  write. Escape is prevented while confirming.
- Persistence failure: host behavior is preserved — existing notification and save-error state
  appear, success is not reported, stored data is unchanged and the dialog is removed.
- Opening always prepares a fresh draft from stored data; closing and reopening restarts draft-local
  and random state while persisted previous-scenario choices remain fixed.
- `Fallido` remains outside the wizard and keeps existing Expert final-scenario behavior ending the
  campaign `LOST`.

## 5. `SUCCESSFUL` card summary contract

- `SUCCESSFUL` row renders `data-role="scenario-run-summary"` read-only with:
  - recorded step-2 values from persisted scenario fields (existing summary fields);
  - recorded step-3 election choices from persisted per-player fields via `recorded` bindings;
  - authored derived consequence lines resolved from persisted fields via `recorded`/`derivedValue`
    bindings, using standardized copy and glossary.
- Non-success rows render no instructions and no summaries; the current scenario-5 engaged-player
  notice is not rendered on `CURRENT` rows and instead surfaces as an authored derived consequence
  line on the owning `SUCCESSFUL` card.
- Reverting a `SUCCESSFUL` scenario to `CURRENT` pre-fills the wizard from stored values; reverting
  to `PENDING` resets per existing reversion rules and removes card content.
