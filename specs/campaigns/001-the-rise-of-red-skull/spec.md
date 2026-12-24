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

- C001-FR-19: WHEN Scenario 3 (Taskmaster) is `CURRENT`, THEN THE SYSTEM SHALL enable the rescued ally management inside that scenario's success modal for all players; the player panel and run detail SHALL NOT render rescued ally controls or assigned allies until Scenario 3 is `SUCCESSFUL` (feature 029, D-143).
- C001-FR-20: WHEN a player adds a rescued ally in the Scenario 3 modal draft while Scenario 3 is `CURRENT`, THEN THE SYSTEM SHALL append that ally to the player's `rescuedAlly` array in the draft, up to a maximum of 4 allies per player, and persist the draft on confirming `Superado`.
- C001-FR-21: WHEN a player attempts to add an ally that is already assigned to another player in the draft, THEN THE SYSTEM SHALL disable that option, display which player currently holds that ally, and prevent the assignment without saving.
- C001-FR-22: WHEN a player removes a rescued ally in the Scenario 3 modal draft while Scenario 3 is `CURRENT`, THEN THE SYSTEM SHALL remove that ally from the player's `rescuedAlly` array in the draft. If the array becomes empty, it shall remain as `[]` (not `undefined`) when persisted.
- C001-FR-23: WHEN Scenario 3 is `PENDING`, `SUCCESSFUL`, or `FAILED`, THEN THE SYSTEM SHALL NOT render rescued ally controls; after success a read-only summary lists the recorded count and each player's assigned allies only when assigned. Retrying a `FAILED` Scenario 3 transitions it to `CURRENT`, re-enabling the modal path.
- C001-FR-24: THE SYSTEM SHALL display the warning message "Este aliado ya está seleccionado por otro jugador" in the Scenario 3 modal when an ally is selected by another player in the draft.

#### Obligation Management (Expert Mode)

- C001-FR-25: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL display the obligation management UI for each player on the player card, including an always-visible shared `Curar` button (`[data-role="expert-heal-panel"]` / `[data-action="heal"]`, feature 034); the button SHALL be disabled until Scenario 1 is `SUCCESSFUL` and a scenario from Scenario 2 onwards is `CURRENT` (feature 033, D-161; shared control extracted by feature 034).
- C001-FR-26: WHEN `campaignDifficulty` is `NORMAL`, THEN THE SYSTEM SHALL NOT display the obligation management UI (the `obligations` field remains as an empty array `[]`).
- C001-FR-27: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog (feature 034) explaining that a random unassigned obligation will be added and HP restored, with `Cancelar` and `Curar` actions; cancelling, pressing Escape or closing the dialog SHALL change nothing and consume no randomness (feature 033, D-161, D-162; shared dialog owned by feature 034, D-166).
- C001-FR-28: WHEN the player confirms `Curar`, THEN THE SYSTEM SHALL randomly select one unassigned obligation from the player's remaining obligation types (Algoritmo de Zola, Emergencia médica, Ley marcial, Propaganda antiheroica), add it to the player's `obligations` array, restore the hero's `currentHp` to the base HP value from the hero catalog (`heroData.heroePrintedHp`), persist the change, and show which obligation was added in the dialog (feature 033, D-162).
- C001-FR-29: IF the player's `currentHp` is already at or above `heroData.heroePrintedHp`, or is missing, THEN THE SYSTEM SHALL disable `Curar` and SHALL NOT add an obligation or change HP through it (feature 033, D-161).
- C001-FR-30: WHEN a player already has 4 obligations assigned, THEN THE SYSTEM SHALL keep the `Curar` button visible but disabled and show the text "Todas las obligaciones han sido añadidas al mazo del jugador"; no fifth obligation SHALL be added (feature 033, D-163).
- C001-FR-31: THE SYSTEM SHALL NOT allow a player to hold the same obligation type more than once. The same obligation type may be shared by multiple players. Terminal runs keep the obligation panel read-only with `Curar` disabled (feature 033, D-161, D-163).

#### Scenario Data Entry

