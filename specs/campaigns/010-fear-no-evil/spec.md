<!-- spec-meta
{"campaignId":"010","document":"spec"}
-->

# Fear No Evil — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the scenario randomizer, villain assignment pool, attempt tracking,
> removed cards, and Mary outcome of the Fear No Evil campaign. The data model,
> UI mapping, and business rules go in `data_spec.md` (this directory);
> aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "Fear No Evil" campaign tracking experience: how the system manages the non-linear scenario randomizer, villain assignment pool with unique selection, attempt state tracking (NONE, ATTEMPT_1, ATTEMPT_2, FAILED), Kingpin lock/unlock conditions, campaign card removals, and the exclusive Mary outcome selection. The campaign has 5 fixed scenarios (all 5 must be resolved before Kingpin) plus a final Kingpin scenario; a randomizer selects which scenarios advance during setup rather than a sequential order. The data persisted to support this behaviour is defined in `data_spec.md`.

## Clarifications

### Session 2026-12-10 (developer-approved resolutions)

- **Randomizer:** `Sortear Villano` is enabled only for retries (`attemptState ≠ NONE`); the first
  attempt uses the first unregistered villain in list order.
- **Non-linear model:** this campaign declares an override of the common sequential scenario status
  progression. The authoritative progress lives in `scenarios[]` as `isCompleted` and `attemptState`;
  inherited `status` fields are unused. Completion requires all five scenarios completed and Kingpin
  defeated with the correct mole guess.
- **Expert aspects:** aspects remain changeable in Expert difficulty for this campaign only; the
  common immutability rule does not apply here.
- **Kingpin re-lock:** `kingpin.isDefeated` resets whenever the lock condition stops holding,
  including after a retry, not only after an `isCompleted` revert.
- **Removed cards:** names are trimmed, non-empty, unique by `(type, name)` and limited to 100
  characters.
- **Progress message:** the missing-progress message interpolates the Spanish scenario name.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to use the scenario randomizer so that scenarios are selected according to campaign rules.
- H3: As a player I want to assign villains to scenarios so that the encounter setup is tracked.
- H4: As a player I want to track attempt states so that the campaign log records how many attempts each scenario required.
- H5: As a player I want to record the Mary outcome so that the campaign keeps a record of this exclusive choice.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new Fear No Evil campaign run is created, THEN THE SYSTEM SHALL prompt for a villain selection mode (`ORDER` or `RANDOM`, see FR-12/FR-13) AND initialize all 5 scenarios with `attemptState` = `"NONE"`, `assignedVillain` = `null`, and `isCompleted` = `false`.

#### Campaign-Specific Requirements

