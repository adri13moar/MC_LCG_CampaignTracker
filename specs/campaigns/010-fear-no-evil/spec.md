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

This document defines the **functional requirements** of "Fear No Evil" campaign tracking experience: how the system manages the non-linear scenario randomizer, villain assignment pool with unique selection, attempt state tracking (NONE, ATTEMPT_1, ATTEMPT_2, FAILED), Kingpin lock/unlock conditions, campaign card removals, and the exclusive Mary outcome selection. The campaign has 5 fixed scenarios (all 5 must be resolved before Kingpin) plus a final Kingpin scenario; a randomizer selects which scenarios advance during setup rather than a sequential order. In Expert runs, players can also use the shared `Curar` Expert healing flow (feature 034) to heal damage equal to their hero's REC (asked once per player and stored in `heroeRec`) clamped to printed HP. The data persisted to support this behaviour is defined in `data_spec.md`.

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
- H6: As a player in an Expert run I want to use the shared Expert healing flow so that I can heal damage equal to my hero's REC by dealing myself a facedown encounter card.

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
- FR-10: WHEN playing on Expert difficulty and a scenario is marked `FAILED`, THEN THE SYSTEM SHALL display an informational message: "Registra el progreso de {scenario} en el registro de campaña" (where `{scenario}` is the scenario's Spanish display name). Recording the failure already sets `attemptState` to `FAILED`; no additional automatic advance is applied (D-88).
- FR-11: WHEN the user manually edits `attemptState` to retry a `FAILED` scenario, THEN THE SYSTEM SHALL allow the change (error correction override).
- FR-12: WHEN the villain selection mode is `RANDOM`, THEN THE SYSTEM SHALL assign villains to `assignedVillain == null` scenarios randomly among the remaining free villains ("Sortear Villano"). Manual selection from the free pool remains available as an override.
- FR-13: AFTER the villain selection mode is chosen at run creation, THEN THE SYSTEM SHALL keep it immutable for the duration of the run.

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/010-fear-no-evil/rulebook_en.pdf`, Victory instructions for the five scenarios (Protection Racket, The Raft Breakout, Art Museum Heist, The Getaway, Stop the Presses!) and the final Kingpin scenario. Victory instructions are applied in order only when the players win; the five scenarios share the same Victory bullets, and the villain of each is one of the chosen underling villains. Expert campaigns record each identity's remaining hit points after each game (capped at base hit points), set them at the next setup, may heal between scenarios by dealing a facedown encounter card to heal REC, and exclude a defeated player from the Victory steps. The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| Protection Racket, The Raft Breakout, Art Museum Heist, The Getaway, Stop the Presses! (each one) | If Disturbed Psyche is in play with at least 2 threat, check "Trust Established?". If the Typhoid Mary/Bloody Mary ally is in the victory display, check "Mary Defeated?". Record the title of each unique ally and support removed from the game. Check the scenario's "Completed" box and go to Campaign Setup. Expert: record remaining hit points. | `trustEstablished`; `maryDefeated`; `removedCards`; `scenarios[key].isCompleted`; Expert HP through the common HP tracking (FR-10 covers the Expert failure message, D-88). |
| Kingpin (final) | The players take down Kingpin and win the campaign. Standard: on a loss, replay the scenario. Expert: on a loss, flip one environment from its Completed side to its Failed side and replay; if there is none, the players lose the campaign. | `kingpin.isDefeated` (campaign becomes `COMPLETED`, FR-7); `attemptState` (FR-6, FR-8). |

Campaign-wide rewards:

- Typhoid Mary ally: if Disturbed Psyche has more threat than damage when the players win, they gain access to a Typhoid Mary/Bloody Mary ally for the rest of the campaign.
- At the next scenario's setup, if "Trust Established?" is checked and "Mary Defeated?" is not, the Typhoid Mary campaign ally is put into play under any player's control (Campaign Rule 13, FR-9).
- Winning a scenario earns a benefit for the rest of the campaign through that scenario's environment card: later games begin with each completed environment on its appropriate (Completed) side.
- Allies and supports recorded as removed are searched for and removed from the game in every later game of the campaign.

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/010-fear-no-evil/rulebook_en.pdf`, CAMPAIGN SETUP step 11 (before each game, any scenario): "Expert Campaign Only: Each player may deal themself one facedown encounter card to heal damage from their identity equal to its REC." Because the campaign is non-linear, there is no scenario gate and no per-scenario usage marker; the persisted per-player field is the optional additive `heroeRec` (D-166, D-171, D-173). Exact Spanish copy is specified in `data_spec.md`.

- FR-14: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` panel/button (feature 034, `[data-role="expert-heal-panel"]` / `[data-action="heal"]`) on each Expert player card. `NORMAL` runs SHALL hide the Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (D-166).
- FR-15: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, the player exists, the hero catalog entry exists with numeric printed HP, and the player's `currentHp` is numeric and below printed HP (D-173). There is no scenario gate (neither a `scenario1` `SUCCESSFUL` condition nor an active `scenario2`–`scenario5` `CURRENT` condition) and no per-scenario usage marker: repeated uses SHALL be allowed while HP remains damaged, each paying the tabletop cost of one facedown encounter card.
- FR-16: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the campaign explanation (see the Expert Healing Flow section in `data_spec.md`) and, only when the player's `heroeRec` is not yet stored, a `REC del héroe` positive-integer input field in the shared `[data-role="heal-fields"]` form. Cancelling, pressing Escape or the native cancel event SHALL change nothing and consume no randomness (D-166).
- FR-17: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, resolve REC (the stored `heroeRec`, otherwise the validated entered value), heal damage equal to REC clamped to printed HP (`currentHp = min(printed HP, currentHp + REC)`), store `heroeRec` when newly entered, and persist the run in one write. The result SHALL be shown only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on invalid REC or domain refusal the shared dialog SHALL show the mapped Spanish message without saving (D-166, D-171).
- FR-18: Each player SHALL have an optional additive positive-integer `heroeRec` field, asked on the first `Curar` use for that player in the run and persisted for the remainder of the run; reading SHALL never rewrite it; it SHALL be unaffected by scenario changes or reversion, preserved by duplication and round-tripped by backup export/import; a non-integer or `<= 0` `heroeRec` SHALL fail campaign 010 import validation. No persisted-shape, IndexedDB schema or backup format version bump is required (D-171).

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).
- Expert healing (`Curar`) explanation, `REC del héroe` field label, result and error messages are in Spanish (Spain) and defined in `data_spec.md` (Expert Healing Flow).

### Edge Cases

- **Non-linear progression:** Scenarios are selected by randomizer, not in sequential order. Any scenario can be played in any order.
- **All scenarios FAILED:** The run stays `IN_PROGRESS`. The player may retry scenarios and still faces Kingpin, or may explicitly abandon.
- **Villain frozen on first attempt:** `assignedVillain` freezes when `attemptState` transitions from `"NONE"`. Retries keep the same villain.
- **Kingpin re-lock:** If any scenario's `isCompleted` is reverted, or a `FAILED` scenario is retried via `attemptState`, and the lock condition is no longer met, `kingpin.isDefeated` resets to `false`.
- **Mary checkboxes independent:** Both `trustEstablished` and `maryDefeated` can be checked simultaneously. Campaign Rule 13 uses their combination.
- **Expert defeat progression:** In Expert difficulty, when a scenario is marked `FAILED`, the system displays an informational message to register the progress in the physical campaign log. The recorded failure is the progress; no additional `attemptState` advance is applied (D-88). The user may also manually edit `attemptState` to retry.
- **Villain selection mode:** Chosen at run creation (`ORDER` or `RANDOM`), immutable afterwards. In `ORDER` mode the system suggests rulebook list order with a free choice when only 2 villains remain; in `RANDOM` mode villains are drawn randomly among the remaining free ones. In both modes, manually picking a villain from the free pool is allowed until the first attempt freezes it.
- **Randomizer empty pool:** Button disabled when all scenarios are `isCompleted` or `FAILED`.
- **Completed cannot be FAILED** (either direction): A scenario with `isCompleted == true` cannot be set to `FAILED`, and a `FAILED` scenario cannot be marked `isCompleted` (FR-6/FR-8).
- **Campaign reversion:** If the campaign `status` is reverted from `COMPLETED` to `IN_PROGRESS`, `kingpin.isDefeated` resets to `false` and the resolved scenarios remain untouched (their `isCompleted`/`attemptState` are preserved; the player edits them manually to wrap up a retry).
- **Expert healing (`Curar`, FR-14–FR-18):** In Expert, an eligible player may deal themself one facedown encounter card to heal damage equal to the hero's REC while HP remains damaged. The first `Curar` use asks for `REC del héroe` and stores it in `heroeRec` for the rest of the run; later uses reuse it without asking again. Healing is clamped to printed HP (`min(printed HP, currentHp + REC)`) and repeated uses remain allowed while HP is still below printed HP, each paying the tabletop cost. There is no scenario gate and no per-scenario usage marker (non-linear campaign, D-173). Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. The heal never consumes randomness. Scenario changes, scenario reversion and campaign status reversion never reset or rewrite `heroeRec`; duplication and backup export/import preserve it.
- **Expert healing invalid input:** When `heroeRec` is not stored, a non-integer or `<= 0` REC is rejected with `Introduce un REC válido.` without saving or consuming randomness; a stored `heroeRec` is not asked again and is never rewritten on read.
- **Imported invalid `heroeRec`:** A 010 run whose player `heroeRec` is present but not a positive integer fails campaign 010 import validation and is discarded; valid runs still import and local data is untouched.

### Out of Scope

- Detailed victory/defeat conditions beyond Kingpin defeat.
- Campaign-specific reward/penalty card mechanics.
- Visual styling and aesthetics (defined in `visual_spec.md`).
- Persisting or modelling the physical facedown encounter card cost; only `currentHp` and the one-time per-player `heroeRec` record are tracked (D-171).
- Static hero REC values in the hero catalogue: REC is asked once per player per run and stored in `heroeRec` (D-171).

## 5. Closure

### Completion Criteria

- All FRs (FR-1 to FR-18) have passing unit tests.
- Each BR in `data_spec.md` has at least one testable condition verified.
- Scenario randomizer correctly selects 2 scenarios (or 1 with double step) (FR-2, FR-3).
- `assignedVillain` freezes on first attempt, not completion (FR-4).
- Villain selection mode is chosen at creation and immutable (FR-13); `ORDER` mode follows list order with a free choice between the last 2 (FR-5), `RANDOM` mode randomizes among free villains (FR-12).
- Kingpin unlock/lock conditions work correctly (FR-6, FR-7, FR-8), including re-lock on `FAILED` retry and on `isCompleted` revert.
- Mary checkboxes are independent; Rule 13 combination is documented (FR-9).
- Expert defeat progression displays the informational message without an extra `attemptState` advance (FR-10, D-88).
- Expert healing eligibility (non-linear, no scenario gate, no per-scenario usage marker), shared `Curar` confirmation/result lifecycle, `REC del héroe` input/persistence in `heroeRec`, damage-equal-to-REC healing clamped to printed HP, repeated uses while damaged, `heroeRec` reversion/duplication/backup/import handling and mapped Spanish copy are tested (feature 034, D-166, D-171, D-173).
- `heroeRec` is absent when never asked, is never rewritten on read, and invalid non-integer or non-positive values fail campaign 010 import validation.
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
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
