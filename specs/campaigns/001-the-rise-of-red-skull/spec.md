<!-- spec-meta
{"campaignId":"001","document":"spec"}
-->

# The Rise of Red Skull — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the tech/basic upgrades, rescued allies, and obligation mechanic
> of The Rise of Red Skull campaign. The data model, UI mapping, and business
> rules go in `data_spec.md` (this directory); aesthetics go in `visual_spec.md`.

## Requirement IDs

Campaign 001 requirements use the `C001-FR-xx` namespace. Older notes and decisions cite
`FR-x`; the table below keeps both spellings traceable. Feature specs use their own
`FNNN-FR-xxx` namespace, so a bare `FR` never refers to this campaign.

| Namespace ID | Historical alias |
|---|---|
| `C001-FR-01` | `FR-1` |
| `C001-FR-02` | `FR-2` |
| `C001-FR-03` | `FR-3` |
| `C001-FR-04` | `FR-4` |
| `C001-FR-05` | `FR-5` |
| `C001-FR-06` | `FR-6` |
| `C001-FR-07` | `FR-7` |
| `C001-FR-08` | `FR-8` |
| `C001-FR-09` | `FR-9` |
| `C001-FR-10` | `FR-10` |
| `C001-FR-11` | `FR-11` |
| `C001-FR-12` | `FR-12` |
| `C001-FR-13` | `FR-13` |
| `C001-FR-14` | `FR-14` |
| `C001-FR-15` | `FR-15` |
| `C001-FR-16` | `FR-16` |
| `C001-FR-17` | `FR-17` |
| `C001-FR-18` | `FR-18` |
| `C001-FR-19` | `FR-19` |
| `C001-FR-20` | `FR-20` |
| `C001-FR-21` | `FR-21` |
| `C001-FR-22` | `FR-22` |
| `C001-FR-23` | `FR-23` |
| `C001-FR-24` | `FR-24` |
| `C001-FR-25` | `FR-25` |
| `C001-FR-26` | `FR-26` |
| `C001-FR-27` | `FR-27` |
| `C001-FR-28` | `FR-28` |
| `C001-FR-29` | `FR-29` |
| `C001-FR-30` | `FR-30` |
| `C001-FR-31` | `FR-31` |
| `C001-FR-32` | `FR-32` |
| `C001-FR-33` | `FR-33` |
| `C001-FR-34` | `FR-34` |
| `C001-FR-35` | `FR-35` |
| `C001-FR-36` | `FR-36` |
| `C001-FR-37` | `FR-37` |
| `C001-FR-38` | `FR-38` |
| `C001-FR-39` | `FR-39` |
| `C001-FR-40` | `FR-40` |
| `C001-FR-41` | `FR-41` |
| `C001-FR-42` | `FR-42` |
| `C001-FR-43` | `FR-43` |
| `C001-FR-44` | `FR-44` |
| `C001-FR-45` | `FR-45` |
| `C001-FR-46` | `FR-46` |
| `C001-FR-47` | `FR-47` |
| `C001-FR-48` | `FR-48` |

## 1. Context

This document defines the **functional requirements** of "The Rise of Red Skull" campaign tracking experience: how the system manages tech upgrades assigned after Scenario 1, basic/improved upgrades assigned after Scenario 2, rescued allies from Scenario 3, and the obligation mechanic in Expert difficulty. The campaign has 5 scenarios played in order: Crossbones, Absorbing Man, Taskmaster, Arnim Zola, and Red Skull. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to receive tech and basic upgrades after completing scenarios so that my deck improves.
- H3: As a player I want to rescue allies in Scenario 3 so that they join my campaign pool.
- H4: As a player I want to manage obligation cards in Expert difficulty so that I can track deck modifications.
- H5: As a player I want to select experimental weapons before Scenario 1 so that the encounter deck is configured.
- H6: As a player I want to record delay counters during Scenario 2 so that the campaign state is accurate.
- H7: As a player I want to record Arnim Zola scenario outcomes (prison defeated, hero mode) so that upgrade eligibility is determined.
- H8: As a player I want to add campaign notes so that I can track important events.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- C001-FR-01: WHEN a new The Rise of Red Skull campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- C001-FR-02: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- C001-FR-03: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.
- C001-FR-04: WHEN the campaign `status` transitions to `COMPLETED`, THEN THE SYSTEM SHALL set any scenario with status `CURRENT` to `SUCCESSFUL`. WHEN the campaign `status` transitions to `ABANDONED`, THEN THE SYSTEM SHALL set all non-`SUCCESSFUL` scenarios to `PENDING` (per common spec reversion rules).
- C001-FR-05: WHEN the campaign `status` is reverted from `COMPLETED` to `IN_PROGRESS`, THEN THE SYSTEM SHALL set the last scenario (scenario5) from `SUCCESSFUL` to `CURRENT` and maintain all other scenario statuses and per-player data unchanged.

