<!-- spec-meta
{"campaignId":"006","document":"spec"}
-->

# NEXT Evolution — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for marauder selection, side scheme trackers, and morlock mechanics
> of the NEXT Evolution campaign. The data model, UI mapping, and business
> rules go in `data_spec.md` (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "NEXT Evolution" campaign tracking experience: how the system manages the defeat of 3 marauders in Scenario 1 with a unique-selection constraint, the marauder randomizer for Scenario 2, saved Morlocks tracking, Hope Summers remaining HP, and the fixed tuple of 6 player side scheme trackers. The campaign has 5 scenarios played in order. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to select 3 defeated marauders so that the campaign log tracks Scenario 1 outcomes.
- H3: As a player I want to use a randomizer to select the Scenario 2 marauder so that the campaign follows the randomization rules.
- H4: As a player I want to track side scheme progress so that campaign milestones are recorded.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new NEXT Evolution campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Campaign-Specific Requirements

- FR-4: WHEN a new NEXT Evolution campaign run is created, THEN THE SYSTEM SHALL initialize `defeatedMarauders` as empty and block marking Scenario 1 as `SUCCESSFUL` until exactly 3 unique Marauder selections are present.
- FR-5: WHEN a Marauder is selected in one dropdown, THEN THE SYSTEM SHALL remove it from available choices in the remaining dropdowns (unique selection enforcement).
- FR-6: WHEN all 3 Marauder slots are filled with unique values, THEN THE SYSTEM SHALL enable the "mark as SUCCESSFUL" button for Scenario 1.
- FR-7: WHEN the randomizer button is pressed for Scenario 2, THEN THE SYSTEM SHALL select one Marauder at random from the pool of Marauders NOT in `defeatedMarauders` and store it in `marauderScenario2`. The button can only be used once per playthrough attempt (it auto-re-enables only if Scenario 1 or 2 reverts, resetting `marauderScenario2` to `null`; on retry the draw is performed anew, the previous draw is not preserved).
- FR-8: WHEN a player side scheme is assigned to a scenario and the scenario is marked SUCCESSFUL, THEN THE SYSTEM SHALL persist `chosenScenario` and allow `isAchieved` to be toggled.

> **Exception to base spec:** `isAchieved` stays editable after the assigned
> scenario becomes `SUCCESSFUL` so late achievements can be corrected. This
> overrides the common `Scenario Data Editability` rule for this field only
> (see `data_spec.md`, field mapping and BR-4).
- FR-9: WHEN a player side scheme is assigned to a scenario and the scenario is fully reverted to `PENDING` (from `SUCCESSFUL` or `CURRENT`), THEN THE SYSTEM SHALL set `isLocked=true` for all unachieved schemes (`isAchieved: false`) assigned to that scenario. Locked schemes preserve `chosenScenario` and cannot be reassigned. On a `SUCCESSFUL` → `CURRENT` reversion (editing unlock), NO locks are applied (BR-5).
- FR-10: WHEN a locked side scheme is displayed, THEN THE SYSTEM SHALL show `chosenScenario` and `isAchieved` as read-only (frozen state).
- FR-11: WHEN Hope Summers damage is recorded after Scenario 3 or 4, THEN THE SYSTEM SHALL persist the damage value (0-3) and default to 0 on creation or reversion.
- FR-12: WHEN the number of saved Morlocks for Scenario 1 is entered, THEN THE SYSTEM SHALL validate it is in the range 1–4 and block marking Scenario 1 `SUCCESSFUL` while the field is empty (`null`). 0 is not a selectable value: WHEN the players lose (0 Morlocks saved), the scenario is recorded as `FAILED` via the scenario status control (retryable per the common spec) and `savedMorlocks` is not set (`null`). The field is not editable once the scenario is `SUCCESSFUL` (or the campaign is terminal).
- FR-13: WHEN playing on Expert difficulty and Scenario 5 (Stryfe) is defeated by the villains, THEN THE SYSTEM SHALL transition campaign status to `LOST`.
- FR-14: WHEN a backup is imported, THEN THE SYSTEM SHALL validate that `defeatedMarauders` contains exactly 3 unique values, that `marauderScenario2` is not in `defeatedMarauders`, that `savedMorlocks` is `null` or in 1–4, that each side scheme's `chosenScenario` is `null` or in 1–5, that `isAchieved` implies an assigned `chosenScenario`, and that Hope Summers damage values are in 0–3.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Side scheme lock on full revert:** When a scenario is fully reverted to `PENDING` (from `SUCCESSFUL` or `CURRENT`) and a side scheme assigned to it has `isAchieved: false`, the scheme is locked (`isLocked: true`). The user cannot change `chosenScenario` or `isAchieved` for locked schemes. On retry, the same locked scheme must be reused. Other (unlocked) schemes may still be assigned to that same reverted scenario — each side scheme row gates independently. A `SUCCESSFUL` → `CURRENT` reversion does NOT lock schemes (BR-5).
- **Side scheme on full revert:** When a scenario is fully reverted to `PENDING` (from `SUCCESSFUL` or `CURRENT`) and a side scheme has `isAchieved: true`, the scheme is NOT locked — it resets to `chosenScenario: null` and `isAchieved: false` (can be reassigned).
- **Marauder revert:** When Scenario 1 reverts, `defeatedMarauders` is NOT cleared automatically. A manual reset button is available. `marauderScenario2` reverts to `null`.
- **Randomizer idempotency:** The randomizer button can only be used once per playthrough attempt. If Scenario 1 or 2 reverts, `marauderScenario2` resets to `null` and the button auto-re-enables; the retry draws anew (the previous draw is not preserved).
- **Hope Summers damage representation:** Damage = 3 − remaining HP. 0 damage = full HP (3 remaining). 3 damage = 0 remaining HP. Default at creation = 0.
- **Morlocks saved range:** The dropdown offers values 1–4 only; 0 is not a selectable value. A lost Scenario 1 (0 Morlocks saved) is recorded as `FAILED` via the scenario status control (retryable per the common spec — not a campaign `LOST`); `savedMorlocks` stays `null`.
- **Expert Scenario 5 defeat:** Failing Scenario 5 on Expert difficulty (players lose the objective) overrides normal completion and transitions to `LOST`.
- **Import validation:** In addition to FR-14's Marauder checks, importing rejects `savedMorlocks` outside `null`/1–4, `chosenScenario` outside `null`/1–5, `isAchieved: true` without an assigned `chosenScenario`, and Hope Summers damage outside 0–3.

### Out of Scope

- Player side schemes are trackers only; achieving them does not grant modeled benefits.
- No rules link `savedMorlocks` with other campaign markers.
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- Each BR in `data_spec.md` has at least one testable condition verified.
- Marauder unique selection rejects duplicates (FR-5).
- Save is blocked until 3 unique Marauders are selected (FR-6).
- Randomizer can only be used once; re-randomize is blocked (FR-7).
- Side scheme lock behavior: unachieved schemes lock on revert, achieved schemes reset (FR-9).
- Locked schemes display as read-only (FR-10).
- Hope Summers damage defaults to 0 on creation and reversion (FR-11).
- Morlocks saved validation rejects values outside 1-4 (FR-12). 0 is not selectable; a lost Scenario 1 (0 Morlocks) is recorded as `FAILED` via the scenario status control.
- Expert Scenario 5 defeat transitions to `LOST` (FR-13).
- Import validation rejects invalid Marauder combinations (FR-14).

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`016-campaign-006-run-detail`) |
| Implemented by | `016-campaign-006-run-detail` |
| Pending verification | 016 T030 manual visual and accessibility checks |
| Last reviewed | 2026-12-10 |
<!-- END GENERATED: implementation-status -->
