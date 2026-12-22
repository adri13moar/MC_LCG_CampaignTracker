# Spec 039 — Scenario Rewards Step in the Success Modal

**Feature Branch**: `039-scenario-rewards`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "The success scenario popup has two parts: scenario inputs and scenario rewards. Adapt all, starting by campaign 001: the window shows the instructions and, when a reward is a choice, lets the player choose it. Step 1 records the scenario inputs; step 2 presents and chooses the rewards when the conditions are met."

This feature's requirements use the `F039-FR-xxx` namespace. It extends the shared success modal contract of `specs/029-scenario-success-modal/spec.md` and implements the campaign 001 reward step, including moving the Scenario 1 TECHNOLOGY and Scenario 2 basic ALTERATION upgrade choices from the player panel into the modal.

**Amendment (2026-12-22, D-192)**: the reward step lists only the reward entries that require a player decision in the app or a manual tabletop step the app cannot perform. Bookkeeping that step 1 already records (experimental weapons, delay counters, rescued allies, engaged players, removed allies, Expert remaining Health) and rule outcomes the app applies automatically (defeated-player exclusion, superior-tier upgrade, Expert campaign loss) are no longer repeated as instructions. Scenarios whose catalogue becomes empty (3 and 4) therefore keep the single-step dialog.

## 1. Context and objective

The campaign specifications now define the rulebook Victory instructions of every scenario under a "Scenario Rewards" section, but the success modal introduced by feature 029 only records the scenario inputs: it never shows the players what the victory grants, and some rewards (upgrades, rescued allies, removed allies) are recorded in separate places. This feature turns the shared success dialog into a two-step flow for campaigns that provide reward content: step 1 records the inputs, step 2 presents only the reward entries that need a player decision or a manual tabletop step (D-192) and lets the player choose each reward that is a choice, all in the same in-memory draft and the same single save. Campaign 001 is implemented first and is the only campaign whose reward content is part of this feature; the TECHNOLOGY and basic ALTERATION upgrade choices move from the player panel into step 2. Campaigns without reward content keep the existing single-step dialog until their own reward content is specified in a follow-up feature.

## 2. Needs

### Users / actors

- Campaign Tracker player recording a `CURRENT` scenario as `Superado` and applying the scenario's victory instructions.
- Campaign 001 player choosing the TECHNOLOGY and basic ALTERATION upgrades granted by Scenarios 1 and 2.
- Campaign Tracker player reviewing a `SUCCESSFUL` scenario and its recorded rewards later.
- Keyboard and screen-reader user navigating the two steps, their headings, controls, validation messages and footer actions.

### User stories

- US1 (P1): As a player recording a successful scenario, I want the popup to first collect the scenario inputs and then present the rewards, so that I record the whole victory step in one flow.
- US2 (P1): As a campaign 001 player, I want to choose my TECHNOLOGY or basic ALTERATION upgrade inside the reward step, so that the choice is part of the same confirmation instead of a later panel draft.
- US3 (P1): As a player, I want to see only the reward entries that require a decision or a manual tabletop step (upgrade choices, Scenario 5 Expert encounter card), so that I am not asked to re-record what the app already stored (D-192).
- US4 (P1): As a player reviewing a successful scenario, I want its rewards shown read-only in the row summary, so that I know what was granted without reopening the scenario.
- US5 (P2): As a player who changed their mind, I want `Atrás`, `Cancelar` and Escape to behave predictably, so that no unconfirmed edit is persisted.
- US6 (P2): As a keyboard or screen-reader user, I want each step announced and focused, so that the flow is usable without a mouse.
- US7 (P2): As a player of campaigns 002–008, I want the current single-step dialog unchanged, so that this feature does not regress my campaign.

## 3. User scenarios and testing

### User Story 1 — Two-step success flow (Priority: P1)

For a campaign that provides reward content, pressing `Superado` on a `CURRENT` scenario row opens the dialog on step 1 (`Registro del escenario`) with the scenario option controls and footer `Cancelar` / `Continuar`. A valid `Continuar` replaces the body with step 2 (`Recompensas del escenario`) and footer `Atrás` / `Superado`. `Superado` persists the draft and the scenario result once.

**Why this priority**: It is the core interaction of the feature.

**Independent Test**: Open a campaign 001 scenario modal, fill an input, press `Continuar`, press `Atrás`, verify the input is preserved, go forward again, press `Superado`, and verify one saved run contains both the input and `SUCCESSFUL`.

