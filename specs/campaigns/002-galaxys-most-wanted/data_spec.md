<!-- spec-meta
{"campaignId":"002","document":"data_spec"}
-->

# Galaxy's Most Wanted Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, dynamic calculations, and business rules for "Galaxy's Most Wanted" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/002-galaxys-most-wanted/` — `rulebook_en.pdf` (publication name `mc16_galaxys_most_wanted_rules_website-compressed.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `mc16_galaxys_most_wanted_campaignlog_website-compressed.pdf`), and `campaign-sheet_es.pdf`.
- The campaign has 5 scenarios played in order: Brotherhood of Badoon → Infiltrate the Museum → Escape the Museum → Nebula → Ronan the Accuser. The persisted scenario keys are `scenario1`…`scenario5`, one per scenario in that order. Unknown keys are rejected per the common contract; missing or duplicated keys are surfaced as an inconsistency rather than silently reinterpreted.
- The campaign features a Market Card system: players earn group-shared units and spend them individually on market cards. Campaign totals and per-player balances (`totalUnitsEarned`, `unitsSpent`, `availableUnits`) are calculated at runtime and not persisted; the per-scenario `earnedUnits` is persisted.
- Headhunter encounter set cards accumulate based on the number of headhunters defeated across scenarios.
- Galactic Artifacts are tracked in a global victory display.
- The Power Gem controller is editable only while scenario 4 is CURRENT.
- Expert healing follows the campaign rulebook Setup instructions for Scenarios 2–5: each player may spend 1 available unit to heal their identity to its printed hit point value, recorded per scenario in the optional additive `healedPlayers` field (D-169, D-173).

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability — `earnedUnits` | `earnedUnits` remains editable while its scenario is `CURRENT`, `SUCCESSFUL` or `FAILED`, for error correction (FR-6). | `[OVERRIDE, declared]` |
| Scenario data editability — other fields | `headhunterDefeated`, `evasionCounters` and `eliminatedPlayers` follow the common lock: editable only while `CURRENT`; read-only when `SUCCESSFUL` or `FAILED`. | `[BASE RULE, aligned]` |
| Campaign status | Scenario 5 `FAILED` in `EXPERT` makes the campaign `LOST` instead of offering a retry. | `[BASE RULE, aligned]` |
| Market units | `earnedUnits` is persisted per scenario; campaign totals are derived at runtime. | `[BASE RULE, aligned]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

// Market Card Item instance in a player's collection
// Full card data (name, unitCost, resourceCost, type) is loaded from .sources/data/campaigns/002-galaxys-most-wanted/marketCardsData.json
export interface PurchasedMarketCard {
  cardId: string;        // Unique identifier = setNumber from marketCardsData.json (e.g., "1")
}

// Headhunter encounter set tracking
export type HeadhunterSetCard =
  | "HEADHUNTER"            // El Cazador de cabezas
  | "ON_THE_HUNT"           // De cacería
  | "DEAD_TO_RIGHTS"        // Culpable de un delito
  | "HEADHUNTERS_HENCHMAN"  // Secuaz de cazador de cabezas
  | "FUGITIVE_RECOVERY";    // Captura de fugitivos

// Per-Player Specific Extensions
interface GalaxysMostWantedPlayerSpecificData {
  purchasedMarketCards?: PurchasedMarketCard[]; // Optional; missing reads as []. Dynamic list of bought market cards.
}

// Full Player Interface combining common and specific data
export interface GalaxysMostWantedPlayerData extends CommonPlayerData, GalaxysMostWantedPlayerSpecificData {}

// Scenario Progress & Rewards (extends common ScenarioEntry)
export interface GalaxysMostWantedScenarioEntry extends ScenarioEntry {
  earnedUnits?: number;             // Optional; missing reads as 0. Group units earned in this scenario (>= 0). Only present for scenarios 1-4.
  headhunterDefeated?: boolean;     // Optional; missing reads as false. Was Headhunter defeated in this scenario (scenarios 1-4; informational only for scenario 5).
  evasionCounters?: number | null;  // Optional; missing reads as null. Integer 0-3 recorded while scenario 4 is CURRENT and required to mark it SUCCESSFUL (hard block while null); out-of-range values are clamped to 0 or 3; locked once SUCCESSFUL (common FR-6). Consumed in scenario 5 setup (threat = 3 - value). Only scenario 4 holds a value; scenarios 1-3 and 5 keep it `null`.
  eliminatedPlayers?: number[];     // Optional; missing reads as []. Player numbers (1-4) eliminated in this scenario (Expert only). Eliminated players do not receive the scenario's earnedUnits. Visible only when campaignDifficulty === "EXPERT".
  healedPlayers?: number[];         // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount) like eliminatedPlayers; stored per scenario, including scenario5; never rewritten on read.
}

// Full Campaign State Schema
export interface GalaxysMostWantedCampaignState extends CommonCampaignState {
  campaignName: "Galaxy's Most Wanted";
  players: GalaxysMostWantedPlayerData[];
  scenarios: Record<string, GalaxysMostWantedScenarioEntry>;

  // Campaign Achievements & Assets (all optional; missing reads as [] or null)
  cardsInCollection?: string[];    // Optional; missing reads as []. Dynamic list of card names removed from player decks.
  galacticArtifacts?: string[];    // Optional; missing reads as []. Dynamic list of artifact setNumbers (6-9 only, victory: true side-schemes) in the global victory display.
  hasPowerGemControl?: string | null; // Optional; missing reads as null. Hero name controlling the Power Gem (editable only while scenario 4 is CURRENT).
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `GalaxysMostWanted` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`. Every campaign-specific field is optional on the persisted run; missing values read as defaults and are not written back (common additive-field policy; D-59).
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

