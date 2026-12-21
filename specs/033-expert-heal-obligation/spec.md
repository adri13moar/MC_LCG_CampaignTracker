# Spec 033 — Expert Heal Obligation Flow

**Feature Branch**: `033-expert-heal-obligation`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "Implement the campaign 001 Expert-mode healing flow as a new `Curar` button on the hero card. Clicking `Curar` opens a confirmation window; after confirmation, the system randomly adds an unassigned obligation from that player's remaining obligation types to the hero's deck, restores HP to printed HP, and shows which obligation was added. The button is always visible, only active if scenario 1 is completed and current health < max health; replace the old `Aleatorio` obligation button and popup."

This feature's requirements use the `F033-FR-xxx` namespace. It replaces the manual
`Aleatorio` obligation picker in campaign 001 Expert runs with a single `Curar` flow that
adds a random unassigned obligation and restores printed HP. It amends the campaign 001
contract (`specs/campaigns/001-the-rise-of-red-skull/spec.md`,
`data_spec.md` and `visual_spec.md`) and the campaign 001 decision feature
(`specs/006-campaign-001-decisions/spec.md`). Persisted field shapes remain unchanged.

> **Feature 034 amendment:** the `Curar` button/panel, native confirmation/result dialog,
> pending/save/focus lifecycle and registry are shared across active campaigns
> (`specs/034-expert-heal-policy/spec.md`, D-165–D-168). Campaign 001's existing behavior,
> limits, HP restoration and Spanish copy are preserved as the registered campaign 001 policy
> (`src/features/campaign-001/ui/expert-heal-policy.ts`); the shared dialog now supports
> optional policy-declared fields and the button lives outside the obligation panel in
> `[data-role="expert-heal-panel"]`. The feature 033 behavioral requirements below remain
> authoritative for campaign 001.

## 1. Context and objective

Campaign 001 Expert runs already persist per-player `obligations` (up to four) and
`currentHp`. The current UI renders a read-only obligation list and an `Aleatorio` button
that opens a popup where the player manually chooses any unassigned obligation. Adding
that obligation restores the player's `currentHp` to the hero catalog printed HP, and the
restored value feeds the next scenario's success modal and ending HP capture.

The requested behavior makes healing the single obligation action:

- Each Expert player card shows a `Curar` button instead of the `Aleatorio` button and
  popup.
- The button remains visible in Expert runs, including when it is inactive, but is only
  enabled when Scenario 1 is complete, the run is in progress, the player's current HP is
  below the hero's printed HP, and an unassigned obligation remains.
- Clicking `Curar` opens a native confirmation dialog. Confirming selects one unassigned
  obligation uniformly at random, adds it to that player's `obligations`, restores
  `currentHp` to printed HP, persists the change, and leaves the dialog showing which
  obligation was added.
- Cancelling, pressing Escape or closing the dialog changes nothing and consumes no
  randomness.
- Normal runs keep hiding the obligation UI and keep `obligations` empty.

## 2. Needs

### Users / actors

- Campaign Tracker player in a campaign 001 Expert run who wants to heal a damaged hero by
  accepting a random obligation card before the next scenario.
- Campaign Tracker player in a campaign 001 Expert run who needs to see the current
  obligations and whether healing is available.
- Campaign Tracker player in a campaign 001 Normal run whose run must keep the existing
  obligation suppression.
- Campaign Tracker player opening a terminal or legacy run, who must see read-only
  behavior without data being changed.

### User stories

- **US1 (P1)**: As a campaign 001 Expert player, I want a `Curar` button on each hero card
  that is always visible and clearly enabled or disabled, so that I know when healing is
  possible.
- **US2 (P1)**: As a campaign 001 Expert player, I want a confirmation dialog before the
  random obligation is added, so that an accidental click does not change my run.
- **US3 (P1)**: As a campaign 001 Expert player, I want confirming `Curar` to add one
  random unassigned obligation, restore my HP to printed HP, tell me which obligation was
  added, and preserve the existing scenario success and ending HP flow.
- **US4 (P2)**: As a campaign 001 player with four obligations, a Normal run or a terminal
  run, I want the four-obligation limit and read-only/empty-run rules preserved.

## 3. User scenarios and testing

### User Story 1 — Always-visible `Curar` button with precise enabled state (Priority: P1)

**Independent Test**: Render campaign 001 player cards in Expert and Normal runs across
Scenario 1, Scenario 2+, full/damaged HP, zero/four obligations and terminal status, and
assert whether the `Curar` button is rendered and enabled.