- C001-FR-32: WHEN a scenario is `CURRENT`, THEN THE SYSTEM SHALL allow entry and editing of that scenario's option fields (`experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy`, `alliesRemovedFromCampaign`) only inside the scenario success modal, applying them to an in-memory draft that is discarded on `Cancelar` and persisted with the `SUCCESSFUL` result on confirmation (feature 029, D-140). WHEN the scenario is `SUCCESSFUL`, THEN THE SYSTEM SHALL show a read-only Spanish summary of recorded options; WHEN `PENDING` or `FAILED`, THEN THE SYSTEM SHALL show no option controls.
- C001-FR-33: WHEN a scenario is `PENDING`, THEN THE SYSTEM SHALL disable its data fields in the UI (and render none inline after feature 029).
- C001-FR-34: WHEN a scenario's status changes from `SUCCESSFUL` to `CURRENT`, THEN THE SYSTEM SHALL re-enable editing through the success modal with the stored data pre-filled and without changing any data. WHEN a scenario's status changes from `SUCCESSFUL` back to `PENDING`, THEN THE SYSTEM SHALL revert the associated fields of the reverted scenario to their default values and re-order remaining scenarios to maintain the invariant: all scenarios before `CURRENT` are `SUCCESSFUL`, and all scenarios after `CURRENT` are `PENDING`. Per-player fields revert ONLY when the scenario that grants them is the reverted one: `techUpgrade` (assigned after Scenario 1) becomes `undefined` when Scenario 1 reverts; `basicUpgrade` (assigned after Scenario 2) becomes `undefined` when Scenario 2 reverts, while a Scenario 4 revert re-evaluates `basicUpgrade.tier` (may revert from `IMPROVED` to `BASIC`, per the "Intermediate scenario revert and basicUpgrade" edge case) instead of undefined; `rescuedAlly` (assigned in Scenario 3) becomes `[]` when Scenario 3 reverts. Scenario-level fields of the reverted scenario (`experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy`, `alliesRemovedFromCampaign`) revert to their defaults. `obligations` are a campaign-level deck record and are NOT reverted by scenario reversion. Scenarios after the reverted scenario that were `SUCCESSFUL` are forced back to `PENDING` (their associated fields revert to defaults) as part of the cascade.

#### Experimental Weapons (Scenario 1 — Crossbones)

- C001-FR-35: WHEN Scenario 1 is `CURRENT`, THEN THE SYSTEM SHALL allow players to select 0 to 4 experimental weapons from the available options (Fusil láser, Escudo de energía, Servopuños, Exoarmadura) via checkbox group inside the scenario success modal; after success the summary lists assigned Spanish weapon names only when at least one weapon is assigned (feature 029, D-144).
- C001-FR-36: IF no weapons are selected, THEN THE SYSTEM SHALL store an empty array `[]` for `experimentalWeaponsAdded` and show no weapon summary in the run.

#### Delay Counters (Scenario 2 — Absorbing Man)

- C001-FR-37: WHEN Scenario 2 is `CURRENT`, THEN THE SYSTEM SHALL allow players to enter the number of delay counters on the main scheme via a numeric stepper (integer ≥ 0) inside the scenario success modal; the successful summary displays the recorded count. A higher value indicates a worse position for the players.
- C001-FR-38: IF the entered value is negative, THEN THE SYSTEM SHALL force it to 0. IF the value is a decimal, THEN THE SYSTEM SHALL round it to the nearest integer.

#### Arnim Zola Scenario Data (Scenario 4)

- C001-FR-39: WHEN Scenario 4 is `CURRENT`, THEN THE SYSTEM SHALL display in the scenario success modal a checkbox for `hydraPrisonDefeated` (default: `false`), a dynamic checkbox group for `playersEndedInHeroMode` labeled by each active player's hero name, and the other Scenario 4 options; after success a read-only summary shows the recorded values.
- C001-FR-40: WHEN a player number is entered in `playersEndedInHeroMode` that is outside the valid range (1..playerCount), THEN THE SYSTEM SHALL ignore that value.

#### Campaign Notes

- C001-FR-41: THE SYSTEM SHALL provide a free-form textarea labeled "Notas de campaña" for players to record campaign-related annotations. The field has a maximum length of 2000 characters.

#### Campaign Defeat (Expert) & Scenario 4 Engagement Data

