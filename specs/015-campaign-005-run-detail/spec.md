# Spec 015 — Campaign 005 Run Detail, Roles and Playable Creation

**Feature Branch**: `015-campaign-005-run-detail`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Implement campaign 005 Mutant Genesis: run detail, roles, future/past cards, Jubilee and captured allies, and playable creation."

Campaign 005 rules are cited as `005 FR-x` (see `specs/campaigns/005-mutant-genesis/spec.md`); this feature's own requirements use `F015-FR-xxx`.

## 1. Context and objective

Campaign `005-mutant-genesis` has a complete contract, data model, role catalog, visual identity and
theme tokens, but no implementation. Features 005/010/013/014 built the shared detail around four
campaigns, and feature 012 gates creation to campaigns with a detail (D-49). This feature delivers
the 005 slice: role selection and aspects, per-scenario role upgrade cards, five scenario-defeat
trackers, five Future Past assignments and victory flags, the Jubilee removal cascade, captured
allies, the Expert Magneto defeat, preview demos and playable creation. Creation reuses the feature
012 form unchanged.

## 2. Needs

### Users / actors

- Player group continuing a 005 run with 1–4 players.
- Player selecting a unique role and tracking its aspect/upgrades.
- Player assigning the five Future Past cards and the victory display.
- Player tracking Jubilee, captured allies and scenario defeats.
- Player starting a new 005 run from `Nueva partida`.

### User stories

- **US1 (P1)**: Enter and review a stored 005 run with its five scenarios.
- **US2 (P1)**: Record results, complete the campaign, lose the Expert final scenario and reopen.
- **US3 (P1)**: Select a unique role, see its aspects and record per-scenario upgrades.
- **US4 (P2)**: Assign the five Future Past cards, mark victory display and record captured allies.
- **US5 (P2)**: Track scenario defeats and the Jubilee cascade.
- **US6 (P1)**: Create a 005 run and review the preview.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Enter and review a run (Priority: P1)

**Independent Test**: Seed a 005 run, enter it, verify the five source labels and the sections, and compare the stored run before and after.

1. Given a stored 005 run, when `Entrar` is activated, then the detail opens without changing the run.
2. The labels `Dientes de Sable`, `Proyecto Despertar`, `Molde Maestro`, `Ataque a la Mansión` and `Magneto` appear in order.
3. A campaign without definitions shows the unsupported state.

### User Story 2 — Results, defeat and lifecycle (Priority: P1)

**Independent Test**: Advance all scenarios, complete the campaign, lose the Expert final scenario, and verify the terminal states.

1. A `CURRENT` scenario 1–4 marked successful advances the next one.
2. The fifth success sets `COMPLETED` and `endDate`.
3. An Expert final defeat sets `FAILED`, `LOST` and `endDate`; a Normal final defeat is not offered.
4. A terminal run is read-only except notes.

### User Story 3 — Roles and upgrades (Priority: P1)

**Independent Test**: Select roles for two players, verify aspects and uniqueness, record a defeat, use upgrades in the next scenario, change a role, and verify the reset.

1. `role` is editable only while scenario 1 is `CURRENT`.
2. Selecting a role copies its aspects and removes the role from the other players' options.
3. Scenario 1 cannot be marked successful until every player has a unique role (D-66).
4. Changing a role while editable re-copies aspects and clears that player's upgrades.
5. Upgrades for scenario N unlock when scenario N−1's defeat checkbox is set; scenario 1 is unconditional.
6. Upgrade checkboxes are editable while their scenario is `CURRENT` or `SUCCESSFUL`, disabled in `PENDING`/`FAILED`, and per-scenario only.
7. The random selection button picks an unused upgrade and disables when all five are used or the scenario is gated.

### User Story 4 — Future Past and captured allies (Priority: P2)

**Independent Test**: Assign the five cards across scenarios, attempt duplicates, mark victory flags, record allies, and export/import.