**Acceptance scenarios**:

1. **Given** a campaign 001 Expert run with Scenario 1 `SUCCESSFUL`, a Scenario 2+
   `CURRENT`, the player's `currentHp` below the hero printed HP and fewer than four
   obligations, **When** the player card renders, **Then** the `Curar` button is present
   and enabled.
2. **Given** an Expert run whose Scenario 1 is not `SUCCESSFUL`, **When** the player card
   renders, **Then** the `Curar` button is present and disabled.
3. **Given** an Expert run with Scenario 1 `SUCCESSFUL` but the player's `currentHp` equals
   or exceeds printed HP, or is missing, **When** the player card renders, **Then** the
   `Curar` button is present and disabled.
4. **Given** an Expert run with four assigned obligations, **When** the player card
   renders, **Then** the `Curar` button is present and disabled and the existing
   `Todas las obligaciones han sido añadidas al mazo del jugador` message is shown.
5. **Given** a Normal run, **When** the player card renders, **Then** no obligation panel,
   obligation list or `Curar` button is rendered and `obligations` remains `[]`.
6. **Given** a terminal run (`COMPLETED`, `ABANDONED` or `LOST`), **When** the player card
   renders, **Then** the `Curar` button is present when the Expert obligation panel is
   rendered but is disabled and no edit or dialog can be triggered.

### User Story 2 — Confirmation dialog and random obligation result (Priority: P1)

**Independent Test**: Click an enabled `Curar` button, verify the confirmation dialog;
cancel once and confirm once with an injected random value; verify persistence, HP restore,
dialog result and no duplicate obligation.

**Acceptance scenarios**:

1. **Given** an enabled `Curar` button, **When** the player clicks it, **Then** a native
   modal dialog opens with a heading, explanatory Spanish text, `Cancelar` and `Curar`
   actions; the run is not changed and no random obligation is selected yet.
2. **Given** the confirmation dialog is open, **When** the player activates `Cancelar`,
   presses Escape or closes the dialog, **Then** the dialog is removed, the run is not
   saved, no notification is shown and no randomness is consumed.
3. **Given** the confirmation dialog is open and the player already holds some obligations,
   **When** the player confirms `Curar`, **Then** one obligation is selected uniformly at
   random only from the player's remaining unassigned obligation types, appended to that
   player's `obligations`, persisted in one repository write, and never duplicated.
4. **Given** the confirmation succeeds and persistence is applied, **When** the dialog
   updates, **Then** it shows `Obligación añadida: {obligationName}` with the selected
   obligation's Spanish label and a `Cerrar` action; closing restores focus to the opener
   or the run-detail fallback.
5. **Given** the confirmation succeeds but persistence fails, **When** the save error is
   reported, **Then** no success obligation text is shown as saved, the existing save-error
   handling runs and the stored run remains unchanged.

### User Story 3 — HP restoration and existing scenario flow (Priority: P1)

**Independent Test**: Damage an Expert player's HP, confirm `Curar`, close the result
dialog and open the next scenario's success modal; verify the restored HP appears in the
player card and modal prefill.

**Acceptance scenarios**:

1. **Given** a player with `currentHp` below printed HP, **When** `Curar` is confirmed,
   **Then** the persisted player's `currentHp` becomes the hero catalog printed HP and the
   player card shows the restored value after re-render.
2. **Given** the player has `currentHp` at or above printed HP, **When** the card renders,
   **Then** `Curar` is disabled and the domain heal operation refuses to add an obligation
   or change HP.
3. **Given** a restored HP value, **When** the next scenario success modal is opened,
   **Then** the existing `HP al final` input prefills from the restored carried HP and the
   existing ending HP capture path is preserved.
4. **Given** a random obligation was added, **When** the same obligation type is available
   for another player, **Then** that other player can still receive it; within the same
   player, the chosen type is never selected again.

### User Story 4 — Limits, terminal and compatibility (Priority: P2)

**Independent Test**: Fill four obligations, open terminal and legacy runs, and verify no
data changes, no obsolete `Aleatorio` UI remains and stored shapes are unchanged.

**Acceptance scenarios**:

1. **Given** a player already holds four obligations, **When** the card renders or a heal
   attempt reaches the domain, **Then** the limit message is shown, `Curar` is disabled and
   no fifth obligation is added; randomness is not called for the unavailable selection.
2. **Given** a terminal Expert run, **When** the player card renders, **Then** no editable
   control or heal dialog is actionable and existing read-only summaries remain.
