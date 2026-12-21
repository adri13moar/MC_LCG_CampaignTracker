# Spec 030 — Expert Ending HP in the Scenario Success Modal

**Feature Branch**: `030-expert-ending-hp-modal`

**Created**: 2026-12-17

**Status**: Draft

**Input**: User description: "I want to change a thing about expert campaigns. At hero status HP,
I want it just as a non editable. I want that the modal after beating a scenario asks about HP.
Also, the scenario card must show the HP that each player ended (only expert)."

This feature's requirements use the `F030-FR-xxx` namespace. It applies to Expert campaign runs of
the scenarios that use the shared scenario success modal (active campaigns 001–008) and explicitly
keeps campaign 010 unchanged. It amends the shared campaign contract
(`specs/campaigns/data_spec.md`) and the run-detail specifications that describe Expert HP
(`specs/005-campaign-run-detail/spec.md`, `specs/010-campaign-004-run-detail/spec.md`,
`specs/018-campaign-010-run-detail/spec.md`).

## 1. Context and objective

Today the player panel of an Expert run renders an editable `HP actual` number input bound to
immediate persistence (`setPlayerHp`). Beating a scenario copies that stored `currentHp` into
`scenarios[key].endingHp` and initializes the next scenario's `currentHp`. The scenario row already
shows `HP al final: J1 10, J2 9` for successful Expert scenarios, but the ending HP is edited
earlier in the hero panel instead of when the scenario is recorded.

The objective is to make the Expert HP recording match the scenario success flow:

- The hero panel's Expert HP becomes a read-only carried value; it is no longer an editable input.
- The scenario success modal (Expert only) asks for every player's ending HP in a shared
  `HP al final` fieldset. Each field is prefilled from the scenario's preserved `endingHp` when a
  `SUCCESSFUL` scenario was reverted to `CURRENT`, otherwise from the carried HP (the previous
  scenario's ending HP, or printed HP when none exists). Confirming records the ending HP and the
  scenario result in one persistence operation and carries the ending HP into the next scenario.
- The scenario card shows each player's ending HP after success in Expert only, in ascending
  player-number order and only when stored ending HP exists. The plain compact
  `HP al final: J1 10, J2 9` text originally specified here is superseded by feature 037
  (`specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183), which renders one aspect-coloured
  chip per player showing `{heroeName}: {hp}` inside `[data-role="ending-hp"]`, coloured from the
  per-scenario `endingAspects` snapshot while the existing `HP al final` accessible name stays on
  the container. The Expert-only scope, ascending player-number order and absence semantics of
  this feature are preserved.
- Campaign 010 keeps its own scenario grid and its existing inline Expert HP behavior; its
  inherited `endingHp` field remains unused.

## 2. Needs

### Users / actors

- Campaign Tracker player recording a successful Expert scenario and its ending HP in campaigns
  001–008.
- Campaign Tracker player reading a hero panel during an Expert run and seeing the carried HP
  without an accidental inline edit.
- Campaign Tracker player reviewing a successful scenario card and seeing the ending HP of each
  player.
- Campaign 010 player whose non-linear scenario grid and Expert HP controls stay unchanged.

### User stories

- US1 (P1): As a player in an Expert run of campaigns 001–008, I want the hero panel `HP actual`
  to be read-only, so that HP cannot change outside the scenario success flow.
- US2 (P1): As a player marking an Expert scenario as `Superado`, I want the success modal to ask
  for each player's ending HP, so that I record HP and the scenario result in one step.
- US3 (P1): As a player reviewing a successful Expert scenario card, I want to see the ending HP
  each player recorded, so that the run reflects the ending HP entered in the modal.
- US4 (P2): As a campaign 010 player or a Normal-difficulty player, I want the current behavior to
  stay unchanged, so that the new HP flow only affects Expert campaigns 001–008.

## 3. User scenarios and testing

### User Story 1 — Read-only hero-panel HP in Expert (Priority: P1)

**Why this priority**: Removes the inline HP editor that conflicted with recording HP at scenario
success.

**Independent Test**: Render an Expert campaign 001–008 run in the player panel and verify
`[data-role="current-hp"]` is non-editable text showing the carried HP while `HP impreso` stays
read-only; render a Normal run and verify the HP value is hidden.

**Acceptance scenarios**:

1. **Given** an Expert run of campaigns 001–008, **When** the player panel renders, **Then**
   `[data-role="current-hp"]` is a non-input element showing the player's carried HP as read-only
   Spanish text, no HP number input exists in the player entry, and `HP impreso` still shows the
   catalog printed HP.
2. **Given** a Normal run of campaigns 001–008, **When** the player panel renders, **Then** no
   `[data-role="current-hp"]` element is rendered and `currentHp` remains `null`.
3. **Given** an Expert run whose current scenario has a `CURRENT` success modal open, **When** the
   player edits the modal HP fields and cancels with `Cancelar` or Escape, **Then** the stored run
   and the read-only hero-panel HP remain unchanged.
4. **Given** an Expert run, **When** a scenario becomes `SUCCESSFUL` and the next scenario becomes
   `CURRENT`, **Then** the read-only hero-panel HP displays the ending HP captured in the modal for
   the next scenario.

### User Story 2 — Ending HP fields in the Expert success modal (Priority: P1)

**Why this priority**: The scenario success modal becomes the single place where ending HP is
entered.

**Independent Test**: Open the success modal for each Expert campaign 001–008 scenario, verify the
`HP al final` fieldset has one numeric input per player prefilled with the carried/preserved HP,
edit values, confirm, and verify a single persisted write stores `endingHp` and initializes the
next scenario's `currentHp`.

**Acceptance scenarios**:

1. **Given** an Expert run of campaigns 001–008 with a `CURRENT` scenario, **When** the modal
   opens, **Then** the dialog contains a `HP al final` fieldset with one numeric input per player
   (`data-role="ending-hp-input"`, `data-player`), labelled in Spanish with the player number and
   hero name, and each input starts at the carried HP for that player (or the preserved
   `endingHp[playerNumber]` when the scenario was reverted from `SUCCESSFUL` to `CURRENT`).
2. **Given** the open modal, **When** the player changes a player's HP field and activates the
   modal's `Superado` button, **Then** the run is saved once with the scenario `SUCCESSFUL`, the
   modal values clamped to 0..the hero's printed HP stored in `scenarios[key].endingHp`, and the
   next scenario (or the player's `currentHp` when the campaign completes) carries those ending HP
   values.
3. **Given** the open modal, **When** an HP field is empty, fractional or otherwise not a valid
   integer, **Then** `Los puntos de vida no son válidos.` is shown inside the modal, the dialog
   stays open with its draft intact, the run is not saved, and the scenario status does not change.
4. **Given** a negative integer in an HP field, **When** the player confirms, **Then** the stored
   ending HP for that player is `0`; when the value exceeds printed HP, it is capped at printed
   HP.
5. **Given** a Normal-difficulty run, **When** the success modal opens, **Then** it contains no
   `HP al final` fieldset and no `[data-role="ending-hp-input"]`, and confirming never stores
   `endingHp`.
6. **Given** a modal with no campaign option controls (for example campaigns 006 or 007) in
   Expert, **When** it opens, **Then** the HP fieldset is still rendered, reachable by keyboard
   and validated on confirm, and `Cancelar`/`Superado` still work as before.
7. **Given** a successful modal confirmation whose persistence fails, **When** the save error is
   reported, **Then** no HP or result is persisted, the stored run keeps its previous `currentHp`
   and `endingHp`, the existing save-error state is shown, and the dialog is removed.
8. **Given** a campaign 001 Expert run and an obligation is added before the next scenario, **When**
   that scenario's modal opens, **Then** each affected player's HP field is prefilled with the
   restored printed HP (the existing obligation HP restoration still applies before capture).

### User Story 3 — Scenario card ending HP (Priority: P1)

**Why this priority**: The player explicitly asked for the scenario card to show each player's
ending HP in Expert.

**Independent Test**: Render Expert runs with 1–4 players and successful scenarios whose stored
`endingHp` has several players; verify the scenario row shows one ending HP chip per player in
player order (the feature 037 chips that supersede the former compact `HP al final: J1 10, J2 9`
text, see `specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183) and hides them in Normal and for
non-successful scenarios.

**Acceptance scenarios**:

1. **Given** an Expert run of campaigns 001–008 with a `SUCCESSFUL` scenario whose `endingHp`
   contains entries for players 1 and 2, **When** the scenario row renders, **Then**
   `[data-role="ending-hp"]` renders one `[data-role="ending-hp-chip"]` per player showing
   `{heroeName}: {hp}` in ascending player-number order with the `HP al final` accessible name —
   the plain `HP al final: J1 {hp1}, J2 {hp2}` text originally specified here is superseded by
   the feature 037 chips (`specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183), which keep the
   Expert-only scope, ascending player-number order and absence semantics.
2. **Given** the same Expert run, **When** a scenario is `CURRENT`, `PENDING` or `FAILED` and has
   no stored `endingHp`, **Then** no `[data-role="ending-hp"]` is rendered for it.
3. **Given** a Normal run with a `SUCCESSFUL` scenario, **When** the row renders, **Then** no
   `[data-role="ending-hp"]` is rendered even if legacy stored data contains `endingHp`.
4. **Given** an Expert run where the modal stored ending HP values, **When** the row re-renders
   after confirming, **Then** the scenario card shows exactly those stored ending HP values.

### User Story 4 — Campaign 010 and compatibility (Priority: P2)

**Why this priority**: Protects the non-linear campaign and existing stored runs.

**Independent Test**: Render campaign 010 Expert and Normal runs and verify the existing inline HP
editing and scenario grid; open legacy Expert runs with stored `endingHp` and verify no load write
and unchanged data shapes.

**Acceptance scenarios**:

1. **Given** a campaign 010 Expert run, **When** the detail renders, **Then** the player panel
   keeps its existing editable HP input, the scenario grid and `scenario-completed` checkbox remain,
   and no `scenario-success-dialog` or `ending-hp` scenario-row field is rendered.
2. **Given** a stored run created before this feature, **When** the run detail opens, **Then** no
   writes occur on load, existing `currentHp` and `endingHp` values are read unchanged, and no
   IndexedDB schema version or backup format changes.
3. **Given** a reverted `SUCCESSFUL` scenario whose stored `endingHp` is preserved, **When** the
   modal reopens for the resulting `CURRENT` scenario, **Then** the HP fields start from the
   preserved `endingHp` values; reverting to `PENDING` keeps the existing clearing rules and later
   re-creation prefill behavior.
4. **Given** an Expert run with campaign-specific post-success behavior (001 upgrade drafts, 004
   reputation transition, 007 outcome/mission assignment), **When** the player confirms the modal
   with edited HP, **Then** that campaign behavior still runs on the final draft run containing the
   new HP values.

## 4. Functional requirements

### Hero panel and modal contract

- **F030-FR-001**: THE SYSTEM SHALL expose an explicit run-detail extension capability for
  Expert HP editing so that campaigns using the shared success modal declare it and campaign 010
  keeps its existing inline behavior without shared code branching on campaign identifiers.
- **F030-FR-002**: FOR Expert runs of campaigns 001–008, THE SYSTEM SHALL render each player's
  `HP actual` as read-only Spanish text inside `[data-role="current-hp"]`, SHALL NOT render an
  editable HP input in the player entry, and SHALL keep the read-only `HP impreso` from the hero
  catalog.
- **F030-FR-003**: FOR Normal runs, THE SYSTEM SHALL keep the HP value hidden and `currentHp`
  as `null`.
- **F030-FR-004**: WHEN a `CURRENT` scenario success modal opens in an Expert run of campaigns
  001–008, THE SYSTEM SHALL render a shared `HP al final` fieldset with one numeric input per
  player (`data-role="ending-hp-input"`, `data-player="{playerNumber}"`), each labelled in
  European Spanish with the player number and hero name.
- **F030-FR-005**: THE SYSTEM SHALL prefill each modal ending HP input from the scenario's
  preserved `endingHp[playerNumber]` when present, otherwise from the player's carried
  `currentHp` (falling back to the hero's printed HP when the carried value is missing).
- **F030-FR-006**: WHEN the player confirms an Expert modal, THE SYSTEM SHALL validate every HP
  input: empty or non-integer values SHALL show `Los puntos de vida no son válidos.` inside the
  modal without closing, saving or changing scenario status; valid integers SHALL be clamped to
  0..the hero's printed HP from the hero catalog; an unknown hero SHALL reject confirmation with
  `No se encontró el héroe en el catálogo.` inside the modal.
- **F030-FR-007**: WHEN an Expert modal confirms with valid HP, THE SYSTEM SHALL apply the clipped
  ending HP to the draft players and record the scenario result through the campaign's existing
  submit path so one persisted write stores `scenarios[key].endingHp[playerNumber]`, transitions
  the scenario to `SUCCESSFUL`, initializes the next `CURRENT` scenario's `currentHp` from the
  captured ending HP, and runs campaign-specific post-success behavior.
- **F030-FR-008**: THE SYSTEM SHALL discard modal HP edits on `Cancelar`, Escape or dialog close
  without persistence, notification or detail re-render, and SHALL preserve the modal's existing
  focus, Escape and save-error semantics.
- **F030-FR-009**: WHEN the success modal opens in a Normal run, THE SYSTEM SHALL NOT render the
  `HP al final` fieldset or any `ending-hp-input`, and confirming SHALL NOT store `endingHp`.
- **F030-FR-010**: FOR campaign 001 Expert runs, adding an obligation SHALL continue to restore the
  affected player's carried `currentHp` to printed HP before the next scenario's modal opens, so the
  modal prefill reflects that restored value.

### Scenario card and compatibility

- **F030-FR-011**: FOR an Expert `SUCCESSFUL` scenario of campaigns 001–008 with stored
  `endingHp`, THE SYSTEM SHALL render `[data-role="ending-hp"]` inside the scenario row with one
  element per player's ending HP in ascending player-number order, and it SHALL NOT render for
  Normal runs or scenarios without stored ending HP. The plain compact
  `HP al final: J1 {hp1}, J2 {hp2}` text originally specified here is superseded by feature 037
  (`specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183): each element is now an
  `[data-role="ending-hp-chip"]` showing `{heroeName}: {hp}` with aspect colour from the
  `endingAspects` snapshot, while the container keeps the `HP al final` accessible name and the
  Expert-only, ascending player-number order and absence semantics of this requirement.
- **F030-FR-012**: THE SYSTEM SHALL keep campaign 010 unchanged: Expert player-panel HP editing,
  its own scenario grid, `scenario-completed` checkbox, no success modal, and no `endingHp` capture.
- **F030-FR-013**: THE SYSTEM SHALL preserve persisted data compatibility: no IndexedDB schema
  bump, no backup format change, no defaults written on load, and existing `currentHp`/`endingHp`
  data remain readable and valid for existing runs.
- **F030-FR-014**: WHEN a `SUCCESSFUL` scenario is reverted to `CURRENT`, THE SYSTEM SHALL preserve
  its stored `endingHp` and prefill the modal HP fields from it; WHEN reverted to `PENDING`, THE
  SYSTEM SHALL keep the existing clearing rules; retry/reopen flows SHALL prefill from carried or
  preserved HP as applicable without changing existing scenario result semantics.
- **F030-FR-015**: THE SYSTEM SHALL present all new labels and messages in European Spanish
  (reusing `Los puntos de vida no son válidos.` and `No se encontró el héroe en el catálogo.`),
  keep technical documents, identifiers and tests in English, and SHALL preserve existing shared
  behavior and accessibility: campaign-level tracks, option summaries, multi-tab sync, save retry,
  native dialog semantics, design tokens only, responsive layout and no new runtime dependency.

## 5. Key entities

- **Carried HP**: Existing `players[].currentHp` value shown read-only in the Expert hero panel;
  initialized from the previous scenario's `endingHp` or printed HP and updated to the new ending
  HP when a scenario is confirmed.
- **Ending HP Fieldset**: Shared `HP al final` fieldset inside the scenario success modal in Expert
  runs of campaigns 001–008; owns one numeric input per player and validates/clamps them on confirm.
- **Ending HP Record**: Existing `scenarios[key].endingHp` map of player number to clipped HP,
  persisted with the `SUCCESSFUL` result and displayed in the scenario card.
- **Expert HP Editing Capability**: Run-detail extension flag declaring whether an Expert campaign
  captures ending HP through the success modal or keeps the inline hero-panel input (campaign 010).

## 6. Success criteria

- **SC-001**: Automated tests derived before production changes cover Expert hero-panel read-only
  HP, modal HP prefill/validation/clamping/cancel/save-error behavior, scenario-card ending HP
  rendering, reversion prefill, campaign 001 obligation prefill, Normal omission and the campaign
  010 exception.
- **SC-002**: No editable Expert HP input exists in the hero panel for campaigns 001–008, while the
  modal contains exactly one ending HP input per player in Expert and none in Normal.
- **SC-003**: Confirming the modal persists exactly one run containing both the scenario result and
  the clipped ending HP, and the next scenario's carried HP equals those values.
- **SC-004**: Campaign 010's existing Expert HP input, scenario grid, checkbox and tests remain
  unchanged; stored legacy runs open without writes or schema changes.
- **SC-005**: All validation commands (`npm run verify:docs`, `npm run build`, `npm run lint`,
  `npm run test:ci`) pass.

## 7. Assumptions

- The shared success modal is the scenario recording surface for campaigns 001–008; campaign 010
  has no scenario list and is out of scope.
- "Hero status HP" refers to the player-panel `HP actual` field; the read-only base `HP impreso`
  display stays.
- The campaign-level difficulty `campaignDifficulty === 'EXPERT'` governs HP, matching existing
  rules; `scenarioDifficulty` does not affect HP capture.
- Values are clamped to 0..printed HP as existing HP rules do, rather than rejected for being out
  of range; only empty/non-integer/unknown-hero input shows an in-modal error.
- Existing domain behavior that captures `endingHp` from `currentHp` when called directly remains
  available for campaign rule tests and campaign-specific domain paths.

## 8. Dependencies

- Existing shared dialog and run-detail screen in `src/features/campaign-run-detail/ui/`.
- Existing Expert HP domain in `src/features/campaign-run-detail/domain/scenario-progress.ts`,
  hero catalog in `src/features/campaign-run-detail/data/hero-catalog.ts`, and campaign detail
  extension registry in `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`.
- Existing per-campaign extensions for campaigns 001–008 and their run-detail suites.
- Existing campaign 001 obligation HP restoration and campaign 004/007 post-success flows.
- Existing documentation validation (`npm run verify:docs`).

## 9. Out of scope

- Adding ending HP capture or a success modal to campaign 010.
- Changing campaign rules for HP thresholds, elimination, defeat, retries, scenario order,
  campaign completion or reversion cascades.
- Changing stored data shapes, IndexedDB schema versions or backup format.
- Moving campaign-level sections into the modal or changing option summaries.
- Translating source JSON values or modifying campaign rule sources.

## 10. Developer decisions applied

- **D-150**: Expert hero-panel `HP actual` becomes read-only text showing the carried HP; no
  editable HP input remains in the player panel (2026-12-17).
- **D-151**: The scenario success modal asks ending HP per player in Expert runs of campaigns
  001–008, prefilled from preserved `endingHp` or carried HP, clamped 0..printed HP, confirmed in
  the same single write as the scenario result (2026-12-17).
- **D-152**: Scenario cards keep the compact `HP al final: J1 10, J2 9` text in ascending player
  number order, Expert only, fed by the stored modal values (2026-12-17). **Superseded by feature
  037** (`specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183, 2026-12-21): the plain text is
  replaced by one aspect-coloured `[data-role="ending-hp-chip"]` per player showing
  `{heroeName}: {hp}` inside `[data-role="ending-hp"]`, coloured from the per-scenario
  `endingAspects` snapshot; the Expert-only scope, ascending player-number order, stored-modal
  values and absence semantics remain as decided here, and the container keeps the `HP al final`
  accessible name.
- **D-153**: Campaign 010 keeps its existing inline Expert HP behavior, scenario grid and no
  success modal; an explicit extension capability avoids campaign-id branching in shared code
  (2026-12-17).
- **D-154**: No persisted data or schema changes; existing reversion, retry, 001 obligation
  restoration and campaign post-success behavior are preserved (2026-12-17).

Full rationale is recorded in `specs/decisions-2026-12-17-expert-ending-hp-modal.md`.
