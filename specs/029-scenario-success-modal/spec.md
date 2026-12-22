# Spec 029 — Scenario Success Modal

**Feature Branch**: `029-scenario-success-modal`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "When I press `Superado` on a scenario row, open a modal with the
scenario's options plus `Cancelar` and `Superado`; confirming records the result and the options
together and option controls disappear from the run. Recorded options stay readable but not
editable after success; to change them I revert the scenario. For campaign 001, rescued allies are
assigned per player inside the Scenario 3 modal and hidden until assigned, Scenario 1 weapons are
hidden until assigned, and Scenario 4 removed allies are each run hero's specific allies from the hero
catalog stored as `heroName - allyName`. Campaign 010 keeps its own scenario grid."

This feature's requirements use the `F029-FR-xxx` namespace. It applies the shared modal behavior
to the scenario rows of active campaigns 001–008 and explicitly excludes campaign 010. It amends
the shared campaign contract (`specs/campaigns/data_spec.md`) and the campaign-001 contracts
(`specs/campaigns/001-the-rise-of-red-skull/spec.md`,
`specs/campaigns/001-the-rise-of-red-skull/data_spec.md`,
`specs/campaigns/001-the-rise-of-red-skull/visual_spec.md`,
`specs/006-campaign-001-decisions/spec.md`), plus the run-detail features for campaigns 001–008.

## 1. Context and objective

Today each campaign run-detail section renders its scenario-row options inline inside every
scenario row, bound directly to immediate persistence. Many options stay editable after the
scenario is `SUCCESSFUL`, and several rows disable their `Superado` action because of unmet
prerequisites (`isSuccessBlocked` in 005/006/008 and the 002 `scenarioResultGuard`), leaving the
message in the row far from the action or hiding why the action cannot run. Campaign 001 also
renders rescued-ally controls in every player panel for the whole run, shows empty Scenario 1
weapon controls before anything is assigned, and models Scenario 4 `alliesRemovedFromCampaign`
with the four rescued-ally types instead of the heroes' specific allies.

The objective is a single, predictable recording flow:

- Pressing `Superado` on a `CURRENT` scenario row opens a native modal for that scenario. The
  modal contains only that scenario's option controls plus `Cancelar` and a confirm `Superado`
  action. Option edits are held in an in-memory draft; `Cancelar` (or Escape) discards them.
  `Superado` validates and records the options and the scenario result in a single persistence
  operation.
- While a scenario is `SUCCESSFUL`, its recorded choices appear as read-only text summary in the
  run; no option inputs stay inline. Reverting the scenario to `CURRENT` re-enables `Superado`
  and reopens the modal pre-filled with the saved values; reverting to `PENDING` resets the
  options by the existing campaign reversion rules.
- Prerequisites that are themselves scenario options of the modal are validated on confirm: the
  existing Spanish message is shown inside the modal and nothing is saved or closed. Prerequisites
  owned by campaign-level sections outside the modal disable the modal's confirm `Superado`
  button and show the existing Spanish reason inside the modal. The row's `Superado` button always
  opens the modal when that result is offered.
- Campaign 001 gets the requested data and visibility fixes: rescued allies move to the Scenario 3
  modal (per player, globally unique, hidden until assigned), Scenario 1 experimental weapons stay
  hidden until assigned, and Scenario 4 removed allies become each run hero's specific allies, one option
  per non-empty entry, stored as `heroName - allyName` strings sourced from the hero catalog's
  new `heroeSpecificAlly` list field.
- Campaign 010 is explicitly out of scope and keeps its own scenario grid and
  `scenario-completed` checkbox.

## 2. Needs

### Users / actors

- Campaign Tracker player recording whether a `CURRENT` scenario in campaigns 001–008 was
  `Superado` together with the scenario's campaign-log options.
- Campaign Tracker player reviewing a completed scenario later and needing to correct its data by
  reverting the scenario.
- Keyboard and screen-reader user who needs the modal to trap focus, be dismissible with Escape
  or `Cancelar`, and announce the scenario name, option controls, validation or blocking message,
  and confirm/cancel actions.
- Campaign 001 player assigning rescued allies per player when Scenario 3 succeeds and recording
  removed allies by each hero's specific allies when Scenario 4 succeeds.

### User stories

- US1 (P1): As a player recording a successful scenario in any campaign 001–008, I want to press
  `Superado` and enter all of that scenario's options in one modal, so that I can review the data
  and confirm once; the scenario result and options are saved together, and no option editors
  remain in the run.
- US2 (P1): As a player writing options inside the modal, I want `Cancelar` or Escape to discard
  my unconfirmed edits and leave the stored run untouched, so that exploring an option cannot
  silently persist it.
- US3 (P1): As a player whose scenario cannot be marked successful yet, I want the modal to tell
  me why: options I can fix in the modal are validated on confirm with the existing message, while
  prerequisites in campaign sections disable the modal's `Superado` button and show the reason.