3. **Given** an existing run stored before this feature, **When** the detail view opens,
   **Then** no defaults are written on load and persisted shapes (`obligations`,
   `currentHp`) and IndexedDB/backup formats are unchanged.
4. **Given** the campaign 001 obligation UI, **When** it renders, **Then** the obsolete
   `Aleatorio` button, obligation popup and manual obligation-selection actions are absent.

## 4. Functional requirements

- **F033-FR-001**: THE SYSTEM SHALL replace the campaign 001 Expert `Aleatorio` obligation
  button and popup with a `Curar` button on each player card; the button SHALL always be
  visible in Expert runs, including when disabled, and SHALL NOT be rendered in Normal
  runs.
- **F033-FR-002**: THE SYSTEM SHALL enable `Curar` only when the run status is
  `IN_PROGRESS`, Scenario 1 is `SUCCESSFUL`, a scenario from Scenario 2 onwards is
  `CURRENT`, the player's `currentHp` is a number below the hero's printed HP, the hero
  catalog entry exists, and at least one of the four obligation types remains unassigned;
  otherwise the button SHALL be disabled.
- **F033-FR-003**: WHEN an enabled `Curar` button is activated, THE SYSTEM SHALL open a
  native modal confirmation dialog without changing the run, drawing a random obligation
  or notifying; the dialog SHALL expose `Cancelar` and `Curar` actions and the Spanish
  explanation `Se añadirá una obligación aleatoria al mazo del jugador y se restaurarán
  sus puntos de vida.`.
- **F033-FR-004**: WHEN the confirmation dialog is cancelled, dismissed with Escape or
  closed, THE SYSTEM SHALL close it with no persistence, no notification and no random
  draw.
- **F033-FR-005**: WHEN the player confirms `Curar`, THE SYSTEM SHALL re-evaluate the
  heal against the latest host run state at confirmation time so concurrent multi-tab
  updates are not overwritten, select one unassigned obligation uniformly at random from
  the player's remaining obligation types using the injected random port, append it to
  that player's `obligations`, restore `currentHp` to the hero catalog `heroePrintedHp`,
  and persist the resulting run in one existing repository write.
- **F033-FR-006**: AFTER successful persistence of a heal confirmation, THE SYSTEM SHALL
  show `Obligación añadida: {obligationName}` in the same dialog using the selected
  obligation's Spanish label and a `Cerrar` action; closing SHALL restore focus to the
  opener when still connected or the existing run-detail fallback.
- **F033-FR-007**: IF a heal confirmation fails validation or persistence, THE SYSTEM
  SHALL NOT display the success result; domain failures SHALL show a mapped Spanish
  message and leave the run unchanged, and persistence failures SHALL use the existing
  save-error handling.
- **F033-FR-008**: WHEN a player already holds four obligations or no unassigned
  obligation remains, THE SYSTEM SHALL keep `Curar` visible but disabled, display the
  existing message `Todas las obligaciones han sido añadidas al mazo del jugador`, refuse
  any fifth obligation and not call the random port.
- **F033-FR-009**: IN terminal runs THE SYSTEM SHALL render the Expert obligation panel
  read-only with `Curar` disabled and no dialog action; Normal runs SHALL keep hiding the
  obligation UI and keep `obligations` as `[]`.
- **F033-FR-010**: THE SYSTEM SHALL keep duplicate prevention per player and sharing of
  the same obligation type across different players unchanged, and SHALL preserve the
  existing ordering where restored `currentHp` is available before scenario ending HP is
  captured or prefilled in the shared success modal.
- **F033-FR-011**: THE SYSTEM SHALL implement the new rules as pure campaign 001 domain
  helpers with injected hero lookup and random ports, preserve the existing obligation
  helpers for direct rule tests, and SHALL NOT mutate persisted shapes, IndexedDB schema
  versions or backup formats.
- **F033-FR-012**: THE SYSTEM SHALL present all new player-facing labels, dialog text,
  errors and results in European Spanish, use only declared design tokens for dialog and
  panel styling, remain responsive on narrow screens, and contain no obsolete
  `Aleatorio` obligation popup UI or styles.

## 5. Key entities

- **Heal eligibility**: Boolean condition for a campaign 001 Expert player combining run
  status, Scenario 1 completion, Scenario 2+ current state, catalog printed HP, current HP
  below printed HP and at least one unassigned obligation; evaluated for button state and
  re-derived from the latest host run state when confirmation is applied.
- **Random obligation selection**: Uniform pick from the player's unassigned obligation
  types in catalog order using injected randomness; only performed after confirmation.
