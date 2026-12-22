# Spec 006 — Campaign 001 Decisions and Scenario Data

**Feature Branch**: `006-campaign-001-decisions`

**Created**: 2026-11-23

**Status**: Draft

**Input**: User description: "Resume campaign 001; the preview is missing the decisions taken when a scenario is completed."

Campaign 001 rules are cited as `C001-FR-xx`; this feature’s implementation requirements
use `F006-FR-xxx`. The reference table in section 4 is the only place where both
namespaces meet.

## 1. Context and objective

Spec 005 delivered the common campaign run detail for `001-the-rise-of-red-skull`: scenario
progress, Expert HP, aspect editing, notes and lifecycle. Developer decision D-23 deliberately
deferred every campaign-specific mechanic, so the preview player cards still lack the
`Obligación`, `Mejora de Tecnología`, `Mejora básica` and `Aliado rescatado` controls shown in
the campaign visual mockup. This feature closes that gap. It adds the upgrade drafts, rescued
ally management, Expert obligations, scenario data entry, the full scenario-reversion cascade
and end-of-campaign ally bookkeeping. It reuses the persistence, lifecycle, retry, tab-sync and
read-mode contracts of Specs 004 and 005, cites campaign 001 as the single source of rules, and
does not generalize those rules to other campaigns. Feature 033 replaces the original manual
`Aleatorio` obligation picker with the `Curar` random-obligation healing flow; the obligation
requirements below reflect that amendment. Feature 034 extracts the shared `Curar` panel/button,
generic dialog and persistence lifecycle into the shared campaign-run-detail feature while
campaign 001's eligibility, random obligation selection, printed-HP restoration and Spanish
copy remain its registered policy (D-165–D-168, D-173).

## 2. Needs

### Users / actors

- Marvel Champions LCG player continuing a 001 campaign run.
- Player group of 1–4 players in Normal or Expert campaign difficulty.
- System that enforces campaign-001 rules without reinterpreting them.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Draft the tech upgrade after Scenario 1 (Priority: P1)

Players take turns choosing one of four tech upgrades when `scenario1` becomes `SUCCESSFUL`,
or explicitly skip. The draft is resumable and its progress is persisted.

**Why this priority**: It is the first campaign decision after a scenario result and the
player-visible gap most obvious in the current preview.

**Independent Test**: Seed a four-player Expert run with `scenario1` as `SUCCESSFUL`, walk the
draft in player order, skip one player, and verify the stored assignments and finalized draft
state survive a reload.

**Acceptance Scenarios**:

1. **Given** `scenario1` becomes `SUCCESSFUL`, **When** the detail view reopens, **Then** a
   tech draft opens with all players unresolved and the four catalog options available.
2. **Given** the draft is open, **When** player 1 selects an option, **Then** that option is
   removed from the pool, player 1 is marked resolved, and player 2 becomes the active turn.
3. **Given** a player is resolved, **When** another player tries to select the same option,
   **Then** the option is unavailable and no assignment changes.
4. **Given** the draft is open, **When** the active player activates `No seleccionar`, **Then**
   they are marked as skipped, their `techUpgrade` stays undefined, and the turn advances.
5. **Given** every player is resolved, **When** the last resolution is stored, **Then** the
   draft is finalized, assigned upgrades are immutable, and no timeout or partial finalization
   occurs.
6. **Given** a draft is partially complete, **When** the run reloads or another tab publishes a
   change, **Then** the same turn and the same resolutions are restored.

### User Story 2 — Draft the basic upgrade and evaluate its tier (Priority: P1)

Players choose one basic upgrade type after `scenario2`, and the tier changes automatically
from BASIC to IMPROVED when the Arnim Zola milestones are met.

**Why this priority**: It shares the draft engine with Story 1 but adds the tier rule that
later reversion must undo.

**Independent Test**: Complete Scenario 2, run the draft for two players, then toggle the
Scenario 4 conditions and verify the tier transitions in both directions and stays frozen in a
terminal run.

**Acceptance Scenarios**:

1. **Given** `scenario2` becomes `SUCCESSFUL`, **When** the basic draft opens, **Then** the four
   basic upgrade types are offered in player order with the same skip semantics as the tech
   draft.