1. Each scenario has one Future Past dropdown, editable while the scenario is `CURRENT` or `SUCCESSFUL`.
2. A card already assigned elsewhere is unavailable; assigning persists immediately and duplicates are rejected (D-67).
3. The victory display has five independent checkboxes.
4. Scenario 2 has the four captured-ally checkboxes; scenario 3 has the trimmed free-text note.
5. Incomplete assignments show a warning but do not block saving or progression (D-67).

### User Story 5 — Scenario defeats and Jubilee (Priority: P2)

**Independent Test**: Toggle each defeat, verify the Magneto gate, remove Jubilee in scenario 3, verify the cascade, revert it, and verify the restored values.

1. Each scenario has its defeat checkbox: scenarios 1–4 editable while `CURRENT` or `SUCCESSFUL`; scenario 5 only while `CURRENT`.
2. Jubilee `scenario2InPlay` is independent.
3. Removing Jubilee in scenario 3 forces scenario 4 removed and makes scenarios 3–4 in-play effective `false`; stored in-play values are preserved.
4. Removing Jubilee in scenario 4 affects only scenario 4.
5. Reverting a removal restores the stored in-play values and unlocks later removals (D-68).

### User Story 6 — Creation and preview (Priority: P1)

1. Campaign 005 shows `Nueva partida` enabled.
2. A created run gets `005-{heroeId}-{aspect}-{NNN}`, five scenarios, empty roles/upgrades/flags, and opens its detail.
3. Duplication and export/import preserve roles, upgrades, Future Past, Jubilee and allies.
4. The preview offers early, mid-campaign and terminal 005 demos.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 005 (`specs/campaigns/005-mutant-genesis/spec.md`), its `data_spec.md`, the common
contracts and the source data (`campaignRoles.json`, `campaignData.json`) own the rules. This feature
owns the 005 implementation of the shared detail.

### Entry, definitions and lifecycle

- **F015-FR-001**: Entering a stored 005 run SHALL open its detail without changing stored data.
- **F015-FR-002**: The SYSTEM SHALL offer `Volver` to the 005 run list.
- **F015-FR-003**: Navigation SHALL stay in ephemeral state; no router or URL state.
- **F015-FR-004**: Loading SHALL show skeleton, error with `Reintentar`, or not-found with `Volver`.
- **F015-FR-005**: The header and summary SHALL show campaign name, cover/placeholder, start date, player count, difficulties and status.
- **F015-FR-006**: Status labels SHALL be `En curso`, `Completada`, `Abandonada`, `Derrotada`.
- **F015-FR-007**: The five scenarios SHALL render in order as `Dientes de Sable`, `Proyecto Despertar`, `Molde Maestro`, `Ataque a la Mansión`, `Magneto`.
- **F015-FR-008**: Scenario status labels SHALL be `Superado`, `Actual`, `Pendiente`, `Fallido`.
- **F015-FR-009**: A campaign without definitions SHALL show the unsupported state.
- **F015-FR-010**: A missing, duplicated or unknown 005 scenario key SHALL show the inconsistent state without rewriting data.
- **F015-FR-011**: Success SHALL be offered only for `CURRENT` scenarios; a `FAILED` scenario must be retried.
- **F015-FR-012**: Advancing a `CURRENT` scenario 1–4 SHALL set it `SUCCESSFUL` and the next `CURRENT`.
- **F015-FR-013**: The fifth success SHALL set the run `COMPLETED` and `endDate` to today.
- **F015-FR-014**: A defeat action SHALL exist only for `scenario5` in `EXPERT`; the Normal final defeat SHALL NOT be offered.
- **F015-FR-015**: An Expert `scenario5` defeat SHALL set it `FAILED`, the run `LOST` and `endDate` to today; no retry action is offered.
- **F015-FR-016**: `Abandonar` SHALL be offered only for `IN_PROGRESS` runs and `Reabrir` only for terminal runs, reusing feature 004.
- **F015-FR-017**: Terminal runs SHALL disable gameplay controls, notes and `Volver` except for the allowed lifecycle action, following the shared read mode.
- **F015-FR-018**: Tab changes SHALL reload the detail and recompute read-only state.
- **F015-FR-019**: Failed writes SHALL keep the previous state, surface the error and allow retry.

### Roles and aspects