- US4 (P1): As a player reviewing a successful scenario, I want its recorded choices shown as
  read-only text in the run, so that the row reads cleanly and edits only happen after reverting
  the scenario to `CURRENT`.
- US5 (P1): As a campaign 001 player, I want rescued allies assigned per player inside the
  Scenario 3 success modal and absent from the run until assigned, Scenario 1 weapons hidden until
  assigned, and Scenario 4 removed allies selected from the run heroes' specific allies as
  `heroName - allyName`, so that the campaign log matches the physical sheet.
- US6 (P2): As a player in campaign 010, I want the existing scenario grid and
  `scenario-completed` checkbox to keep working unchanged.
- US7 (P2): As a keyboard or screen-reader user, I want the modal to be an accessible native
  dialog with a labelled title, initial focus, focus restoration, Escape dismissal, and visible
  validation/blocking text associated with the disabled confirm action.

## 3. User scenarios and testing

### User Story 1 — Open the modal, confirm options and result together (Priority: P1)

For a `CURRENT` scenario row whose result allows `Superado`, the row shows an always-enabled
`Superado` button. Activating it opens one native `<dialog>` for that scenario containing the
scenario's option controls and footer buttons `Cancelar` and `Superado`.

**Why this priority**: It is the core interaction replacing inline option editing for campaigns
001–008.

**Independent Test**: Render each campaign detail screen with a `CURRENT` scenario, click
`[data-action="succeed"]`, change an option inside the modal, confirm with the modal's `Superado`
button, and verify a single saved run contains both the option value and `SUCCESSFUL`, while no
inline option control remains in the row.

**Acceptance scenarios**:

1. **Given** a `CURRENT` scenario in campaigns 001–008 with `Superado` allowed, **When** the row
   renders, **Then** `[data-action="succeed"]` is enabled (never disabled by an option
   prerequisite) and activating it opens `[data-role="scenario-success-dialog"]` as a `<dialog>`
   with `aria-modal="true"`, an accessible label naming the scenario, the scenario's editable
   option controls, and buttons `Cancelar` and `Superado`.
2. **Given** the open modal, **When** the player edits option controls and activates the modal's
   `Superado` button, **Then** the run is saved once with the edited options and the scenario
   result transition (status `SUCCESSFUL`, next scenario `CURRENT`, Expert ending HP, and the
   campaign's existing post-success behavior such as 001 upgrade drafts, 004 reputation
   transition and milestones, 007 outcome and mission assignment), the modal closes, and the
   run detail reflects the new state.
3. **Given** campaign 007 Scenario 5 with `Superado` not allowed by `scenarioResultOptions`,
   **When** the row renders, **Then** no `Superado` row button is shown (existing outcome gating
   is preserved); when `Superado` is allowed, it opens the modal.
4. **Given** campaign 006 or 007 (no scenario-row option controls), **When** `Superado` opens the
   modal, **Then** the modal still exposes `Cancelar` and `Superado` with an empty option body.
5. **Given** the modal is open with focus inside it, **When** the player presses Escape, **Then**
   the modal behaves like `Cancelar`, closes, and restores focus to the row `Superado` button
   while it is still connected.

### User Story 2 — Draft editing and cancellation (Priority: P1)

Every edit inside the modal mutates only a draft copy of the run. No persistence, notification or
detail-screen re-render occurs until confirm.

**Why this priority**: Prevents transient option clicks from being stored or lost races.

**Independent Test**: Open the modal, toggle an option, cancel with `Cancelar` and with Escape,
and verify the repository still holds the original run and the screen still shows the original
values.

**Acceptance scenarios**:

1. **Given** the open modal, **When** the player changes any option control, **Then** the
   repository is not written, no change notification is raised, and the underlying detail screen
   is not re-rendered.
2. **Given** changed options in the modal, **When** the player activates `Cancelar` (or presses
   Escape), **Then** the modal closes and the stored run, the scenario status and all displayed
   values remain exactly as before opening the modal.
3. **Given** changed options in the modal, **When** the player activates `Superado` and
   persistence fails, **Then** the existing save-error state and notification are shown, no
   success is reported, the stored run remains unchanged, and the modal is no longer displayed.
4. **Given** options saved from a previous success, **When** the scenario is reverted to
   `CURRENT` and the modal is reopened, **Then** the modal's controls start from the stored
   values.

### User Story 3 — Blocked success semantics (Priority: P1)

Option prerequisites that live inside the modal are validated when the player presses the modal's
`Superado`; prerequisites owned by campaign sections outside the modal disable the modal confirm
button and show the reason.

**Why this priority**: Replaces row-level disabling and disconnected blocked messages while
keeping the existing campaign rules and Spanish messages.

**Independent Test**: Exercise 002 Scenario 4 without evasion counters, 008 Scenario 3 without an
adaptoid upgrade, and 005 Scenario 1 / 006 Scenario 1 without roles or Marauders/morlocks; verify
the modal stays open without saving for in-modal prerequisites, and the confirm button is disabled
with the message for external prerequisites.

**Acceptance scenarios**:

1. **Given** a campaign 002 `CURRENT` Scenario 4 without evasion counters, **When** the modal's
   `Superado` is activated, **Then** the message
   `Registra los Contadores de Evasión antes de superar el escenario.` is shown inside the modal,
   the dialog stays open with the draft intact, and the run is not saved or transitioned.
2. **Given** campaign 008 `CURRENT` Scenario 3 with no adaptoid upgrade, Scenario 4 without a
   surviving-thunderbolts answer, or Scenario 5 without the guessed-mole answer, **When** the
   modal's `Superado` is activated, **Then** the existing Spanish missing-fields message is shown
   inside the modal and nothing is saved or closed; after correcting the option inside the modal,
   confirming saves both options and success.
3. **Given** campaign 005 `CURRENT` Scenario 1 without unique roles for every player, **When**
   the modal opens, **Then** its confirm `Superado` button is disabled, the existing message
   `Asigna un rol único a cada jugador antes de superar el escenario 1.` is visible inside the
   modal and set as the button title, and no inline `success-blocked` message is rendered in the
   scenario row.
4. **Given** campaign 006 `CURRENT` Scenario 1 without three unique Marauders or a saved-morlocks
   value between 1 and 4, **When** the modal opens, **Then** its confirm `Superado` button is
   disabled and the existing message is visible inside the modal and set as the button title.
5. **Given** a disabled confirm button caused by an external prerequisite, **When** the player
   fixes the campaign-section data and reopens the modal, **Then** the confirm button is enabled
   and confirms normally.
6. **Given** campaign 007 Scenario 5 where the professor mission does not permit `SUCCESSFUL`,
   **When** the row renders, **Then** `Superado` is not offered; any scenario result guard
   message that still applies is reported without saving.

### User Story 4 — Read-only summary after success and reversion restoration (Priority: P1)

After success the scenario row shows a read-only text summary of the recorded scenario options.
Editable option controls are not rendered anywhere inline in the run. Reverting to `CURRENT`
restores the modal editing path.

**Why this priority**: Implements the explicit "read-only after success" requirement and keeps
the run free of inline editors.

**Independent Test**: Confirm a scenario with non-default options, verify the summary text and
absence of option inputs; revert to `CURRENT`, reopen the modal, verify pre-filled values; revert
further to `PENDING`, verify defaults and no summary.

**Acceptance scenarios**:

1. **Given** a `SUCCESSFUL` scenario on campaigns 001–008 that defines scenario-row options,
   **When** the row renders, **Then** it contains a read-only summary of the recorded choices
   with `data-role="scenario-options-summary"`, built from Spanish labels and values as plain
   text, and contains no editable scenario-option inputs, selects, textareas or option buttons.
2. **Given** a `CURRENT` scenario, **When** the row renders, **Then** no inline scenario-option
   controls are present; options are editable only inside the success modal.
3. **Given** a `SUCCESSFUL` scenario, **When** the player uses the existing reversion action to
   reopen it as `CURRENT`, **Then** `Superado` is offered again, opening the modal pre-filled
   with the saved option values, and edits are persisted only after confirming.
4. **Given** a `SUCCESSFUL` scenario, **When** the player reverts it to `PENDING`, **Then** its
   scenario options reset to the campaign's existing defaults, its summary disappears, and later
   scenarios cascade as before.
5. **Given** a terminal run (`COMPLETED`, `ABANDONED`, or `LOST`), **When** the detail renders,
   **Then** scenario-option summaries are read-only and no `Superado`, option editor or reversion
   control is offered; the previous campaign 001 Scenario 4 terminal-run editing exception is
   removed.

### User Story 5 — Campaign 001 specifics: allies, weapons and specific-ally removals (Priority: P1)

Campaign 001 uses the shared modal plus three field changes requested by the developer.

**Why this priority**: These are explicit data/behavior changes needed to match the physical
campaign sheets.

**Independent Test**: Run a 001 run with 4 heroes having distinct non-empty and empty
`heroeSpecificAlly` lists (including one hero with two specific allies); open each scenario
modal and verify controls, summaries, ally uniqueness, weapon hiding and specific-ally removal
strings.

**Acceptance scenarios**:

1. **Given** campaign 001 `CURRENT` Scenario 1, **When** the modal opens with no weapons
   assigned and then confirms, **Then** no weapons summary is shown in the run until at least one
   weapon is assigned; with weapons assigned, the summary lists their Spanish names, and with
   none selected the stored `experimentalWeaponsAdded` remains `[]`.
2. **Given** campaign 001 Scenario 3 is `CURRENT` and its modal is open, **When** the player
   opens the modal, **Then** the modal contains the rescued-allies count and per-player rescued
   ally checkbox groups, the player panel does not render rescued-ally controls, and no rescued
   ally appears anywhere in the run before the scenario is successful and allies are assigned.
3. **Given** the Scenario 3 modal, **When** a player selects an ally already selected by another
   player in the draft, **Then** the option is disabled with the title and visible message
   `Este aliado ya está seleccionado por otro jugador`, at most 4 allies can be stored per player
   and each ally type at most once across players, and `rescuedAlliesCount` mismatch keeps the
   non-blocking warning `El número de aliados rescatados no coincide con la lista.`.