2. **Given** a player skips, **When** the draft finalizes, **Then** their `basicUpgrade` stays
   undefined and the UI shows `No disponible`.
3. **Given** a player has a BASIC upgrade, **When** Scenario 4 is `SUCCESSFUL`, the Hydra prison
   is defeated and that player ended in Hero mode, **Then** the tier becomes IMPROVED and the
   label changes to `Mejora superior de ...`.
4. **Given** any of those three conditions ceases to hold, **When** the state is recomputed,
   **Then** the tier returns to BASIC in a non-terminal run.
5. **Given** the run is `COMPLETED`, `ABANDONED` or `LOST`, **When** Scenario 4 data is edited,
   **Then** the tier stays frozen until the run is reverted to `IN_PROGRESS`.

### User Story 3 — Rescue allies in Scenario 3 (Priority: P1)

Inside the Scenario 3 success modal while `scenario3` is `CURRENT`, players add or remove
rescued allies on the draft, with global ally uniqueness across the group; after success a
read-only summary lists assigned allies (feature 029).

**Why this priority**: It is a per-player decision with cross-player constraints and a
specific editing window.

**Independent Test**: Set Scenario 3 to `CURRENT`, assign the same ally to two players, and
verify the second assignment is blocked and the warning names the holder.

**Acceptance Scenarios**:

1. **Given** the Scenario 3 success modal is open with `scenario3` `CURRENT`, **When** a player
   adds an ally to the draft, **Then** it is appended to that player's `rescuedAlly` array, up to
   four allies, and persisted only when the scenario result is confirmed.
2. **Given** an ally is already held by another player, **When** a player tries to add it,
   **Then** the assignment is blocked, the option is disabled, and the warning
   `Este aliado ya está seleccionado por otro jugador` is shown.
3. **Given** a player removes their last ally, **When** the removal is stored, **Then** the
   field is `[]`, not undefined.
4. **Given** `scenario3` is `PENDING`, `SUCCESSFUL` or `FAILED`, **When** the view opens, **Then**
   no rescued-ally controls are rendered (successful rows show the read-only summary); retrying
   to `CURRENT` re-enables modal selection.
5. **Given** `rescuedAlliesCount` differs from the sum of all `rescuedAlly` arrays, **When** the
   view opens, **Then** a non-blocking warning is displayed.

### User Story 4 — Heal with a random Expert obligation before Scenarios 2–5 (Priority: P1)

In Expert runs each player card has an always-visible `Curar` button; when Scenario 1 is
complete and the player's current HP is below printed HP, confirming `Curar` randomly adds an
unassigned obligation and restores printed HP before any ending-HP capture for that scenario
(feature 033).

**Why this priority**: It is the only decision that mutates common HP data, so ordering with
Spec 005 must be pinned down.

**Independent Test**: In an Expert run with damaged HP, open `Curar` while `scenario2` is
`CURRENT`, confirm it, then record success, and verify the added obligation, the restored
`currentHp` and the captured `endingHp`.

**Acceptance Scenarios**:

1. **Given** an Expert run, **When** a player card renders, **Then** the obligation list and
   always-visible `Curar` button are shown for each player; the button is enabled only when
   Scenario 1 is `SUCCESSFUL`, a scenario from `scenario2` onwards is `CURRENT`, the run is
   `IN_PROGRESS`, `currentHp` is below the hero's printed HP and an unassigned obligation
   remains (feature 033).
2. **Given** a Normal run, **When** the view opens, **Then** no obligation controls are shown
   and the field remains `[]`.
3. **Given** an enabled `Curar` button, **When** it is activated, **Then** a native
   confirmation dialog opens offering `Cancelar` and `Curar`; cancelling, pressing Escape or
   closing the dialog changes nothing, draws no random obligation and notifies nothing.
4. **Given** the confirmation dialog is open, **When** `Curar` is confirmed, **Then** one
   unassigned obligation is selected uniformly at random from the player's remaining types,
   appended to the player's `obligations`, persisted, shown by its Spanish label in the dialog,
   duplicate types for that player are prevented and the same type remains available to other
   players.
5. **Given** the player's `currentHp` is below the hero's printed HP, **When** `Curar` is
   confirmed, **Then** `currentHp` is restored to the printed HP before the next result capture;
   if it is already at or above the printed HP or missing, `Curar` is disabled and nothing
   changes.
