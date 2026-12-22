# Spec 005 — Campaign Run Detail (The Rise of Red Skull)

**Feature Branch**: `005-campaign-run-detail`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Prepare the campaign run view, starting with campaign 001, wire `onEnterRun`, and include Expert HP tracking."

This feature owns the detail-view implementation. Campaign 001 rules are cited as
`C001-FR-xx` (see `specs/campaigns/001-the-rise-of-red-skull/spec.md`); this feature’s own
requirements use `F005-FR-xxx`.

## 1. Context and objective

Spec 002 gives every run card an `Entrar` action, and Spec 004 defines that entering a run
is a pure navigation step: the run must not change. There is currently no run view, so
the callback has no destination and scenario progress cannot be recorded.

This feature specifies the first run detail screen for
`001-the-rise-of-red-skull`. It turns `onEnterRun` into a visible screen where the
player can follow scenario progress, record results, track Expert hit points, and keep
campaign notes. It reuses the persistence, lifecycle, retry, and tab-sync contracts of
Spec 004 and the visual tokens of Spec 003. It does not introduce a router or duplicate
campaign rules.

## 2. Needs

### Users / actors

- Marvel Champions LCG player continuing a campaign run.
- Player using a 1–4 player group in Normal or Expert campaign difficulty.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 - Enter and review a run (Priority: P1)

The player activates `Entrar` on a run card and sees the run's campaign identity,
summary, and five-scenario progress list.

**Why this priority**: Without a destination for `onEnterRun`, the whole run-selection
flow ends in a callback with no product value.

**Independent Test**: Seed one 001 run, activate `Entrar`, and verify the themed header,
summary, and five ordered scenario rows appear while the stored run is unchanged.

**Acceptance Scenarios**:

1. **Given** a stored 001 run with `scenario1` as `CURRENT`, **When** the player activates `Entrar`, **Then** the detail view opens for that run and no stored field changes.
2. **Given** the detail view is open, **When** the player reads the scenario list, **Then** the five scenario names appear in campaign order with their Spanish labels and current statuses.
3. **Given** the detail view is open, **When** the player activates `Volver`, **Then** the run selection for the same campaign reappears.

### User Story 2 - Record a scenario result (Priority: P1)

The player marks the active scenario as successful or records the Expert final defeat,
and progression follows the common campaign contract.

**Why this priority**: Scenario progress is the core purpose of the tracker.

**Independent Test**: Open a run with `scenario1` as `CURRENT`, mark it successful, and
verify `scenario2` becomes `CURRENT` and the change is persisted.

**Acceptance Scenarios**:

1. **Given** `scenario1` is `CURRENT`, **When** the player records success, **Then** `scenario2` becomes `CURRENT` and `scenario1` becomes `SUCCESSFUL`.
2. **Given** `scenario5` is `CURRENT` and campaign difficulty is `EXPERT`, **When** the player records failure, **Then** the run status becomes `LOST`, `endDate` becomes today, and all other data is unchanged.
3. **Given** a scenario is `PENDING`, **When** the player looks for a success action, **Then** no action is offered for that scenario.
4. **Given** persistence fails while recording a result, **When** the failure is reported, **Then** the displayed and stored run keep the previous state and the player can retry.

### User Story 3 - Track Expert hit points (Priority: P1)

In Expert runs, the player records current HP between scenarios and sees the HP carried
over after each successful scenario.

**Why this priority**: The common campaign data contract makes HP carry-over mandatory
in Expert; getting it wrong corrupts later scenarios.

**Independent Test**: Open an Expert run, set current HP above the printed maximum, save
a successful result, and verify the capped value is stored as `endingHp` and initialized
as the next scenario's `currentHp`.

**Acceptance Scenarios**:

1. **Given** an Expert run, **When** the player views a player panel, **Then** `Vida actual` and the read-only base HP from the hero catalog are shown.
2. **Given** an Expert run, **When** the player enters a negative current HP, **Then** the saved value is 0.
3. **Given** an Expert run, **When** the player enters a current HP above the hero's printed HP, **Then** the saved value is capped at the printed HP.
4. **Given** a current scenario becomes `SUCCESSFUL` in Expert, **When** the result is saved, **Then** each player's current HP is copied into that scenario's `endingHp`.
5. **Given** the next scenario becomes `CURRENT` in Expert, **When** it is displayed, **Then** current HP is initialized from the latest previous `endingHp`, or from base HP when none exists.
6. **Given** an Expert run with an empty current HP, **When** the player records a result, **Then** the action is rejected with an error and nothing is saved.