4. **Given** Scenario 3 succeeds with assigned allies, **When** the row renders, **Then** the
   read-only summary shows the rescued count and, for each player with assigned allies, the
   player's hero/player identifier and Spanish ally names; hasty revert to `PENDING` resets
   `rescuedAlly` arrays to `[]` and count to 0 per existing rules.
5. **Given** campaign 001 `CURRENT` Scenario 4 and run heroes whose catalog entries have
   `heroeSpecificAlly` lists, **When** the modal opens, **Then** the removable-ally options are
   exactly the unique strings `heroName - allyName` (one per non-empty list entry; heroes with
   an empty list or blank entry contribute no option), stored in `alliesRemovedFromCampaign` as
   plain strings.
6. **Given** `hydraPrisonDefeated` is checked inside the Scenario 4 modal, **When** the draft
   updates, **Then** the removals are cleared and disabled with the existing warning
   `La cárcel está derrotada; la lista de aliados eliminados se ha vaciado.` when they had values,
   and `alliesRemovedFromCampaign` is stored as `[]`.
7. **Given** a Scenario 4 modal or summary containing legacy rescued-ally key strings (for
   example `"SHANG_CHI"`), **When** the modal opens, **Then** those stored strings are preserved
   and remain removable (not silently deleted on load), and the rest of the new format works.
8. **Given** a removed specific-ally entry whose ally name matches a rescued ally still held in
   any player's `rescuedAlly`, **When** the modal or summary renders, **Then** a warning states
   that the ally is removed for the rest of the campaign.

### User Story 6 — Per-campaign modal option coverage (Priority: P1)

Each campaign 001–008 moves all scenario-row option controls into the modal and renders
summaries after success; campaign-level section tracks stay where they are.

**Why this priority**: The shared flow must cover every campaign without dropping campaign rules.

**Independent Test**: For each campaign section suite and run-detail screen suite, open the modal
for each scenario, verify the controls listed below, confirm, and verify the summary and absence
of inline option controls; then verify campaign-level sections still edit their own tracks.

**Acceptance scenarios**:

1. **Given** campaign 001, **When** the modal opens for Scenario 1, 2, 3, 4 or 5, **Then** the
   modal contains respectively weapons; delay counters; rescued-allies count plus per-player
   rescued allies; Hydra prison, hero-mode players, engaged players and specific-ally removals;
   or no option controls. Player-panel tech/basic upgrades and obligations stay in the player
   panel; Scenario 4 hero-mode/engaged and prison fields move to the modal; Scenario 5 keeps the
   Expert engagement notice as a row notice when applicable.
2. **Given** campaign 002, **When** the modal opens for Scenarios 1–4, **Then** it contains
   earned units, the headhunter-defeated checkbox, Scenario 4 evasion counters, and in Expert the
   eliminated-players checkboxes; Scenario 5 has no editable options and the pincer-threat
   summary remains informational in the row; all options are editable only while `CURRENT`, with
   read-only summaries after success. Section-level market, artifacts, units totals, collection
   and Power Gem controls keep their existing behavior.
3. **Given** campaign 003, **When** the modal opens for a scenario, **Then** it contains that
   scenario's campaign-log flag checkboxes; the summary lists checked flags in Spanish (or
   `Sin registros de campaña.` when none); flags are editable only while `CURRENT`.
4. **Given** campaign 004, **When** the modal opens, **Then** Scenarios 1–4 contain victory
   points, the five reputation-condition checkboxes, the community-service card select and
   `Aleatorio`, Scenario 3 also the waking-nightmare count/steppers, Scenario 4 also the
   last-ones-standing villains with `Amenaza en «La luz al final del túnel»` information, and Scenario 5
   the final-reputation-score field and inherited villains; the `Reiniciar escenario` and
   `Empezar` frontier actions remain row actions outside the modal; confirmation still applies
   the reputation transition and shows reputation milestone dialogs; section-level reputation
   track, Osborn Tech and S.H.I.E.L.D. Tech stay unchanged.
5. **Given** campaign 005, **When** the modal opens, **Then** it contains the scenario defeat
   checkbox, role-upgrade checkboxes and `Aleatorio` per player, Jubilee in-play/removed controls,
   Scenario 2 captured allies, and the Scenario 3 removed-allies note; the section-level role
   selector/aspects, role matrix and victory display stay unchanged; Scenario 1 with incomplete
   unique roles disables the modal confirm with the existing role message.
6. **Given** campaign 006, **When** the modal opens, **Then** it has no scenario-row options
   (Marauders, saved Morlocks, Hope damage and side schemes remain in the section); Scenario 1's
   incomplete Marauder/Morlock prerequisites disable the modal confirm with the existing
   messages; row reversion actions stay on successful rows.