#### Tech Upgrade Assignment (Scenario 1 — Crossbones)

- C001-FR-06: WHEN Scenario 1 (Crossbones) becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL enable the tech upgrade draft for all players.
- C001-FR-07: WHEN the tech upgrade draft begins, THEN THE SYSTEM SHALL present each player with the 4 available tech upgrade options (Cañón láser, Teletransportador de emergencia, Escáner táctico, Estimulantes adrenales) and allow players to take turns choosing one upgrade each, without repetition across players. Turn order follows player number (player 1 first, then player 2, etc.).
- C001-FR-08: WHEN a player selects a tech upgrade during the draft, THEN THE SYSTEM SHALL assign that upgrade to the player's `techUpgrade` field and remove it from the available options for other players.
- C001-FR-09: WHEN every player has either selected a tech upgrade or explicitly skipped the selection (via the "No seleccionar"/skip action), THEN THE SYSTEM SHALL finalize the draft: each selecting player's `techUpgrade` is set to their chosen value and skipping players' `techUpgrade` remains `undefined`. There is no partial-timeout finalization; the draft stays open until every player has selected or skipped.
- C001-FR-10: IF a player explicitly skips the draft selection, THEN THE SYSTEM SHALL leave their `techUpgrade` as `undefined`.
- C001-FR-11: ONCE a tech upgrade has been assigned to a player, THEN THE SYSTEM SHALL treat it as immutable — the player cannot change it afterwards.

#### Basic Upgrade Assignment (Scenario 2 — Absorbing Man)

- C001-FR-12: WHEN Scenario 2 (Absorbing Man) becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL enable the basic upgrade draft for all players.
- C001-FR-13: WHEN the basic upgrade draft begins, THEN THE SYSTEM SHALL present each player with the 4 available basic upgrade types (Recuperación, Defensa, Ataque, Intervención) and allow players to take turns choosing one type each, without repetition across players. Turn order follows player number (player 1 first, then player 2, etc.).
- C001-FR-14: WHEN a player selects a basic upgrade type during the draft, THEN THE SYSTEM SHALL assign that type to the player's `basicUpgrade.type` field with tier `"BASIC"` and remove it from the available options for other players.
- C001-FR-15: WHEN every player has either selected a basic upgrade type or explicitly skipped the selection (via the "No seleccionar"/skip action), THEN THE SYSTEM SHALL finalize the draft: each selecting player's `basicUpgrade` is set to their chosen type (tier `"BASIC"`) and skipping players' `basicUpgrade` remains `undefined`. There is no partial-timeout finalization; the draft stays open until every player has selected or skipped.
- C001-FR-16: IF a player explicitly skips the draft selection, THEN THE SYSTEM SHALL leave their `basicUpgrade` as `undefined` and the UI shall display the placeholder "No disponible".
- C001-FR-17: WHEN `scenario4.hydraPrisonDefeated` is toggled, or `scenario4.playersEndedInHeroMode` is modified, or Scenario 4 status changes, THEN THE SYSTEM SHALL re-evaluate each player's `basicUpgrade.tier` and transition it automatically between `BASIC` and `IMPROVED` according to the milestone rule — but ONLY if the campaign status is NOT `COMPLETED`, `ABANDONED`, or `LOST`.
- C001-FR-18: IF the campaign status is `COMPLETED`, `ABANDONED`, or `LOST`, THEN THE SYSTEM SHALL block automatic tier transitions for `basicUpgrade`.

#### Rescued Allies (Scenario 3 — Taskmaster)

