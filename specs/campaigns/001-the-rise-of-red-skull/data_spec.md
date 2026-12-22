<!-- spec-meta
{"campaignId":"001","document":"data_spec"}
-->

# The Rise of Red Skull Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, and business rules for "The Rise of Red Skull" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/001-the-rise-of-red-skull/` — `rulebook_en.pdf` (image-only; transcription requires OCR/manual review; publication name `rorsrulesspoilers.pdf`), `rulebook_es.pdf`, `campaign-log_en.jpg` (publication name `redskullcampaignlogpdf.pdf`), and `campaign-sheet_es.pdf` (publication name `Hoja-Campana-La-tirania-de-Craneo-Rojo.pdf`).
- The campaign has 5 scenarios played in order: Crossbones → Absorbing Man → Taskmaster → Arnim Zola → Red Skull.
- Victory or defeat of each scenario is determined and recorded manually by the player. No automatic calculation is performed.
- The campaign `status` is derived automatically from scenario statuses: if all scenarios are `SUCCESSFUL`, the campaign status becomes `"COMPLETED"`. If at least one scenario is `CURRENT`, the status is `"IN_PROGRESS"`. If the last scenario is `FAILED` while `campaignDifficulty` is `"EXPERT"`, the status becomes `"LOST"` (terminal). If no scenario is `CURRENT` and not all scenarios are `SUCCESSFUL` (e.g., the last scenario is `FAILED` in Normal difficulty), the status remains `"IN_PROGRESS"`. User-driven status transitions (per `specs/campaigns/data_spec.md` "Valid Status Transitions") take precedence over the derived status while a manual override is active. The player can explicitly mark the campaign as `"ABANDONED"` at any time.
- Scenario options can be entered and edited only inside the scenario success modal while the scenario is `CURRENT` in an `IN_PROGRESS` run (feature 029, D-140, D-141). After success the row shows a read-only Spanish summary; fields are locked when `PENDING` or `FAILED`, and terminal runs are read-only. This replaces the previous override that kept `SUCCESSFUL` scenarios editable. Campaign-level section tracks keep their existing editability.
- When the campaign transitions to `COMPLETED`, any `CURRENT` scenario automatically becomes `SUCCESSFUL`. When the campaign transitions to `ABANDONED`, all non-`SUCCESSFUL` scenarios become `PENDING`.
- Player configuration, campaign difficulty, and scenario difficulty rules per `specs/campaigns/data_spec.md`.
- Scenario status reversion follows the common rules in `specs/campaigns/data_spec.md`: SUCCESSFUL → PENDING = the reverted scenario's specific data reverts (per-player fields only when the granting scenario reverts: `rescuedAlly` to `[]` on Scenario 3 revert, `techUpgrade` to `undefined` on Scenario 1 revert, `basicUpgrade` to `undefined` on Scenario 2 revert; a Scenario 4 revert re-evaluates `basicUpgrade.tier`. `obligations` are a campaign-level record and are NOT reverted); SUCCESSFUL → CURRENT = data preserved, modal editing re-enabled; CURRENT → PENDING = all data reverts, fields locked.
- When the campaign is reverted from `COMPLETED` or `LOST` to `IN_PROGRESS`, only the last scenario (scenario5) changes from `SUCCESSFUL` (from `COMPLETED`) or from `FAILED` (from `LOST`) to `CURRENT`. All other scenario statuses and per-player data (`techUpgrade`, `basicUpgrade`, `rescuedAlly`, `obligations`) are preserved unchanged. Reverting from `ABANDONED` to `IN_PROGRESS` follows the common rule: the first non-`SUCCESSFUL` scenario is set to `CURRENT`, `endDate` is cleared to `null`, and all per-player data is preserved. After reversion, `basicUpgrade.tier` is re-evaluated when Scenario 4 conditions change.

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | Scenario-row options are editable only in the scenario success modal while `CURRENT`; `SUCCESSFUL` rows show read-only Spanish summaries (amended by feature 029, D-141, overriding the former `SUCCESSFUL` edit override). | `[BASE RULE, aligned]` |
| Scenario status reversion | Per-player fields revert only when the scenario that granted them reverts; `basicUpgrade.tier` is re-evaluated on Scenario 4 reversion. | `[BASE RULE, aligned]` |
| Campaign status | `COMPLETED` when every scenario is `SUCCESSFUL`; `LOST` when Scenario 5 is `FAILED` in `EXPERT`. | `[BASE RULE, aligned]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

- Players keep the same hero throughout the campaign run.
- Aspects may change between scenarios in **all** difficulties (`NORMAL` and `EXPERT`) (rulebook; confirmed by developer decision 2026-09-18 — see the "Aspect Mutability" section in `specs/campaigns/data_spec.md`).

## 3. Requirements

### Entity Schema Definition

```typescript
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