- **F015-FR-020**: Each player SHALL have a `role` selectable only while `scenario1` is `CURRENT`.
- **F015-FR-021**: The role options SHALL be `Luchador`, `Comandante`, `Defensor` and `Pacificador`, with the aspects from `campaignRoles.json`.
- **F015-FR-022**: Selecting a role SHALL copy its English aspect keys into `roleAspects` and show the Spanish aspect labels.
- **F015-FR-023**: Roles SHALL be unique across players; a role taken by another player SHALL be unavailable and duplicates SHALL be rejected.
- **F015-FR-024**: `scenario1` SHALL NOT be markable `SUCCESSFUL` until every player has a unique role (D-66).
- **F015-FR-025**: Changing a role while editable SHALL re-copy aspects and clear that player's `roleUpgradesUsed`.
- **F015-FR-026**: Once `scenario1` is no longer `CURRENT`, role controls SHALL be disabled.

### Role upgrades

- **F015-FR-027**: Each player's upgrades SHALL derive from the selected role's five cards, keyed by card number.
- **F015-FR-028**: Upgrades for scenario N SHALL be available only when scenario N−1's defeat flag is true; scenario 1 SHALL always be available.
- **F015-FR-029**: Upgrade checkboxes SHALL be editable while their scenario is `CURRENT` or `SUCCESSFUL`, disabled in `PENDING`/`FAILED`, and SHALL persist only for that scenario.
- **F015-FR-030**: A random selection action SHALL pick one unused card from the available role cards and persist it; it SHALL be disabled when all five are used or the scenario is gated.
- **F015-FR-031**: Upgrade arrays SHALL hold unique card numbers belonging to the player's role.

### Scenario defeats, Future Past and allies

- **F015-FR-032**: Each scenario SHALL have its defeat checkbox with the exact labels from the data contract; scenarios 1–4 SHALL be editable while `CURRENT` or `SUCCESSFUL`, scenario 5 only while `CURRENT`.
- **F015-FR-033**: Each scenario SHALL have a Future Past dropdown with the five Spanish card names; options assigned elsewhere SHALL be unavailable.
- **F015-FR-034**: Future Past dropdowns SHALL be editable while their scenario is `CURRENT` or `SUCCESSFUL`, disabled in `PENDING`/`FAILED`, and SHALL reject duplicate assignments.
- **F015-FR-035**: The victory display SHALL show five independent checkboxes with the exact labels and persist each flag.
- **F015-FR-036**: Scenario 2 SHALL show the four captured-ally checkboxes; scenario 3 SHALL show the trimmed free-text note, both gated by their scenario.
- **F015-FR-037**: A Future Past completeness summary SHALL show how many of the five cards are assigned and warn when incomplete, without blocking saves (D-67).
- **F015-FR-038**: Scenario defeat, victory display and captured-ally flags SHALL persist independently and SHALL NOT be reset by scenario reversion (BR-7; D-71).

### Jubilee

- **F015-FR-039**: `scenario2InPlay` SHALL be independent and unaffected by the cascade.
- **F015-FR-040**: Scenarios 3 and 4 SHALL expose `InPlay` and `Removed` controls, gated by their scenario status.
- **F015-FR-041**: A removal in scenario 3 SHALL make scenario 4 removed effectively true and scenarios 3–4 in-play effectively false, locking the affected controls.
- **F015-FR-042**: A removal in scenario 4 SHALL make scenario 4 in-play effectively false and lock it.
- **F015-FR-043**: The cascade SHALL NOT overwrite stored in-play values; reverting a removal SHALL restore them and unlock later controls (D-68).

### Creation, import and presentation

- **F015-FR-044**: Campaign 005 SHALL be added to the playable set and reuse the creation form unchanged.
- **F015-FR-045**: A created 005 run SHALL use `005-{heroeId}-{aspect}-{NNN}`, five scenario keys, no roles/upgrades/flags, and open its detail.
- **F015-FR-046**: Duplication and export/import SHALL preserve 005 fields; the wire format and schema version SHALL stay unchanged.
- **F015-FR-047**: Import validation SHALL reject unknown roles, duplicate roles, invalid upgrade card numbers or duplicates, incomplete Future Past values, duplicate cards, invalid Jubilee shapes and out-of-range values.
- **F015-FR-048**: Missing 005 fields on imported or older runs SHALL read as defaults without migration.
- **F015-FR-049**: The screen SHALL use the campaign 005 theme tokens and European Spanish labels.
- **F015-FR-050**: The feature SHALL add 005 preview demos and SHALL NOT introduce a router, runtime dependency, generic campaign engine, schema change or PWA change.