7. **Given** campaign 007, **When** `Superado` is allowed for a `CURRENT` scenario, **Then**
   the modal contains no scenario-row options (missions and overseers stay in the section) and
   confirming records the result and applies the existing 007 outcome/mission behavior; reversion
   actions stay on successful rows.
8. **Given** campaign 008, **When** the modal opens, **Then** it contains Scenario 1 total
   threat, Scenario 2 rescued captives, Scenario 3 adaptoid upgrade checkboxes, Scenario 4
   surviving-thunderbolts checkboxes, and Scenario 5 guessed-mole select, needed-extra-attempts
   checkbox and scenario 5 evidence list/add control; in-modal validation messages are shown on
   confirm as in US3; evidence reveal, secrets matrix and deduction grids remain in the section.
9. **Given** any campaign-level track listed above, **When** the run renders, **Then** its
   existing section controls, editability rules and persistence are unchanged by this feature.

### User Story 7 — Campaign 010 exception and backward compatibility (Priority: P2)

Campaign 010 does not use the success modal. Existing stored runs keep their data without
migration writes.

**Why this priority**: Avoids regressing the non-linear campaign and protects user data.

**Independent Test**: Render a campaign 010 run and verify its own scenario grid and
`scenario-completed` checkbox remain; open legacy runs with stored option values and verify no
write on load and preservation of legacy removal strings.

**Acceptance scenarios**:

1. **Given** a campaign 010 run, **When** the detail renders, **Then** it uses its existing
   scenario grid and `scenario-completed` checkbox, with no scenario list and no
   `scenario-success-dialog`.
2. **Given** a stored run created before this feature, **When** it is opened, **Then** no
   defaults are written back, stored scenario options are read with existing normalization,
   `SUCCESSFUL` rows show read-only summaries, and legacy `alliesRemovedFromCampaign` strings are
   preserved.
3. **Given** a run with unresolved or old values, **When** validation runs on both save and
   backup import, **Then** the new `heroName - allyName` string format and legacy keys are accepted
   without schema-version bumps or data loss.

## 4. Functional requirements

### Shared modal contract

- **F029-FR-001**: For active campaigns 001–008, WHEN a `CURRENT` scenario row offers
  `Superado`, THE SYSTEM SHALL render an enabled `[data-action="succeed"]` button that opens the
  scenario success modal; campaign 010 is excluded.
- **F029-FR-002**: WHEN the success modal opens, THE SYSTEM SHALL render a native `<dialog>`
  with `data-role="scenario-success-dialog"`, `aria-modal="true"`, an accessible name naming the
  scenario, the scenario's scenario-row option controls, and footer buttons `Cancelar`
  (`data-action="cancel-success"`) and `Superado` (`data-action="confirm-success"`).
- **F029-FR-003**: WHEN the modal opens, THE SYSTEM SHALL move focus into the dialog; WHEN it
  closes through `Cancelar`, Escape or completion, THE SYSTEM SHALL restore focus to the original
  `Superado` trigger when that element is still connected.
- **F029-FR-004**: WHILE the modal is open, THE SYSTEM SHALL apply all option edits to an
  in-memory draft run, SHALL NOT persist, notify or re-render the run detail, and SHALL discard
  the draft on `Cancelar`, Escape or dialog close.
- **F029-FR-005**: WHEN the modal confirm `Superado` is activated with valid options, THE SYSTEM
  SHALL apply the draft options and record the scenario result in a single persisted run through
  the campaign's existing submit path, preserving status transitions, Expert ending-HP capture,
  campaign-specific post-success actions, tab notification and save-error behavior.
- **F029-FR-006**: IF persistence fails on confirmation, THEN THE SYSTEM SHALL show the existing
  save-error state and notification, SHALL NOT report success, SHALL leave the stored run
  unchanged, and SHALL remove the modal.
- **F029-FR-007**: WHEN a scenario has option prerequisites owned by modal controls, THE SYSTEM
  SHALL keep the modal confirm button enabled and, on activation, validate the draft and display
  the existing Spanish message inside the modal without saving, closing or changing status.
- **F029-FR-008**: WHEN a scenario has success prerequisites owned by campaign sections outside
  the modal, THE SYSTEM SHALL open the modal from the row button and SHALL disable the modal
  confirm button with the existing Spanish message visible and set as its title.
- **F029-FR-009**: THE SYSTEM SHALL NOT disable or hide `[data-action="succeed"]` because of
  option prerequisites; it SHALL only omit it when the scenario result is not offered by
  `scenarioResultOptions` or the run/scenario is not actionable.
- **F029-FR-010**: WHEN a `SUCCESSFUL` scenario on campaigns 001–008 defines scenario-row
  options, THE SYSTEM SHALL render a read-only text summary with
  `data-role="scenario-options-summary"` using Spanish labels/values and SHALL NOT render
  editable scenario-option controls inline in the row or player panel.
- **F029-FR-011**: THE SYSTEM SHALL allow scenario-row option editing only while the scenario is
  `CURRENT` inside the modal (in an `IN_PROGRESS` run); `SUCCESSFUL` options SHALL NOT be
  editable until reverted to `CURRENT`, and terminal runs SHALL be read-only.
