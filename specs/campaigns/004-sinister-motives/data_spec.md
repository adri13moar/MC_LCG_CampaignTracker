<!-- spec-meta
{"campaignId":"004","document":"data_spec"}
-->

# Sinister Motives Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `specs/campaigns/004-sinister-motives/spec.md` and aesthetics go in
> `specs/campaigns/004-sinister-motives/visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, dynamic reputation track logic, and business rules for "Sinister Motives" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/004-sinister-motives/` — `rulebook_en.pdf` (publication name `sm.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `cl.pdf`), and `campaign-sheet_es.pdf`.
- The campaign has 5 scenarios played in order: Scenario 1 → Scenario 2 → Scenario 3 (Mysterio) → Scenario 4 (Sinister Six) → Scenario 5 (Venom Goblin).
- Reputation track is a vertical scale from 1 to 25. Positive rewards (Advantage) appear on the left side; negative penalties (Handicap) appear on the right side. As reputation improves, the player draws more enemy attention. Osborn Tech is a right-side Handicap (random selection).
- Community Service cards are used in scenarios 1–4. Each scenario may use one unique card (optional — players may not have passed the side scheme).
- "Last Ones Standing": villains in play at Scenario 4 victory are recorded and inherited to Scenario 5 (Sinister Assault minions with matching names are shuffled in).
- "Waking Nightmare" (`Pesadilla viviente`): Scenario 3 victory records the total number of Illusion cards in all player decks; Scenario 4 setup places that amount of threat on the `La luz al final del túnel` side scheme.
- Scenario 5 records an optional **Final Reputation Score** (the final cumulative track position, capped at 25). It is a campaign-log record of the outcome; it does not contribute back to the track.
- The reputation track is **automatically computed** — it is not directly editable by the user. It is recalculated only when a scenario transitions `CURRENT` → `SUCCESSFUL` (on `SUCCESSFUL` → `CURRENT` reversion it is NOT recalculated; see "Scenario Data Reversion"), never while a scenario remains `SUCCESSFUL`.
- Scenario data follows the common editability rules in `specs/campaigns/data_spec.md`: editable when `CURRENT`, locked when `SUCCESSFUL`, `PENDING`, or `FAILED`.
- When the campaign transitions to `COMPLETED`, any `CURRENT` scenario automatically becomes `SUCCESSFUL` (its calculator contribution is computed and locked, and its community service card is locked). When the campaign transitions to `ABANDONED`, all non-`SUCCESSFUL` scenarios become `PENDING`.
- Player configuration, campaign difficulty, and scenario difficulty rules per `specs/campaigns/data_spec.md`.
- Expert healing follows the campaign rulebook Expert Campaign Only setup instructions for Scenarios 2–5 (`Veneno`, `Mysterio`, `Los Seis Siniestros`, `Duende Veneno`): each player may deal themself 1, 2 or 3 facedown encounter cards (1 in Scenario 2, 2 in Scenarios 3–4, 3 in Scenario 5) from the encounter deck to set their hit point dial to their identity's printed hit point value. Heal usage is recorded per scenario in the optional additive `healedPlayers` field (D-166, D-170, D-173).

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | Follows the common rule: editable while `CURRENT`, locked when `SUCCESSFUL`, `PENDING` or `FAILED`. | `[BASE RULE, aligned]` |
| Reversion | The reputation track is recalculated only on `CURRENT → SUCCESSFUL`; on `SUCCESSFUL → CURRENT` values are preserved and not recalculated. | `[BASE RULE, aligned]` |
| Final reputation | `finalReputationScore` is a campaign-log record and never contributes back to the track. | `[BASE RULE, aligned]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

// --- S.H.I.E.L.D. Tech ---

export type ShieldTechCard = string; // Card ID (setNumber) from shieldTechData.json

export interface ShieldTechItem {
  cardId: ShieldTechCard;        // Selected S.H.I.E.L.D. Tech card
  isUpgraded: boolean;           // Automatically set to true when reputationTrackValue >= 13; reverted to false when reputationTrackValue < 13
}

// --- Osborn Tech (right-side Handicap; random selection) ---

export type OsbornTechCard = string; // Card ID (setNumber) from osbornTechData.json

// --- Sinister Assault villains (inherited from Scenario 4 to 5) ---

export type SinisterAssaultVillain = string; // Villain name from sinisterAssaultData.json

// --- Community Service Cards ---

export type CommunityServiceCard = string; // Card ID from communityServiceData.json

// --- Per-player specific extensions ---

interface SinisterMotivesPlayerSpecificData {
  shieldTech?: ShieldTechItem;            // Unlocked at reputation level 1. Optional until added; once added, removed if reputationTrackValue drops below 1.
  advantageAspectCard?: string;            // Unlocked at reputation level 9. Free text, max 50 characters.
  planningAheadCard?: string;       // Unlocked at reputation level 17. Free text, max 50 characters.
}

// Full Player Interface combining common and specific data
export interface SinisterMotivesPlayerData extends CommonPlayerData, SinisterMotivesPlayerSpecificData {}

// --- Scenario Data ---

// Scenarios 1-4: Reputation Calculator (editable when CURRENT; values locked and track computed when SUCCESSFUL)
export interface ScenarioReputationCalculator {
  victoryPoints: number;                  // Integer >= 0. Default: 0. Points in the victory display. Non-integer values (e.g. 3.5) are rejected by the UI with an error message.
  noMinionsInPlay: boolean;               // +1 point. No Minions in play. Default: false.
  noSideSchemesInPlay: boolean;           // +1 point. No Side Schemes in play. Default: false.
  noMainSchemeThreat: boolean;            // +1 point. No Threat on the main scheme. Default: false.
  under18AccelerationTokens: boolean;     // +1 point. Fewer than 1 acceleration token in play (the historical key name keeps the misread "18"; the printed condition is one acceleration-token icon). Default: false.
  noHeroDefeated: boolean;                // +1 point. No Hero has been defeated. Default: false.
}

// Scenario 1
export interface Scenario1Data extends ScenarioEntry {
  communityServiceCard?: CommunityServiceCard; // Community Service card that appeared in this scenario. Optional (player may not have passed the side scheme). Unique across scenarios 1-4.
  reputationCalculator: ScenarioReputationCalculator; // Created at run creation for all scenarios.
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 2
export interface Scenario2Data extends ScenarioEntry {
  communityServiceCard?: CommunityServiceCard; // Optional. Unique across scenarios 1-4.
  reputationCalculator: ScenarioReputationCalculator;
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 3 (Mysterio)
export interface Scenario3Data extends ScenarioEntry {
  communityServiceCard?: CommunityServiceCard; // Optional. Unique across scenarios 1-4.
  reputationCalculator: ScenarioReputationCalculator;
  wakingNightmareCount: number;           // Integer >= 0. Total number of Illusion cards in all player decks, recorded at scenario 3 victory ("Waking Nightmare"). Default: 0. Consumed in scenario 4 setup (threat on the `La luz al final del túnel` side scheme). No difficulty modifiers.
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 4 (The Sinister Six)
export interface Scenario4Data extends ScenarioEntry {
  communityServiceCard?: CommunityServiceCard; // Optional. Unique across scenarios 1-4.
  reputationCalculator: ScenarioReputationCalculator;
  lastOnesStanding: SinisterAssaultVillain[];  // Default: []. Max 6. No duplicates. Villain names in play at scenario 4 victory. Backing dataset: sinisterAssaultData.json. Inherited to scenario 5 (informational display of matching Sinister Assault minions).
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 5 (Venom Goblin) — optional Final Reputation Score calculator.
export interface Scenario5Data extends ScenarioEntry {
  finalReputationScore?: number;              // Optional. FINAL reputation track position — the cumulative total reached (scenarios 1-4 contributions), capped at 25. Campaign-log record of the outcome; does NOT contribute to the reputation track. Default: undefined (not filled).
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario, including scenario5; never rewritten on read.
}

// --- Full Campaign State Schema ---

export interface SinisterMotivesCampaignState extends CommonCampaignState {
  campaignName: "Sinister Motives";
  players: SinisterMotivesPlayerData[];
  scenarios: Record<string, ScenarioEntry>; // Keys: "scenario1".."scenario5". Each entry IS the corresponding typed field below (same object reference, NOT a duplicate store). The authoritative status lives on the scenario entry.

  // Scenario data — the typed fields and the `scenarios` map entries are the same objects.
  scenario1: Scenario1Data;
  scenario2: Scenario2Data;
  scenario3: Scenario3Data;
  scenario4: Scenario4Data;
  scenario5: Scenario5Data;

  // Reputation Mechanics
  // NOTE: reputationTrackValue is NOT persisted. It is computed at runtime from SUCCESSFUL scenarios' calculator data.
  osbornTechAdded: OsbornTechCard[];      // Max 3. Right-side Handicap unlocks at reputation levels 1, 13, and 21. No duplicates. Chosen AT RANDOM. Array preserves insertion (threshold) order: level 1 first, 13, 21 last. Removed by unlock level order (highest level first) when track drops below threshold.

}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `SinisterMotives` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

### Field Specifications & User Interface (UI) Mapping

#### Player Data Extensions (Player Table)

For each active player (1 to 4), the following fields are added to their player profile:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `shieldTech.cardId` + `shieldTech.isUpgraded` | Object (optional) | Selected S.H.I.E.L.D. Tech card and its upgraded state. Optional until added. If `reputationTrackValue` drops below 1, the entire `shieldTech` field is removed (set to `undefined`). `isUpgraded` is set automatically to `true` when `reputationTrackValue >= 13` for ALL players **that have a S.H.I.E.L.D. Tech card**, and reverted to `false` when `reputationTrackValue < 13`. If a player adds their card while the track is already `>= 13`, `isUpgraded` is set to `true` immediately at addition time. Shows persistent indicator (badge) until card is selected after level 1 unlock. | Tecnologías de S.H.I.E.L.D. | Assisted draft defined by `specs/009-campaign-004-shield-tech/spec.md`: 3 random offers per player from the shared pool, choose 1 or none, reroll with `Aleatorio`, reopen with recalculation. Read-only indicator "MEJORADO" when upgraded. Draft is disabled until reputation level 1 is reached. Persistent badge indicator shown when level 1 is reached but no card selected. |
| `advantageAspectCard` | String (optional) | Free text entry for the Advantage aspect card. Max 50 characters. Cleared on milestone reversion. A warning is shown to the player to manually remove card copies from their deck. | Aspecto de ventaja | Free Text Input (max 50 chars). Disabled until reputation level 9 is reached. |
| `planningAheadCard` | String (optional) | Free text entry for the Planning Ahead card. Max 50 characters. Cleared on milestone reversion. A warning is shown to the player to manually remove the card from their deck. | Planificación preventiva | Free Text Input (max 50 chars). Disabled until reputation level 17 is reached. |

#### Interactive Reputation Track Widget (Reputation Gauge)

A visual vertical scale representing scores from 1 to 25, faithful to the physical campaign log. Positive rewards (Advantage) are displayed on the left side; negative penalties (Handicap) are displayed on the right side. The track is **automatically computed** — it is not directly editable by the user. It is recalculated only when a scenario transitions from CURRENT to SUCCESSFUL (on `SUCCESSFUL` → `CURRENT` reversion it is NOT recalculated; see "Scenario Data Reversion"), never while a scenario remains SUCCESSFUL.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `reputationTrackValue` | Integer (0+) | Computed at runtime. Sum of all `SUCCESSFUL` scenarios' calculator totals. Milestone unlocks are capped at 25 (excess is lost for unlock purposes), but the track value display shows the actual sum (may exceed 25). Not persisted. Visually highlights all unlocked Advantage thresholds (left) and Penalty thresholds (right). Default: 0 (no scenarios completed). | Reputación | Read-only vertical track widget |

#### Osborn Tech Management ("Tecnologías de Osborn" — Right-side Handicap, random)

Right-side Handicap. When reputation crosses level 1, 13, or 21, the player MUST choose one Osborn Tech attachment AT RANDOM per the game rules. The options come from `osbornTechData.json`. The app permits deferring this random selection while the run is active: a persistent indicator invites the player to record the attachment until it is done; it does not make the rule optional. If the dataset fails to load, recording is deferred (the field is not a blocker).

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `osbornTechAdded` | Array\<String\> (setNumber) | Osborn Tech attachments added to the campaign. Max 3 entries. Right-side Handicap unlocks at reputation levels 1, 13, and 21. No duplicates allowed. Chosen AT RANDOM via an "Aleatorio" button; the player may re-roll before recording, but once recorded the attachment is set for that threshold; deferred recording is allowed (see section rules). Array order = threshold insertion order (level 1 first, then 13, then 21 — thresholds are crossed monotonically), so the highest-level attachment is always the LAST element. Removed by unlock level order (highest level first: 21 before 13 before 1 = removal from the end of the array). If multiple attachments must be removed simultaneously, they are removed in descending level order (from the end). | Tecnologías de Osborn | Dynamic list with add button; "Aleatorio" button + dropdown filtered to exclude already-selected attachments. Add button disabled when max 3 reached or when corresponding threshold not yet reached. |

**Option Display Labels (ES):**

- `1` → Cañón de antebrazo
- `2` → Botas iónicas
- `3` → Blindaje cinético
- `4` → Malla de necarbono
- `5` → Guantelete con pinchos
- `6` → Visor de localización

#### Scenario 1-4: Community Service Cards (Servicios Comunitarios)

For each scenario (1-4), a dropdown to select the Community Service card that appeared. Cards are unique across scenarios — once selected, a card is excluded from all other scenario dropdowns via runtime computation (not persisted). Two selection modes: manual (player chooses) or randomizer (app selects from available cards). The "Aleatorio" button is always visible — the player must always press it to trigger random selection, even when only one card is available.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1.communityServiceCard` | Enum (optional) | Community Service card for Scenario 1. Optional (player may not have passed the side scheme). Unique across scenarios 1-4. Can be changed to `undefined` after being set (card returns to available pool). Editable only when `CURRENT`. | Carta de Servicio Comunitario (Escenario 1) | Dropdown + "Aleatorio" button (always visible) |
| `scenario2.communityServiceCard` | Enum (optional) | Community Service card for Scenario 2. Optional. Unique across scenarios 1-4. Editable only when `CURRENT`. | Carta de Servicio Comunitario (Escenario 2) | Dropdown + "Aleatorio" button (always visible) |
| `scenario3.communityServiceCard` | Enum (optional) | Community Service card for Scenario 3. Optional. Unique across scenarios 1-4. Editable only when `CURRENT`. | Carta de Servicio Comunitario (Escenario 3) | Dropdown + "Aleatorio" button (always visible) |
| `scenario4.communityServiceCard` | Enum (optional) | Community Service card for Scenario 4. Optional. Unique across scenarios 1-4. Editable only when `CURRENT`. | Carta de Servicio Comunitario (Escenario 4) | Dropdown + "Aleatorio" button (always visible) |

#### Scenario 1-4: Reputation Calculator

Reactive calculator per scenario (1–4). Scenario 5 has NO calculator; it offers the optional Final Reputation Score record. No submit button — the track updates automatically when any calculator field changes. Calculator fields are editable only when the scenario status is `CURRENT`. When the scenario transitions to `SUCCESSFUL`, all calculator fields are locked and the scenario's contribution to the reputation track is computed. Recalculations only apply to scenarios with status `SUCCESSFUL`.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarioN.reputationCalculator.victoryPoints` | Integer >= 0 | Victory points in the victory display. Default: 0. Non-integer values are rejected by the UI with an error message. Editable only when `CURRENT`. | "Puntos de Victoria en la zona de victoria" | Number Input (integer only, rejects non-integer values) |

**Condition Checkboxes (+1 point each):**

| Technical Key | Default | UI Label (ES) |
|---|---|---|
| `scenarioN.reputationCalculator.noMinionsInPlay` | false | No hay Esbirros en juego |
| `scenarioN.reputationCalculator.noSideSchemesInPlay` | false | No hay Planes secundarios en juego |
| `scenarioN.reputationCalculator.noMainSchemeThreat` | false | "No hay Amenaza sobre el Plan principal" |
| `scenarioN.reputationCalculator.under18AccelerationTokens` | false | "Hay menos de 1 ficha de Aceleración en juego" |
| `scenarioN.reputationCalculator.noHeroDefeated` | false | Ningún Superhéroe ha sido derrotado |

#### Scenario 3: Waking Nightmare ("Pesadilla viviente") → Scenario 4

At Scenario 3 victory the player records the total number of Illusion cards in all player decks. Scenario 4 setup displays the derived threat on `La luz al final del túnel`.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario3.wakingNightmareCount` | Integer >= 0 | Total number of Illusion cards in all player decks ("Waking Nightmare"). Default: 0. No difficulty modifiers (removed). Consumed in Scenario 4 setup. Editable only when `CURRENT`. NOT reset on `SUCCESSFUL` → `CURRENT` reversion, nor when reopened via `FAILED` → `CURRENT` before a retry (per common reversion rules — the failed attempt's data is preserved while replaying); discarded (reset to 0) on a full revert to `PENDING` or when a `FAILED` attempt is retried and a new result is recorded (see `Scenario Retry (FAILED → SUCCESSFUL)`). | Pesadilla viviente | Number Input with +/- buttons (integer only, min 0) |
| `scenario4.lightAtTheEndThreat` | Integer (derived) | Read-only threat placed on the `La luz al final del túnel` side scheme at Scenario 4 setup = `wakingNightmareCount`. Only shown when Scenario 3 is `SUCCESSFUL` AND scenario 4 is `CURRENT` (per FR-33). Otherwise shows `—`. Derived at runtime; not persisted (absent from the `Scenario4Data` interface by design). | `Amenaza en «La luz al final del túnel»` | Read-only Numeric Display |

#### Scenario 4: Last Ones Standing

A block of addable/removable fields. The user records which villains are in play at Scenario 4 victory (`CURRENT` only). Villains are inherited to Scenario 5 via `scenario4.lastOnesStanding`.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4.lastOnesStanding` | Array\<String\> (villain names) | Villain names in play at Scenario 4 victory. Default: `[]`. Max 6. No duplicates. Backing dataset: `sinisterAssaultData.json` (Doctor Octopus, Electro, Hobgoblin, Kraven the Hunter, Scorpion, Vulture). Inherited to Scenario 5 (informational display: Scenario 5 setup searches the Sinister Assault modular set for minions matching these names). Cards can be added during `CURRENT` state only. When scenario transitions to `SUCCESSFUL`, the field is locked. | Últimos en pie | Dynamic list with add button + remove button per villain; dropdown filtered to exclude already-selected villains. Add button disabled during `PENDING` or `SUCCESSFUL` state.

#### Scenario 5: Final Reputation Score (Optional Record)

Scenario 5 has NO reputation calculator. It records an OPTIONAL Final Reputation Score — the final cumulative track position (capped at 25) — as a campaign-log outcome, matching the physical sheet's "Puntuación de reputación final". It does not contribute back to the track.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario5.finalReputationScore` | Integer (0-25) | Optional. FINAL reputation track position reached (cumulative total from scenarios 1-4, capped at 25). Campaign-log record of the outcome; does NOT contribute to the reputation track. If left empty, nothing is persisted. Clamped to 0-25. Editable only when `CURRENT`; locked when `SUCCESSFUL`. | Puntuación de reputación final | Number Input / Stepper (+ / -) with clear option (optional) |

#### Scenarios 2-5: Expert Healing (`Curar`)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].healedPlayers` | Array\<Integer\> | Internal persisted record (not directly edited). Player numbers (1–4) that already used Expert healing during this scenario's setup; valid unique integer values, missing reads as `[]`, reads filter to active players (1..`playerCount`) and never rewrite the stored array; stored per scenario including `scenario5`. Drives `Curar` availability. | — | Internal persisted record (not directly edited) |

#### Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-36–FR-41) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the scenario-specific explanation (the player deals that many facedown encounter cards from the encounter deck on the tabletop):

- Scenario 2 (`Veneno`): `Recibe 1 carta de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.`
- Scenarios 3 and 4 (`Mysterio`, `Los Seis Siniestros`): `Recibe 2 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.`
- Scenario 5 (`Duende Veneno`): `Recibe 3 cartas de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.`

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the scenario-specific result (`{printed}` is replaced by the hero's numeric printed HP):

- Scenario 2: `1 carta de encuentro boca abajo: puntos de vida restaurados a {printed}.`
- Scenarios 3 and 4: `2 cartas de encuentro boca abajo: puntos de vida restaurados a {printed}.`
- Scenario 5: `3 cartas de encuentro boca abajo: puntos de vida restaurados a {printed}.`

Domain refusals show their mapped Spanish message:

- `La curación Experta solo está disponible en Experto.`
- `La partida no es editable.`
- `Supera el escenario 1 antes de curar.`
- `No hay un escenario en curso para curar.`
- `Jugador desconocido.`
- `No se encontró el héroe en el catálogo.`
- `El héroe ya tiene sus puntos de vida completos.`
- `Este jugador ya ha usado la curación en este escenario.`

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Additive Field Defaults

Campaign-specific fields are optional on the persisted run. Missing values read as: `shieldTech` `undefined`, `advantageAspectCard` `undefined`, `planningAheadCard` `undefined`, `osbornTechAdded` `[]`, `communityServiceCard` `undefined`, `lastOnesStanding` `[]`, `wakingNightmareCount` `0`, `finalReputationScore` `undefined` and `healedPlayers` `[]`. Reading a run never writes these defaults back; creation writes only common fields and scenario statuses (D-59; `healedPlayers` per D-170).

#### Reactive Reputation Calculation

The reputation calculator is reactive — there is no submit button. Calculator fields are editable only when the scenario status is `CURRENT`. When the scenario transitions to `SUCCESSFUL`, all calculator fields are locked and the scenario's contribution to the reputation track is computed.

**Recalculation logic:**

1. For each scenario with status `SUCCESSFUL`, compute its calculator total: `victoryPoints` + (sum of `true` condition checkboxes).
2. Sum the totals from all `SUCCESSFUL` scenarios (scenarios 1–4). Scenario 5 does NOT contribute (its `finalReputationScore` is a record of the outcome, not a contribution).
3. Set `reputationTrackValue` to the sum, capped at maximum 25 for milestone unlock purposes (excess is lost). The calculator may produce values above 25 but unlocks stop at 25.
4. Evaluate reputation milestones and unlock or revert assets if thresholds are crossed or uncrossed.

**Scenario 5 (optional Final Reputation Score record):** Scenario 5 has NO reputation calculator and contributes NOTHING to the track (step 2 covers scenarios 1–4 only). It offers an optional single numeric input, `finalReputationScore`, recording the FINAL track position — the cumulative total reached (scenarios 1–4 contributions), capped at 25. It matches the campaign log's "Puntuación de reputación final". If left empty, nothing is persisted. It is NEVER added to the sum in step 2 (no double counting). Values are clamped to 0–25.

**During CURRENT:** Calculator fields are editable but do NOT affect the track. Changes take effect only when the scenario becomes `SUCCESSFUL`.

**During FAILED:** Calculator data is excluded from the reputation track computation. If a `FAILED` scenario is retried and won, only the data from the `SUCCESSFUL` attempt contributes to the track.

#### Reputation Milestones — Complete Track (1-25)

As the `reputationTrackValue` crosses the following levels, the campaign unlocks/reverts assets. Advantage (left side, rewards) and Handicap (right side, penalties). When the track drops below a threshold, the corresponding unlock is reversed. A notification and pop-up are displayed when a threshold is crossed. Non-modeled effects (informational: setup-only instructions without persisted fields) show the notification but store no data.

| Reputation Level | Side | Rulebook Effect | Modeled Field | Auto/Manual | Reversion |
|---|---|---|---|---|---|
| 1 | Advantage | Deal 3 "Campaign - S.H.I.E.L.D. Tech" upgrades at random to each player; they may add 1. | `shieldTech.cardId` | Manual (dropdown) | Entire `shieldTech` removed (set to `undefined`) |
| 1 | Handicap | Choose one "Osborn Tech" attachment AT RANDOM. | `osbornTechAdded` | "Aleatorio" button (random) | Attachment removed by unlock level order (highest level first) |
| 5 | Advantage | Each player may take 1 additional mulligan. | — (informational) | Automatic (pop-up) | — |
| 5 | Handicap | Setup: Place 1 threat on the main scheme. | — (informational) | Automatic (pop-up) | — |
| 9 | Advantage | Each player chooses an aspect card, adds max copies to deck, records title. | `advantageAspectCard` | Manual (text input) | Field cleared. Warning: player must manually remove card copies from deck. |
| 9 | Handicap | Setup: In player order, each player searches for a minion and puts it into play engaged with self. | — (informational) | Automatic (pop-up) | — |
| 13 | Advantage | S.H.I.E.L.D. Tech cards become upgraded for ALL players. | `shieldTech.isUpgraded` | Automatic | `isUpgraded` reverted to `false` |
| 13 | Handicap | Choose one "Osborn Tech" attachment AT RANDOM. | `osbornTechAdded` | "Aleatorio" button (random) | Attachment removed by unlock level order (highest level first) |
| 17 | Advantage | Each player records a card from their deck in "Planning Ahead". | `planningAheadCard` | Manual (text input) | Field cleared. Warning: player must manually remove card from deck. |
| 17 | Advantage | Setup: Each player searches deck/discard for 1 copy of the recorded Planning Ahead card, adds to hand. | `planningAheadCard` | Automatic (pop-up) | — |
| 17 | Handicap | Setup: The first player searches for a scenario-specific side scheme, reveals it, places 1 threat. | — (informational) | Automatic (pop-up) | — |
| 21 | Advantage | Setup: Each player may search collection for a Helicarrier support and put it into play. | — (informational) | Automatic (pop-up) | — |
| 21 | Handicap | Choose one "Osborn Tech" attachment AT RANDOM. | `osbornTechAdded` | "Aleatorio" button (random) | Attachment removed by unlock level order (highest level first) |
| 25 | Advantage | Setup: Each player may search collection for a Symbiote Suit upgrade and put it into play. | — (informational) | Automatic (pop-up) | — |
| 25 | Handicap | Setup: Deal 1 facedown encounter card to each player. | — (informational) | Automatic (pop-up) | — |

#### S.H.I.E.L.D. Tech Lifecycle

- `shieldTech` is optional until the player adds it (after reputation level 1).
- The assisted S.H.I.E.L.D. Tech selection flow is defined by the feature spec `specs/009-campaign-004-shield-tech/spec.md`: 3 random offers per player from the shared pool, choose 1 or none, optional reroll and reopen with recalculation. This campaign contract keeps ownership of the unlock, removal and upgrade rules.
- When `reputationTrackValue` drops below 1, the entire `shieldTech` field is removed (set to `undefined`) for all players.
- When `reputationTrackValue >= 13`, `shieldTech.isUpgraded` is set to `true` automatically for ALL players with a SHIELD Tech card. If a player has not yet added a SHIELD Tech card, `isUpgraded` has no effect until the card is added; if the card is added while the track is already `>= 13`, `isUpgraded` is set to `true` immediately at addition time (retroactive evaluation).
- When `reputationTrackValue` drops below 13, `shieldTech.isUpgraded` is reverted to `false` for ALL players.

#### Unique Osborn Tech Selection (Random, Right-side Handicap)

Attachments selected in `osbornTechAdded` must be unique (each Osborn Tech attachment can only be added once to the campaign log). Max 3 Osborn Tech attachments total (one per threshold at levels 1, 13, and 21). Selection is AT RANDOM: the "Aleatorio" button picks one uniformly from `osbornTechData.json`; the player may re-roll before recording, but once recorded the attachment is set for that threshold. If the dataset fails to load, the dropdown is empty and the "Aleatorio" button is disabled (the field is optional). When the track drops below a threshold, attachments are removed by unlock level order. Because the array preserves insertion (threshold) order (level 1 first, 13, 21 last — thresholds are crossed monotonically), the highest-level attachment is always the LAST element, so removal order is: remove from the END of the array (highest level first: 21 before 13 before 1). If multiple attachments must be removed simultaneously (e.g., track drops from 22 to 5), they are removed in descending level order (all trailing elements above the new threshold).

#### Unique Community Service Card Selection

Community Service cards are unique across scenarios 1-4. Available cards are computed at runtime: full card list minus cards already assigned in `scenario1` through `scenario4`. Selection supports two modes:

- **Manual**: Player chooses from the available cards dropdown.
- **Randomizer**: App randomly selects one card from the computed available list. The "Aleatorio" button is always visible — the player must always press it to trigger random selection, even when only one card is available. If the dataset fails to load, the dropdown is empty and the "Aleatorio" button is disabled. The player can proceed without selecting a card (the field is optional).

Cards can be changed to `undefined` after being set, returning the card to the available pool.

#### Last Ones Standing (Villain Inheritance)

Villains in play are recorded during Scenario 4 (`CURRENT` only). They are stored in `scenario4.lastOnesStanding` and inherited to Scenario 5 via direct reference. Available options are computed at runtime from `sinisterAssaultData.json` minus already-selected villain names. Max 6 villains. When scenario 4 transitions to `SUCCESSFUL`, the field is locked. Scenario 5 displays the recorded names as an informational list (its setup searches the Sinister Assault modular set for minions matching those names; the system does not resolve minions).

#### Scenario Data Editability

Calculator fields (`reputationCalculator`) are editable only when `CURRENT`. When the scenario transitions to `SUCCESSFUL`, all calculator fields are locked and the reputation track is recalculated. On reversion from `SUCCESSFUL` back to `CURRENT`, fields are unlocked for editing but the track is NOT recalculated at that point — recalculation occurs only when the scenario becomes `SUCCESSFUL` again.

Community Service card fields are editable only when `CURRENT`. When the scenario transitions to `SUCCESSFUL`, the field is locked. The track is NOT recalculated when Community Service cards change (they are not part of the calculator).

`scenarios[key].healedPlayers` is an internal persisted record written only by the Expert healing flow (not directly editable) and cleared when its scenario resets to `PENDING`. Existing scenarios are never rewritten on read to add or normalize `healedPlayers`.

#### Scenario Data Reversion

If a scenario status reverts (from `SUCCESSFUL` to `CURRENT`):
- Calculator fields are unlocked for editing.
- `wakingNightmareCount` is NOT reset (Scenario 3). It remains editable while CURRENT.
- `finalReputationScore` is NOT cleared (Scenario 5). It remains editable while CURRENT.
- `healedPlayers` is preserved (Scenarios 2–5), not cleared.
- Community Service card field is unlocked.
- `reputationTrackValue` is NOT recalculated at this point. It is recalculated only when the scenario becomes `SUCCESSFUL` again.
- Milestone unlocks are NOT re-evaluated at this point. They are re-evaluated when the track is recalculated.

If a scenario status reverts (from `SUCCESSFUL` to `PENDING`):
- All scenario-specific data fields revert to their default values, including `healedPlayers` cleared to `[]` (Scenarios 2–5).
- `reputationTrackValue` is recalculated from the remaining `SUCCESSFUL` scenarios' calculator data.
- Milestone unlocks are re-evaluated and reversed if the track drops below thresholds.
- When milestones are reversed, a **warning** is shown to the player for any game-state side effects (e.g., cards already added to decks). The player must manually clean up side effects (e.g., remove card copies from their deck).

If a scenario status reverts (from `CURRENT` to `PENDING`):
- All scenario-specific data fields revert to their default values and the fields are locked, including `healedPlayers` cleared to `[]` (Scenarios 2–5).

#### Campaign Reversion

When the campaign status reverts from `COMPLETED` to `IN_PROGRESS`:
- The last scenario (scenario 5) is set to `CURRENT`.
- `endDate` is cleared to `null`.
- `reputationTrackValue` is NOT recalculated at this point (per "Scenario Data Reversion": it is recalculated only when a scenario becomes `SUCCESSFUL` again). The optional `finalReputationScore` is unlocked for editing but NOT cleared — it is a campaign-log record (FR-34) that never contributes to the track, so there is no contribution to remove.

When the campaign status reverts from `ABANDONED` to `IN_PROGRESS`:
- The first non-`SUCCESSFUL` scenario is set to `CURRENT`.
- `endDate` is cleared to `null`.
- `reputationTrackValue` is recalculated.
- `osbornTechAdded` entries persist at the campaign level (they are not cleared by abandonment).

#### Campaign Defeat (Expert, Scenario 5)

When `campaignDifficulty` is `"EXPERT"` and scenario 5 (Venom Goblin) reaches `"FAILED"` status (the players lose — objective failed), the campaign transitions to `"LOST"` and `endDate` is set to the current date. In `"NORMAL"` difficulty a scenario 5 `"FAILED"` is retryable per the common spec.

#### Scenario Retry (FAILED → SUCCESSFUL)

When a `FAILED` scenario is retried and won (transitions from `FAILED` to `SUCCESSFUL`):
- All scenario-specific data fields from the failed attempt are discarded and replaced with the new attempt's data.
- Calculator fields are reset to defaults before the new attempt begins.
- `communityServiceCard` is cleared (the card returns to the available pool).
- `lastOnesStanding` is cleared (Scenario 4; the villains return to the available pool).
- `wakingNightmareCount` is reset to 0 (Scenario 3).
- `finalReputationScore` is cleared (Scenario 5).
- `healedPlayers` is cleared to `[]` (Scenarios 2–5; the player can heal again in the new attempt).
- The new calculator data from the winning attempt contributes to the reputation track.

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/004-sinister-motives/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5 (`Veneno`, `Mysterio`, `Los Seis Siniestros`, `Duende Veneno`): each player may deal themself N facedown encounter cards from the encounter deck to set their hit point dial to their identity's printed hit point value, where N = 1 in Scenario 2, 2 in Scenarios 3 and 4, and 3 in Scenario 5. The persisted usage marker is `scenarios[key].healedPlayers` (D-166, D-170, D-173).

- **Eligibility:** `campaignDifficulty === "EXPERT"`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers`.
- **Effect:** Confirming `Curar` re-reads the latest run, repeats eligibility, appends the player number to the active scenario's `healedPlayers`, restores the player's `currentHp` to printed HP, persists the run in one write, and shows the scenario-specific result only after a successful save. Save failure uses the existing save-error handling with no success result; a domain refusal shows its mapped Spanish message.
- **Limits and selection:** Each player may heal at most once per scenario setup (recorded in that scenario's `healedPlayers`), restoration sets `currentHp` to the full printed HP, and the policy never uses random selection or calls the injected random port. The tabletop cost is dealing 1, 2 or 3 facedown encounter cards (Scenarios 2, 3–4 and 5 respectively) as described in the dialog copy; the policy persists no other fields (D-170).
- **Persisted field:** `scenarios[key].healedPlayers` is optional, defaults to `[]` when missing, accepts unique integer player numbers 1–4, is stored per scenario including `scenario5`, and is never rewritten on read. Reads filter entries to active players (1..`playerCount`). This additive field requires no persisted-shape, IndexedDB schema or backup format version bump (D-170).
- **Reversion, duplication, backup and import:** Resetting a scenario to `PENDING` (full reversion or the reset of later scenarios during reopen) clears its `healedPlayers` to `[]`; reopening a scenario `SUCCESSFUL → CURRENT` preserves it; `duplicateRun` preserves it via structured clone; JSON backup export/import round-trips it. A run whose `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 004 import validation.

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 004 run is invalid when any scenario's `healedPlayers` is not an array of unique integer player numbers 1–4 (non-array, non-integer, out-of-range or duplicate values). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, deduplicate or silently drop individual entries. Local runs are never modified by an invalid run.

### Out of Scope

- S.H.I.E.L.D. Tech card dataset (`ShieldTechCard` as `string`) — references `shieldTechData.json`.
- Osborn Tech dataset (`OsbornTechCard` as `string`) — references `osbornTechData.json` (created). Attachments, not cards.
- Community Service card dataset (`CommunityServiceCard` as `string`) — references `communityServiceData.json`.
- Sinister Assault villains (`SinisterAssaultVillain` as `string`) — references `sinisterAssaultData.json`.
- Minion resolution during Scenario 5 setup (informational only).
- Complete reputation milestones (left/right, rewards/handicaps) — sourced from `reputationAdvantegesData.json` + `reputationDisadvantages.json`.
- Tabletop effects of Expert healing (the facedown encounter cards dealt from the encounter deck) — only the per-scenario `healedPlayers` usage is persisted (D-170).

### Persistence

- All campaign state is persisted in IndexedDB through the data-access layer (see architecture).
- `reputationTrackValue` is NOT persisted. It is computed at runtime from SUCCESSFUL scenarios' calculator data on every app load and on every calculator field change.
- Calculator fields are persisted per scenario.
- `scenarios[key].healedPlayers` is persisted per scenario as an optional additive field (default `[]`) and round-trips through JSON export/import without a persisted-shape, IndexedDB schema or backup format version bump (D-170).
- Export/import uses JSON format containing the full `SinisterMotivesCampaignState`. The export structure is:
  ```json
  {
    "version": 1,
    "exportedAt": "ISO 8601 datetime",
    "campaigns": {
      "<campaignId>": <SinisterMotivesCampaignState>
    }
  }
  ```
  The `version` field allows future schema evolution. The `campaigns` map keys are campaign IDs. Each value is the complete campaign state including common fields (`campaignId`, `startDate`, `status`, etc.), player data, and scenario data.

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business rules are faithful to the validated campaign sheet.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields (e.g. `currentHp`).
- All ambiguities from the original spec have been resolved.
- All description columns in UI mapping tables are in English (per constitution rule 6).
- All UI labels include proper Spanish accent marks (per constitution rule 6).
- Business rules and UI behavior are properly separated (per constitution rule 3).
- `reputationTrackValue` is computed at runtime, not persisted.
- Calculator fields are editable only in `CURRENT`, locked in `SUCCESSFUL`.
- `lastOnesStanding` are editable only in `CURRENT`.
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, full printed-HP restoration, once-per-player-per-scenario limit, `healedPlayers` persistence, reversion/duplication/backup/import handling, and scenario-specific Spanish copy are specified (feature 034, D-166, D-170, D-173).

### Open Questions

- [RESOLVED] SHIELD Tech selection function — Defined by the feature spec `specs/009-campaign-004-shield-tech/spec.md` (assisted deal, shared pool, optional choice, reroll and reopening).
- [RESOLVED] Osborn Tech dataset — `osbornTechData.json` created (6 attachments, setNumbers 1-6).
- [RESOLVED] Sinister Assault villains — `sinisterAssaultData.json`.
- [RESOLVED] Reputation milestones level-by-level — `reputationAdvantegesData.json` + `reputationDisadvantages.json` (track table above).

---

## Appendix (optional)

### Reputation Track Summary

The reputation track is a vertical scale from 1 to 25:

- **Left side (Advantage)**: Positive rewards unlocked as reputation increases (levels 1, 5, 9, 13, 17, 21, 25).
- **Right side (Handicap)**: Negative penalties that appear as enemies escalate their efforts (levels 1, 5, 9, 13, 17, 21, 25), including Osborn Tech (AT RANDOM).

Multiple milestones can occur at the same reputation level (full breakdown in the track table above, sourced from `reputationAdvantegesData.json` + `reputationDisadvantages.json`). A printable copy of the reputation track is available from the rulebook support page.
