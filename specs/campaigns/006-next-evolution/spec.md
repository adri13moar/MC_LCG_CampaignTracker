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
- FR-14: WHEN a backup is imported, THEN THE SYSTEM SHALL validate that `defeatedMarauders` contains exactly 3 unique values, that `marauderScenario2` is not in `defeatedMarauders`, that `savedMorlocks` is `null` or in 1–4, that each side scheme's `chosenScenario` is `null` or in 1–5, that `isAchieved` implies an assigned `chosenScenario`, that Hope Summers damage values are in 0–3, and that each scenario's `healedPlayers` (when present) is an array of unique integer player numbers 1–4.

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/006-next-evolution/rulebook_en.pdf`, "Campaign Instructions" for Scenarios 1–5. Victory instructions are applied in order only when the players win; a lost scenario may be reset and retried with no penalty. Expert campaigns record each identity's remaining hit points (capped at base hit points) and exclude a defeated player from the Victory steps. The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Morlock Siege | Record the title of each routed villain under "Marauders Defeated". Record the number of Morlock allies still in play under "Morlocks Saved". If a campaign environment card is in play, mark it as Earned. Expert: record remaining hit points. | `defeatedMarauders` (3 unique selections); `savedMorlocks` (the app accepts 1–4 only: 0 saved Morlocks is recorded as a `FAILED` scenario instead, per the 2026-12-11 developer decision); campaign environment Earned flags. |
| 2 — On the Run | Mark each campaign environment in play as Earned. Expert: record remaining hit points. | Campaign environment Earned flags. |
| 3 — Juggernaut | Record the amount of damage on Hope Summers. Mark each campaign environment in play as Earned. Expert: record remaining hit points. | `hopeSummersDamageScenario3`; campaign environment Earned flags. |
| 4 — Mister Sinister | Record the amount of damage on Hope Summers. Mark each campaign environment in play as Earned. Expert: record remaining hit points. | `hopeSummersDamageScenario4`; campaign environment Earned flags. |
| 5 — Stryfe | Stryfe is defeated and the players win the campaign; the conclusion is read outside the app. Expert: if the players lose, the campaign is lost. | Campaign `status` becomes `COMPLETED`; an Expert loss becomes `LOST` (FR-13). |

Player side scheme rewards (every scenario):

- Defeating the chosen player side scheme before winning earns its environment card for the current and all future scenarios.
- If the chosen side scheme was not defeated when the scenario is won, that card is removed from the campaign and cannot be chosen again.
- When replaying a scenario after a loss, the players must choose the same player side scheme and defeat it to earn its reward, even if it was defeated in the lost game.

Consequences of recorded wins applied at later setups: Marauders Defeated are removed from the game at Scenario 2 setup; each saved Morlock lets a player search their deck for one card at Scenario 2 setup; Earned environments are gathered into play at Scenarios 3–5 setup; Hope Summers damage carries to the next scenario (Scenarios 4 and 5 setup).

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/006-next-evolution/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5: Scenario 2 (`A la Fuga`) and Scenario 4 (`Mister Siniestro`), "Each player may place one acceleration token on the main scheme to heal their identity to its full hit point value."; Scenario 3 (`Juggernaut`) and Scenario 5 (`Dyscordia`), "Each player may deal themself 1 facedown encounter card to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers`; developer decisions D-166, D-170 and D-173 apply.

- FR-15: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` panel/button (feature 034) on each Expert player card (`[data-role="expert-heal-panel"]` / `[data-action="heal"]`). `NORMAL` runs SHALL render no Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (D-166).
- FR-16: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` list (D-173).
- FR-17: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the scenario-specific explanation (exact Spanish copy in `data_spec.md`) without writes or randomness. Cancelling, pressing Escape or the native cancel event SHALL change nothing (D-166).
- FR-18: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, append the player number to the active scenario's `healedPlayers`, restore the player's `currentHp` to printed HP, persist the run in one write, and show the scenario-specific result only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on domain refusal the shared dialog SHALL show the mapped Spanish message (D-166, D-173).
- FR-19: Each Expert heal SHALL restore the player's `currentHp` to the hero's full printed HP, SHALL be allowed at most once per player per scenario setup (recorded in that scenario's `healedPlayers`), and SHALL NOT use random selection; the policy SHALL never call the injected random port. The tabletop cost is placing one acceleration token on the main scheme (Scenarios 2 and 4) or receiving 1 facedown encounter card (Scenarios 3 and 5) as described in the dialog copy; no other persisted fields change (D-170).
- FR-20: `scenarios[key].healedPlayers` SHALL be an optional additive field on every NEXT Evolution scenario entry (including `scenario5`), defaulting to `[]` when missing and never rewritten on read. The field SHALL require no persisted-shape, IndexedDB schema or backup format version bump; existing runs remain readable and backup/import round-trips the field (D-170).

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
- **Expert healing (`Curar`, FR-15–FR-20):** In Expert, each player may place one acceleration token on the main scheme (Scenarios 2 and 4) or receive 1 facedown encounter card (Scenarios 3 and 5) once per scenario setup to restore their hero's `currentHp` to printed HP; the use is recorded in that scenario's `healedPlayers`. Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. Resetting a scenario to `PENDING` clears `healedPlayers`; reopening `SUCCESSFUL` to `CURRENT` preserves it. Healing never uses randomness and persists no other fields.
- **Scenario 5 (`Dyscordia`) Expert healing:** While scenario 5 is `CURRENT` in an Expert run, an eligible player can use `Curar`; the use is recorded in `scenarios["scenario5"].healedPlayers`.
- **Import validation:** In addition to FR-14's checks, importing rejects `savedMorlocks` outside `null`/1–4, `chosenScenario` outside `null`/1–5, `isAchieved: true` without an assigned `chosenScenario`, Hope Summers damage outside 0–3, and any scenario's `healedPlayers` that is not an array of unique integer player numbers 1–4.
- **Imported invalid `healedPlayers`:** A 006 run whose scenario `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 006 import validation and is discarded; valid runs still import and local data is untouched.

### Out of Scope

- Applying the earned environment cards' in-game benefits; the environments are tracked as earned or unearned only.
- No rules link `savedMorlocks` with other campaign markers.
- Persisting or modelling the physical tabletop costs of Expert healing (the acceleration token on the main scheme or the facedown encounter card); only per-player usage in `healedPlayers` and player `currentHp` are tracked (D-170).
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
- Import validation rejects invalid Marauder combinations and invalid `healedPlayers` arrays (FR-14).
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, full printed-HP restoration, once-per-player-per-scenario limit, tabletop acceleration-token/facedown-encounter-card cost copy, `healedPlayers` persistence (including scenario 5), reversion/duplication/backup/import handling, and scenario-specific Spanish copy verified (feature 034, D-166, D-170, D-173).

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