// --- Specific Enumerations ---

export type RedSkullObligation =
  | "ZOLA_ALGORITHM"       // Algoritmo de Zola
  | "MEDICAL_EMERGENCY"    // Emergencia médica
  | "MARTIAL_LAW"          // Ley marcial
  | "ANTI_HERO_PROPAGANDA"; // Propaganda antiheroica

export type RedSkullTechUpgrade =
  | "LASER_CANNON"          // Cañón láser
  | "EMERGENCY_TELEPORTER"  // Teletransportador de emergencia
  | "TACTICAL_SCANNER"      // Escáner táctico
  | "ADRENAL_STIMS";        // Estimulantes adrenales

export type BasicUpgradeType = "RECOVERY" | "DEFENSE" | "ATTACK" | "THWART";
export type BasicUpgradeTier = "BASIC" | "IMPROVED";

export interface RedSkullBasicUpgrade {
  type: BasicUpgradeType;
  tier: BasicUpgradeTier; // Initial value: "BASIC" after Scenario 2 assignment
}

export type RedSkullRescuedAlly =
  | "SHANG_CHI"
  | "WHITE_TIGER"    // Tigre blanco
  | "MOON_KNIGHT"    // Caballero Luna
  | "ELEKTRA";

export type ExperimentalWeapon =
  | "LASER_RIFLE"      // Fusil láser
  | "ENERGY_SHIELD"    // Escudo de energía
  | "POWER_GAUNTLETS"  // Servopuños
  | "EXO_SUIT";        // Exoarmadura

// --- Per-Player Specific Extensions ---

interface RedSkullPlayerSpecificData {
  obligations: RedSkullObligation[];     // NORMAL: always an empty array [] (field present but not used/shown). EXPERT: players may add before each scenario (except the first). Empty array [] if none. Max 4 per player across the entire campaign.
  techUpgrade?: RedSkullTechUpgrade;     // Assigned after Scenario 1 is SUCCESSFUL via draft; immutable once assigned. Undefined if not yet assigned.
  basicUpgrade?: RedSkullBasicUpgrade;   // Assigned after Scenario 2 is SUCCESSFUL; tier starts as "BASIC"; undefined if not yet assigned. UI shows "No disponible" placeholder when undefined.
  rescuedAlly?: RedSkullRescuedAlly[];   // Assigned in Scenario 3 (Taskmaster) inside the Scenario 3 success modal; max 4 per player. No ally may be repeated across players. Empty array [] if no allies rescued (stays as [] when all removed, not undefined). Not shown in the run until assigned; read-only summary after Scenario 3 is SUCCESSFUL. (Feature 029, D-143.)
}

export interface RedSkullPlayerData extends CommonPlayerData, RedSkullPlayerSpecificData {}

// --- Scenario Data ---

// Scenario 1: Crossbones
export interface Scenario1Data extends ScenarioEntry {
  experimentalWeaponsAdded: ExperimentalWeapon[]; // Default: []; may be empty (0 weapons selected).
}