### User Story 4 - Change aspects and write notes (Priority: P2)

The player changes an aspect between scenarios and keeps free-form annotations with the
run.

**Why this priority**: Both are explicitly defined player data rules, but neither blocks
the core progress flow.

**Independent Test**: Change one player's aspect and write 2000 characters of notes, then
reopen the run and verify both values are preserved.

**Acceptance Scenarios**:

1. **Given** a run in any campaign difficulty, **When** the player changes a player's aspect, **Then** the new aspect is persisted and shown for that player.
2. **Given** the detail view is open, **When** the player types in `Notas de campaña`, **Then** the text is persisted with the run and limited to 2000 characters.
3. **Given** a hero is stored in the run, **When** the player opens the panel, **Then** the hero identity cannot be changed from this view.

### User Story 5 - Review and manage a finished run (Priority: P2)

The player opens a completed, abandoned, or lost run, reviews it read-only, and can
reopen or return to the list.

**Why this priority**: Spec 004 requires entry into every run regardless of status and a
read-only presentation for terminal runs.

**Independent Test**: Open runs in each terminal status and verify gameplay controls are
disabled while `Volver` and the allowed status action remain available.

**Acceptance Scenarios**:

1. **Given** a run with status `COMPLETED`, `ABANDONED`, or `LOST`, **When** its detail view opens, **Then** scenario and player editing controls are disabled.
2. **Given** a terminal run, **When** the player activates `Reabrir`, **Then** the run returns to `IN_PROGRESS` using the Spec 004 reversion rules.
3. **Given** an `IN_PROGRESS` run, **When** the player activates `Abandonar` and confirms, **Then** the Spec 004 abandonment rules apply; cancelling the confirmation changes nothing.

### Edge Cases

- The requested run ID does not exist or was deleted in another tab.
- A run stores more than four players, zero players, or an unknown hero ID from corrupt data.
- A run stores a scenario key outside `scenario1`–`scenario5`; it is reported, not silently reinterpreted.
- Expert current HP is missing, fractional, or negative.
- Notes contain exactly 2000 characters or one more than 2000.
- A tab receives a sync notification while a result is being saved.
- The player returns to run selection after a run was deleted elsewhere.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 001 (`specs/campaigns/001-the-rise-of-red-skull/spec.md`) and the common
contracts (`specs/campaigns/data_spec.md`, `specs/campaigns/visual_spec.md`) own the rules.
This feature owns the detail-view implementation. If a sentence below restates a rule,
the campaign or common artifact wins.

| Area | Authoritative reference | Delta owned by this feature |
|---|---|---|
| Scenario progression and outcomes | Campaign 001 C001-FR-01..C001-FR-05, C001-FR-42, C001-FR-43 | Detail-view actions and read-only/terminal rendering |
| Scenario labels and order | Campaign 001 `data_spec.md` | UI labels and ordering |
| Expert HP and notes | Common data contract; campaign 001 C001-FR-41 | Inputs, validation and persistence wiring |
| Lifecycle and synchronization | Spec 004 F004-FR-006, F004-FR-033 | Detail-view reuse and read-only state |
| Theme and layout | Spec 003 RV-8; common visual contract | Themed header and responsive layout |

### Entry and navigation

- **F005-FR-001**: WHEN the player activates `Entrar` on a run card, THE SYSTEM SHALL open the detail view for that run WITHOUT changing its status, end date, scenario data, or player data (Spec 004 F004-FR-006).
- **F005-FR-002**: THE SYSTEM SHALL offer a `Volver` action that returns to the run selection for the same campaign.
- **F005-FR-003**: THE SYSTEM SHALL keep the selected campaign and open run in ephemeral application state only; no router, URL deep link, or browser history entry is introduced (D-20).
- **F005-FR-004**: WHEN the detail view opens, THE SYSTEM SHALL load the run by ID from the existing run repository and SHALL show skeleton placeholders while loading (D-03).
- **F005-FR-005**: IF loading fails, THEN THE SYSTEM SHALL show an error state with `Reintentar` that retries the same run ID.
- **F005-FR-006**: IF the run no longer exists, THEN THE SYSTEM SHALL show a not-found message and `Volver`, WITHOUT creating a replacement run.