**Acceptance scenarios**:

1. **Given** a `CURRENT` campaign 001 scenario with reward content, **When** the row `Superado` is activated, **Then** the dialog shows the step-1 heading `Registro del escenario`, the scenario option controls, and the footer buttons `Cancelar` and `Continuar`, and no reward entry is visible.
2. **Given** the open step 1 with valid inputs, **When** `Continuar` is activated, **Then** the dialog shows the step-2 heading `Recompensas del escenario`, the reward entries of that scenario, and the footer buttons `Atrás` and `Superado`.
3. **Given** the open step 2, **When** `Atrás` is activated, **Then** step 1 renders again with every draft edit preserved.
4. **Given** the open step 2, **When** `Superado` is activated, **Then** the run is saved once with the draft and the scenario result, the dialog closes, and the row reflects the new state.
5. **Given** the open dialog at either step, **When** `Cancelar` or Escape is used, **Then** the dialog closes and the stored run keeps its original values.
6. **Given** a campaign that renders no reward content for the scenario, **When** the modal opens, **Then** it keeps the single-step layout with `Cancelar` and `Superado`.
7. **Given** a scenario whose step 1 renders no input controls, **When** the modal opens, **Then** it starts on step 2 and does not render `Atrás`.

### User Story 2 — Campaign 001 upgrade choices in step 2 (Priority: P1)

Campaign 001 Scenario 1 grants one TECHNOLOGY upgrade per player and Scenario 2 grants one basic ALTERATION upgrade per player. Both choices move into step 2 and are stored in the same confirmation; the player panel shows the recorded result read-only.

**Why this priority**: It removes the duplicated post-success draft and completes the physical campaign-log flow.

**Independent Test**: Run a 4-player campaign 001, confirm Scenario 1 with different upgrades per player (one skipped), verify the panel shows the selections read-only and no draft opens; repeat for Scenario 2.

**Acceptance scenarios**:

1. **Given** campaign 001 Scenario 1 on step 2, **When** the reward entry renders, **Then** each active player has one TECHNOLOGY upgrade control and a no-selection option.
2. **Given** two players on the same step, **When** the first selects an upgrade, **Then** that upgrade is not selectable by the second player.
3. **Given** a player who leaves the no-selection option, **When** `Superado` is confirmed, **Then** that player's upgrade field stays unassigned.
4. **Given** campaign 001 Scenario 2 on step 2, **When** the player selects a basic ALTERATION upgrade and confirms, **Then** the panel shows it read-only with the BASIC tier.
5. **Given** campaign 001 Scenario 4 succeeds with the Hydra Prison defeated, **When** a player ended in Hero mode, **Then** the existing superior-tier evaluation is applied by the existing rule and no superior-upgrade instruction is rendered in the reward step.
6. **Given** a `SUCCESSFUL` Scenario 1 reverted to `CURRENT`, **When** the modal reopens, **Then** step 2 shows the stored upgrade selections.
7. **Given** a run persisted before this feature with an open upgrade draft, **When** the run renders, **Then** the panel still lets the player resolve that legacy draft.

### User Story 3 — Reward entries limited to real decisions (Priority: P1)

Step 2 shows only the reward entries that require the player to decide something in the app (the Scenario 1 and Scenario 2 upgrade choices) or to perform a manual tabletop step the app cannot automate (the Scenario 5 Expert encounter card). Values already captured by the step 1 controls are not restated.

**Why this priority**: The reward rules depend on difficulty and on recorded inputs; repeating instructions the app already applied or recorded misleads the player and clutters the flow.

**Independent Test**: Render each campaign 001 scenario on Normal and Expert, toggle Hydra Prison and hero-mode players, and verify which reward entries appear.

**Acceptance scenarios**:

1. **Given** campaign 001 Scenario 1 or Scenario 2 on step 2, **When** the step renders, **Then** it shows the upgrade choice entry per active player and no bookkeeping instruction.
2. **Given** campaign 001 Scenario 3 or Scenario 4, **When** the row `Superado` is activated, **Then** no reward entry exists for that scenario and the dialog keeps the single-step layout with `Cancelar` and `Superado`.
3. **Given** a Normal run, **When** step 2 renders, **Then** no Expert-only entry appears.
4. **Given** an Expert run, **When** step 2 renders, **Then** only the Scenario 5 engaged-player encounter-card entry is added, and no remaining-Health, added-cards or defeated-player instruction is rendered.
5. **Given** an Expert run with a player at recorded ending HP `0`, **When** step 2 renders the upgrade choices, **Then** that player has no choice control.
6. **Given** Scenario 5 in Expert with engaged players recorded, **When** step 2 renders, **Then** the entry lists them and states that they receive an encounter card at setup.
7. **Given** Scenario 5, **When** step 2 renders, **Then** the entry states that the conclusion is read outside the app and no campaign-loss instruction is rendered.
8. **Given** any campaign 001 scenario, **When** any reward entry renders, **Then** it does not ask the player to write down a value the app already stores (experimental weapons, delay counters, rescued allies, engaged players, removed allies or ending HP).

### User Story 4 — Read-only reward summary (Priority: P1)

A `SUCCESSFUL` scenario row shows the reward entries that applied, read-only, next to the recorded option summary.

**Why this priority**: The developer explicitly requested rewards in the modal and the summary.

**Independent Test**: Confirm a Scenario 1 in Expert, verify the row shows the reward block with the chosen upgrades and no controls; revert to `PENDING` and verify it disappears.

**Acceptance scenarios**:

1. **Given** a `SUCCESSFUL` campaign 001 scenario, **When** the row renders, **Then** it contains a read-only reward block (`data-role="scenario-rewards-summary"`) and no reward input, select or button.
2. **Given** an upgrade reward with selections, **When** the summary renders, **Then** each chosen upgrade is shown by its Spanish name per player and a skipped player shows `Sin selección`.
3. **Given** a Normal run, **When** the summary renders, **Then** Expert-only entries are absent.
4. **Given** a scenario reverted to `PENDING`, **When** the row renders, **Then** the reward block is absent.
5. **Given** a terminal run, **When** the detail renders, **Then** the reward block is read-only and no step or reversion control is offered.

## 4. Functional requirements

### Shared two-step dialog contract

- F039-FR-001: WHEN the success dialog opens for a scenario whose campaign provides reward content, THE SYSTEM SHALL present step 1 `Registro del escenario` and step 2 `Recompensas del escenario` in that order.
- F039-FR-002: WHILE step 1 is displayed, THE SYSTEM SHALL render the campaign's scenario option controls, the ending-HP controls when the campaign captures them, and the footer actions `Cancelar` and `Continuar`.
- F039-FR-003: WHEN `Continuar` is activated, THE SYSTEM SHALL validate the draft with the ending-HP validation, the campaign success validation and the external prerequisites.
- F039-FR-004: IF a validation or prerequisite blocks the draft, THEN THE SYSTEM SHALL show the existing Spanish message inside step 1, keep step 1 displayed, and save nothing.
- F039-FR-005: WHEN the draft is valid and `Continuar` is activated, THE SYSTEM SHALL display step 2 with the campaign's reward entries and the footer actions `Atrás` and `Superado`.
- F039-FR-006: WHEN `Atrás` is activated, THE SYSTEM SHALL redisplay step 1 with every draft edit preserved.
- F039-FR-007: WHEN `Superado` is activated on step 2, THE SYSTEM SHALL persist the draft and the scenario result in the single existing submit path.
- F039-FR-008: WHEN `Cancelar` is activated or Escape is pressed at either step, THE SYSTEM SHALL close the dialog and discard the draft.
- F039-FR-009: WHEN a campaign provides no reward content for the scenario, THE SYSTEM SHALL keep the single-step dialog with `Cancelar` and `Superado`.
- F039-FR-010: WHEN step 1 would render no input control, THE SYSTEM SHALL open the dialog on step 2 and SHALL NOT render `Atrás`.
- F039-FR-011: WHILE either step is displayed, THE SYSTEM SHALL apply every edit to the in-memory draft and SHALL NOT persist, notify or re-render the run detail before confirmation.
- F039-FR-012: WHEN a step is displayed, THE SYSTEM SHALL move focus into that step and SHALL restore focus to the `Superado` trigger on close when it is still connected.
- F039-FR-013: IF persistence fails on `Superado`, THEN THE SYSTEM SHALL show the existing save-error state and notification, SHALL NOT report success, SHALL keep the stored run unchanged, and SHALL remove the dialog.
- F039-FR-014: WHEN a `SUCCESSFUL` scenario renders, THE SYSTEM SHALL include a read-only reward block built from the same campaign reward content.
- F039-FR-015: WHEN the reward block renders in the summary, THE SYSTEM SHALL replace every choice control with its recorded Spanish value or `Sin selección`.