// Scenario 2: Absorbing Man
export interface Scenario2Data extends ScenarioEntry {
  delayCountersOnMainScheme: number; // Default: 0; Integer >= 0 (no decimals). If the value is negative, it is forced to 0. If the value is a decimal, it is rounded to the nearest integer.
}

// Scenario 3: Taskmaster
export interface Scenario3Data extends ScenarioEntry {
  rescuedAlliesCount: number;                // Default: 0; Total number of allies rescued across all players in this scenario. Integer ≥ 0. The final HP of each player at the end of the scenario (Expert) comes from the common `endingHp` field of `ScenarioEntry`; it is not duplicated here.
}

// Scenario 4: Arnim Zola
export interface Scenario4Data extends ScenarioEntry {
  hydraPrisonDefeated: boolean;      // Default: false
  playersEndedInHeroMode: number[];  // Default: []; Array of player numbers (1..4); must be valid active playerNumbers
  playersEngagedWithEnemy: number[]; // Default: []; Players who ended the scenario still engaged with a minion. Array of player numbers (1..4); must be valid active playerNumbers. Used in the Scenario 5 setup in Expert.
  alliesRemovedFromCampaign: string[]; // Default: []; max 4 unique non-empty strings formatted "heroName - allyName" (one option per non-empty entry of each run player's hero `heroeSpecificAlly` list in the hero catalog, or legacy rescued-ally key strings preserved for compatibility). Allies removed from the campaign and unavailable for the rest of the campaign. Cleared when hydraPrisonDefeated is true. (Feature 029, D-145.)
}

// Scenario 5: Red Skull — no specific scenario-level data.

// --- Full Campaign State Schema ---