- **F029-FR-012**: WHEN a `SUCCESSFUL` scenario is reverted to `CURRENT`, THE SYSTEM SHALL
  preserve its stored option values and pre-fill the modal when reopened; WHEN reverted to
  `PENDING`, THE SYSTEM SHALL reset the scenario options to the campaign's existing defaults and
  remove the summary.
- **F029-FR-013**: THE SYSTEM SHALL keep campaign-level tracks in their existing sections with
  existing editability and persistence: 001 tech/basic upgrades and obligations; 002 market,
  artifacts, units totals, collection and Power Gem; 004 reputation track, Osborn Tech and
  S.H.I.E.L.D. Tech; 005 roles, aspects, role matrix and victory display; 006 Marauders, saved
  Morlocks, Hope damage and side schemes; 007 missions and overseers; 008 evidence reveal,
  secrets matrix and deduction grids.
- **F029-FR-014**: THE SYSTEM SHALL keep scenario transition actions outside the modal on the
  scenario row: `Derrota final`, retry, reopen/revert controls, and campaign 004 `Reiniciar
  escenario`/`Empezar`.
- **F029-FR-015**: THE SYSTEM SHALL preserve existing non-editable informational row output:
  the 001 Expert Scenario 5 engagement notice and the 002 Scenario 5 pincer-threat summary stay
  in the row; derived values coupled to modal option groups (004 `Amenaza en «La luz al final del túnel»`
  and inherited villains) render in the modal and/or summary.

### Campaign 001 changes

- **F029-FR-016**: FOR campaign 001, THE SYSTEM SHALL render in the modal: Scenario 1
  experimental-weapon checkboxes; Scenario 2 delay counters; Scenario 3 rescued-allies count plus
  per-player rescued-ally groups; Scenario 4 Hydra-prison checkbox, hero-mode and engaged-player
  checkboxes, and removed-ally options; no option controls for Scenario 5.
- **F029-FR-017**: FOR campaign 001, THE SYSTEM SHALL move rescued-ally controls from the player
  panel into the Scenario 3 success modal, per player, unique across players (blocked option
  disabled with title and message `Este aliado ya está seleccionado por otro jugador`), at most
  4 allies per player, and SHALL NOT show rescued allies in the run until assigned; the
  `rescuedAlliesCount` mismatch warning remains non-blocking.
- **F029-FR-018**: FOR campaign 001, THE SYSTEM SHALL hide Scenario 1 experimental weapons from
  the run until at least one weapon is assigned; the `SUCCESSFUL` summary lists assigned Spanish
  weapon names only when non-empty, and none selected stores `[]`.
- **F029-FR-019**: FOR campaign 001 Scenario 4, THE SYSTEM SHALL build
  `alliesRemovedFromCampaign` options from every non-empty entry in each run player's hero
  catalog `heroeSpecificAlly` list, using the exact stored string and label
  `heroName - allyName`; heroes with an empty list or blank entry contribute no option;
  duplicates collapse; at most 4 unique strings are stored as plain strings.
- **F029-FR-020**: FOR campaign 001 Scenario 4, THE SYSTEM SHALL preserve previously stored
  legacy strings such as rescued-ally keys, keep them visible and removable when editing the
  draft, and display them unchanged in read-only summaries without silently deleting them.
- **F029-FR-021**: FOR campaign 001 Scenario 4, WHEN `hydraPrisonDefeated` is true, THE SYSTEM
  SHALL clear and disable removals in the modal/summary, keep the list as `[]`, and show the
  existing prison-cleared warning when values were present; WHEN a removed specific-ally name
  matches a rescued ally still assigned in any player's `rescuedAlly`, THE SYSTEM SHALL show the
  existing removal warning naming that ally.
- **F029-FR-022**: THE SYSTEM SHALL standardize every entry of the hero catalog source file
  `.sources/data/superheroes/superheroesData.json` with a `heroeSpecificAlly: string[]` list of
  specific ally names (`[]` when none; a hero may have two entries) and mirror it in the static
  `HeroCatalogEntry` type; campaign runs do not persist this field.
- **F029-FR-023**: FOR campaign 001, THE SYSTEM SHALL remove the previous terminal-run
  Scenario 4 editing exception; completed-scenario and terminal option data is read-only except
  through the `CURRENT` modal path.

### Per-campaign coverage

- **F029-FR-024**: FOR campaign 002, THE SYSTEM SHALL move earned units, headhunter-defeated,
  Scenario 4 evasion counters and Expert eliminated-players controls into the modal; missing
  Scenario 4 evasion counters SHALL show
  `Registra los Contadores de Evasión antes de superar el escenario.` inside the modal without
  saving; Scenario 5 has no editable modal options and options are editable only while `CURRENT`.
- **F029-FR-025**: FOR campaign 003, THE SYSTEM SHALL move the scenario flag checkboxes into
  the modal, allow flag edits only while `CURRENT`, and summarize checked flags in Spanish
  (`Sin registros de campaña.` when none).