### Field Specifications & User Interface (UI) Mapping

#### 1. Player Unit & Market Card Management (Player Data)

For each active player (1 to 4), unit fields are displayed as Read-Only / Calculated values, alongside a dynamic Market Card purchasing list. **Note:** The player unit totals (`totalUnitsEarned`, `unitsSpent`, `availableUnits`) are calculated at runtime and not persisted; `earnedUnits` is persisted on the scenario entries. All players earn the same units from scenarios (except eliminated players in Expert); each player spends individually.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `totalUnitsEarned` | Integer | Sum of units earned by the group across scenarios 1–4 in `SUCCESSFUL` status. Calculated in runtime. Equal for all players in Normal; per-player in Expert (eliminated players excluded per scenario). | Unidades totales conseguidas | Read-only Numeric Display |
| `unitsSpent` | Integer | Sum of unit costs of all market cards bought by the player plus 1 for each stored scenario entry whose `healedPlayers` includes that player. Calculated in runtime. | Unidades consumidas | Read-only Numeric Display |
| `availableUnits` | Integer | Remaining units available to buy items (totalUnitsEarned - unitsSpent). Calculated in runtime. | Unidades disponibles | Read-only Numeric Display |
| `purchasedMarketCards` | Array\<Object\> | Dynamic list of Market Cards added to the player's deck. | "Cartas del Mercado en el mazo" | Dynamic List + "Añadir Carta" (+) Button |

**Market Card Selection Item Component Structure:**

When clicking the "Añadir Carta" (+) button, a row is inserted containing:

- **Dropdown (Market Cards):** Pre-populated with available Market Cards from the expansion. Must disable cards already owned by other players (no duplicates allowed across players).
- **Numeric Display:** Shows the fixed unit cost (`unitCost`) for the selected card.
- **Delete Button (Eliminar):** Removes the item from the list and restores available units. Removal is allowed at any time while the campaign is not terminal; the card returns to the global availability pool (it may be selected by any player again) and the refund does not alter `earnedUnits`. If the same card is removed and re-added by the same player, the purchase is re-evaluated against `availableUnits`.

#### 2. Scenario Progress & Rewards Track (Scenarios 1 to 5)