### Header and progress

- **F005-FR-007**: THE SYSTEM SHALL render the themed campaign header defined by Spec 003 RV-8, including campaign name, cover or placeholder, and the run summary: start date, player count, campaign difficulty, status and the completed-scenario count defined by `specs/024-run-progress-summary/spec.md` (F024-FR-001–F024-FR-011).
- **F005-FR-008**: THE SYSTEM SHALL show run status in European Spanish: `En curso`, `Completada`, `Abandonada`, and `Derrotada`.
- **F005-FR-009**: THE SYSTEM SHALL display the five campaign-001 scenarios in this order and with these labels: `scenario1` as `Calavera`, `scenario2` as `Hombre Absorbente`, `scenario3` as `Supervisor`, `scenario4` as `Arnim Zola`, and `scenario5` as `Cráneo Rojo` (D-19).
- **F005-FR-010**: THE SYSTEM SHALL show each scenario status with the labels `Superado`, `Actual`, `Pendiente`, and `Fallido` for `SUCCESSFUL`, `CURRENT`, `PENDING`, and `FAILED` respectively.
- **F005-FR-011**: WHEN a `CURRENT` scenario is marked successful, THE SYSTEM SHALL set the next scenario to `CURRENT`; WHEN the last scenario is marked successful, THE SYSTEM SHALL set the run status to `COMPLETED` and `endDate` to the current date (001 C001-FR-02 and C001-FR-03).
- **F005-FR-012**: THE SYSTEM SHALL NOT offer a success action for a `PENDING` scenario.
- **F005-FR-013**: WHEN `scenario5` becomes `FAILED` in an `EXPERT` run, THE SYSTEM SHALL set the run status to `LOST` and `endDate` to the current date, leaving all other data unchanged (001 C001-FR-42).
- **F005-FR-014**: WHEN the player reverts a `LOST` run to `IN_PROGRESS`, THE SYSTEM SHALL set `scenario5` back to `CURRENT` and clear `endDate` (001 C001-FR-43), reusing the Spec 004 status action.
- **F005-FR-015**: WHILE the run status is `COMPLETED`, `ABANDONED`, or `LOST`, THE SYSTEM SHALL disable result, HP, aspect, and notes editing controls.
- **F005-FR-016**: IF persisting a result fails, THEN THE SYSTEM SHALL surface the error, SHALL NOT report the result as saved, SHALL keep the previous state, and SHALL allow retry (Spec 004 F004-FR-033).

### Expert hit points

- **F005-FR-017**: WHILE campaign difficulty is `EXPERT`, THE SYSTEM SHALL show a numeric `Vida actual` field for each player; WHILE it is `NORMAL`, THE SYSTEM SHALL hide that field and keep `currentHp` as `null`.
- **F005-FR-018**: THE SYSTEM SHALL read each player's printed HP live from the static hero catalog by `heroeId` and SHALL show it as read-only base HP (common data contract, catalog data preservation).
- **F005-FR-019**: WHEN current HP is set below 0, THE SYSTEM SHALL store 0; WHEN it exceeds the printed HP, THE SYSTEM SHALL store the printed HP.
- **F005-FR-020**: IF current HP is `null` or not an integer in an `EXPERT` run when a result is saved, THEN THE SYSTEM SHALL reject the save and show an error.
- **F005-FR-021**: WHEN a scenario becomes `SUCCESSFUL` in an `EXPERT` run, THE SYSTEM SHALL copy each player's current HP into `scenarios[key].endingHp[playerNumber]` (common data contract, ending HP capture).
- **F005-FR-022**: WHEN a scenario becomes `CURRENT` in an `EXPERT` run, THE SYSTEM SHALL initialize each player's current HP from the most recent earlier `SUCCESSFUL` scenario with stored `endingHp`, or from printed HP when none exists.
- **F005-FR-023**: THE SYSTEM SHALL show stored ending HP for completed scenarios in `EXPERT` runs and SHALL omit it in `NORMAL` runs.

### Players, aspects, and notes