6. **Given** a player holds four obligations, **When** the panel renders, **Then** the `Curar`
   button remains visible but disabled and the message
   `Todas las obligaciones han sido añadidas al mazo del jugador` is shown; no fifth
   obligation is added.
7. **Given** a run is opened with no stored obligations, **When** the panel renders, **Then** an
   empty list is shown without writing a default value back to storage.

### User Story 5 — Record scenario data (Priority: P1)

Players record the campaign-log fields for Scenarios 1–4 inside the shared success modal while
the scenario is `CURRENT`; `SUCCESSFUL` rows show read-only Spanish summaries and must be
reverted to `CURRENT` to edit (feature 029).

**Why this priority**: These fields drive the upgrade tier, the Expert Scenario 5 setup and the
final ally bookkeeping.

**Independent Test**: Open a run with each scenario in `CURRENT` and `PENDING` states and verify
the correct controls are editable or locked, including stepper normalization.

**Acceptance Scenarios**:

1. **Given** `scenario1` is editable, **When** weapons are selected, **Then** up to four are
   stored in `experimentalWeaponsAdded` and clearing them stores `[]`.
2. **Given** `scenario2` is editable, **When** a negative or decimal delay count is entered,
   **Then** it is stored as 0 or rounded to the nearest integer respectively.
3. **Given** `scenario3` is editable, **When** the rescued ally count is changed, **Then** a
   non-negative integer is stored and a mismatch warning may be shown.
4. **Given** `scenario4` is editable, **When** the Hydra prison, hero-mode and engagement
   checkboxes are changed, **Then** only active player numbers are accepted and invalid ones
   are ignored.
5. **Given** a scenario is `PENDING` or `FAILED`, **When** the view opens, **Then** its data
   controls are disabled.
6. **Given** the run is terminal, **When** the view opens, **Then** Scenario 4 fields are
   read-only, no option controls or modal actions are shown, and the basic-upgrade tier stays
   frozen (feature 029, D-148).

### User Story 6 — Apply end-of-campaign ally removal (Priority: P1)

Inside the Scenario 4 success modal while `scenario4` is `CURRENT`, players record allies
withdrawn when the Hydra prison was not defeated and see warnings when a withdrawn ally is still
held by a player; after success a read-only summary shows the recorded values (feature 029).

**Why this priority**: It completes the campaign-001 log and was explicitly listed as deferred
in Spec 005.

**Independent Test**: Mark the prison undefeated, record a withdrawn ally already held by a
player, then mark the prison defeated and verify the list is cleared and locked with a warning.

**Acceptance Scenarios**:

1. **Given** the Scenario 4 success modal is open with `scenario4` `CURRENT` and the prison
   undefeated, **When** the player selects up to four removed-ally options from the run heroes'
   `heroeSpecificAlly` entries, **Then** they are stored in `alliesRemovedFromCampaign` as plain
   `heroName - allyName` strings.
2. **Given** the prison is defeated, **When** the panel renders, **Then** the field is disabled,
   forced to `[]`, and a warning is shown if a stored value is encountered.
3. **Given** a withdrawn ally is also present in any player's `rescuedAlly`, **When** the modal
   or read-only summary renders, **Then** a warning states the ally is removed for the rest of
   the campaign.

### User Story 7 — Revert scenario data with the full cascade (Priority: P1)

Reverting a completed scenario restores its defaults and forces later completed scenarios back
to `PENDING`, while preserving campaign-level obligations.

**Why this priority**: Developer decision D-27 selects the full C001-FR-34 cascade; a partial
implementation would leave inconsistent progression data.

**Independent Test**: Complete Scenarios 1–4, revert Scenario 2 to `PENDING`, and verify its
basic upgrade and draft reset, later scenarios and their data revert, and obligations survive.

**Acceptance Scenarios**:

1. **Given** a `SUCCESSFUL` scenario changes to `CURRENT`, **When** the change is stored, **Then**
   its data and assigned upgrades are preserved and editing is re-enabled.
2. **Given** `scenario1` reverts to `PENDING`, **When** the cascade runs, **Then**
   `experimentalWeaponsAdded` returns to `[]`, each `techUpgrade` becomes undefined and the tech
   draft returns to its initial unresolved state.