For each scenario (1 to 5), the UI presents global tracking inputs:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].earnedUnits` | Integer | Units won by the group in this scenario (>= 0). Only present for scenarios 1-4. Scenario 5 does not have this field. Reference formula (rulebook): 1 base unit + victory values. | Unidades conseguidas | Number Input / Stepper (+ / -) |
| `scenarios[key].headhunterDefeated` | Boolean | Flag indicating if the Headhunter minion was defeated during this scenario. Checkbox present in scenarios 1-4 (counted) and in scenario 5 (informational record only, not counted). | "¿Ha sido derrotado el Cazador de cabezas?" | Checkbox |
| `scenarios[key].evasionCounters` | Integer \| null | Evasion counters on Nebula's Ship. Range 0–3 (scenario 4 only); out-of-range values are clamped to `0` or `3`. Recorded while scenario 4 is `CURRENT`; required to mark scenario 4 `SUCCESSFUL` (hard block while `null`); locked once `SUCCESSFUL` (common FR-6 — correcting requires reverting scenario 4). `null` before scenario 4 completion and for scenarios 1–3 and 5. Consumed in scenario 5 setup. | Contadores de Evasión | Number Input / Stepper (+ / -) |
| `scenarios[key].pincerManeuverThreat` | Integer (derived) | Read-only threat on Pincer Maneuver (112) side scheme at scenario 5 setup = `3 − evasionCounters`. Only shown when scenario 4 is `SUCCESSFUL`. | Amenaza en Pincer Maneuver | Read-only Numeric Display |
| `scenarios[key].eliminatedPlayers` | Array\<Integer\> | Player numbers (1-4) eliminated in this scenario. Default: `[]`. Eliminated players do not receive the scenario's `earnedUnits`. Visible only when `campaignDifficulty === "EXPERT"`; hidden in Normal difficulty. | Jugadores eliminados | Dynamic Checkbox Group (labeled by active Hero Names) — Expert only |
| `scenarios[key].healedPlayers` | Array\<Integer\> | Internal persisted record (not directly edited). Player numbers (1–4) that already used Expert healing during this scenario's setup; valid unique values, missing reads as `[]`, reads filter to active players (1..`playerCount`) like `eliminatedPlayers` and never rewrite the stored array; stored per scenario including `scenario5`. Drives `Unidades consumidas`/`Unidades disponibles` (1 unit spent per entry) and `Curar` availability. | — | Internal persisted record (not directly edited) |

#### 3. Collection & Galactic Artifacts (Collection and Artifacts)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `cardsInCollection` | Array\<String\> | Dynamic list of card names removed from player decks. Each entry is a free text input. Entries are trimmed of leading/trailing whitespace; empty entries are rejected. | "Cartas en la Colección" | Dynamic List + "Añadir Carta" (+) Button |
| `galacticArtifacts` | Array\<String\> | Dynamic list of artifact setNumbers (6–9 only: side-scheme artifacts with `victory: true`) in the global victory display. Each artifact may appear only once. | "Artefactos galácticos en la zona de victoria" | Dynamic List + "Añadir Artefacto" (+) Button |
| `hasPowerGemControl` | String \| null | Hero name controlling the Power Gem. Null if none. Editable only while scenario 4 is CURRENT. Disabled when scenario 4 is PENDING or SUCCESSFUL. If scenario 4 reverts to CURRENT, the dropdown re-enables and the value is preserved. If scenario 4 reverts to PENDING, the value resets to null. If hero name is not found in current players on load, reset to null. | "Control de la Gema del Poder" | Dropdown (player heroes) |

**Collection Card Entry Component Structure:**

When clicking the "Añadir Carta" (+) button, a row is inserted containing:

- **Text Input:** Free text field where the user types the card name.
- **Delete Button (Eliminar):** Removes the item from the list.

**Galactic Artifact Entry Component Structure:**

When clicking the "Añadir Artefacto" (+) button, a row is inserted containing:

- **Dropdown (Galactic Artifacts):** Pre-populated with the side-scheme artifacts with `victory: true` from galacticArtifactsData.json (setNumbers 6–9 only; attachments are excluded). Must disable artifacts already present in the global victory display (no duplicates allowed). Each entry stores the artifact's `setNumber` (string).
- **Delete Button (Eliminar):** Removes the item from the list.

#### 4. Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-25–FR-30) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the campaign-specific explanation:

- Explanation: `Se restará 1 unidad de las unidades disponibles del jugador para curar al héroe hasta sus puntos de vida impresos.`

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the result:

- Result: `Unidad gastada: puntos de vida restaurados a {printed}.` (`{printed}` is replaced by the hero's numeric printed HP)

Domain refusals show their mapped Spanish message:

- `La curación Experta solo está disponible en Experto.`
- `La partida no es editable.`
- `Supera el escenario 1 antes de curar.`
- `No hay un escenario en curso para curar.`
- `Jugador desconocido.`
- `No se encontró el héroe en el catálogo.`
- `El héroe ya tiene sus puntos de vida completos.`
- `No hay unidades disponibles suficientes.`
- `Este jugador ya ha usado la curación en este escenario.`

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Additive Field Defaults

Campaign-specific fields are optional on the persisted run. Missing values read as: `earnedUnits` `0`, `headhunterDefeated` `false`, `evasionCounters` `null`, `eliminatedPlayers` `[]`, `healedPlayers` `[]`, `purchasedMarketCards` `[]`, `cardsInCollection` `[]`, `galacticArtifacts` `[]` and `hasPowerGemControl` `null`. Reading a run never writes these defaults back; creation writes only common fields and scenario statuses (D-59; `healedPlayers` per D-169).

#### Unit Calculation Logic (Runtime)

All unit fields are **calculated in runtime** and not persisted. The system derives them from base data each time the campaign run is loaded.

- **Scenario Units sum (per player):** Sum of `scenarios[key].earnedUnits` for scenarios 1–4 in `SUCCESSFUL` status where the player is NOT in `scenarios[key].eliminatedPlayers`. In `NORMAL` difficulty this is equal for all players (no elimination); in `EXPERT` an eliminated player (marked in `eliminatedPlayers`) does not receive that scenario's units.
- **Player `totalUnitsEarned`** = Scenario Units sum (per player, see above).
- **Player `unitsSpent`** = Sum of `unitCost` for all cards in `player.purchasedMarketCards` (looked up from `marketCardsData.json`) plus 1 for each stored scenario entry (all scenario keys, including `scenario5` where stored) whose `healedPlayers` includes that player. **Individual per player**.
- **Player `availableUnits`** = `totalUnitsEarned` - `unitsSpent`. **Individual per player**. Each Expert heal reduces `availableUnits` by 1 through its `healedPlayers` entry.
- **Validation:** A player cannot add a market card if its `unitCost` exceeds their `availableUnits`. This validation is per-player since spending is individual.
- **Unit consistency guard:** If a player manually reduces `earnedUnits` and that would leave any player's `availableUnits` negative, the system SHALL block the change. `computePlayerUnits` includes heal costs, so the same negative-unit guard applies to `availableUnits` including `healedPlayers` entries. The automatic reversion and reopen cascades (FR-7) are exempt: when a scenario is reverted to `PENDING` or reopened to `CURRENT`, `availableUnits` recalculates and a negative result must be corrected by removing market cards before any further purchase.
- **Reopen (`SUCCESSFUL` → `CURRENT`):** `earnedUnits` is preserved but the scenario no longer counts toward `totalUnitsEarned` until it is `SUCCESSFUL` again. Later `CURRENT`/`FAILED` scenarios reset to `PENDING` lose their `earnedUnits`. Purchases stay blocked for any player whose `availableUnits` becomes negative until that player removes market cards; no card is removed automatically.
- **Runtime recomputation guard:** Because unit fields are derived at runtime, any later correction of `unitCost` values in `marketCardsData.json` retroactively recomputes `unitsSpent`/`availableUnits` for existing runs. If a correction drives a run's `availableUnits` negative, the affected player must remove market cards to restore a non-negative value; no purchased card is mutated automatically.
- **Reference formulas (rulebook):** S1–S4 = 1 base unit + victory values (from the scenario victory section). S5 = no units. Specific per-card values are defined in `marketCardsData.json` (source of truth; developer-confirmed 2026-09-20).

#### Scenario Field Editability

Only `earnedUnits` overrides the common scenario lock: it stays editable while its scenario is `CURRENT`, `SUCCESSFUL` or `FAILED`, so a mis-recorded reward can be corrected without reverting the scenario. Every other campaign 002 scenario field — `headhunterDefeated`, `evasionCounters` and `eliminatedPlayers` — follows the common contract: editable while `CURRENT`, read-only when `SUCCESSFUL` or `FAILED`, and reset per the common reversion rules. `healedPlayers` is an internal persisted record written only by the Expert healing flow (not directly editable) and cleared when its scenario resets to `PENDING`.

#### Global Market Card Uniqueness

Across all active players, the set of selected `purchasedMarketCards` must be unique. When rendering the Market Card dropdown for a player, disable cards already selected by any player in the current campaign run. A run whose `purchasedMarketCards` contains a duplicated `cardId` is invalid for import (see "Import Validation").

#### Cards in Collection Validation

Each `cardsInCollection` entry is trimmed of leading/trailing whitespace. Empty entries (after trimming) are rejected and not persisted.

#### Power Gem Control Gating

`hasPowerGemControl` is editable only while scenario 4 is in `CURRENT` status:
- **Scenario 4 is PENDING or FAILED:** dropdown disabled; value preserved (FAILED is retryable — the dropdown re-enables when the retry makes the scenario `CURRENT`).
- **Scenario 4 is CURRENT:** dropdown enabled.
- **Scenario 4 is SUCCESSFUL:** dropdown disabled; value preserved.
- **Scenario 4 reverts SUCCESSFUL → CURRENT:** dropdown re-enabled; value preserved.
- **Scenario 4 reverts CURRENT → PENDING:** dropdown disabled; value reset to `null`.
- **On load:** if `hasPowerGemControl` references a hero not present in the current players array, reset to `null`.

#### Global Artifact Uniqueness

The `galacticArtifacts` list is global (shared by all players). Each artifact (by `setNumber`) can appear only once in the global victory display. When rendering the Artifact dropdown, disable artifacts already present in the list. A run whose `galacticArtifacts` contains a duplicated `setNumber` or an artifact outside the eligible victory side-schemes (setNumbers 6–9) is invalid for import (see "Import Validation").

#### Headhunter Cumulative Encounter Cards (Runtime)

`headhunterDefeatCount` is **calculated in runtime** as the total number of `true` values in `scenarios[].headhunterDefeated` for scenarios 1–4. Not persisted. Scenario 5's informational checkbox is excluded from the count.

The Badoon Headhunter (183) is always in the encounter deck in every scenario (unconditional). The following cards are added cumulatively:

| headhunterDefeatCount | Cards Added | UI (ES) |
|---|---|---|
| always | `HEADHUNTER` | "El Cazador de cabezas (siempre presente)" |
| >= 1 | `ON_THE_HUNT` | De cacería |
| >= 2 | `DEAD_TO_RIGHTS` | "Culpable de un delito" |
| >= 3 | `HEADHUNTERS_HENCHMAN` | "Secuaz de cazador de cabezas" |
| >= 4 | `FUGITIVE_RECOVERY` | Captura de fugitivos |

On scenario reversion (SUCCESSFUL → PENDING or CURRENT → PENDING) for scenarios 1–4, `headhunterDefeated` reverts to `false`, so the runtime count recomputes accordingly.

> **Note:** When all 4 headhunters are defeated, `FUGITIVE_RECOVERY` is added (per the table) and no further encounter set cards exist; no special reward is granted. The campaign ends at scenario 5 regardless.

#### Evasion Counters

Evasion counters are recorded at scenario 4 (Nebula) victory and consumed at scenario 5 setup:

- `scenario4.evasionCounters`: Integer, 0–3. Recorded while scenario 4 is `CURRENT` and required to mark it `SUCCESSFUL` (hard block while `null`); locked once `SUCCESSFUL` under the common scenario record lock (correcting requires reverting scenario 4).
- When scenario 5 reaches `CURRENT` status, the system derives the threat placed on the Pincer Maneuver (112) side scheme: `3 − evasionCounters`. If `evasionCounters` is `null` (scenario 4 not SUCCESSFUL), the derived value is not displayed.

#### Galactic Artifacts (victory display restriction)

The `galacticArtifacts` list accepts only **side-scheme artifacts with `victory: true`** (setNumbers 6–9) from `galacticArtifactsData.json`. Attachment artifacts (setNumbers 1–5, `victory: false`) do not enter the global victory display and are excluded from the artifact dropdown.

#### Campaign Defeat (Expert, Scenario 5)

When `campaignDifficulty` is `"EXPERT"` and scenario 5 reaches `"FAILED"` status, the campaign transitions to `"LOST"` and `endDate` is set to the current date. This overrides the normal retry behavior: Ronan keeps the Power Stone and the campaign is lost.

#### Expert Eliminated Player Rule

In `EXPERT` difficulty, the user marks which players were eliminated in each scenario using the `eliminatedPlayers` checkbox group (visible only in Expert). Eliminated players do not receive the scenario's `earnedUnits`. Their per-player `totalUnitsEarned` excludes that scenario.

- The `eliminatedPlayers` field is an array of player numbers (1–4). Default: `[]`.
- The UI shows a dynamic checkbox group labeled by each active player's hero name.
- The field is only visible when `campaignDifficulty === "EXPERT"`; hidden in Normal difficulty.
- When a player is marked as eliminated, their `availableUnits` is recalculated excluding that scenario's `earnedUnits`.
- The player marks eliminated players while the scenario is `CURRENT`, before marking it `SUCCESSFUL` (the field follows the common scenario record lock FR-6: locked once `SUCCESSFUL`, so correcting requires reverting the scenario). The system does NOT derive `eliminatedPlayers` from tracked HP values: marking is a manual, informational record. The equivalence with `currentHp === 0` is a guideline for the player, not a system invariant.

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/002-galaxys-most-wanted/rulebook_en.pdf`, per-scenario Setup instructions for Scenarios 2–5: "Expert Campaign Only: Each player may subtract 1 unit from their respective 'Unspent Units' box in the campaign log to heal their identity to its printed hit point value." The persisted cost marker is `scenarios[key].healedPlayers` (D-169, D-173).