- **F005-FR-024**: THE SYSTEM SHALL show an aspect selector for each player with the labels `Liderazgo`, `Justicia`, `Protección`, `Agresividad`, and `Masacrismo` in aspect catalog order.
- **F005-FR-025**: THE SYSTEM SHALL allow aspect changes in both `NORMAL` and `EXPERT` runs between scenarios, SHALL persist them immediately, and SHALL NOT allow hero or player-count changes from this view (developer decision 2026-09-18).
- **F005-FR-026**: THE SYSTEM SHALL provide a `Notas de campaña` textarea accepting at most 2000 characters and SHALL persist its value as optional run data (001 C001-FR-41, D-22).
- **F005-FR-027**: IF notes exceed 2000 characters, THEN THE SYSTEM SHALL reject the value, show an error, and keep the previous notes.
- **F005-FR-028**: THE SYSTEM SHALL include `notes` in duplicated runs and in backup export/import validation, without changing any other Spec 004 rule (D-22).

### Lifecycle, read mode, and synchronization

- **F005-FR-029**: THE SYSTEM SHALL offer `Abandonar` only for `IN_PROGRESS` runs and SHALL apply the Spec 004 confirmation and abandonment rules.
- **F005-FR-030**: THE SYSTEM SHALL offer `Reabrir` only for terminal runs and SHALL apply the Spec 004 reversion rules.
- **F005-FR-031**: THE SYSTEM SHALL reuse the Spec 004 lifecycle operations, persistence retries, and `BroadcastChannel` tab synchronization; no parallel mechanism is introduced.
- **F005-FR-032**: WHEN another tab changes the open run, THE SYSTEM SHALL reload the detail view and recompute its read-only state (Spec 004 tab synchronization).
- **F005-FR-033**: THE SYSTEM SHALL present all player-facing text in European Spanish, SHALL reuse the Spec 003 visual tokens and themed header, and SHALL keep the layout responsive at 360, 640, and 1024 pixels.

## 5. Key entities

- **Campaign Run**: Existing user data identified by `runId`; extended with optional `notes`. Owns status, dates, difficulty, players, and scenario entries.
- **Scenario Progress**: One `scenario1`–`scenario5` entry with a status and, in Expert, `endingHp` keyed by player number.
- **Hero Catalog Entry**: Static read-only record with `heroeId`, `heroeName`, `heroeAlterEgo`, and `heroePrintedHp`; source of truth for base HP.
- **Run Detail View State**: Ephemeral state holding the selected campaign and open run; not persisted and not represented in the URL.

## 6. Success criteria *(mandatory)*

- **SC-001**: 100% of functional requirements have a test derived from an acceptance scenario, written before the corresponding production logic.
- **SC-002**: Entering and leaving a run leaves a byte-for-byte equal stored run, verified by a test.
- **SC-003**: All five 001 scenario transitions, including final completion and Expert defeat, are verified by tests.
- **SC-004**: HP capping, rejection of invalid HP, ending-HP capture, and next-scenario initialization are verified for 1, 2, 3, and 4 players.
- **SC-005**: A note of exactly 2000 characters round-trips through persistence, duplication, export, and import; 2001 characters are rejected.
- **SC-006**: The manual responsive check passes at 360, 640, and 1024 pixels, with keyboard focus and touch targets verified.
- **SC-007**: Terminal runs pass the read-only manual check for all four statuses.
- **SC-008**: `npm run build`, `npm run lint`, `npm run test:ci`, and `npm run lint:lang` all pass, and no runtime dependency is added.

## 7. Assumptions

- Campaign 001 uses `scenario1`–`scenario5`; scenario labels are taken from `.sources/data/campaigns/001-the-rise-of-red-skull/campaignData.json`.
- The hero catalog is the existing static transcription at `.sources/data/superheroes/superheroesData.json`.
- The existing Spec 004 repository, retry policy, lifecycle operations, and tab sync are sufficient; this feature only calls them.
- The themed header, tokens, focus rules, and responsive behavior come from Spec 003; no new visual spec is required for this slice.
- Adding optional `notes` to the stored run is accepted as part of this feature and does not alter existing run IDs or scenario keys.
- The development preview is extended with a run-detail scenario for manual verification; it remains outside the production build.

## 8. Dependencies