- C001-FR-19: WHEN Scenario 3 (Taskmaster) is `CURRENT`, THEN THE SYSTEM SHALL enable the rescued ally management for all players.
- C001-FR-20: WHEN a player adds a rescued ally while Scenario 3 is `CURRENT`, THEN THE SYSTEM SHALL append that ally to the player's `rescuedAlly` array, up to a maximum of 4 allies per player.
- C001-FR-21: WHEN a player attempts to add an ally that is already assigned to another player, THEN THE SYSTEM SHALL block the selection in the dropdown, display which player currently holds that ally, and prevent the assignment.
- C001-FR-22: WHEN a player removes a rescued ally (via the remove button) while Scenario 3 is `CURRENT`, THEN THE SYSTEM SHALL remove that ally from the player's `rescuedAlly` array. If the array becomes empty, it shall remain as `[]` (not `undefined`).
- C001-FR-23: WHEN Scenario 3 is `PENDING`, `SUCCESSFUL`, or `FAILED`, THEN THE SYSTEM SHALL disable the rescued ally management UI (the field is not editable). Retrying a `FAILED` Scenario 3 transitions it to `CURRENT`, re-enabling the UI.
- C001-FR-24: THE SYSTEM SHALL display a warning message "Este aliado ya está seleccionado por otro jugador" if any ally is selected by more than one player.

#### Obligation Management (Expert Mode)

- C001-FR-25: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL display the obligation management UI for each player before each scenario starting from Scenario 2.
- C001-FR-26: WHEN `campaignDifficulty` is `NORMAL`, THEN THE SYSTEM SHALL NOT display the obligation management UI (the `obligations` field remains as an empty array `[]`).
- C001-FR-27: WHEN a player clicks the "Aleatorio" button, THEN THE SYSTEM SHALL open a popup displaying all 4 obligation types (Algoritmo de Zola, Emergencia médica, Ley marcial, Propaganda antiheroica), with already-assigned obligations highlighted in a muted color and unassigned ones in the primary color.
- C001-FR-28: WHEN a player selects an unassigned obligation from the popup, THEN THE SYSTEM SHALL add that obligation to the player's `obligations` array, close the popup automatically, and restore the hero's `currentHp` to the base HP value from the hero catalog (`heroData.heroePrintedHp`).
- C001-FR-29: IF the player's `currentHp` is already at or above `heroData.heroePrintedHp` when an obligation is added, THEN THE SYSTEM SHALL skip the HP restoration (no effect).
- C001-FR-30: WHEN a player already has 4 obligations assigned, THEN THE SYSTEM SHALL replace the "Aleatorio" button with the text "Todas las obligaciones han sido añadidas al mazo del jugador".
- C001-FR-31: THE SYSTEM SHALL NOT allow a player to hold the same obligation type more than once. The same obligation type may be shared by multiple players.

#### Scenario Data Entry

- C001-FR-32: WHEN a scenario is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow entry and editing of that scenario's data fields (`experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy`, `alliesRemovedFromCampaign`).
- C001-FR-33: WHEN a scenario is `PENDING`, THEN THE SYSTEM SHALL disable its data fields in the UI.
- C001-FR-34: WHEN a scenario's status changes from `SUCCESSFUL` to `CURRENT`, THEN THE SYSTEM SHALL re-enable editing of that scenario's data fields without changing any data. WHEN a scenario's status changes from `SUCCESSFUL` back to `PENDING`, THEN THE SYSTEM SHALL revert the associated fields of the reverted scenario to their default values and re-order remaining scenarios to maintain the invariant: all scenarios before `CURRENT` are `SUCCESSFUL`, and all scenarios after `CURRENT` are `PENDING`. Per-player fields revert ONLY when the scenario that grants them is the reverted one: `techUpgrade` (assigned after Scenario 1) becomes `undefined` when Scenario 1 reverts; `basicUpgrade` (assigned after Scenario 2) becomes `undefined` when Scenario 2 reverts, while a Scenario 4 revert re-evaluates `basicUpgrade.tier` (may revert from `IMPROVED` to `BASIC`, per the "Intermediate scenario revert and basicUpgrade" edge case) instead of undefined; `rescuedAlly` (assigned in Scenario 3) becomes `[]` when Scenario 3 reverts. Scenario-level fields of the reverted scenario (`experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy`, `alliesRemovedFromCampaign`) revert to their defaults. `obligations` are a campaign-level deck record and are NOT reverted by scenario reversion. Scenarios after the reverted scenario that were `SUCCESSFUL` are forced back to `PENDING` (their associated fields revert to defaults) as part of the cascade.