- C001-FR-42: WHEN `scenario5` transitions to `FAILED` AND `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL transition campaign `status` to `LOST`, set `endDate` to the current date, and maintain all other scenario statuses and per-player data unchanged.
- C001-FR-43: WHEN the campaign `status` is reverted from `LOST` to `IN_PROGRESS`, THEN THE SYSTEM SHALL set `scenario5` from `FAILED` to `CURRENT`, clear `endDate` to `null`, and maintain all other scenario statuses and per-player data unchanged.
- C001-FR-44: WHEN Scenario 4 is `CURRENT`, THEN THE SYSTEM SHALL display inside the scenario success modal a dynamic checkbox group for `playersEngagedWithEnemy` labeled by each active player's hero name, with no selection by default; after success a read-only summary lists the recorded players.
- C001-FR-45: WHEN a player number is entered in `playersEngagedWithEnemy` that is outside the valid range (1..playerCount), THEN THE SYSTEM SHALL ignore that value.
- C001-FR-46: WHEN Scenario 4 is `CURRENT` and `hydraPrisonDefeated` is `false`, THEN THE SYSTEM SHALL offer up to 4 unique removed-ally options equal to every non-empty entry of each run player's hero `heroeSpecificAlly` list from the hero catalog, labeled and stored as the plain string `heroName - allyName`; heroes with an empty list or blank entry contribute no option (feature 029, D-145, D-149).
- C001-FR-47: WHEN `hydraPrisonDefeated` is `true`, THEN THE SYSTEM SHALL disable and clear `alliesRemovedFromCampaign` to an empty array `[]`, showing the existing warning if values were present; previously stored legacy strings are preserved for editing/removal while the prison is undefeated and displayed unchanged in read-only summaries.
- C001-FR-48: WHEN a removed ally entry's ally name matches a rescued ally present in any player's `rescuedAlly` array (including legacy rescued-ally key entries), THEN THE SYSTEM SHALL display a warning indicating that the ally has been removed from the campaign for the remainder.

#### Scenario Data Entry Instructions (step 1 copy)

- C001-FR-49: WHEN Scenario 1 is `CURRENT`, THEN the scenario success modal SHALL render the group heading "Armas experimentales" with the helper text "Marca cada accesorio de Armas experimentales que haya entrado en juego durante el escenario." above its checkboxes.
- C001-FR-50: WHEN Scenario 2 is `CURRENT`, THEN the scenario success modal SHALL render the helper text "Indica cuántos contadores de retraso quedan en el plan principal al ganar el escenario." next to the delay-counter control.
- C001-FR-51: WHEN Scenario 3 is `CURRENT`, THEN the scenario success modal SHALL render the helper text "Marca los aliados del conjunto de encuentro del Supervisor que rescató cada jugador. El total debe coincidir con la lista." and SHALL label each per-player checkbox group with `J{playerNumber} — {heroeName}`.
- C001-FR-52: WHEN Scenario 4 is `CURRENT`, THEN the scenario success modal SHALL render these headings and helper texts: "Cárcel de Hydra derrotada" with "Marca esta casilla si el plan secundario Cárcel de Hydra no está en juego al ganar. Solo entonces los jugadores en modo Héroe podrán sustituir su mejora básica por la superior."; "Jugadores que acabaron en modo Héroe" with "Marca los jugadores que acabaron el escenario con su identidad de Héroe activa."; "Jugadores enfrentados a un esbirro" with "Marca cada jugador que estuviera enfrentado a un enemigo al ganar. En Experto, recibirá una carta de encuentro en la preparación del escenario 5."; and "Aliados eliminados de la campaña" with "Marca los aliados que quedaron bajo la Cárcel de Hydra. No podrán incluirse en ningún mazo durante el resto de la campaña.".
- C001-FR-53: WHEN the campaign difficulty is `EXPERT` and the success modal renders the ending-HP fields, THEN the modal SHALL render the helper text "En Experto, indica la salud restante de cada superhéroe al ganar." above those fields.
- C001-FR-54: THE SYSTEM SHALL render every step-1 heading and helper text as static European Spanish copy derived from the rulebook instructions already captured by this spec, SHALL render each helper text inside an element with `data-role="scenario-instruction"` (ending-HP helper: `data-role="ending-hp-instruction"`), and SHALL NOT introduce a rule that the campaign does not define.

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/001-the-rise-of-red-skull/rulebook_es.pdf`, "Instrucciones para la campaña" for Scenarios 1–5 (the English rulebook is image-only, so the Spanish text is the only machine-readable source and could not be cross-checked against the English PDF). Victory instructions are applied in order only when the players win; a lost scenario may be reset and retried with no penalty. Every card added to a player's deck by a victory instruction must be written on the campaign sheet. Expert campaigns record each Superhero's remaining Health (capped at basic Health) together with the cards added, and exclude a defeated player from the Victory instructions. A defeated player (hero at 0 HP at victory) is excluded only from Victory instructions and rewards; they are not removed from the campaign and still count in scenario setup per-player totals (feature 046, F046-FR-019). The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Crossbones | Each player chooses one TECHNOLOGY upgrade from the "Hydra Campaign" set and adds it to their deck. Record the name of every EXPERIMENTAL accessory that entered play. Expert: record remaining Health and the added cards. | Tech upgrade draft (`techUpgrade`, C001-FR-08–C001-FR-10); `experimentalWeaponsAdded` (C001-FR-36). |
| 2 — Absorbing Man | Record the number of Acceleration counters on the main scheme. Each player may choose one "basic" ALTERATION upgrade, attach it to their Superhero card and add it to their deck. Expert: record remaining Health and the added cards. | `delayCountersOnMainScheme`; basic upgrade draft (`basicUpgrade`, C001-FR-14–C001-FR-16). |
| 3 — Taskmaster | Each player who rescued at least one Ally from the Overseer encounter set adds those Allies to their deck and records their names. Expert: record remaining Health and the added cards. | `rescuedAlliesCount`; `rescuedAlly` (C001-FR-19–C001-FR-23). |
| 4 — Arnim Zola | Each player engaged with an enemy must record it. If the Hydra Prison side scheme is still in play, record every Ally name under it; those Allies cannot be included in any deck for the rest of the campaign. If it is not in play, any player who has adopted their Hero identity may replace their "basic" ALTERATION upgrade with its "superior" version. Expert: record remaining Health and the added cards. | `playersEngagedWithEnemy` (C001-FR-44); `hydraPrisonDefeated` and `alliesRemovedFromCampaign` (C001-FR-46–C001-FR-48); `basicUpgrade.tier` re-evaluation (C001-FR-17–C001-FR-18). |
| 5 — Red Skull | Hydra is defeated and the players win the campaign; the conclusion is read outside the app. Expert: each player recorded as engaged with an enemy gives themself an encounter card at setup; if the players lose, they lose the campaign. | Campaign `status` becomes `COMPLETED`; the engagement notice is informational; an Expert loss becomes `LOST` (C001-FR-42). |