- **F029-FR-026**: FOR campaign 004, THE SYSTEM SHALL move the scenario reputation calculator,
  community-service select/`Aleatorio`, Scenario 3 waking nightmare, Scenario 4 last-ones-standing
  villains, and Scenario 5 final reputation score into the modal with `CURRENT`-only editability;
  confirmation SHALL preserve the reputation transition and milestone events, and `Reiniciar
  escenario`/`Empezar` stay row actions.
- **F029-FR-027**: FOR campaign 005, THE SYSTEM SHALL move the scenario defeat checkbox,
  role-upgrade controls and `Aleatorio`, Jubilee controls, Scenario 2 captured allies and
  Scenario 3 removed-allies note into the modal; the scenario role prerequisite SHALL disable the
  modal confirm with
  `Asigna un rol único a cada jugador antes de superar el escenario 1.` and no inline row block.
- **F029-FR-028**: FOR campaign 006, THE SYSTEM SHALL render no scenario-row option controls in
  the modal; Scenario 1's Marauder/Morlock prerequisites SHALL disable the modal confirm with the
  existing Spanish messages and no inline row block.
- **F029-FR-029**: FOR campaign 007, THE SYSTEM SHALL keep scenario-row option controls absent
  from the modal, preserve `scenarioResultOptions` gating of `Superado`/`Derrota final`,
  preserve outcome/mission post-processing on confirmation and keep reversion controls on rows.
- **F029-FR-030**: FOR campaign 008, THE SYSTEM SHALL move Scenario 1 total threat, Scenario 2
  rescued captives, Scenario 3 adaptoid upgrades, Scenario 4 surviving thunderbolts, and
  Scenario 5 guessed mole, needed-extra-attempts and scenario 5 evidence controls into the modal;
  existing missing-fields messages SHALL validate inside the modal on confirm; the guessed-mole
  confirmation prompt is preserved.
- **F029-FR-031**: THE SYSTEM SHALL render read-only Spanish summaries on successful scenarios
  for the options listed in F029-FR-016, 024–030 (omitting 001 weapons/rescued allies until
  assigned and showing the 003 empty-flags text when none), while 006 and 007 have none.
- **F029-FR-032**: THE SYSTEM SHALL keep campaign 010's existing scenario grid and
  `scenario-completed` checkbox unchanged and SHALL NOT render the success modal for it.
- **F029-FR-033**: THE SYSTEM SHALL preserve stored data compatibility: no IndexedDB schema
  bump, no defaults written on load, existing normalization and import validation accept both
  new `heroName - allyName` specific-ally strings and legacy removed-ally strings.
- **F029-FR-034**: THE SYSTEM SHALL preserve existing shared behavior and accessibility:
  `recordCampaignScenarioResult`, Expert ending-HP capture, retry/reversion, multi-tab
  synchronization, save retry, native dialog semantics, design tokens only, responsive mobile
  layout and no new runtime dependency.
- **F029-FR-035**: THE SYSTEM SHALL present all new modal labels, summaries and messages in
  European Spanish, reusing the existing quoted messages, and SHALL keep technical documents,
  identifiers and tests in English.

## 5. Key entities

- **Scenario Success Dialog**: Modal opened from a `CURRENT` scenario row's `Superado` button; owns
  the draft run, per-scenario option editor, validation message area and `Cancelar`/`Superado`
  actions.
- **Scenario Option Draft**: In-memory copy of the `CampaignRun` for the open dialog; discarded on
  cancel and persisted once on confirmation.
- **Scenario Options Summary**: Read-only text block on `SUCCESSFUL` scenario rows produced from
  stored campaign-specific scenario fields.
- **Hero Specific Ally**: Catalog list `heroeSpecificAlly` on each hero entry, empty when the
  hero has none and possibly containing two ally names; each non-empty entry derives a 001
  Scenario 4 removal option as `heroName - allyName`.
- **Removed Ally Entry**: String stored in `alliesRemovedFromCampaign`; new entries are
  `heroName - allyName`; legacy rescued-ally key strings are preserved.

## 6. Success criteria

- **SC-001**: Every acceptance scenario for US1–US7 has an automated test derived before its
  production change, covering at least 001–008 modal open/cancel/confirm, all blocked-success
  variants, read-only summaries, reversion restoration, campaign 001 ally/weapon/removal rules
  and the 010 exception.
- **SC-002**: No inline scenario-option editor remains on `CURRENT` or `SUCCESSFUL` rows for
  campaigns 001–008, verified by absence assertions in campaign and run-detail suites.
- **SC-003**: Modal edits alone never write to the repository; confirming writes exactly one
  persisted run containing both options and scenario result.
- **SC-004**: Campaign 001 rescued allies are assigned only in the Scenario 3 modal, hidden until
  assigned, globally unique, and campaign 001 Scenario 4 removed allies derive from
  every non-empty `heroeSpecificAlly` list entry in `heroName - allyName` form; hero catalog
  tests and source data include the standardized list field for all 71 entries.