#### Experimental Weapons (Scenario 1 — Crossbones)

- C001-FR-35: WHEN Scenario 1 is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow players to select 0 to 4 experimental weapons from the available options (Fusil láser, Escudo de energía, Servopuños, Exoarmadura) via checkbox group.
- C001-FR-36: IF no weapons are selected, THEN THE SYSTEM SHALL store an empty array `[]` for `experimentalWeaponsAdded`.

#### Delay Counters (Scenario 2 — Absorbing Man)

- C001-FR-37: WHEN Scenario 2 is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow players to enter the number of delay counters on the main scheme via a numeric stepper (integer ≥ 0). A higher value indicates a worse position for the players.
- C001-FR-38: IF the entered value is negative, THEN THE SYSTEM SHALL force it to 0. IF the value is a decimal, THEN THE SYSTEM SHALL round it to the nearest integer.

#### Arnim Zola Scenario Data (Scenario 4)

- C001-FR-39: WHEN Scenario 4 is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL display a checkbox for `hydraPrisonDefeated` (default: `false`) and a dynamic checkbox group for `playersEndedInHeroMode` labeled by each active player's hero name.
- C001-FR-40: WHEN a player number is entered in `playersEndedInHeroMode` that is outside the valid range (1..playerCount), THEN THE SYSTEM SHALL ignore that value.

#### Campaign Notes

- C001-FR-41: THE SYSTEM SHALL provide a free-form textarea labeled "Notas de campaña" for players to record campaign-related annotations. The field has a maximum length of 2000 characters.

#### Campaign Defeat (Expert) & Scenario 4 Engagement Data