## 5. Key entities

- **Role Catalog**: Four roles with Spanish names, aspect keys and five upgrade cards each.
- **Campaign 005 Player Fields**: `role`, `roleAspects`, `roleUpgradesUsed` (optional).
- **Campaign 005 Run Fields**: `scenarioDefeats`, `futurePastEncounterDeck`, `futurePastVictoryDisplay`, `jubileeState`, `capturedAllies` (optional).
- **Scenario Definition**: Five keys and Spanish labels.
- **Playable Campaign Set**: Expanded to include `005`.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every FR has a test written before its production logic.
- **SC-002**: Entering and leaving a run leaves it unchanged.
- **SC-003**: Role uniqueness, mandatory selection, locking, aspects and upgrade reset are verified.
- **SC-004**: Upgrade gating, per-scenario persistence, uniqueness and random selection are verified.
- **SC-005**: Future Past uniqueness, immediate persistence and victory flags are verified.
- **SC-006**: Jubilee cascade and restoration are verified for scenarios 3 and 4.
- **SC-007**: Expert final defeat sets `LOST`; Normal final defeat is not offered; no retry.
- **SC-008**: A created 005 run has a canonical id, five scenarios and empty defaults, and opens its detail.
- **SC-009**: Campaigns 001–004 tests remain green; build, lint, test and docs gates pass.

## 7. Assumptions

- Roles are mandatory; scenario 1 success is blocked until every player has a unique role (D-66).
- Future Past assignments persist immediately; completeness is a warning, not a save blocker (D-67).
- Jubilee cascades are derived from stored removal flags; stored in-play values are preserved (D-68).
- 005 scenario flags are independent persistence flags and are not reset on reversion (D-71).
- The Expert Magneto defeat is the only campaign defeat; there is no Normal final defeat or retry.

## 8. Dependencies

- Campaign 005 `spec.md`, `data_spec.md`, `visual_spec.md` and `.sources/data/campaigns/005-mutant-genesis/`.
- Common `specs/campaigns/data_spec.md` and feature 004 lifecycle/backup contracts.
- Features 005/010/013/014 detail patterns, 007 preview and 012 creation.

## 9. Out of scope

- Scenario titles/rewards beyond the defeat flags.
- Modular set selection.
- A visual redesign; the existing 005 theme is applied.
- Common run editing, creation-form changes, backup format or schema changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-04, D-20 | Ephemeral navigation. |
| D-29, D-30 | Preview demos outside production entry. |
| D-45 | Automatic completion. |
| D-48, D-52 | Canonical ids and counter. |
| D-49 | 005 becomes playable because it gains a detail. |
| D-51, D-53 | Creation form unchanged; flags absent. |
| D-66 | Roles are mandatory and unique; scenario 1 success is blocked until complete. |
| D-67 | Future Past persists immediately; completeness is a warning. |
| D-68 | Jubilee cascade is derived; stored values are preserved. |
| D-69 | Upgrades are gated by the previous scenario defeat and editable while current/successful. |
| D-70 | 005 joins the playable set; creation writes no campaign fields. |
| D-71 | 005 independent flags are preserved on reversion. |

### Feature 029 amendment (2026-12-17)

Scenario defeat, role upgrades/`Aleatorio`, Jubilee, captured allies and the removed-allies note move into the shared scenario success modal and edit on the draft while `CURRENT`; successful rows show read-only Spanish summaries. This supersedes D-69: options are no longer editable after success until reverted to `CURRENT`. Scenario 1 role prerequisites disable the modal confirm with the existing message instead of blocking the row button. Role selectors/aspects, role matrix, victory display and the Future Past matrix remain in the section unchanged. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