3. **Given** `scenario2` reverts to `PENDING`, **When** the cascade runs, **Then** the delay
   counter returns to 0, each `basicUpgrade` becomes undefined and the basic draft resets.
4. **Given** `scenario3` reverts to `PENDING`, **When** the cascade runs, **Then** each
   `rescuedAlly` becomes `[]` and `rescuedAlliesCount` returns to 0.
5. **Given** `scenario4` reverts, **When** the cascade runs, **Then** its scenario fields return
   to defaults, `basicUpgrade.tier` is re-evaluated to BASIC where the milestones no longer hold,
   and `basicUpgrade` itself is not cleared.
6. **Given** a later scenario was `SUCCESSFUL`, **When** an earlier scenario reverts to
   `PENDING`, **Then** the later scenario becomes `PENDING` and its associated fields revert.
7. **Given** any reversion, **When** the cascade completes, **Then** obligations are preserved
   and the invariant holds: scenarios before `CURRENT` are `SUCCESSFUL` and scenarios after it
   are `PENDING`.
8. **Given** a terminal run is reverted to `IN_PROGRESS` with Spec 005 behaviour, **When** the
   view reloads, **Then** all per-player campaign-001 data is preserved and only Scenario 4
   changes may re-evaluate the tier.

### User Story 8 — Present legacy and read-only runs safely (Priority: P2)

Runs created before this feature render with placeholders and defaults without silent
backfill, and terminal runs expose all new controls as read-only.

**Why this priority**: It preserves stored data and avoids breaking existing runs on upgrade.

**Independent Test**: Seed a run with no campaign-001 fields, open it, and verify placeholders,
no write on load, and correct disabling in each terminal status.

**Acceptance Scenarios**:

1. **Given** a legacy run with no upgrade or ally fields, **When** the view opens, **Then**
   `No disponible` placeholders are shown and no default value is written back.
2. **Given** a legacy run with no scenario data, **When** the view opens, **Then** documented
   defaults are used for display only until the player edits a field.
3. **Given** a run with a `COMPLETED`, `ABANDONED` or `LOST` status, **When** the view opens,
   **Then** no editable scenario-option, draft, ally or scenario-data controls are rendered,
   the `Curar` button remains visible but disabled, terminal actions are disabled and summaries
   remain read-only (features 029 and 033).
4. **Given** a corrupt optional field value, **When** the view opens, **Then** the field is
   reported as unavailable without discarding the rest of the run.

### Edge Cases

- One, two, three and four players in a draft, including all players skipping.
- Player counts and player numbers outside 1–4 or outside the active range.
- Four obligations already assigned; the same obligation shared by two players.
- An ally already held by another player; removing the last rescued ally.
- Negative and fractional delay counters; more than four weapons or allies selected.
- A tab-sync notification arriving mid-draft or mid-edit.
- Reverting Scenario 1, 2, 3 or 4 and reverting a terminal run.
- Terminal runs are fully read-only; the former Scenario 4 editing exception is removed
  (feature 029, D-148).
- Backup export/import and run duplication carrying the new optional fields and draft state.
- Legacy runs missing one or all of the new fields.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 001 (`specs/campaigns/001-the-rise-of-red-skull/spec.md`) owns the campaign rules.
This feature adds the additive data contract and its implementation. If a sentence below
restates a campaign rule, the campaign spec wins.

| Area | Campaign 001 reference | Delta owned by this feature |
|---|---|---|
| Upgrade drafts | C001-FR-06..C001-FR-11, C001-FR-12..C001-FR-18 | Persisted draft state, turn order and gating (D-25) |
| Rescued allies | C001-FR-19..C001-FR-24 | Additive field shape, UI wiring and count warning |
| Expert obligations | C001-FR-25..C001-FR-31 | Obligation storage, `Curar` flow and HP restoration order (D-26; amended by feature 033, D-161–D-164) |
| Scenario data | C001-FR-32..C001-FR-40, C001-FR-44..C001-FR-48 | Additive fields, validation and UI controls |
| Reversion | C001-FR-34, C001-FR-42, C001-FR-43 | Persisted cascade and legacy defaults (D-27, D-28) |
| Catalog data | `data_spec.md` | Typed transcription modules and `setNumber` ordering |