export interface RedSkullCampaignState extends CommonCampaignState {
  campaignName: "The Rise of Red Skull"; // Technical key; UI label: "La Tiranía de Cráneo Rojo"
  players: RedSkullPlayerData[];         // Array length must match playerCount. Players are fixed at creation; cannot be added or removed.
  scenarios: Record<string, ScenarioEntry>;
  scenario1: Scenario1Data;
  scenario2: Scenario2Data;
  scenario3: Scenario3Data;
  scenario4: Scenario4Data;
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `RedSkull` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

> **Spanish display-name capitalization (developer decision, 2026-09-28):**
> - Common-noun card names are written in **sentence case**: only the first word is
>   capitalized — "Cañón láser", "Escáner táctico", "Teletransportador de emergencia",
>   "Estimulantes adrenales", "Propaganda antiheroica". This aligns `spec.md`, this
>   file and `.sources/data/campaigns/001-the-rise-of-red-skull/*.json`.
> - **Proper nouns keep their capitals**: character, villain and faction names —
>   "Tigre Blanco", "Caballero Luna", "Shang-Chi", "Electra", "Algoritmo de Zola",
>   "Arnim Zola", "Legiones de Hydra", "Patrulla de Hydra", "Asalto de Hydra", and the
>   scenario names ("Hombre Absorbente", "Cráneo Rojo", "Calavera", "Supervisor").
>   The campaign title ("La Tiranía de Cráneo Rojo") is a title and also keeps title case.
>   "Tigre Blanco" vs "Tigre blanco" is therefore NOT a capitalization defect.
> - **Exception — basic upgrade labels keep title case**: "Mejora básica de Ataque" /
>   "Mejora superior de Ataque" (`basicUpgradesData.json`) are app-authored labels with
>   no counterpart printed on the campaign sheet; the capitalised noun is deliberate
>   emphasis on the upgrade type, not a transcribed card name.
> - Scope: campaign 001 only. Other campaigns keep whatever their own sheets state.

### Field Specifications & User Interface (UI) Mapping

#### 1. Player Data Extensions (Player Data)

For each active player (from 1 to 4), the following fields are added to their player profile:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `obligations` | Array\<Enum\> (max 4) | NORMAL: always an empty array `[]` (field present but not used/shown). EXPERT: players may add before each scenario (except the first). Empty array `[]` if none. Max 4 per player across the entire campaign. Multiple players can share the same obligation type, but a single player cannot have duplicate types. | Obligaciones | Read-only list (max 4 rows); the shared `Curar` button (feature 034) sits in the shared `[data-role="expert-heal-panel"]` outside the obligation panel (opens confirmation dialog and shows the added obligation); disabled unless the run is `IN_PROGRESS`, Scenario 1 is `SUCCESSFUL`, a Scenario 2+ scenario is `CURRENT`, `currentHp` is below printed HP and an unassigned obligation remains; when all 4 assigned, button stays visible disabled with text: "Todas las obligaciones han sido añadidas al mazo del jugador" |
| `techUpgrade` | Enum (optional) | Tech Upgrade card assigned after Scenario 1 is SUCCESSFUL. Undefined if Scenario 1 has not been completed. Choice recorded in the Scenario 1 reward step of the success modal (feature 039, D-191). | Mejora de Tecnología | Per-player select inside the Scenario 1 reward step; player panel read-only for recorded values; legacy open drafts remain resolvable |
| `basicUpgrade` | Object (optional) | Basic/Improved Upgrade card assigned after Scenario 2 is SUCCESSFUL. Undefined if Scenario 2 has not been completed — UI shows placeholder "No disponible". When present, contains `type` (BasicUpgradeType) and `tier` (BasicUpgradeTier, initial: `"BASIC"`). Choice recorded in the Scenario 2 reward step of the success modal (feature 039, D-191). | Mejora básica / Nivel de Mejora | Per-player select inside the Scenario 2 reward step + read-only tier label; player panel read-only for recorded values; legacy open drafts remain resolvable |
| `rescuedAlly` | Array\<Enum\> (max 4, optional) | Allies rescued in Scenario 3 (Taskmaster). A player can rescue up to 4 allies. No ally may be repeated across players. Empty array `[]` if no allies rescued. Selected per player inside the Scenario 3 success modal while Scenario 3 is `CURRENT`; not shown in the run until assigned; after success a read-only summary lists assigned allies. If a duplicate is detected across players in the draft, a warning is shown. | Aliado rescatado | Per-player checkbox groups inside the Scenario 3 success modal (max 4 each, globally unique) + read-only summary after success |

**Option Display Labels (ES):**

- **Obligations:** Algoritmo de Zola, Emergencia médica, Ley marcial, Propaganda antiheroica.
- **Tech Upgrades:** Cañón láser, Teletransportador de emergencia, Escáner táctico, Estimulantes adrenales.
- **Basic Upgrades:** "Mejora básica de Recuperación", "Mejora básica de Defensa", "Mejora básica de Ataque", "Mejora básica de Intervención" (Dynamic tier title change to *Mejora superior de...* when upgraded).
- **Rescued Allies:** Shang-Chi, Tigre blanco, Caballero Luna, Elektra (per-player checkbox groups inside the Scenario 3 success modal; max 4 per player, globally unique).

#### 2. Scenario 1: Crossbones (Scenario 1)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1.experimentalWeaponsAdded` | Array\<Enum\> | Experimental Weapons added to the Encounter Deck. Selected manually by players inside the Scenario 1 success modal while Scenario 1 is `CURRENT`; hidden from the run until at least one weapon is assigned. May be empty; default: `[]`. (Feature 029, D-144.) | "Armas experimentales añadidas al mazo de Encuentros" | Checkbox Group inside the success modal + read-only summary after success when non-empty |

**Option Display Labels (ES):**

- `LASER_RIFLE` → Fusil láser
- `ENERGY_SHIELD` → Escudo de energía
- `POWER_GAUNTLETS` → Servopuños
- `EXO_SUIT` → Exoarmadura

#### 3. Scenario 2: Absorbing Man (Scenario 2)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario2.delayCountersOnMainScheme` | Integer | Total Delay counters remaining on the main scheme. Min value: 0. No decimals allowed. If the value is negative, it is forced to 0. If the value is a decimal, it is rounded to the nearest integer. Higher values indicate a worse position for the players. Entered manually by the player in the Scenario 2 success modal while `CURRENT`; read-only summary after success. Default: `0`. | "Número de contadores de Demora sobre el Plan principal" | Stepper / Number Input inside the success modal + read-only summary |

#### 3b. Scenario 3: Taskmaster (Scenario 3)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario3.rescuedAlliesCount` | Integer | Total number of allies rescued across all players in this scenario. Integer ≥ 0. Default: `0`. Entered inside the Scenario 3 success modal while `CURRENT` (with the per-player rescued allies); read-only summary after success. | Total de aliados rescatados | Number Input inside the success modal + read-only summary |

> **Note:** The final HP of each player at the end of a scenario in `EXPERT` campaign difficulty is captured in the common field `scenarios[key].endingHp` (rule "Ending HP Capture" of `specs/campaigns/data_spec.md`), edited and shown on the hero sheet. It is not duplicated as a campaign field in this specification.

#### 4. Scenario 4: Arnim Zola (Scenario 4)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4.hydraPrisonDefeated` | Boolean | Whether the "Prisión de Hydra" side scheme was defeated during the scenario. Global for all players. Required for Basic → Improved upgrade eligibility. Default: `false`. Edited in the Scenario 4 success modal while `CURRENT`; read-only summary after success. | "¿Se derrotó la Prisión de Hydra?" | Checkbox inside the success modal + read-only summary |
| `scenario4.playersEndedInHeroMode` | Array\<Integer\> | Players who ended the scenario in Hero mode. Each player must have ended in Hero mode individually to be eligible for the Basic → Improved upgrade. Values must correspond to active players only (1..playerCount). Invalid numbers (outside range) are ignored. Default: `[]`. Edited in the Scenario 4 success modal while `CURRENT`; read-only summary after success. | "Jugadores que acabaron en modo Héroe" | Dynamic Checkbox Group inside the success modal (labeled by active Hero Names) + read-only summary |
| `scenario4.playersEngagedWithEnemy` | Array\<Integer\> | Players engaged with an enemy at the end of the scenario. In Expert, each recorded player deals themselves an encounter card during Scenario 5 setup. Values must correspond to active players only (1..playerCount). Invalid numbers (outside range) are ignored. Default: `[]`. Edited in the Scenario 4 success modal while `CURRENT`; read-only summary after success. | Jugadores enfrentados a Esbirros | Dynamic Checkbox Group inside the success modal (labeled by active Hero Names) + read-only summary |
| `scenario4.alliesRemovedFromCampaign` | Array\<String\> (max 4) | Allies removed when the Hydra Prison side scheme was NOT defeated. Options are every non-empty entry of each run player's hero `heroeSpecificAlly` list from the hero catalog, one option per entry, labeled and stored as the exact string `heroName - allyName`; heroes with an empty list or blank entry contribute no option; legacy rescued-ally key strings are preserved and removable. Only recorded when `hydraPrisonDefeated` is `false`; cleared and disabled when it is `true`. Default: `[]`. | "Aliados retirados de la campaña" | Multi-select Checkbox Group inside the success modal (disabled when `hydraPrisonDefeated` is `true`) + read-only summary |

#### 5. Campaign Name (Campaign Name)

| Technical Key | UI Label (ES) | Notes |
|---|---|---|
| `campaignName` | La Tiranía de Cráneo Rojo | Technical value is `"The Rise of Red Skull"`. UI displays the Spanish label. |

#### 6. Campaign Notes (Campaign Notes)

| Technical Key | Type | UI Label (ES) | UI Component |
|---|---|---|---|
| `notes` | String (optional) | Notas de campaña (max 2000 chars) | Textarea |

#### 7. Obligation Healing Flow (`Curar`)

The `Curar` panel/button (`[data-role="expert-heal-panel"]` / `[data-action="heal"]`), generic
confirmation/result dialog and persistence lifecycle are shared by feature 034
(`src/features/campaign-run-detail/ui/expert-heal-control.ts` and `heal-dialog.ts`). Campaign
001's eligibility, obligation random selection, HP restoration and Spanish copy are implemented
by its registered Expert heal policy (`src/features/campaign-001/ui/expert-heal-policy.ts`,
D-166–D-168). The requirement on `obligations` remains:

In Expert runs each player card always shows a `Curar` button next to the read-only
obligation list. The button is disabled until Scenario 1 is `SUCCESSFUL`, a scenario from
Scenario 2 onwards is `CURRENT`, the run is `IN_PROGRESS`, the player's `currentHp` is
below the hero catalog printed HP and at least one of the four obligation types is
unassigned. In Normal runs the entire obligation UI stays hidden.

When the enabled `Curar` button is clicked, a native confirmation dialog opens without
changing the run or drawing a random obligation. It explains that a random unassigned
obligation will be added and HP restored and offers `Cancelar` and `Curar`. Cancelling,
pressing Escape or closing the dialog changes nothing and consumes no randomness.

Confirming `Curar` selects one unassigned obligation uniformly at random from the
player's remaining obligation types, appends it to the player's `obligations`, restores
`currentHp` to the printed HP from the hero catalog, persists the run in one write and
shows `Obligación añadida: {obligationName}` in the same dialog with a `Cerrar` action.
If all four obligation types are already assigned, the button stays visible but disabled
and the text "Todas las obligaciones han sido añadidas al mazo del jugador" is shown; no
fifth obligation can be added. Terminal runs keep the panel read-only with the button
disabled.

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Basic to Improved Upgrade Milestone Rule

A player's `basicUpgrade.tier` is evaluated whenever any of the following changes occur:

- `scenario4.hydraPrisonDefeated` is toggled.
- `scenario4.playersEndedInHeroMode` is modified.
- The status of Scenario 4 changes (e.g., `CURRENT` → `SUCCESSFUL`).

The tier transitions automatically:

- **BASIC → IMPROVED**: when **all** of the following conditions are met:
  1. Scenario 4 (Arnim Zola) status is `"SUCCESSFUL"`.
  2. `scenario4.hydraPrisonDefeated === true` (global condition — applies to all players).
  3. The player's number is included in `scenario4.playersEndedInHeroMode` (individual condition — each player must have ended in Hero mode).

- **IMPROVED → BASIC (reversal)**: if any of the above conditions ceases to be met (e.g., player changes their answer in `playersEndedInHeroMode`), the tier automatically reverts to `"BASIC"`.

- **Terminal state blocking**: if the campaign status is `"COMPLETED"`, `"ABANDONED"`, or `"LOST"`, automatic tier transitions are blocked. The tier remains frozen at its current value. Scenario 4 data fields are not editable in terminal states (feature 029, D-148); the tier stays frozen and is re-evaluated only when the campaign is reverted to `IN_PROGRESS`.

No user action is required for either transition (except in terminal states where transitions are blocked).

#### Obligation Assignment Rule (Expert Mode)

When `campaignDifficulty === "EXPERT"`, before each scenario begins (except the first), each player may add one obligation card to their deck through the `Curar` action. In the UI, the `Curar` button is always visible on each Expert player card, but is enabled only when Scenario 1 is `SUCCESSFUL`, a scenario from Scenario 2 onwards is `CURRENT`, the run is `IN_PROGRESS`, the player's `currentHp` is below the hero catalog printed HP and an unassigned obligation remains. Confirming `Curar` randomly selects one unassigned obligation from the player's remaining obligation types, adds it to `obligations`, restores `currentHp` to the base HP value from the hero catalog (`heroData.heroePrintedHp`), persists the change and shows the added obligation's Spanish label in the dialog. Cancelling or pressing Escape changes nothing.

- Max 4 obligations per player across the entire campaign.
- The same obligation type can be shared by multiple players (multiple copies exist), but a single player cannot hold the same obligation type more than once.
- The old `Aleatorio` button and manual obligation-selection popup are replaced by the `Curar` confirmation flow (feature 033, D-161, D-162).
- If the player already has all 4 obligations, the `Curar` button remains visible but disabled and the text "Todas las obligaciones han sido añadidas al mazo del jugador" is shown.
- The obligation list displays up to 4 rows as read-only items, each showing one assigned obligation.
- Terminal runs keep the obligation panel read-only with the `Curar` button disabled.

#### Rescued Ally Uniqueness

The `rescuedAlly` field accepts up to 4 values per player. Allies are rescued in Scenario 3 (Taskmaster) and are selected per player inside the Scenario 3 success modal while Scenario 3 is `CURRENT` (feature 029, D-143); they are not shown in the run until assigned. No ally may be repeated across players — each ally can only be assigned to one player in the entire campaign. If no ally is rescued, the field remains as `[]` (empty array). Validation requires checking all `players[].rescuedAlly` arrays globally — no value may appear in more than one player's array. If a duplicate is detected, the conflicting option is disabled and a warning is shown: "Este aliado ya está seleccionado por otro jugador". Selected allies can be unchecked in the modal draft to remove them. If all allies are removed, the field remains as `[]` (not `undefined`). The changes are applied to the modal draft and persisted when the scenario result is confirmed with `Superado`.

#### Scenario3Data Validation

- `rescuedAlliesCount` should ideally match the total count of allies across all players (`sum(players[].rescuedAlly.length)`). The system may display a warning if the count doesn't match, but does not enforce this constraint.
- The final HP of each player at the end of the scenario (Expert) is stored in `scenarios[].endingHp` (common `ScenarioEntry` field). Its validation and editing are delegated to `specs/campaigns/data_spec.md`; there is no campaign-specific validation for this data.

#### Upgrades Assignment Condition

`techUpgrade` and `basicUpgrade` are only assigned to a player when the corresponding scenario becomes `SUCCESSFUL`:

- `techUpgrade`: assigned when Scenario 1 (Crossbones) is `SUCCESSFUL`.
- `basicUpgrade`: assigned when Scenario 2 (Absorbing Man) is `SUCCESSFUL`.

If a scenario is not yet `SUCCESSFUL`, the corresponding upgrade field remains `undefined`.

#### Scenario4Data Validation

- `playersEngagedWithEnemy`: values must correspond to valid active playerNumbers (1..playerCount). Invalid numbers outside the range are ignored. In Expert difficulty, the system may display an informational notice when Scenario 5 starts indicating that each recorded player must deal themselves an encounter card.
- `alliesRemovedFromCampaign`: must be empty when `hydraPrisonDefeated === true` (a warning is shown if the list is non-empty while the prison is marked defeated). When `hydraPrisonDefeated === false`, the user may record up to 4 unique plain strings from every non-empty entry in the run heroes' `heroeSpecificAlly` lists formatted `heroName - allyName`; heroes with an empty list or blank entry contribute no option, and duplicates collapse. Previously stored legacy strings (for example rescued-ally keys) are preserved, shown for removal when editing, and displayed unchanged in summaries. The same string may not appear more than once in the list.
- The UI disables `alliesRemovedFromCampaign` while `hydraPrisonDefeated` is `true` and offers it only inside the Scenario 4 success modal while the scenario is `CURRENT`; after success the summary is read-only.
- The system displays a warning if any removed entry's ally name matches an ally present in any player's `rescuedAlly` list (for legacy keys, map the key to its rescued ally name), indicating that the ally is now removed from the campaign for the remainder.

#### Campaign Defeat (Expert)

When the last scenario (`scenario5`) transitions to `FAILED` and `campaignDifficulty` is `"EXPERT"`, the campaign `status` automatically transitions to `"LOST"` and `endDate` is set to the current date. All other scenarios retain their current statuses and per-player data (`techUpgrade`, `basicUpgrade`, `rescuedAlly`, `obligations`) remain unchanged. Reverting from `"LOST"` to `"IN_PROGRESS"` mirrors the `COMPLETED` → `IN_PROGRESS` reversion (scenario5 set to `CURRENT`, `endDate` cleared to `null`); all other data is preserved unchanged and `basicUpgrade.tier` is re-evaluated when Scenario 4 conditions change.

#### Notes

The `notes` field is a free-form text area for any campaign-related annotations the player wishes to record.

### UI Behavior Rules

#### Dynamic Checkbox Generation (Scenario 4)

The UI components for `scenario4.playersEndedInHeroMode` must dynamically generate checkboxes using the `heroeName` defined in `players[]`.

#### Basic to Improved Upgrade Dynamic UI

When `basicUpgrade.tier` transitions (either direction) due to changes in `scenario4.hydraPrisonDefeated`, `scenario4.playersEndedInHeroMode`, or Scenario 4 status, the UI display label adjusts accordingly (e.g., changing "Mejora básica de Ataque" to "Mejora superior de Ataque" when upgraded, or back when reversed).

#### Rescued Ally UI

Inside the Scenario 3 success modal (while Scenario 3 is `CURRENT`), each player has rescued ally selection controls listing the 4 rescued ally options; selected allies are shown as checked options that can be unchecked in the modal draft to remove them. The player panel and run detail show no rescued ally controls until Scenario 3 is `SUCCESSFUL`; after success a read-only summary shows the rescued count and each player's assigned allies only when assigned. If an ally in the draft is also selected by another player, the conflicting option is disabled and the warning "Este aliado ya está seleccionado por otro jugador" is displayed with the holder. If all allies are removed, the field remains as `[]` (empty array), not `undefined`. (Feature 029, D-143.)

#### Scenario Success Modal

All scenario-row option fields for Scenario 1–4 are rendered only inside the shared native dialog opened by the row `Superado` action, edited on an in-memory draft, and persisted only when that modal's `Superado` button confirms the result. `Cancelar` or Escape discards draft changes. After success the row shows a read-only Spanish summary of recorded choices and no editable option controls; reverting to `CURRENT` opens the modal pre-filled, and reverting to `PENDING` resets the options. Terminal runs are read-only; the former exception allowing completed Scenario 4 edits in terminal runs is removed. (Feature 029, D-140, D-141, D-148.)

#### Scenario-Gated Fields

Player-specific fields that depend on scenario completion (`techUpgrade`, `basicUpgrade`) must be disabled in the UI until the corresponding scenario reaches `SUCCESSFUL` status. `techUpgrade` is immutable once assigned (no editing after draft finalization). When `basicUpgrade` is `undefined` (Scenario 2 not yet completed), the UI shows a placeholder: "No disponible".

`rescuedAlly` has different gating: it is editable only inside the Scenario 3 success modal while Scenario 3 is `CURRENT` in an `IN_PROGRESS` run. When Scenario 3 is `PENDING`, `SUCCESSFUL`, or `FAILED`, no rescued ally controls are rendered; after success a read-only summary lists assigned allies only when assigned. Retrying a failed Scenario 3 returns it to `CURRENT`.

#### Scenario Data Entry

Scenario data fields (`experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `rescuedAlliesCount`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy`, `alliesRemovedFromCampaign`) follow the common editability rules in `specs/campaigns/data_spec.md` with the feature 029 override: editable only inside the scenario success modal while the scenario is `CURRENT` in an `IN_PROGRESS` run; read-only Spanish summary when `SUCCESSFUL`; locked with no inline option controls when `PENDING` or `FAILED`; terminal runs read-only. The final HP per player (`scenarios[].endingHp`) follows its own common editability rules.

### Out of Scope

- Automatic calculation of victory/defeat for each scenario (recorded manually).
- Persistence in IndexedDB (implementation concern).
- Separation of business logic from UI (implementation concern).
- Unit and integration tests (implementation concern).

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business content is faithful to the validated source material.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields (e.g. `currentHp`).
- UI labels are in Spanish (Spain).

### Open Questions

- None known.