- Spec 001 for campaign identity metadata.
- Spec 002 for the `Entrar` action and `onEnterRun` callback.
- Spec 003 for theme tokens and the themed header.
- Spec 004 for persistence, lifecycle operations, retry, backup handling, and tab synchronization.
- `specs/campaigns/data_spec.md` for common progression, HP, aspect, and read-mode rules.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` and `data_spec.md` for campaign-001-specific rules and labels.

## 9. Out of scope

- Tech-upgrade, basic-upgrade, rescued-ally, obligation, experimental-weapon, delay-counter, and Arnim Zola data drafts (001 C001-FR-06–C001-FR-31 and C001-FR-35–C001-FR-40, C001-FR-44–C001-FR-48).
- Campaigns other than 001.
- Run creation UI; `onCreateRun` remains a callback.
- Browser routing, URL deep links, and a back-stack history entry.
- PWA assets, cover images, and identity fonts not already present.
- A themed replacement for the native delete confirmation.

## 10. Developer decisions applied

- **D-19**: Start the run detail feature with campaign 001.
- **D-20**: Wire `onEnterRun` to an in-memory application state and provide an explicit `Volver` action; no router.
- **D-21**: Include Expert HP tracking in the first slice.
- **D-22**: Persist `Notas de campaña` as optional run data and preserve it in duplication and backup flows.
- **D-23**: Defer campaign-001 draft mechanics to a later feature; this spec covers only common progress, Expert defeat, and notes.
- **D-110**: The run summary also shows the completed-scenario count defined by spec 024.
- **D-112**: The run detail banner reuses the campaign name and cover (or placeholder) from the catalog so it matches the per-campaign run list banner defined by spec 003.

### Feature 029 amendment (2026-12-17)

Scenario-row option controls for campaigns 001–008 move into the shared scenario success modal opened from the row's `Superado` action; they edit an in-memory draft while the scenario is `CURRENT` in an `IN_PROGRESS` run and persist with the result in one write. `SUCCESSFUL` rows show read-only Spanish summaries and require reverting to `CURRENT` to edit; reverting to `PENDING` resets options. The row `Superado` button is no longer disabled by success prerequisites: in-modal validation shows the existing message on confirm and section-owned prerequisites disable the modal confirm. Campaign-level tracks and row transition actions stay in their existing sections and rows; campaign 010 keeps its own scenario grid. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).

### Feature 030 amendment (2026-12-17)

For Expert runs of campaigns 001–008, the hero-panel `HP actual` becomes a read-only carried value with no numeric HP input. The shared scenario success modal renders a `HP al final` fieldset with one numeric input per player, prefilled from preserved `endingHp` or carried `currentHp` (printed HP fallback), validated on confirm (`Los puntos de vida no son válidos.` for empty or non-integer input; `No se encontró el héroe en el catálogo.` for an unknown hero), clamped to 0..printed HP, persisted with the scenario result in one write and carried into the next scenario's `currentHp`. Scenario cards show one aspect-coloured `[data-role="ending-hp-chip"]` per player with text `{heroeName}: {hp}` in ascending player-number order in Expert only, coloured from the per-scenario `endingAspects` snapshot (amended by feature 037, `specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183). Persisted shape for `endingAspects` aside, the campaign 010 exception is unchanged. See `specs/030-expert-ending-hp-modal/spec.md` (D-150–D-154) and `specs/037-expert-ending-hp-chip/spec.md` (D-181–D-183).

### Feature 032 amendment (2026-12-18)

Aspect controls are hero-policy aware: standard heroes keep one `Aspecto` selector, Adam Warlock (`ADWA`) has no selector and shows the purple `Multiaspecto` tag, and Spiderwoman (`SPWO`) has two selectors (`Aspecto 1`, `Aspecto 2`) requiring two distinct aspects and each
disabling the aspect currently chosen in the other selector. Aspect editing remains available between scenarios in all difficulties; terminal runs disable the controls. A duplicate or invalid edit reports `El aspecto no es válido.` and persists nothing. See `specs/032-hero-aspect-exceptions/spec.md` (F032-FR-008, F032-FR-009; D-157).

### Feature 039 amendment (2026-12-21)

Campaign 001 Scenario 1 and Scenario 2 upgrade choices are now made in the success modal reward step instead of a player-panel draft; the player panel shows recorded upgrades read-only, legacy open upgrade drafts remain resolvable, and the `SUCCESSFUL` row shows a read-only reward summary. See `specs/039-scenario-rewards/spec.md` (D-189–D-191, F039-FR-016–027).