### Campaign 001 reward content

- F039-FR-016: FOR campaign 001 Scenario 1, THE SYSTEM SHALL render only the TECHNOLOGY upgrade choice per active player and SHALL NOT render the experimental-accessory or Expert Health instructions.
- F039-FR-017: FOR campaign 001 Scenario 2, THE SYSTEM SHALL render only the basic ALTERATION upgrade choice per active player and SHALL NOT render the Acceleration-counter or Expert Health instructions.
- F039-FR-018: FOR campaign 001 Scenario 3, THE SYSTEM SHALL render no reward entry, because the rescued allies are recorded in step 1; the modal SHALL keep the single-step layout.
- F039-FR-019: FOR campaign 001 Scenario 4, THE SYSTEM SHALL render no reward entry, because engaged players, removed allies and the superior-tier upgrade are handled by the step 1 controls and the existing tier rule; the modal SHALL keep the single-step layout.
- F039-FR-020: FOR campaign 001 Scenario 5, THE SYSTEM SHALL render the campaign-victory instruction and, WHERE the difficulty is `EXPERT`, the engaged-player encounter-card instruction; the Expert campaign-loss instruction SHALL NOT be rendered because the app applies it.
- F039-FR-021: WHERE the campaign difficulty is `EXPERT`, THE SYSTEM SHALL add only the Expert reward entries that describe a manual tabletop step; WHERE it is `NORMAL`, THE SYSTEM SHALL omit them.
- F039-FR-022: WHEN the campaign difficulty is `EXPERT` and a player's recorded ending HP is `0`, THE SYSTEM SHALL exclude that player from every reward choice.
- F039-FR-023: WHEN a player selects an upgrade already selected by another player in the same step, THE SYSTEM SHALL prevent the duplicate selection.
- F039-FR-024: WHEN a player leaves the no-selection option, THE SYSTEM SHALL keep that player's upgrade field unassigned on confirmation.
- F039-FR-025: WHEN campaign 001 Scenario 1 or Scenario 2 becomes `SUCCESSFUL`, THE SYSTEM SHALL NOT open a new upgrade draft in the player panel.
- F039-FR-026: WHEN the player panel renders a player with a recorded upgrade, THE SYSTEM SHALL show it read-only.
- F039-FR-027: WHEN a run persisted before this feature has an open upgrade draft, THE SYSTEM SHALL keep that draft resolvable in the player panel.
- F039-FR-028: WHEN a `SUCCESSFUL` scenario is reverted to `CURRENT`, THE SYSTEM SHALL reopen the modal with the stored upgrade selections pre-filled.
- F039-FR-029: WHEN a `SUCCESSFUL` scenario is reverted to `PENDING`, THE SYSTEM SHALL reset the scenario and per-player fields by the existing reversion rules.
- F039-FR-030: THE SYSTEM SHALL render every reward instruction as player-facing European Spanish text and SHALL NOT introduce a rule that is not present in the campaign 001 `Scenario Rewards` table.
- F039-FR-031: THE SYSTEM SHALL keep campaigns 002–008 on their current dialog behavior until their own reward content is specified.
- F039-FR-032: THE SYSTEM SHALL NOT add persisted reward fields, change the backup format or change the IndexedDB schema version.
- F039-FR-033: WHILE the run is in a terminal status, THE SYSTEM SHALL render scenario and reward data read-only with no `Superado`, step or reversion control.
- F039-FR-034: FOR campaign 001 Scenario 4 with the Hydra Prison defeated, THE SYSTEM SHALL apply the superior-tier upgrade through the existing `basicUpgrade.tier` rule and SHALL NOT render a superior-upgrade instruction.
- F039-FR-035: WHEN the campaign 001 reward catalogue renders no entry for a scenario, THE SYSTEM SHALL open that scenario's success dialog in the single-step layout and SHALL NOT render an empty reward step.
- F039-FR-036: THE SYSTEM SHALL NOT render a reward entry that asks the player to record a value the step 1 controls already persist.

### Non-functional requirements

- All new player-facing labels, instructions and messages are in European Spanish; technical documents, identifiers and test names stay in English.
- The dialog keeps native `<dialog>` semantics, an accessible name per step, focus management and keyboard operation.
- The layout stays responsive on mobile widths with the existing design tokens only.
- No new runtime dependency is added and the flow works offline.