Only the delta column introduces implementation constraints; the campaign reference column
is not restated normatively here.

### Static catalogs and data contract

- **F006-FR-001**: THE SYSTEM SHALL source option labels and ordering from typed modules transcribed from `.sources/data/campaigns/001-the-rise-of-red-skull/`, using each source's `setNumber` as the display order.
- **F006-FR-002**: THE SYSTEM SHALL extend `CampaignRun` with optional campaign-001 player fields (`obligations`, `techUpgrade`, `basicUpgrade`, `rescuedAlly`) and optional scenario fields, plus explicit draft state, without changing any existing field, run ID or scenario key.
- **F006-FR-003**: THE SYSTEM SHALL validate all new optional fields in backup import; invalid values SHALL be rejected before local data is modified.
- **F006-FR-004**: THE SYSTEM SHALL preserve the new fields in duplication, export and import, without bumping the IndexedDB schema version while the fields remain optional.
- **F006-FR-005**: THE SYSTEM SHALL NOT write defaults into storage merely because a legacy run was opened.

### Upgrade drafts

- **F006-FR-006**: THE SYSTEM SHALL persist explicit draft state for the tech and basic drafts, containing the turn order and, for each player, an unresolved, selected or skipped resolution.
- **F006-FR-007**: WHEN `scenario1` becomes `SUCCESSFUL`, THE SYSTEM SHALL open the tech draft with all players unresolved.
- **F006-FR-008**: WHEN `scenario2` becomes `SUCCESSFUL`, THE SYSTEM SHALL open the basic draft with all players unresolved.
- **F006-FR-009**: WHILE a draft is open, THE SYSTEM SHALL enable choices only for the active player, in ascending `playerNumber` order.
- **F006-FR-010**: WHEN the active player selects an option, THE SYSTEM SHALL store that resolution, remove the option from the shared pool, and advance to the next unresolved player.
- **F006-FR-011**: WHEN the active player activates `No seleccionar`, THE SYSTEM SHALL store a skipped resolution, leave the assigned field undefined, and advance the turn.
- **F006-FR-012**: IF a player attempts to select an option already taken, THEN THE SYSTEM SHALL reject the selection without changing the draft.
- **F006-FR-013**: WHEN every player is resolved, THE SYSTEM SHALL finalize the draft, write the selected values to the assigned fields, and SHALL NOT impose a timeout or partial finalization.
- **F006-FR-014**: ONCE a draft is finalized, THE SYSTEM SHALL treat the assigned upgrade as immutable and SHALL NOT offer a reassignment control.
- **F006-FR-015**: WHEN the detail view reloads or receives a tab-sync notification during an open draft, THE SYSTEM SHALL restore the stored turn and resolutions.
- **F006-FR-016**: IF a legacy run has all upgrade fields assigned but no draft state, THEN THE SYSTEM SHALL treat both drafts as finalized without writing to storage.

### Basic upgrade tier

- **F006-FR-017**: WHEN a player's BASIC upgrade exists, Scenario 4 is `SUCCESSFUL`, `hydraPrisonDefeated` is `true` and the player is in `playersEndedInHeroMode`, THE SYSTEM SHALL set the tier to `IMPROVED`.
- **F006-FR-018**: WHEN any of those conditions ceases to hold, THE SYSTEM SHALL set the tier back to `BASIC` in a non-terminal run.
- **F006-FR-019**: WHILE the run status is `COMPLETED`, `ABANDONED` or `LOST`, THE SYSTEM SHALL block automatic tier transitions and keep the stored tier unchanged.
- **F006-FR-020**: WHEN the tier changes, THE SYSTEM SHALL update the displayed label from `Mejora básica de ...` to `Mejora superior de ...` and back.

### Rescued allies

