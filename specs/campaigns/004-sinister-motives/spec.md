<!-- spec-meta
{"campaignId":"004","document":"spec"}
-->

# Sinister Motives — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the reputation track, community service cards, "Last Ones
> Standing" villain inheritance, Waking Nightmare threat inheritance,
> and Osborn Tech mechanics of the Sinister Motives campaign. The data model,
> UI mapping, and business rules go in `data_spec.md` (this directory);
> aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "Sinister Motives" campaign tracking experience: how the system manages the reactive reputation track (1-25 scale), community service card selection for scenarios 1-4, villain inheritance ("Last Ones Standing") from scenario 4 to 5, Osborn Tech random handicap unlocks, and Waking Nightmare threat inheritance from scenario 3 to 4. The campaign has 5 scenarios played in order, including Mysterio (Scenario 3), Sinister Six (Scenario 4), and Venom Goblin (Scenario 5). The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to see my reputation track update automatically so that I can track campaign progress.
- H3: As a player I want to select community service cards for each scenario so that the campaign log is accurate.
- H4: As a player I want to record Osborn Tech random handicaps based on reputation milestones.
- H5: As a player I want to be notified when I cross a reputation threshold so that I know new options are available.
- H6: As a player I want the reputation calculator to lock after completing a scenario so that my results are preserved.
- H7: As a player I want to record the villains in play at Scenario 4 victory so that the Scenario 5 setup adds the matching Sinister Assault minions.
- H8: As a player I want the threat on "Light at the End" (Scenario 4) to reflect the total Illusion cards recorded in "Waking Nightmare" (Scenario 3 victory).

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new Sinister Motives campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.
- FR-3b: WHEN `campaignDifficulty` is `EXPERT` and scenario 5 (Venom Goblin) is defeated by the villains (players fail the objective — the scenario reaches `FAILED`), THEN THE SYSTEM SHALL transition campaign `status` to `LOST` and set `endDate` to the current date. In `NORMAL` difficulty a scenario 5 `FAILED` is retryable per the common spec.

#### Reputation Track

- FR-4: THE SYSTEM SHALL compute `reputationTrackValue` as the sum of all `SUCCESSFUL` scenarios' calculator totals (victory points + condition checkboxes). Only `SUCCESSFUL` scenarios contribute to the track; `FAILED`, `CURRENT`, and `PENDING` scenarios do not contribute. Milestone unlocks are capped at 25 (excess is lost for unlock purposes), but the track value display shows the actual sum (may exceed 25).
- FR-5: WHEN the `reputationTrackValue` crosses a milestone threshold (Advantage levels 1, 5, 9, 13, 17, 21, 25; Handicap levels 1, 5, 9, 13, 17, 21, 25), THEN THE SYSTEM SHALL display a notification and open a pop-up detailing the unlock or penalty applied. Levels 5 and 25 on both sides are informational setup effects (no persisted field).
- FR-6: THE SYSTEM SHALL allow the reputation track value to exceed 25 in the calculator, but all milestone unlocks end at reputation level 25 (excess is lost for unlock purposes).
- FR-7: WHEN the `reputationTrackValue` drops below a previously crossed threshold, THEN THE SYSTEM SHALL reverse the corresponding milestone unlock and display a warning about game-state side effects (e.g., cards already added to decks).

#### Reputation Calculator

- FR-8: THE SYSTEM SHALL allow reputation calculator fields (victory points, condition checkboxes) to be edited only while the scenario status is `CURRENT`.
- FR-9: WHEN a scenario transitions from `CURRENT` to `SUCCESSFUL`, THEN THE SYSTEM SHALL lock all calculator fields and compute the scenario's contribution to the reputation track.
- FR-10: WHEN a scenario transitions from `SUCCESSFUL` back to `CURRENT`, THEN THE SYSTEM SHALL unlock calculator fields for editing. The reputation track is NOT recalculated at this point — it is recalculated only when the scenario becomes `SUCCESSFUL` again (FR-9). Per common spec reversion rules, campaign-specific data fields are NOT reset on SUCCESSFUL→CURRENT; they are simply unlocked for editing.
- FR-11: IF a scenario is `FAILED`, THEN THE SYSTEM SHALL exclude its calculator data from the reputation track computation.

#### Community Service Cards