- C001-FR-42: WHEN `scenario5` transitions to `FAILED` AND `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL transition campaign `status` to `LOST`, set `endDate` to the current date, and maintain all other scenario statuses and per-player data unchanged.
- C001-FR-43: WHEN the campaign `status` is reverted from `LOST` to `IN_PROGRESS`, THEN THE SYSTEM SHALL set `scenario5` from `FAILED` to `CURRENT`, clear `endDate` to `null`, and maintain all other scenario statuses and per-player data unchanged.
- C001-FR-44: WHEN Scenario 4 is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL display a dynamic checkbox group for `playersEngagedWithEnemy` labeled by each active player's hero name, with no selection by default.
- C001-FR-45: WHEN a player number is entered in `playersEngagedWithEnemy` that is outside the valid range (1..playerCount), THEN THE SYSTEM SHALL ignore that value.
- C001-FR-46: WHEN Scenario 4 is `CURRENT` or `SUCCESSFUL` AND `hydraPrisonDefeated` is `false`, THEN THE SYSTEM SHALL allow the player to select up to 4 allies in `alliesRemovedFromCampaign` from the 4 rescued ally types (Shang-Chi, Tigre blanco, Caballero Luna, Elektra).
- C001-FR-47: WHEN `hydraPrisonDefeated` is `true`, THEN THE SYSTEM SHALL disable `alliesRemovedFromCampaign` and keep it as an empty array `[]`, showing a warning if it contains any value.
- C001-FR-48: WHEN an ally present in `alliesRemovedFromCampaign` is also present in any player's `rescuedAlly` array, THEN THE SYSTEM SHALL display a warning indicating that the ally has been removed from the campaign for the remainder.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- If a player does not select a tech/basic upgrade during the draft (e.g., chooses not to select), their upgrade field remains `undefined`.
- If all players have been assigned their maximum of 4 obligations, the "Aleatorio" button is replaced by informational text.
- When the campaign is reverted from `COMPLETED` to `IN_PROGRESS`, only the last scenario status changes (`SUCCESSFUL` → `CURRENT`); all per-player data (`techUpgrade`, `basicUpgrade`, `rescuedAlly`, `obligations`) and other scenario statuses are preserved. After reversion, `basicUpgrade.tier` is re-evaluated when Scenario 4 conditions change.
- When the campaign is reverted from `LOST` to `IN_PROGRESS`, only scenario5 status changes (`FAILED` → `CURRENT`); all per-player data and other scenario statuses are preserved, mirroring the `COMPLETED` reversion.
- In Expert difficulty, losing scenario5 marks the campaign as `LOST` (terminal). In Normal difficulty (and for non-final scenarios in Expert), a `FAILED` scenario can be retried; campaign `status` remains `IN_PROGRESS`.
- `basicUpgrade.tier` automatic transitions are blocked when the campaign is in a terminal state (`COMPLETED`, `ABANDONED`, or `LOST`).
- **Intermediate scenario revert and basicUpgrade:** When scenario 4 reverts from `SUCCESSFUL` to `PENDING`, `basicUpgrade.tier` is re-evaluated based on the remaining scenario conditions (may revert from `IMPROVED` to `BASIC`). When scenario 2 reverts from `SUCCESSFUL` to `PENDING`, `basicUpgrade` is reset to `undefined` (the player must re-select during the draft on retry).
- When all rescued allies are removed from a player, the `rescuedAlly` field remains as `[]` (empty array), not `undefined`.
- An ally recorded in `alliesRemovedFromCampaign` cannot be included in any deck for the remainder of the campaign (informational rule; the system warns when the ally is still held by a player).
- `playersEngagedWithEnemy` is informational at Scenario 5 in Expert: each recorded player must deal themselves an encounter card per the scenario setup (the system may show the notice but does not apply the effect automatically).
- The system handles concurrent tab/window access through appropriate browser synchronization mechanisms (inherited from common campaign spec).
- If the hero catalog fails to load, run creation is blocked until the catalog is available (inherited from common campaign spec).
- When a scenario reverts from `SUCCESSFUL` to `CURRENT`, no data is changed; editing is simply re-enabled.
- When a scenario reverts from `SUCCESSFUL` to `PENDING`, the associated fields of the reverted scenario revert to defaults — per-player fields only when the scenario that grants them is the reverted one (`rescuedAlly` → `[]` when Scenario 3 reverts; `techUpgrade` → `undefined` when Scenario 1 reverts; `basicUpgrade` → `undefined` when Scenario 2 reverts; Scenario 4 revert re-evaluates `basicUpgrade.tier`); `obligations` are a campaign-level record and are not reverted.
- Retrying a `FAILED` scenario sets it to `CURRENT`; while `FAILED`, its data fields stay locked but entered data is preserved. The rescued ally UI follows the same gating (enabled when Scenario 3 is `CURRENT`).
- Reverting the campaign from `ABANDONED` to `IN_PROGRESS` follows the common rule: the first non-`SUCCESSFUL` scenario is set to `CURRENT`, `endDate` is cleared to `null`, and all per-player data is preserved.

### Out of Scope

- Automatic calculation of victory/defeat per scenario (recorded manually).
- Visual styling and aesthetics (defined in `visual_spec.md`).
- Persistence in IndexedDB (implementation concern).
- Separation of business logic from UI (implementation concern).
- Unit and integration tests (implementation concern).
- Adding or removing players after campaign run creation (players are immutable).
- Mid-campaign player joining (out of scope for this campaign).

## 5. Closure

### Completion Criteria

- All FRs (C001-FR-01 through C001-FR-48) have passing unit tests.
- Tech upgrade draft flow works correctly with 1–4 players, including edge cases (player skips, all selected).
- Basic upgrade draft flow works correctly with 1–4 players, including edge cases.
- Rescued ally uniqueness validation works across all players (no duplicates).
- Obligation management displays correctly in Expert mode and is hidden in Normal mode.
- `basicUpgrade.tier` transitions correctly between BASIC and IMPROVED based on Scenario 4 conditions, and is blocked in terminal states.
- Scenario data fields are editable when CURRENT or SUCCESSFUL, and disabled when PENDING or FAILED.
- The campaign is lost (status `LOST`) in Expert when scenario5 becomes `FAILED`, and `LOST` → `IN_PROGRESS` reversion preserves per-player data and sets scenario5 back to `CURRENT`.
- Scenario 4 engagement and removed-allies fields are recorded and validated correctly, including the gating of `alliesRemovedFromCampaign` by `hydraPrisonDefeated`.
- Campaign notes textarea functions correctly.

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`005-campaign-run-detail`, `006-campaign-001-decisions`) |
| Implemented by | `005-campaign-run-detail`, `006-campaign-001-decisions` |
| Pending verification | 005 T015/T025 manual visual checks; 006 T036/T038 manual visual checks |
| Last reviewed | 2026-12-04 |
<!-- END GENERATED: implementation-status -->