- **F006-FR-021**: WHILE `scenario3` is `CURRENT`, THE SYSTEM SHALL allow each player to add up to four rescued allies from the static catalog inside the Scenario 3 success modal draft (amended by feature 029, D-140/D-143); confirming `Superado` persists the choices and rescued allies are not shown in the run until assigned.
- **F006-FR-022**: IF an ally is already held by another player in the Scenario 3 modal draft, THEN THE SYSTEM SHALL disable that option, block the assignment, and show `Este aliado ya está seleccionado por otro jugador`.
- **F006-FR-023**: WHEN a player removes their last rescued ally in the modal draft, THE SYSTEM SHALL store `[]`.
- **F006-FR-024**: WHEN `scenario3` is `PENDING`, `SUCCESSFUL` or `FAILED`, THE SYSTEM SHALL NOT render rescued ally controls; after success a read-only summary lists assigned allies only when assigned, and no allies are shown in the run before assignment (amended by feature 029).
- **F006-FR-025**: WHEN `rescuedAlliesCount` does not match the total number of rescued allies, THE SYSTEM SHALL show a non-blocking warning.
- **F006-FR-026**: THE SYSTEM SHALL display `No disponible` for missing optional player fields without mutating the run.

### Expert obligations

- **F006-FR-027**: WHILE the campaign difficulty is `EXPERT`, THE SYSTEM SHALL display the obligation list and an always-visible `Curar` button for each player; the button SHALL be enabled only when the run is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, a scenario from `scenario2` onwards is `CURRENT`, the player's `currentHp` is below the hero catalog printed HP and an unassigned obligation remains (amended by feature 033, D-161).
- **F006-FR-028**: WHILE the campaign difficulty is `NORMAL`, THE SYSTEM SHALL hide obligation controls and keep `obligations` as `[]`.
- **F006-FR-029**: WHEN an enabled `Curar` button is activated, THE SYSTEM SHALL open a native confirmation dialog without changing the run or drawing randomness; cancelling, pressing Escape or closing the dialog SHALL change nothing and draw no random obligation (amended by feature 033, D-162).
- **F006-FR-030**: WHEN `Curar` is confirmed, THE SYSTEM SHALL uniformly select one unassigned obligation at random from the player's remaining obligation types, append it to the player's `obligations`, persist the run, prevent a duplicate type for that player and show the added obligation's Spanish label in the same dialog (amended by feature 033, D-162).
- **F006-FR-031**: THE SYSTEM SHALL allow the same obligation type to be held by different players.
- **F006-FR-032**: WHEN `Curar` adds an obligation in `EXPERT`, THE SYSTEM SHALL restore that player's `currentHp` to the printed HP from the hero catalog before any ending-HP capture for the active scenario (amended by feature 033, D-164).
- **F006-FR-033**: IF `currentHp` is already at or above the printed HP or is missing, THEN THE SYSTEM SHALL disable `Curar` and SHALL NOT add an obligation or change HP through it (amended by feature 033, D-161).
- **F006-FR-034**: WHEN a player holds four obligations, THE SYSTEM SHALL keep the `Curar` button visible but disabled and show `Todas las obligaciones han sido añadidas al mazo del jugador`; no fifth obligation SHALL be added (amended by feature 033, D-163).

### Scenario data entry

- **F006-FR-035**: WHILE a scenario is `CURRENT` in an `IN_PROGRESS` run, THE SYSTEM SHALL enable its campaign-001 option fields only inside the scenario success modal on an in-memory draft (amended by feature 029, D-140/D-141); WHEN it is `SUCCESSFUL`, THEN THE SYSTEM SHALL render a read-only Spanish summary and no inline option controls; WHEN `PENDING`, `FAILED`, or terminal, THEN THE SYSTEM SHALL render no option controls.
- **F006-FR-036**: THE SYSTEM SHALL store `experimentalWeaponsAdded` as an array of at most four weapons from the static catalog, using `[]` when none are selected.
- **F006-FR-037**: THE SYSTEM SHALL store `delayCountersOnMainScheme` as a non-negative integer, forcing negative values to 0 and rounding decimals to the nearest integer.
- **F006-FR-038**: THE SYSTEM SHALL store `rescuedAlliesCount` as a non-negative integer.
- **F006-FR-039**: THE SYSTEM SHALL store `hydraPrisonDefeated` as a boolean with a default of `false`.
- **F006-FR-040**: THE SYSTEM SHALL store `playersEndedInHeroMode` and `playersEngagedWithEnemy` as arrays of active player numbers only, ignoring values outside 1..`playerCount`.
- **F006-FR-041**: THE SYSTEM SHALL label the Scenario 4 dynamic checkbox groups with the active players' hero names.
- **F006-FR-042**: IN `EXPERT`, THE SYSTEM SHALL show an informational notice at Scenario 5 setup for each player recorded in `playersEngagedWithEnemy`.
- **F006-FR-043**: Removed by feature 029 (D-148): terminal runs are fully read-only and `SUCCESSFUL` Scenario 4 fields are not editable; the former terminal-run edit exception no longer applies.
- **F006-FR-044**: WHILE `scenario4` is `CURRENT` and `hydraPrisonDefeated` is `false`, THE SYSTEM SHALL offer up to four unique removed-ally options inside the Scenario 4 success modal equal to every non-empty entry of each run player's hero catalog `heroeSpecificAlly` list formatted `heroName - allyName`, stored as plain strings; heroes with an empty list or blank entry contribute no option, and legacy stored strings are preserved and removable (amended by feature 029, D-145/D-149).
- **F006-FR-045**: WHEN `hydraPrisonDefeated` is `true`, THE SYSTEM SHALL disable and clear `alliesRemovedFromCampaign` to `[]` and warn if a stored value was encountered; legacy strings are displayed unchanged in read-only summaries.
- **F006-FR-046**: WHEN a withdrawn entry's ally name (or legacy rescued-ally key mapped to its name) matches an ally present in any player's `rescuedAlly`, THE SYSTEM SHALL warn that the ally is removed for the rest of the campaign.