- FR-12: THE SYSTEM SHALL allow community service card selection for scenarios 1-4 while the scenario status is `CURRENT`.
- FR-13: WHEN a community service card is selected for a scenario, THEN THE SYSTEM SHALL exclude that card from the available pool for all other scenarios (1-4).
- FR-14: THE SYSTEM SHALL provide a "Aleatorio" button that randomly selects one card from the computed available list. The button is always visible, even when only one card is available.
- FR-15: WHEN a community service card is changed to `undefined` after being set, THEN THE SYSTEM SHALL return the card to the available pool.
- FR-16: THE SYSTEM SHALL lock community service card fields when the scenario status is `SUCCESSFUL`, `PENDING`, or `FAILED`.

#### Last Ones Standing (Villain Inheritance)

- FR-17: THE SYSTEM SHALL allow selection of the villains in play for scenario 4 only while the scenario status is `CURRENT`. The available options are the 6 villains from `sinisterAssaultData.json`.
- FR-18: WHEN scenario 4 transitions from `CURRENT` to `SUCCESSFUL`, THEN THE SYSTEM SHALL lock the `lastOnesStanding` field. The recorded villain names are inherited to scenario 5 via direct reference.
- FR-19: THE SYSTEM SHALL enforce a maximum of 6 unique villains with no duplicates. Scenario 5 setup searches the Sinister Assault modular set for minions matching the recorded names (informational display only).

#### Osborn Tech Management

- FR-20: THE SYSTEM SHALL allow players to record an Osborn Tech attachment when the `reputationTrackValue` reaches a handicap threshold (levels 1, 13, or 21). The attachment is chosen AT RANDOM from `osbornTechData.json` via an "Aleatorio" button.
- FR-21: THE SYSTEM SHALL enforce a maximum of 3 unique Osborn Tech attachments with no duplicates.
- FR-22: WHEN the `reputationTrackValue` drops below an Osborn Tech threshold, THEN THE SYSTEM SHALL remove the highest-level Osborn Tech attachment first (level 21 before 13 before 1). If multiple attachments must be removed simultaneously, they are removed in descending level order. Reversions below level 1 remove all.

#### S.H.I.E.L.D. Tech Lifecycle

- FR-23: THE SYSTEM SHALL allow players to select a S.H.I.E.L.D. Tech card when the `reputationTrackValue` reaches level 1. The card is optional until added.
- FR-24: WHEN the `reputationTrackValue` drops below level 1, THEN THE SYSTEM SHALL remove the entire `shieldTech` field (set to `undefined`) for all players.
- FR-25: WHEN the `reputationTrackValue` reaches level 13, THEN THE SYSTEM SHALL automatically set `shieldTech.isUpgraded` to `true` for all players that have a S.H.I.E.L.D. Tech card.
- FR-26: WHEN the `reputationTrackValue` drops below level 13, THEN THE SYSTEM SHALL revert `shieldTech.isUpgraded` to `false` for all players.

#### Milestone Reversion Warnings

- FR-27: WHEN a milestone is reversed due to reputation drop, THEN THE SYSTEM SHALL display a warning listing the game-state side effects that require manual cleanup (e.g., removing card copies from decks).
- FR-28: THE SYSTEM SHALL clear `advantageAspectCard` and `planningAheadCard` fields when their corresponding milestones are reversed.

#### Campaign Reversion

- FR-29: WHEN the campaign status reverts from `COMPLETED` to `IN_PROGRESS`, THEN THE SYSTEM SHALL set the last scenario to `CURRENT`, clear `endDate` to `null`, and recalculate the reputation track. Scenario 5 has an optional Final Reputation Score record; on reversion the field is unlocked and its value preserved (per common reversion: `SUCCESSFUL` → `CURRENT` does not reset data). The track is recalculated from the remaining `SUCCESSFUL` scenarios.
- FR-30: WHEN the campaign status reverts from `ABANDONED` to `IN_PROGRESS`, THEN THE SYSTEM SHALL set the first non-`SUCCESSFUL` scenario to `CURRENT`, clear `endDate` to `null`, and recalculate the reputation track.

#### Scenario Retry (FAILED → SUCCESSFUL)

- FR-31: WHEN a `FAILED` scenario is retried and won (transitions from `FAILED` to `SUCCESSFUL`), THEN THE SYSTEM SHALL discard all scenario-specific data from the failed attempt (calculator fields, community service card, last ones standing villains, waking nightmare count) and replace with the new attempt's data. The new calculator data contributes to the reputation track.

#### Waking Nightmare (Threat Inheritance)