- FR-2: WHEN the scenario randomizer is triggered AND more than 1 scenario is available, THEN THE SYSTEM SHALL randomly select 2 available scenarios and increment each by 1 attempt step (`NONE`→`ATTEMPT_1`, `ATTEMPT_1`→`ATTEMPT_2`, `ATTEMPT_2`→`FAILED`).
- FR-3: WHEN the scenario randomizer is triggered AND only 1 scenario is available, THEN THE SYSTEM SHALL advance that scenario by 2 steps (clamped at `FAILED`): `NONE`→`ATTEMPT_2`, `ATTEMPT_1`→`FAILED`, and `ATTEMPT_2`→`FAILED` (already at the cap, so it stays `FAILED`).
- FR-4: WHEN a scenario's `attemptState` transitions from `"NONE"` to any other value, THEN THE SYSTEM SHALL freeze its `assignedVillain` (villain cannot be changed on retries).
- FR-5: WHEN the villain selection mode is `ORDER` AND a villain is selected for a scenario with `assignedVillain == null`, THEN THE SYSTEM SHALL suggest the next unregistered villain in rulebook list order (Hammerhead → Bullseye → Electro → Purple Man → Typhoid Mary); WHEN only 2 villains remain unregistered, THEN THE SYSTEM SHALL let the player choose between those 2; the last remaining villain is then forced.
- FR-6: WHEN all 5 scenarios have `isCompleted == true` OR `attemptState == "FAILED"`, THEN THE SYSTEM SHALL unlock the Kingpin scenario (`kingpin.isDefeated` becomes editable).
- FR-7: WHEN `kingpin.isDefeated` is set to `true`, THEN THE SYSTEM SHALL transition campaign `status` to `"COMPLETED"` and set `endDate` to the current date.
- FR-8: WHEN a scenario's `isCompleted` is reverted to `false` OR a `FAILED` scenario is retried via `attemptState` (e.g., back to `ATTEMPT_2`), AND the Kingpin lock condition is no longer met, THEN THE SYSTEM SHALL automatically reset `kingpin.isDefeated` to `false`.
- FR-9: WHEN the player records `trustEstablished == true` AND `maryDefeated == false`, THEN THE SYSTEM SHALL indicate that Typhoid Mary is gained as an ally (Campaign Rule 13).
- FR-10: WHEN playing on Expert difficulty and a scenario is marked `FAILED`, THEN THE SYSTEM SHALL display an informational message: "Registra el progreso de {scenario} en el registro de campaña" (where `{scenario}` is the scenario's Spanish display name) AND advance the scenario's `attemptState` by 1 step (e.g., `ATTEMPT_1` → `ATTEMPT_2`). This automatic advance is separate from the randomizer's automatic increment.
- FR-11: WHEN the user manually edits `attemptState` to retry a `FAILED` scenario, THEN THE SYSTEM SHALL allow the change (error correction override).
- FR-12: WHEN the villain selection mode is `RANDOM`, THEN THE SYSTEM SHALL assign villains to `assignedVillain == null` scenarios randomly among the remaining free villains ("Sortear Villano"). Manual selection from the free pool remains available as an override.
- FR-13: AFTER the villain selection mode is chosen at run creation, THEN THE SYSTEM SHALL keep it immutable for the duration of the run.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Non-linear progression:** Scenarios are selected by randomizer, not in sequential order. Any scenario can be played in any order.
- **All scenarios FAILED:** The run stays `IN_PROGRESS`. The player may retry scenarios and still faces Kingpin, or may explicitly abandon.
- **Villain frozen on first attempt:** `assignedVillain` freezes when `attemptState` transitions from `"NONE"`. Retries keep the same villain.
- **Kingpin re-lock:** If any scenario's `isCompleted` is reverted, or a `FAILED` scenario is retried via `attemptState`, and the lock condition is no longer met, `kingpin.isDefeated` resets to `false`.
- **Mary checkboxes independent:** Both `trustEstablished` and `maryDefeated` can be checked simultaneously. Campaign Rule 13 uses their combination.
- **Expert defeat progression:** In Expert difficulty, when a scenario is marked `FAILED`, the system displays an informational message to register the progress in the physical campaign log and advances `attemptState` by 1 step (separate from the randomizer's increment). The user may also manually edit `attemptState` to retry.
- **Villain selection mode:** Chosen at run creation (`ORDER` or `RANDOM`), immutable afterwards. In `ORDER` mode the system suggests rulebook list order with a free choice when only 2 villains remain; in `RANDOM` mode villains are drawn randomly among the remaining free ones. In both modes, manually picking a villain from the free pool is allowed until the first attempt freezes it.
- **Randomizer empty pool:** Button disabled when all scenarios are `isCompleted` or `FAILED`.
- **Completed cannot be FAILED** (either direction): A scenario with `isCompleted == true` cannot be set to `FAILED`, and a `FAILED` scenario cannot be marked `isCompleted` (FR-6/FR-8).
- **Campaign reversion:** If the campaign `status` is reverted from `COMPLETED` to `IN_PROGRESS`, `kingpin.isDefeated` resets to `false` and the resolved scenarios remain untouched (their `isCompleted`/`attemptState` are preserved; the player edits them manually to wrap up a retry).

### Out of Scope

- Detailed victory/defeat conditions beyond Kingpin defeat.
- Campaign-specific reward/penalty card mechanics.
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- Each BR in `data_spec.md` has at least one testable condition verified.
- Scenario randomizer correctly selects 2 scenarios (or 1 with double step) (FR-2, FR-3).
- `assignedVillain` freezes on first attempt, not completion (FR-4).
- Villain selection mode is chosen at creation and immutable (FR-13); `ORDER` mode follows list order with a free choice between the last 2 (FR-5), `RANDOM` mode randomizes among free villains (FR-12).
- Kingpin unlock/lock conditions work correctly (FR-6, FR-7, FR-8), including re-lock on `FAILED` retry and on `isCompleted` revert.
- Mary checkboxes are independent; Rule 13 combination is documented (FR-9).
- Expert defeat progression displays informational message and auto-advances `attemptState` (FR-10).
- `FAILED`/`isCompleted` are mutually exclusive per scenario; campaign reversion preserves scenario data.
- All user-facing messages are in Spanish (Spain).

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`018-campaign-010-run-detail`) |
| Implemented by | `018-campaign-010-run-detail` |
| Pending verification | 018 T023 manual visual and accessibility checks |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