### Reversion

- **F006-FR-047**: WHEN a `SUCCESSFUL` scenario changes to `CURRENT`, THE SYSTEM SHALL preserve its data and assigned upgrades and re-enable editing.
- **F006-FR-048**: WHEN `scenario1` reverts to `PENDING`, THE SYSTEM SHALL reset `experimentalWeaponsAdded` to `[]`, each `techUpgrade` to undefined, and the tech draft to its initial unresolved state.
- **F006-FR-049**: WHEN `scenario2` reverts to `PENDING`, THE SYSTEM SHALL reset `delayCountersOnMainScheme` to 0, each `basicUpgrade` to undefined, and the basic draft to its initial unresolved state.
- **F006-FR-050**: WHEN `scenario3` reverts to `PENDING`, THE SYSTEM SHALL reset each `rescuedAlly` to `[]` and `rescuedAlliesCount` to 0.
- **F006-FR-051**: WHEN `scenario4` reverts, THE SYSTEM SHALL reset its scenario fields to defaults and re-evaluate each `basicUpgrade.tier` without clearing `basicUpgrade`.
- **F006-FR-052**: WHEN an earlier scenario reverts to `PENDING`, THE SYSTEM SHALL force each later `SUCCESSFUL` scenario to `PENDING` and revert its associated fields.
- **F006-FR-053**: THE SYSTEM SHALL preserve every player's `obligations` during any scenario reversion.
- **F006-FR-054**: AFTER any reversion, THE SYSTEM SHALL keep the invariant that scenarios before `CURRENT` are `SUCCESSFUL` and scenarios after it are `PENDING`.
- **F006-FR-055**: WHEN a terminal run is reverted to `IN_PROGRESS`, THE SYSTEM SHALL reuse Spec 005 and Spec 004 behaviour, preserve all campaign-001 per-player data, and re-evaluate `basicUpgrade.tier` only on later Scenario 4 changes.

### Presentation and validation

- **F006-FR-056**: WHILE the run status is terminal, THE SYSTEM SHALL render no editable scenario-option controls, draft, ally, obligation or scenario-data editors; the obligation `Curar` button remains visible but disabled and terminal runs are read-only (amended by features 029 and 033, D-148, D-163).
- **F006-FR-057**: THE SYSTEM SHALL present every new label, option and message in European Spanish, quoted verbatim from the campaign 001 artifacts where one exists.
- **F006-FR-058**: THE SYSTEM SHALL persist each accepted change immediately through the Spec 004 repository and retry path, and SHALL NOT report a failed change as saved.
- **F006-FR-059**: THE SYSTEM SHALL keep the detail layout responsive at 360, 640 and 1024 pixels and SHALL reuse the Spec 003 visual tokens.
- **F006-FR-060**: THE SYSTEM SHALL NOT introduce a router, URL deep link, runtime dependency, or campaign generalization.