## 5. Key entities

- **Success Dialog Step**: One of the two sequential views of the dialog, `Registro del escenario` or `Recompensas del escenario`, sharing one in-memory draft and one final save.
- **Scenario Reward Entry**: One instruction of a scenario's victory step, with an applicability condition and either read-only text or a choice control. It belongs to a campaign and a scenario.
- **Upgrade Choice**: One optional per-player selection of a TECHNOLOGY or basic ALTERATION upgrade; unique across players of the same step and stored in the existing upgrade fields.
- **Reward Summary**: Read-only rendering of the applied reward entries on a `SUCCESSFUL` scenario row, with choices shown as values.

## 6. Success criteria

- **SC-001**: Every FR has an automated test written before its production change.
- **SC-002**: A campaign 001 success confirmation writes exactly one persisted run containing the step-1 inputs, the step-2 upgrade choices and the scenario result.
- **SC-003**: No upgrade draft opens in the campaign 001 player panel after this feature, and legacy drafts still resolve.
- **SC-004**: Reward entries appear only for Scenarios 1, 2 and 5, under the conditions of F039-FR-016–021, and no entry restates a value already recorded in step 1.
- **SC-005**: The reward summary contains no editable control and disappears on reversion to `PENDING`.
- **SC-006**: Campaigns 002–008 keep their existing modal tests green.
- **SC-007**: `npm run build`, `npm run lint`, `npm run test:ci`, `npm run lint:lang`, `npm run lint:specs`, `npm run lint:tokens` and `npm run lint:data` pass.

## 7. Assumptions

- The reward instruction copy is a Spanish rendering of the campaign 001 `Scenario Rewards` table and the Spanish rulebook; the exact wording is reviewed during implementation and never adds a rule.
- The reward summary reuses the same entries as step 2, so there is one content model for modal and summary.
- A step with no rendered content is omitted, following F039-FR-009 and F039-FR-010.
- "Defeated player" is interpreted as a player whose recorded ending HP is `0` (F039-FR-022); the developer confirms this reading during spec approval. Normal runs record no HP, so the exclusion is only observable in Expert.
- Hero mode is not a general reward condition: the rulebook only requires the Hero identity for the Scenario 4 superior-upgrade replacement, which the existing `basicUpgrade.tier` rule applies automatically (F039-FR-034).
- Reward copy is deliberately limited to decisions and manual tabletop steps (D-192); the campaign 001 "Scenario Rewards" table remains the rule source even where the app no longer renders an instruction.
- Existing normalization preserves legacy stored upgrade drafts and removed-ally strings; no migration write happens on load.

## 8. Dependencies

- `specs/029-scenario-success-modal/spec.md` (shared modal contract; footers and step navigation are amended here).
- `specs/005-campaign-run-detail/spec.md` and `specs/006-campaign-001-decisions/spec.md` (campaign 001 run detail and upgrade drafts).
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` (Scenario Rewards table), `data_spec.md` and `visual_spec.md`.
- `specs/030-expert-ending-hp-modal/spec.md` (ending-HP controls already inside the modal).
- `.sources/data/campaigns/001-the-rise-of-red-skull/rulebook_es.pdf` (Spanish victory-instruction source).

## 9. Out of scope

- Reward content for campaigns 002–008; they keep the current dialog until their follow-up features.
- Campaign 010, which has its own scenario grid and is not part of the success-modal flow.
- New persisted reward fields, reward checklists or backup-format changes.
- Changing the BASIC/IMPROVED tier rule or any other campaign rule.
- Modifying campaign sources or translating transcribed JSON values.
- Redesigning the dialog, the run detail or the player panel beyond the reward step.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-189 | The success modal becomes a two-step flow: inputs first, rewards second, with one draft and one save (2026-12-21). |
| D-190 | Reward instructions appear in the success modal and in the read-only summary of a `SUCCESSFUL` scenario (2026-12-21). |
| D-191 | Campaign 001 TECHNOLOGY and basic ALTERATION upgrade choices move from the player panel into the reward step; the panel shows the result read-only (2026-12-21). |
| D-192 | The reward step lists only real player decisions and manual tabletop steps; bookkeeping already recorded in step 1 and outcomes the app applies automatically are not restated, and scenarios with an empty catalogue keep the single-step dialog (2026-12-22). |