- FR-32: WHILE scenario 3 is `CURRENT`, THEN THE SYSTEM SHALL allow recording the total number of Illusion cards in all player decks in the `wakingNightmareCount` field (≥ 0, integer). The field is locked when scenario 3 transitions to `SUCCESSFUL`.
- FR-33: WHEN scenario 4 is in `CURRENT` status and scenario 3 is `SUCCESSFUL`, THEN THE SYSTEM SHALL display a read-only derived value: threat placed on the `La luz al final del túnel` side scheme = `wakingNightmareCount`. If scenario 3 is not `SUCCESSFUL`, the field shows `—` (no value). The player-facing label is `Amenaza en «La luz al final del túnel»` (D-195).

#### Final Reputation Score (Optional Record)

- FR-34: THE SYSTEM SHALL provide an optional single numeric input for scenario 5 that records the FINAL reputation track position — the cumulative total reached on the track (scenarios 1–4 contributions), capped at 25. WHEN scenario 5 transitions from `CURRENT` to `SUCCESSFUL` and a value is present, THEN THE SYSTEM SHALL lock the field. The value is a campaign-log record of the campaign outcome; it does NOT contribute to the reputation track (no double counting).
- FR-35: The `finalReputationScore` field SHALL be optional and editable only while scenario 5 is `CURRENT`. If left empty, nothing is persisted. Values are clamped to 0–25.

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/004-sinister-motives/rulebook_en.pdf`, Victory instructions for Scenarios 1–5. Victory instructions apply only when the players win; a lost scenario may be reset and retried with no penalty. After every win the group calculates its reputation from the Conditions section and marks that many nodes on the reputation track; Expert campaigns record each identity's remaining hit points (capped at base hit points) and exclude a defeated player from the Victory steps. The campaign log names these records "Community Service — Victory for Scenarios #1-4", "Waking Nightmare — Victory for Scenario #3", "Last Ones Standing — Victory for Scenario #4" and "Final Reputation Score — Victory for Scenario #5".

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Sandman | Calculate the group's total reputation from the Conditions, then mark that number of nodes. If a Campaign - Community Service side scheme is in the victory display, record its title. Expert: record remaining hit points. | `reputationCalculator` of scenario 1 (FR-4–FR-11); community service selection (FR-12–FR-16). |
| 2 — Venom | Same as Scenario 1. | Same as Scenario 1. |
| 3 — Mysterio | Same as Scenario 1, plus: count the total number of Illusion cards in all player decks and record that number in the Waking Nightmare section. After the scenario ends, remove all encounter cards from the deck, hand and discard pile. | `wakingNightmareCount` (FR-32); the removal is tabletop cleanup. |
| 4 — Sinister Six | Same as Scenario 1, plus: in the Last Ones Standing section, record the name of each villain in play. | `lastOnesStanding` (FR-17–FR-19). |
| 5 — Venom Goblin | The players win the campaign. Optional: calculate the group's reputation from the Conditions and record the number of marked nodes as the Final Reputation Score. Expert: if the players lose, the campaign is lost. | Campaign `status` becomes `COMPLETED`; `finalReputationScore` (FR-34–FR-35); an Expert loss becomes `LOST` (FR-3b). |

Reputation Conditions counted at every victory: +X for victory points in the victory display (X = total victory points), +1 no minions in play, +1 no side schemes in play, +1 no threat on the main scheme, +1 fewer than 1 acceleration token in play, +1 no defeated identities.

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/004-sinister-motives/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5 (`Veneno`, `Mysterio`, `Los Seis Siniestros`, `Duende Veneno`): each player may deal themself N facedown encounter cards from the encounter deck to set their hit point dial to their identity's printed hit point value, where N = 1 in Scenario 2, 2 in Scenarios 3 and 4, and 3 in Scenario 5. Each scenario records heal usage in `scenarios[key].healedPlayers`; developer decisions D-166, D-170 and D-173 apply.

- FR-36: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` panel/button (feature 034) on each Expert player card (`[data-role="expert-heal-panel"]` / `[data-action="heal"]`). `NORMAL` runs SHALL hide the Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (D-166).
- FR-37: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` list (D-173).
- FR-38: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the scenario-specific explanation (exact Spanish copy in `data_spec.md`) without writes or randomness. Cancelling, pressing Escape or the native cancel event SHALL change nothing (D-166).
- FR-39: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, append the player number to the active scenario's `healedPlayers`, restore the player's `currentHp` to printed HP, persist the run in one write, and show the scenario-specific result only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on domain refusal the shared dialog SHALL show the mapped Spanish message (D-166, D-170).
- FR-40: Each Expert heal SHALL restore the hero's `currentHp` to its full printed HP, SHALL be allowed at most once per player per scenario setup (recorded in that scenario's `healedPlayers`), and SHALL NOT use random selection; the policy SHALL never call the injected random port. The tabletop cost — dealing 1, 2 or 3 facedown encounter cards to the player depending on the scenario — is described in the dialog copy and is not otherwise persisted (D-170).
- FR-41: `scenarios[key].healedPlayers` SHALL be an optional additive field on every Sinister Motives scenario entry (including `scenario5`), defaulting to `[]` when missing and never rewritten on read. The field SHALL require no persisted-shape, IndexedDB schema or backup format version bump; existing runs remain readable and backup/import round-trips the field (D-170).

#### Step-1 Instructions (scenario success modal)

- FR-42: WHEN Scenarios 1–4 are `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="reputation-calculator-group"`) with the legend `Reputación del escenario`, then a helper paragraph (`data-role="scenario-instruction"`) with the exact text `Anota los Puntos de Victoria de la zona de victoria y marca cada condición que se cumpla para calcular la reputación del grupo.`; the victory-points input, the five condition checkboxes and the derived reputation total SHALL live inside it.
- FR-43: WHEN Scenarios 1–4 are `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="community-service-group"`) with the legend `Servicios comunitarios`, then a helper paragraph with the exact text `Elige en la lista el Plan secundario del conjunto «Campaña – Servicios comunitarios» que esté en la zona de victoria. La lista solo muestra los que no se hayan elegido en otros escenarios.`; the select and `Aleatorio` button SHALL live inside it.
- FR-44: WHEN Scenario 3 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="waking-nightmare-group"`) with the legend `Pesadilla viviente`, then a helper paragraph with the exact text `Cuenta el total de cartas de Ilusión que haya en los mazos de los jugadores y anota esa cifra.`; the integer input (`aria-label` `Pesadilla viviente`) and stepper buttons SHALL live inside it.
- FR-45: WHEN Scenario 4 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="light-at-end-group"`) with the legend `La luz al final del túnel` and the helper text `La Amenaza inicial de este Plan secundario es la cifra anotada en «Pesadilla viviente» al ganar el escenario 3.`, plus a `fieldset` (`data-role="last-ones-standing-group"`) with the legend `Últimos en pie` and the helper text `Anota los nombres de todos los Villanos que estén en juego al ganar el escenario.`; the derived-threat field, villain list, villain select and add/remove buttons SHALL live inside their groups.
- FR-46: WHEN Scenario 5 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="final-reputation-group"`) with the legend `Reputación final` and the helper text `Opcional: consulta la sección «Condiciones» y anota el número de casillas tachadas del medidor de reputación.`; the optional score input (`aria-label` `Puntuación de reputación final`) and clear button SHALL live inside it, while the inherited `Últimos en pie` read-only record SHALL stay outside the group.
- FR-47: Player-facing labels SHALL use the rulebook Spanish names: `Pesadilla viviente` for `wakingNightmareCount` (including its validation message and summary) and `Amenaza en «La luz al final del túnel»` for the derived threat. The helper paragraphs SHALL derive only from the "Scenario Rewards" table and the Conditions box, introducing no new rule (D-195). Expert ending HP uses the shared helper from feature 029 (D-193).

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- When the reputation track reaches exactly 25, the calculator continues to function but no further milestone unlocks are possible. The track value display shows the actual sum (may exceed 25) but milestone markers stop at 25.
- If a `FAILED` scenario is retried and won, its calculator data from the failed attempt is discarded. Only the data from the `SUCCESSFUL` attempt contributes to the track.
- If the community service card dataset fails to load, the dropdown is empty and the "Aleatorio" button is disabled. The player can proceed without selecting a card (the field is optional).
- If `shieldTech` has not been added yet and the track crosses level 13, `isUpgraded` has no effect. It only applies to players that already have a S.H.I.E.L.D. Tech card.
- When a campaign is abandoned or manually completed, `osbornTechAdded` entries persist at the campaign level (they are not cleared by abandonment).
- Osborn Tech selection is random: the "Aleatorio" button picks one attachment uniformly from `osbornTechData.json`. The player may re-roll before recording, but once recorded the attachment is set for that threshold.
- Osborn Tech recording is mandatory per the game rules (levels 1, 13, 21) but the app permits **deferring** the random selection: while a threshold is crossed and unrecorded, the dropdown/"Aleatorio" button remain available and a persistent indicator invites the player to record it. If `osbornTechData.json` fails to load, the dropdown is empty and the "Aleatorio" button is disabled; recording can be deferred to a later session.
- Waking Nightmare: the count is a free integer input (0+) labeled `Pesadilla viviente`. A non-numeric value is rejected by the UI. There is no +1 attack/scheme modifier (removed: rulebook has no such mechanic).
- "Last Ones Standing": all 6 villains may be in play at victory; duplicates are rejected. Scenario 5 only displays the list; no minion-resolve action is required by the system.
- Manual campaign completion while a scenario is `CURRENT`: the CURRENT scenario automatically becomes `SUCCESSFUL` — its calculator contribution is computed and locked, and its community service card is locked. `PENDING` scenarios remain `PENDING`.
- Expert Scenario 5 defeat: players losing the final scenario (Venom Goblin) on Expert difficulty transitions the campaign to `LOST` and sets `endDate` (FR-3b). On Normal difficulty the scenario is retryable.
- **Expert healing (`Curar`, FR-36–FR-41):** In Expert, each player may deal themself the scenario's facedown encounter cards once per scenario setup to restore their hero's `currentHp` to printed HP (1 card in Scenario 2, 2 in Scenarios 3–4, 3 in Scenario 5); the use is recorded in that scenario's `healedPlayers`. Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. Resetting a scenario to `PENDING` clears `healedPlayers`; reopening `SUCCESSFUL` to `CURRENT` preserves it. Healing never uses randomness, and the dealt encounter cards are a tabletop cost not otherwise persisted.
- **Imported `healedPlayers`:** A 004 run whose `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values is invalid on import; it is discarded with the discarded-run count, valid runs are still imported, and local data is untouched.

### Out of Scope

- Visual styling and aesthetics (defined in `visual_spec.md`).
- SHIELD Tech selection helper function (defined by the feature spec `specs/009-campaign-004-shield-tech/spec.md`, not by this campaign spec).
- Minion resolution during Scenario 5 setup (the "Last Ones Standing" names are informational; the player physically adds the minions to the encounter deck).
- Tabletop effects of Expert healing (the facedown encounter cards dealt from the encounter deck) — only per-scenario `healedPlayers` usage is persisted (D-170).

## 5. Closure

### Completion Criteria

- All FRs (FR-1 to FR-47) have passing unit tests.
- Calculator editability rules verified: editable in CURRENT, locked in SUCCESSFUL.
- Reputation track computation verified: only SUCCESSFUL scenarios contribute, capped at 25 for unlocks.
- Milestone notification and pop-up verified on threshold crossing.
- Community service card uniqueness verified across scenarios 1-4.
- Osborn Tech random selection verified (Aleatorio button + re-roll before recording).
- Waking Nightmare → Light at the End threat inheritance verified.
- Last Ones Standing villain list inherited from scenario 4 to 5 verified.
- Final Reputation Score optional record (final cumulative track position, capped at 25) verified.
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, full printed-HP restoration, once-per-player-per-scenario limit, `healedPlayers` persistence, reversion/duplication/backup/import handling, and scenario-specific Spanish copy verified (feature 034, D-166, D-170, D-173).

### Open Questions

- [RESOLVED] Reputation milestone level-by-level breakdown: now sourced from `reputationAdvantegesData.json` (Advantage levels 1, 5, 9, 13, 17, 21, 25) and `reputationDisadvantages.json` (Handicap levels 1, 5, 9, 13, 17, 21, 25). Osborn Tech is a right-side Handicap (levels 1, 13, 21), random selection.
- [RESOLVED] Osborn Tech dataset: `osbornTechData.json` created with the 6 attachments.
- [RESOLVED] Sinister Six villain list: backed by `sinisterAssaultData.json`.
- [RESOLVED] SHIELD Tech and Community Service datasets exist (`shieldTechData.json`, `communityServiceData.json`).
- [RESOLVED] Complete reputation milestones JSON for exact level-by-level left/right split: the two JSON sources above are authoritative; the visual track layout in the UI must mirror them.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`009-campaign-004-shield-tech`, `010-campaign-004-run-detail`, `011-campaign-004-reputation`) |
| Implemented by | `009-campaign-004-shield-tech`, `010-campaign-004-run-detail`, `011-campaign-004-reputation` |
| Pending verification | — |
| Last reviewed | 2026-12-09 |
<!-- END GENERATED: implementation-status -->