## 5. Key entities

- **Upgrade Draft State**: Persisted per `techUpgrade` and `basicUpgrade`; stores turn order and per-player `unresolved`, `selected` or `skipped` resolutions. Distinct from the assigned field, which is written only on finalization.
- **Campaign 001 Player Fields**: Optional `obligations`, `techUpgrade`, `basicUpgrade` and `rescuedAlly` attached to the existing `PlayerData` record.
- **Campaign 001 Scenario Fields**: Optional `experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy` and `alliesRemovedFromCampaign` attached to the existing `ScenarioEntry` records.
- **Static Catalog Entry**: Typed transcription of a campaign 001 JSON source with a stable key, a Spanish display label and a `setNumber` order.
- **Reversion Cascade**: Pure operation that restores fields of a reverted scenario and every later completed scenario while preserving obligations and common run data.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every functional requirement has a test derived from an acceptance scenario, written before the corresponding production logic.
- **SC-002**: Upgrade drafts are verified for 1, 2, 3 and 4 players, including full skip and mid-draft reload cases.
- **SC-003**: Tier transitions, terminal freeze and post-reversion re-evaluation are verified by tests.
- **SC-004**: Obligation restoration is verified to happen before ending-HP capture in the same scenario.
- **SC-005**: The full C001-FR-34 cascade is verified for each of Scenarios 1–4 and for a terminal reversion.
- **SC-006**: New fields round-trip through persistence, duplication, export and import; invalid backup values are rejected before import.
- **SC-007**: A legacy run opens with placeholders and no write on load.
- **SC-008**: `npm run build`, `npm run lint`, `npm run test:ci`, and `npm run lint:lang` all pass, and no runtime dependency is added.

## 7. Assumptions

- Campaign 001 remains the only campaign in scope; its rules are authoritative in `specs/campaigns/001-the-rise-of-red-skull/`.
- The existing Spec 004 repository, retry policy, lifecycle operations and tab sync are sufficient; this feature only calls them.
- The development preview is extended with campaign-001 decision scenarios and stays outside the production build.
- Source JSON files in `.sources/data/campaigns/001-the-rise-of-red-skull/` are read-only inputs; labels are transcribed, not invented.

## 8. Dependencies

- Specs 001–005 for campaign identity, selection, theme, lifecycle and the common run detail view.
- `specs/campaigns/README.md` for the canonical campaign folder and source-data mapping.
- `specs/campaigns/data_spec.md` for common progression, HP, aspect, editability and read-mode rules.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` for C001-FR-06–C001-FR-48.
- `specs/campaigns/001-the-rise-of-red-skull/data_spec.md` for the field schema, UI mapping and business rules.
- `specs/campaigns/001-the-rise-of-red-skull/visual_spec.md` for the player-card controls.
- `.sources/data/campaigns/001-the-rise-of-red-skull/` for the typed catalog transcriptions.

## 9. Out of scope

- Campaigns other than `001-the-rise-of-red-skull`.
- Run creation UI, routing, URL deep links, and a themed replacement for the native delete confirmation.
- PWA assets, cover images and identity fonts not already present.
- Changing common Spec 004/005 contracts, campaign rules in `.sources`, or the existing schema version.
- Automatic victory/defeat calculation; scenario results remain manually recorded.

## 10. Developer decisions applied

- **D-24**: Cover all deferred campaign-001 mechanics in this feature, implemented in test-first slices.
- **D-25**: Persist explicit upgrade draft state instead of deriving it from assigned fields, so a skip is distinguishable from a pending choice.
- **D-26**: Apply Expert obligation HP restoration before ending-HP capture for the active scenario.
- **D-27**: Implement the full C001-FR-34 reversion cascade, including forced reversion of later completed scenarios.
- **D-28**: Render legacy runs with placeholders and display defaults, without backfilling stored data.

### Feature 039 amendment (2026-12-21)

Feature 039 (`specs/039-scenario-rewards/spec.md`) moves the campaign 001 Scenario 1 TECHNOLOGY and Scenario 2 basic ALTERATION upgrade choices into the success modal reward step (F039-FR-025–027, D-191): no new player-panel draft opens on success, recorded upgrades render read-only in the panel, and legacy open drafts stay resolvable.