- **Heal confirmation dialog**: Native dialog with confirmation state (`Cancelar`, `Curar`)
  and result state (`Obligación añadida: ...`, `Cerrar`) plus mapped error display.
- **Existing persisted fields**: `players[].obligations` and `players[].currentHp`; their
  shapes and semantics do not change.

## 6. Success criteria

- Domain tests cover heal eligibility, uniform random selection among unassigned types,
  HP restoration, refusal at or above printed HP, four-obligation limit, duplicate/sharing
  rules and no mutation of the source run.
- UI tests cover always-visible `Curar`, enabled/disabled conditions, confirmation cancel
  and Escape without writes or random draws, confirmation persistence re-derived from the
  latest host run state and result label, HP restore and scenario modal prefill, limit
  message, terminal read-only state, Normal suppression and absence of the old `Aleatorio`
  popup.
- `npm run test:ci`, `npm run build`, `npm run lint`, and `npm run verify:docs` pass.
- Manual browser verification checks the `Curar` button, confirmation dialog, result
  dialog, disabled states and mobile layout at 360 px and desktop width.

## 7. Assumptions

- "Scenario 1 is completed" means `scenario1` has status `SUCCESSFUL`; the existing linear
  invariant also requires a scenario from Scenario 2 onwards to be `CURRENT` for the
  action to be usable, preserving the before-each-scenario rule.
- "Always visible" applies to the Expert obligation panel on each player card; Normal
  runs keep hiding the obligation UI per C001-FR-26, and terminal runs keep the button
  visible but disabled to preserve read-only behavior.
- The hero catalog always supplies printed HP for active heroes; a missing hero entry
  keeps `Curar` disabled and returns the existing Spanish catalog error in the domain.
- The four obligation labels and order come from the existing campaign 001 catalog
  transcription; this feature does not translate or reorder them.
- Persisting through the existing save path is authoritative: the result view is shown
  only after the save resolves successfully.

## 8. Dependencies

- `specs/campaigns/001-the-rise-of-red-skull/spec.md` — C001-FR-25–C001-FR-31 obligation
  rules amended by feature 033.
- `specs/campaigns/001-the-rise-of-red-skull/data_spec.md` — obligation field mapping,
  assignment rule and UI flow amended by feature 033.
- `specs/campaigns/001-the-rise-of-red-skull/visual_spec.md` — player card and dialog
  appearance updated for the `Curar` flow.
- `specs/006-campaign-001-decisions/spec.md` — campaign 001 decisions feature amended for
  the replaced `Aleatorio` flow.
- `specs/030-expert-ending-hp-modal/spec.md` — existing Expert HP prefill and ending HP
  capture contract preserved.
- `src/features/campaign-001/domain/obligations.ts` and its test suite.
- `src/features/campaign-001/ui/decision-controls.ts` and its UI test suite.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`,
  `run-detail-screen.ts` and `run-detail.css`.
- Existing design tokens and native dialog patterns in
  `src/features/campaign-run-detail/ui/scenario-success-dialog.ts` and
  `src/features/campaign-004/ui/milestone-dialog.ts`.

## 9. Out of scope

- Changing campaign 001 obligation labels, catalog order, obligation count or card effects
  beyond the `Curar` flow.
- Changing Normal-difficulty behavior or adding obligation mechanics to other campaigns.
- Changing persisted data shapes, IndexedDB schema versions, backup formats, run IDs or
  campaign completion rules.
- Allowing manual obligation selection or adding a separate randomizer button.
- Reworking the shared scenario success modal's HP validation, clamping or ending HP
  capture rules.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-161 | Replace the `Aleatorio` obligation picker with an always-visible `Curar` button in Expert runs, enabled only when Scenario 1 is complete, a Scenario 2+ scenario is current, the run is in progress, current HP is below printed HP and an unassigned obligation remains. |
| D-162 | Confirming `Curar` re-evaluates the heal from the latest host run state at confirmation time, randomly selects one unassigned obligation with the injected random port, adds it, restores printed HP, persists once and shows the added obligation's Spanish label in the same dialog; cancel/Escape changes nothing and consumes no randomness. |
| D-163 | Keep the four-obligation limit: with all four assigned the `Curar` button remains visible but disabled and the existing limit message is shown; terminal runs stay read-only with a disabled button and Normal runs keep hiding the obligation UI. |
| D-164 | Keep persisted shapes and IndexedDB/backup formats unchanged; preserve direct obligation rule helpers and existing HP prefill/capture behavior while implementing the heal flow in pure campaign 001 domain helpers. |
