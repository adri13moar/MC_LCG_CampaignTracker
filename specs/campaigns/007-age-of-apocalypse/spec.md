<!-- spec-meta
{"campaignId":"007","document":"spec"}
-->

# The Age of Apocalypse — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for side missions, Overseers, and dynamic assignment mechanics
> of The Age of Apocalypse campaign. The data model, UI mapping, and business
> rules go in `data_spec.md` (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "The Age of Apocalypse" campaign tracking experience: how the system manages side mission assignment (randomized per scenario with the professor mission fixed to Scenario 5), mission defeat/not-defeated tracking with mutual exclusivity, and Overseer defeat status. The campaign has 5 scenarios played in order. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to track side mission assignments and outcomes so that the campaign log is accurate.
- H3: As a player I want to record Overseer defeats so that campaign progress is tracked.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

> The `scenarioN` keys referenced below correspond to the numeric scenario index
> (1–5) used by `assignedScenario` in `data_spec.md` (Scenario 1 ↔ key `scenario1`, etc.).

- FR-1: WHEN a new The Age of Apocalypse campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.

#### Campaign-Specific Requirements

- FR-3: WHEN a scenario transitions from PENDING to CURRENT, THEN THE SYSTEM SHALL randomly assign one available side mission (not yet assigned) to that scenario. Scenario 1 (which starts as `CURRENT`) also receives a mission at run creation. Scenarios 1–4 receive regular missions; Scenario 5 always receives "Protect the Professor".
- FR-4: WHEN a side mission is assigned to a scenario, THEN THE SYSTEM SHALL persist the assignment in `assignedScenario` across sessions (assignments are not volatile).
- FR-5: WHEN a side mission result is recorded, THEN THE SYSTEM SHALL enforce mutual exclusivity: exactly one of `isDefeated` or `isNotDefeated` must be `true`, except for the initial unrecorded state where both are `false`.

#### Mission-Gated Scenario Completion

- FR-6: IF "Protect the Professor" has `isNotDefeated: true` (mission failed), THEN THE SYSTEM SHALL restrict Scenario 5 status to `FAILED` only — `SUCCESSFUL` is not available. WHEN Scenario 5 is marked `FAILED`, THEN THE SYSTEM SHALL transition campaign status to `LOST`, set `campaignResult` to `"LOST"`, and set `endDate` to the current date.
- FR-7: IF "Protect the Professor" has `isDefeated: true` (mission succeeded), THEN THE SYSTEM SHALL allow Scenario 5 to be marked `SUCCESSFUL`. WHEN Scenario 5 becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign status to `COMPLETED`, set `campaignResult` to `"WIN"`, and set `endDate` to the current date.
- FR-8: IF "Protect the Professor" has no result recorded yet (`isDefeated` and `isNotDefeated` both `false`), THEN THE SYSTEM SHALL restrict Scenario 5 status changes — neither `SUCCESSFUL` nor `FAILED` is available until the mission result is recorded.

#### Overseers and Manual Override

- FR-9: WHEN an Overseer is defeated, THEN THE SYSTEM SHALL record it in the `overseers` map independently of side mission results.
- FR-10: WHEN the user manually edits `assignedScenario` to correct an error, THEN THE SYSTEM SHALL allow the change only while the mission's assigned scenario is `CURRENT` and only if it preserves the 1:1 scenario–mission relationship (no duplicate assignments to a scenario) and keeps "Protect the Professor" on Scenario 5.

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/007-age-of-apocalypse/rulebook_en.pdf`, "Campaign Instructions" for Scenarios 1–5. Victory instructions are applied in order only when the players win; a lost scenario may be reset and retried with no penalty. After every win the campaign log is updated by striking out the mission side scheme that started the game in play and then following the "Defeated" or "Not Defeated" column for it in the campaign log; a defeated OVERSEER minion is struck from the log and becomes unavailable. Expert campaigns record each identity's remaining hit points (capped at base hit points) and exclude a defeated player from the Victory steps. The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Unus | Strike the MISSION side scheme. Apply the mission's Defeated or Not Defeated instructions. Strike the defeated OVERSEER. Expert: record remaining hit points. | `missions[].isDefeated` / `isNotDefeated` (FR-5); `overseers` (FR-9). |
| 2 — Four Horsemen | Same as Scenario 1. | Same as Scenario 1. |
| 3 — Apocalypse | Same as Scenario 1. Apocalypse only wins the game when defeated with the "No Longer Worthy" attachment; a PRELATE minion's defeat does not remove its OVERSEER version. | Same as Scenario 1. |
| 4 — Dark Beast | Same as Scenario 1. | Same as Scenario 1. |
| 5 — En Sabah Nur | If the Protect the Professor MISSION side scheme was defeated, the players saved Professor X and win the campaign; otherwise they lost. | FR-6, FR-7 and FR-8: the mission result gates the scenario status and the campaign outcome (`COMPLETED` / `LOST`). |

Mission rewards recorded in the campaign log (applied from the scenario in which the mission result is recorded for the rest of the campaign):

| Mission | If defeated | If not defeated |
|---|---|---|
| Liberate the Seattle Core | Each player may shuffle 1 copy of Desperate Measures into their deck at the start of each game (does not count against minimum deck size). | Remove each copy of Desperate Measures from the campaign. |
| Evacuate Survivors | Remove each copy of Panicked Refugees. Each player chooses an upgrade from any aspect to include in their deck. | Each player must shuffle a copy of Panicked Refugees into their deck at the start of each game. |
| Sabotage the Sea Wall | Remove the North American Sea Wall side scheme. Each player chooses a support from any aspect to include in their deck. | Shuffle the North American Sea Wall into the encounter deck during setup. |
| Find Lost Mutants | Each player chooses a campaign ally to include in their deck. | Remove each campaign ally from the campaign. |
| Protect the Professor | The players saved Professor X and win the campaign. | The players failed to save Professor X and lose the campaign. |

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/007-age-of-apocalypse/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5 (`Cuatro Jinetes`, `Apocalipsis`, `Bestia Oscura`, `En Sabah Nur`): "Each player may place 3 threat on the MISSION side scheme to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers`; developer decisions D-166, D-170 and D-173 apply.

- FR-11: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` panel/button (feature 034) on each Expert player card (`[data-role="expert-heal-panel"]` / `[data-action="heal"]`). `NORMAL` runs SHALL hide the Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (D-166).
- FR-12: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` list (D-173).
- FR-13: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the campaign's Spanish explanation (exact copy in `data_spec.md`) without writes or randomness. Cancelling, pressing Escape or the native cancel event SHALL change nothing (D-166).
- FR-14: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, append the player number to the active scenario's `healedPlayers`, restore the player's `currentHp` to printed HP, persist the run in one write, and show the result only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on domain refusal the shared dialog SHALL show the mapped Spanish message (D-166, D-170).
- FR-15: Each Expert heal SHALL restore the hero's `currentHp` to its full printed HP, SHALL be allowed at most once per player per scenario setup (recorded in that scenario's `healedPlayers`), and SHALL NOT use random selection; the policy SHALL never call the injected random port. The heal's cost is the tabletop 3 threat placed on the MISSION side scheme described in the dialog copy; no other state is persisted (D-170).
- FR-16: `scenarios[key].healedPlayers` SHALL be an optional additive field on every campaign 007 scenario entry (including `scenario5`), defaulting to `[]` when missing and never rewritten on read. The field SHALL require no persisted-shape, IndexedDB schema or backup format version bump; existing runs remain readable and backup/import round-trips the field (D-170).
- FR-17: WHEN a backup is imported, THEN THE SYSTEM SHALL validate that each scenario's `healedPlayers` (when present) is an array of unique integer player numbers 1–4; an invalid run SHALL be discarded without modifying local data while valid runs in the same backup are still imported (D-170).

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Campaign completion deferred:** If Scenario 5 becomes `CURRENT` but "Protect the Professor" has no result recorded yet, the campaign outcome is deferred (FR-8). Scenario 5 cannot be marked `SUCCESSFUL` or `FAILED` until the mission result is recorded. The campaign status remains `IN_PROGRESS`.
- **Mission result gates scenario status:** If the mission is failed (`isNotDefeated: true`), Scenario 5 can only be `FAILED` (FR-6). If the mission is succeeded (`isDefeated: true`), Scenario 5 can be `SUCCESSFUL` (FR-7).
- **Mission assignment persistence:** Assignments persist across sessions. If a session is reloaded, the same missions remain assigned to the same scenarios.
- **Professor mission fixed:** "Protect the Professor" is always assigned to Scenario 5 and cannot be assigned to any other scenario.
- **Mission assignment editability:** Manual corrections to `assignedScenario` are editable only while the mission's assigned scenario is `CURRENT`; once that scenario is `SUCCESSFUL` or `FAILED`, correcting the assignment requires reverting that scenario first (FR-10, `data_spec.md` BR-2).
- **Mission result editability:** The result checkboxes (`isDefeated`/`isNotDefeated`) of a mission are editable only while the scenario to which the mission is assigned is `CURRENT` (for the professor mission, Scenario 5). Once that scenario is recorded as `SUCCESSFUL` or `FAILED`, they are read-only (scenario record lock, per the common spec). Correcting a mis-recorded outcome requires reverting that scenario first.
- **Campaign outcome re-derivation on reversion:** Reverting Scenario 5 from `SUCCESSFUL` or `FAILED` reverts the campaign outcome if it was determined by it: campaign `status` returns to `IN_PROGRESS`, `campaignResult` to `null`, and `endDate` is cleared. The outcome is recomputed the next time Scenario 5 is marked `SUCCESSFUL` or `FAILED`.
- **Overseers independence:** Overseer defeat tracking is independent of side mission results. No rule links them.
- **Expert healing (`Curar`, FR-11–FR-17):** In Expert, each player may place 3 threat on the MISSION side scheme once per scenario setup to restore their hero's `currentHp` to printed HP; the use is recorded in that scenario's `healedPlayers`. Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. Resetting a scenario to `PENDING` (full revert or later reset scenarios) clears `healedPlayers`; reopening a scenario `SUCCESSFUL → CURRENT` preserves the reopened target's `healedPlayers`. Healing never uses randomness and persists no other state.
- **Scenario 5 (`En Sabah Nur`) Expert healing:** While scenario 5 is `CURRENT` in an Expert run, an eligible player can use `Curar`; the use is recorded in `scenarios["scenario5"].healedPlayers`.
- **Import validation:** `assignedScenario` values must be unique across missions (1:1 scenario-mission relationship); when assigned, "Protect the Professor" (setNumber 5) must be on scenario 5; `campaignResult` must be `"WIN"`, `"LOST"`, or `null`; and each scenario's `healedPlayers` (when present) must be an array of unique integer player numbers 1–4.
- **Imported invalid `healedPlayers`:** A 007 run whose scenario `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 007 import validation and is discarded; valid runs still import and local data is untouched.

### Out of Scope

- Modeling the card-level effects of mission rewards (extra cards in decks, removed encounter sets); the mission result is tracked and its campaign-log instructions are documented in "Scenario Rewards".
- Mission assignments persist across sessions (not volatile).
- Persisting or modelling the physical tabletop threat cost of Expert healing (3 threat placed on the MISSION side scheme); only per-player usage in `healedPlayers` and player `currentHp` are tracked (D-170).
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- Each BR in `data_spec.md` has at least one testable condition verified.
- Mission assignment persists across sessions (FR-4).
- Mutual exclusivity of mission results is enforced (FR-5).
- Mission result gates Scenario 5 status: failed → FAILED only (FR-6); succeeded → SUCCESSFUL allowed (FR-7); no result → blocked (FR-8).
- Campaign completion is determined by "Protect the Professor" outcome (FR-7, FR-8).
- Overseer defeat tracking works independently (FR-9).
- Manual mission assignment correction is allowed only while the mission's assigned scenario is `CURRENT` and must preserve scenario-mission 1:1 and the professor-mission-on-Scenario-5 invariant (FR-10).
- Mission result editability: result checkboxes are read-only once Scenario 5 is `SUCCESSFUL` or `FAILED`; reverting Scenario 5 re-derives the campaign outcome.
- `campaignResult` is set correctly based on mission outcome.
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, full printed-HP restoration, once-per-player-per-scenario limit, tabletop 3-threat MISSION-side-scheme cost copy, `healedPlayers` persistence (including scenario 5), reversion/duplication/backup/import handling, and mapped Spanish copy verified (feature 034, D-166, D-170, D-173).

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`019-campaign-007-run-detail`) |
| Implemented by | `019-campaign-007-run-detail` |
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