- **SC-005**: Existing campaign-level section tests, campaign 010 grid behavior, backup
  import/export normalization, and all validation commands pass.

## 7. Assumptions

- Scenario options in campaigns 001–008 are those currently rendered by the per-campaign
  `appendScenarioControls` implementations plus campaign 001 rescued allies, except informational
  notices noted in F029-FR-015.
- The developer filled `.sources/data/superheroes/superheroesData.json` `heroeSpecificAlly`
  names and standardized them into one array attribute per hero (`[]` when none, including
  heroes with two specific allies); 001 Scenario 4 offers one option per non-empty entry
  (legacy stored values are still preserved).
- Campaign run lifetime, persistence retry, tab sync, scenario ordering invariant and reversion
  cascades keep the semantics already specified; this feature only changes how scenario options
  are edited and summarized.
- Native `<dialog>` support is available in the targeted stable browsers; the existing 004
  milestone dialog establishes the native dialog precedent.

## 8. Dependencies

- Existing shared run-detail screen and campaign detail extension registry in
  `src/features/campaign-run-detail/ui/`.
- Existing per-campaign domains and sections for campaigns 001–008 and their run-detail feature
  specs 005, 006, 010, 011, 013–017 and 019.
- Hero catalog source `.sources/data/superheroes/superheroesData.json` and
  `src/features/campaign-run-detail/data/hero-catalog.ts`.
- Existing 001 rescued-ally, reversion and upgrade domain modules; existing 004 milestone dialog
  pattern; existing campaign scenario result recording and submission extensions.
- Existing validation commands and documentation checks (`npm run verify:docs`).

## 9. Out of scope

- Campaign 010 scenario grid and `scenario-completed` checkbox changes.
- Moving campaign-level tracks or player-panel controls other than 001 rescued allies.
- Changing campaign rules, difficulty behavior, scenario ordering, reversion cascades, backup
  semantics or IndexedDB schema versions.
- Translating source JSON campaign values or modifying campaign rule sources.
- Replacing unrelated inline controls outside scenario rows, redesigning the navigation shell,
  or introducing a UI framework or runtime dependency.

## 10. Developer decisions applied

- **D-139**: Shared scenario success modal for campaigns 001–008; campaign 010 keeps its own
  scenario grid (2026-12-17).
- **D-140**: Modal-only editing of scenario-row options on an in-memory draft with single
  persistence on confirm and discard on cancel (2026-12-17).
- **D-141**: Read-only summaries after success; edits require reverting to `CURRENT` and using
  the modal again (2026-12-17).
- **D-142**: Blocked success: row `Superado` always opens the modal; in-modal prerequisites
  validate on confirm with existing messages; external prerequisites disable the modal confirm
  with the existing reason (2026-12-17).
- **D-143**: Campaign 001 rescued allies assigned per player inside the Scenario 3 modal, hidden
  until assigned, globally unique, max 4 (2026-12-17).
- **D-144**: Campaign 001 Scenario 1 experimental weapons hidden until assigned (2026-12-17).
- **D-145**: Campaign 001 Scenario 4 `alliesRemovedFromCampaign` stores each run hero's specific
  allies as plain strings `heroName - allyName` (one option per non-empty entry) with legacy
  strings preserved (2026-12-17).
- **D-146**: `.sources/data/superheroes/superheroesData.json` and the static hero catalog use a
  standardized `heroeSpecificAlly: string[]` list per hero, `[]` when none (2026-12-17).
- **D-147**: Campaign-level sections and non-transition informational notices keep their
  placement; transition actions stay on scenario rows (2026-12-17).
- **D-148**: Campaign 001 Scenario 4 terminal-run editing exception is removed; terminal runs are
  fully read-only (2026-12-17).
- **D-149**: Campaign 001 Scenario 4 option scope is the run's players' heroes (not all 71 catalog
  heroes), ordered by player order and using the catalog `heroeName` plus every non-empty
  `heroeSpecificAlly` entry (2026-12-17).

Full rationale is recorded in `specs/decisions-2026-12-17-scenario-success-modal.md`.

### Feature 039 amendment (2026-12-21)

Feature 039 (`specs/039-scenario-rewards/spec.md`, D-189–D-191) makes the success dialog a two-step flow for campaigns that supply reward content: step 1 `Registro del escenario` with footer `Cancelar`/`Continuar`, then step 2 `Recompensas del escenario` with `Cancelar`/`Atrás`/`Superado`; it also adds read-only reward summary rendering on `SUCCESSFUL` rows (`data-role="scenario-rewards-summary"`). F029-FR-002/005/010/012/013 and the US4/US6 modal/summary behavior are extended only when a campaign supplies the new reward hook; campaigns without it keep the single-step dialog unchanged. Campaign 001's upgrade drafts move into the reward step (F039-FR-025–027). The shared ending-HP block renders a fixed Spanish helper (`data-role="ending-hp-instruction"`, C001-FR-53, D-193) above its fields.