- **Eligibility:** `campaignDifficulty === "EXPERT"`, run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, the player has at least 1 available unit (`computePlayerUnits`), and the player number is not already in the active scenario's `healedPlayers`.
- **Effect:** Confirming `Curar` re-reads the latest run, repeats eligibility, appends the player number to the active scenario's `healedPlayers` (spending exactly 1 unit), restores the player's `currentHp` to printed HP, persists the run in one write, and shows the result only after a successful save. Save failure uses the existing save-error handling with no success result; a domain refusal shows its mapped Spanish message.
- **Limits and selection:** 1 unit is spent per heal; each player may heal at most once per scenario setup (recorded in `healedPlayers`); there is no random selection and the policy never calls the random port. Normal runs hide the heal UI; terminal runs keep the shared `Curar` button visible but disabled and read-only.
- **Persisted field:** `scenarios[key].healedPlayers` is optional, defaults to `[]` when missing, accepts unique integer player numbers 1–4, is stored per scenario including `scenario5`, and is never rewritten on read. Reads filter entries to active players (1..`playerCount`) like `eliminatedPlayers`. This additive field requires no persisted-shape, IndexedDB schema or backup format version bump (D-169).
- **Reversion, duplication, backup and import:** Resetting a scenario to `PENDING` (full reversion or the reset of later scenarios during reopen) clears its `healedPlayers` to `[]`; reopening a scenario `SUCCESSFUL → CURRENT` preserves it; `duplicateRun` preserves it via structured clone; JSON backup export/import round-trips it. A run whose `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 002 import validation.

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 002 run is invalid when it violates a campaign invariant: a market card `cardId` appears more than once across the run's `purchasedMarketCards`, an artifact `setNumber` appears more than once in `galacticArtifacts`, `galacticArtifacts` contains an artifact outside the eligible victory side-schemes (setNumbers 6–9), or any scenario's `healedPlayers` is not an array of unique integer player numbers 1–4 (non-array, non-integer, out-of-range or duplicate values). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, deduplicate or silently drop individual entries. Local runs are never modified by an invalid run.

### Out of Scope

- Milano damage / Ship Log / hull HP (not contemplated in the campaign sheet).
- Milano title rules / final campaign victory conditions are not modeled in the data model.

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business rules are faithful to the validated campaign sheet.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields (e.g. `currentHp`).
- Expert healing eligibility, 1-unit `healedPlayers` persistence, reversion/duplication/backup/import behavior and mapped Spanish copy are specified (feature 034, D-169, D-173).
- UI labels are in Spanish (Spain).

### Open Questions

- RESOLVED (2026-09-20): `unitCost` values for all 28 market cards confirmed by the developer (source of truth: `marketCardsData.json`). The previous 5-of-28 verification note no longer applies.

---

## Appendix: Galaxy's Most Wanted Campaign Card Reference

### Market Cards Dataset

The complete dataset of Market Cards is defined in:
`.sources/data/campaigns/002-galaxys-most-wanted/marketCardsData.json`

Each entry contains:
- `setNumber`: Unique identifier (e.g., "1")
- `englishName`: Card name in English
- `spanishName`: Card name in Spanish
- `resourceCost`: Cost in resources to play the card in game (integer). Informational display; market purchases use `unitCost`.
- `unitCost`: Cost in campaign units (integer). This is the value the market uses: purchases and `unitsSpent`/`availableUnits` are computed from it. Rulebook Unit Costs rise up to 7. All 28 values are the source of truth in `marketCardsData.json` (developer-confirmed 2026-09-20).
- `type`: Card type ("event" or "upgrade")

### Galactic Artifacts Dataset

The complete dataset of Galactic Artifacts is defined in:
`.sources/data/campaigns/002-galaxys-most-wanted/galacticArtifactsData.json`

Each entry contains:
- `setNumber`: Unique identifier (1-9, string)
- `englishName`: Artifact name in English
- `spanishName`: Artifact name in Spanish
- `type`: Artifact type ("attachment" or "side_scheme")
- `victory`: Whether the artifact goes to victory display (boolean)

Only entries with `type: "side_scheme"` and `victory: true` (setNumbers 6–9) are eligible for the `galacticArtifacts` victory display list.

### Campaign Cards (MarvelCDB)

Cards from the Galaxy's Most Wanted cycle whose type/class is marked as **Campaign / Campaña**, ordered by card number:

| Nº | Name (English) | Name (Spanish) | Card Type |
|---|---|---|---|
| 169 | Ship Log | "Registro de la nave" | Entorno / Environment |
| 170 | The Milano | "El Milano" | Apoyo / Support |
| 171 | Milano Repairs | "Reparaciones del Milano" | Mejora / Upgrade |
| 172 | Batar Market | "Mercado de Batar" | Entorno / Environment |
| 173 | Bounty: Captured Alive | "Recompensa: Capturado vivo" | Obligación / Obligation |
| 174 | Bounty: Wanted | "Recompensa: Se busca" | Obligación / Obligation |
| 175-180 | Market Item (Various) | "Elemento del Mercado (Varias)" | Mejora / Upgrade |