Consequences of recorded wins applied at later setups:

- The Acceleration counters recorded at Scenario 2 victory become X threat on the main scheme at Scenario 5 setup.
- Allies removed after Arnim Zola cannot be included in any deck for the rest of the campaign.
- In Expert, players recorded as engaged with an enemy at Scenario 4 victory receive an encounter card at Scenario 5 setup.
- Feature 039 renders these reward instructions in the success modal reward step and in the read-only `SUCCESSFUL` row summary (`F039-FR-016–021`, D-189, D-190), and records the Scenario 1 TECHNOLOGY and Scenario 2 basic ALTERATION upgrade choices in that reward step (D-191 / `F039-FR-025–027`). Per D-192, the reward step only restates the decisions and manual tabletop steps: bookkeeping recorded in step 1 and outcomes the app applies automatically are not repeated, so Scenarios 3 and 4 keep the single-step dialog.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- If a player does not select a tech/basic upgrade during the draft (e.g., chooses not to select), their upgrade field remains `undefined`.
- The `Curar` button is enabled only when Scenario 1 is `SUCCESSFUL`, a scenario from Scenario 2 onwards is `CURRENT`, the run is `IN_PROGRESS`, current HP is below printed HP and an unassigned obligation remains (feature 033, D-161). The button and dialog are the shared feature 034 control/dialog; campaign 001's eligibility, copy and obligation mutation are implemented by its registered Expert heal policy (`src/features/campaign-001/ui/expert-heal-policy.ts`, feature 034, D-168).
- If a player has all 4 obligations assigned, the `Curar` button remains visible but disabled and the informational text "Todas las obligaciones han sido añadidas al mazo del jugador" is shown (feature 033, D-163).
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
- Retrying a `FAILED` scenario sets it to `CURRENT`; while `FAILED`, its data fields stay locked but entered data is preserved. The rescued ally controls follow the same gating (available inside the Scenario 3 success modal only while Scenario 3 is `CURRENT` in an `IN_PROGRESS` run).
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

- All FRs (C001-FR-01 through C001-FR-54) have passing unit tests.
- Tech upgrade draft flow works correctly with 1–4 players, including edge cases (player skips, all selected).
- Basic upgrade draft flow works correctly with 1–4 players, including edge cases.
- Rescued ally uniqueness validation works across all players (no duplicates).
- Obligation management displays correctly in Expert mode and is hidden in Normal mode.
- `basicUpgrade.tier` transitions correctly between BASIC and IMPROVED based on Scenario 4 conditions, and is blocked in terminal states.
- Scenario-row options are editable only inside the scenario success modal while `CURRENT`; `SUCCESSFUL` rows show read-only Spanish summaries and `PENDING`/`FAILED`/terminal runs are read-only (feature 029).
- The campaign is lost (status `LOST`) in Expert when scenario5 becomes `FAILED`, and `LOST` → `IN_PROGRESS` reversion preserves per-player data and sets scenario5 back to `CURRENT`.
- Scenario 4 engagement and removed-allies fields are recorded and validated correctly, including specific-ally `heroName - allyName` options, legacy string preservation and the gating of `alliesRemovedFromCampaign` by `hydraPrisonDefeated`.
- Campaign notes textarea functions correctly.

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`005-campaign-run-detail`, `006-campaign-001-decisions`) |
| Implemented by | `005-campaign-run-detail`, `006-campaign-001-decisions` |
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
