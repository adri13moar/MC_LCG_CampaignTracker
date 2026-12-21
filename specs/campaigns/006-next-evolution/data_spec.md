<!-- spec-meta
{"campaignId":"006","document":"data_spec"}
-->

# NEXT Evolution Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, dynamic selection rules, and business rules for "NEXT Evolution" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/006-next-evolution/` — `rulebook_en.pdf` (publication name `mc40_next_evolution_rulebook-compressed.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `mc40_next_evolution_campaign_log-compressed.pdf`), and `campaign-sheet_es.pdf` (image-only).
- The campaign has 5 scenarios played in order.
- Scenario 1 involves defeating exactly 3 unique Marauders from a pool of 7. The selection is a hard block: save and scenario advancement are disabled until all 3 are chosen.
- Scenario 2 includes a randomizer that selects one remaining Marauder (from the 4 not defeated in Scenario 1). The randomizer can only be used once per run.
- The campaign tracks Morlocks saved (1–4), Hope Summers' damage across scenarios 3–4, and 6 fixed player side schemes.
- `savedMorlocks` is limited to 1–4; 0 saved Morlocks is recorded as a failed scenario. This is a developer decision (2026-12-11) interpreting the rulebook's "number of Morlock allies still in play"; it is intentional and not a transcription error.
- Player side schemes are trackers only; achieving them does not grant modeled benefits.
- When a player side scheme is not achieved and the scenario reverts, the scheme is locked (removed from the campaign). On retry, the same scheme must be reused.
- Expert healing follows the campaign rulebook Expert Campaign Only setup instructions for Scenarios 2–5 (`A la Fuga`, `Juggernaut`, `Mister Siniestro`, `Dyscordia`): each player may place one acceleration token on the main scheme (Scenarios 2 and 4) or receive 1 facedown encounter card (Scenarios 3 and 5) to heal their identity to its full hit point value. Heal usage is recorded per scenario in the optional additive `healedPlayers` field (D-166, D-170, D-173).

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | `isAchieved` remains toggleable while its assigned scenario is `SUCCESSFUL`, for error correction (BR-4). | `[OVERRIDE, declared]` |
| Reversion | On `SUCCESSFUL → CURRENT` no locks are applied; locked schemes are only produced by a full reversion. | `[BASE RULE, aligned]` |
| Campaign status | Scenario 5 `FAILED` in `EXPERT` makes the campaign `LOST`. | `[BASE RULE, aligned]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData, ScenarioEntry, ScenarioStatus } from '../data_spec';

export type Marauder =
  | "ARCLIGHT"    // Arco Voltaico
  | "BLOCKBUSTER" // Demoledor
  | "CHIMERA"     // Quimera
  | "GREY_CROW"   // Cuervo Gris
  | "HARPOON"     // Arpón
  | "RIPTIDE"     // Marea
  | "VERTIGO";    // Vértigo

export type CampaignPlayerSideSchemeKey =
  | "GATHER_THE_TEAM"         // Reunir al equipo
  | "ESTABLISH_SAFE_HAVEN"    // Establecer un refugio seguro
  | "GEAR_UP"                 // Pertrecharse
  | "MISSION_PREP"            // Preparativos para la misión
  | "PRACTICE_MANEUVERS"      // Practicar maniobras
  | "PREPARE_DEFENSES";       // Preparar las defensas

export interface PlayerSideSchemeProgress {
  schemeKey: CampaignPlayerSideSchemeKey;
  chosenScenario: number | null; // Scenario number (1-5) or null if not yet assigned
  isAchieved: boolean;           // Whether the side scheme was achieved
  isLocked: boolean;             // True when scheme was not achieved and scenario reverted (removed from campaign)
}

// Scenario Progress (extends common ScenarioEntry)
export interface NextEvolutionScenarioEntry extends ScenarioEntry {
  healedPlayers?: number[]; // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario including scenario5; never rewritten on read.
}

export interface NextEvolutionCampaignState extends CommonCampaignState {
  campaignName: "NEXT Evolution";
  players: CommonPlayerData[];
  scenarios: Record<string, NextEvolutionScenarioEntry>;

  // Global Counters & Trackers
  defeatedMarauders: Marauder[];             // 3 Marauders defeated in Scenario 1 (Morlock Siege). Empty at creation; must contain exactly 3 unique values before Scenario 1 can be marked SUCCESSFUL.
  marauderScenario2: Marauder | null;        // Marauder selected for Scenario 2 via randomizer (null = not yet randomized)
  savedMorlocks: number | null;              // Morlocks saved in Scenario 1. null when not assigned. Set to 1-4 when Scenario 1 is SUCCESSFUL; 0 Morlocks = scenario FAILED (not stored here). Editable only while Scenario 1 is CURRENT; locked (read-only) once SUCCESSFUL or the campaign is terminal.
  hopeSummersDamageScenario3: number;       // Dropdown (0 to 3) — Hope Summers damage after Scenario 3. 0 = no damage, 3 = 3 damage. Default: 0.
  hopeSummersDamageScenario4: number;       // Dropdown (0 to 3) — Hope Summers damage after Scenario 4. 0 = no damage, 3 = 3 damage. Default: 0.

  // Campaign Player Side Schemes Table (fixed tuple of 6, initialized at run creation)
  playerSideSchemes: [
    PlayerSideSchemeProgress, PlayerSideSchemeProgress, PlayerSideSchemeProgress,
    PlayerSideSchemeProgress, PlayerSideSchemeProgress, PlayerSideSchemeProgress
  ];
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `NextEvolution` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.
> - `defeatedMarauders` is `Marauder[]` (not a fixed tuple). Empty at creation. Must contain exactly 3 unique Marauders before Scenario 1 can be marked `SUCCESSFUL`. The "3 slots filled" check compares `defeatedMarauders.length === 3` and validates uniqueness.
> - `marauderScenario2` is nullable: `null` until the randomizer button is pressed, then set to the selected Marauder. It can be set once per playthrough attempt (no re-randomize of the same attempt). Reverts to `null` if Scenario 1 or Scenario 2 reverts; the button auto-re-enables and the retry draws anew (the previous draw is not preserved).
> - `chosenScenario` is `number | null`: null when not yet assigned, 1-5 when assigned. Plans with `chosenScenario: null` are ignored on save (not required). When a scheme is locked (`isLocked: true`), `chosenScenario` is preserved (not reset to null) and cannot be changed.
> - `isLocked` is `boolean`: false by default. Set to `true` when a scheme is not achieved and its scenario reverts. Locked schemes cannot be reassigned or have their `isAchieved` changed.
> - `savedMorlocks` is `number | null`: null when not assigned, 1-4 when Scenario 1 is SUCCESSFUL. Read-only once Scenario 1 is `SUCCESSFUL` or the campaign is terminal.
> - `playerSideSchemes` is a fixed tuple of 6 elements, not a growable array.
> - `PlayerSideSchemeProgress` does NOT contain Spanish text fields. Display labels (scheme name, encounter card, environment) are derived from `schemeKey` in the UI layer via a lookup map.
> - `scenarios[key].healedPlayers` is an optional additive per-scenario array of unique integer player numbers (1-4), missing reads as `[]`, reads filter to active players (1..`playerCount`), and it is never rewritten on read. The field requires no persisted-shape, IndexedDB schema or backup format version bump (D-170).

### Field Specifications & User Interface (UI) Mapping

#### Global Counters

**Merodeadores derrotados (Scenario 1):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `defeatedMarauders` | Marauder[] (length 0-3) | 3 Marauders defeated in Scenario 1 (Morlock Siege). Empty at creation. User selects one per dropdown. Must contain exactly 3 unique values before marking Scenario 1 as SUCCESSFUL (hard block: the SUCCESSFUL transition is disabled until the selection is complete). | Merodeadores derrotados (1, 2, 3) | 3 Dynamic Dropdowns |

**Option Display Labels (ES) — derived from the Marauder key at the UI layer:**

- `ARCLIGHT` → Arco Voltaico
- `BLOCKBUSTER` → Demoledor
- `CHIMERA` → Quimera
- `GREY_CROW` → Cuervo Gris
- `HARPOON` → Arpón
- `RIPTIDE` → Marea
- `VERTIGO` → Vértigo

**Dynamic Rule:** Selecting a Marauder in one dropdown removes it from available choices in the other two. All 3 slots must be filled with unique Marauders before the user can save or mark Scenario 1 as SUCCESSFUL.

**"Merodeador del Escenario 2" (Randomizer):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `marauderScenario2` | Enum \| null | Marauder selected for Scenario 2 via randomizer. `null` until the randomizer button is pressed. Pool: all Marauders NOT in `defeatedMarauders` (4 available). Button is disabled until `defeatedMarauders.length === 3`. Set once per playthrough attempt (no re-randomize). If Scenario 1 reverts, `marauderScenario2` resets to `null` and the button auto-re-enables; the retry draws anew (the previous draw is not preserved). | "Merodeador del Escenario 2" | Button (randomize) + Display |

**Morlocks a salvo:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `savedMorlocks` | Integer (1-4) \| null | Number of Morlocks saved in Scenario 1 (Morlock Siege). `null` when not assigned. Editable only while Scenario 1 is `CURRENT`; required (1–4) to mark Scenario 1 `SUCCESSFUL` (hard block while `null`). The dropdown offers values 1–4 only; 0 is not a selectable value. When the players lose (0 Morlocks saved), the scenario is recorded as `FAILED` via the scenario status control (retryable per the common spec) and `savedMorlocks` is not stored (`null`). Read-only (follows the scenario record lock) once Scenario 1 is `SUCCESSFUL` or the campaign is terminal. | Morlocks a salvo | Dropdown (Values: 1, 2, 3, 4) |

**Vida restante de Hope Summers:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `hopeSummersDamageScenario3` | Integer (0-3) | Hope Summers damage after Scenario 3. 0 = no damage, 3 = maximum damage. Default at creation and on reversion: 0. Rulebook formula: damage = 3 − remaining HP. | "Daño de Hope Summers (Escenario 3)" | Dropdown (Values: 0, 1, 2, 3) |
| `hopeSummersDamageScenario4` | Integer (0-3) | Hope Summers damage after Scenario 4. 0 = no damage, 3 = maximum damage. Default at creation and on reversion: 0. Rulebook formula: damage = 3 − remaining HP. | "Daño de Hope Summers (Escenario 4)" | Dropdown (Values: 0, 1, 2, 3) |

#### Campaign Player Side Schemes Table

Fixed tuple of 6 rows, initialized automatically at run creation. Display labels (scheme name, encounter card, environment) are derived from `schemeKey` via a lookup map in the UI layer — NOT stored in the data entity.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `playerSideSchemes[i].schemeKey` | Enum | Identifies the side scheme. Used to derive display labels from lookup map. | (interno) | (n/a) |
| `playerSideSchemes[i].chosenScenario` | Integer (1-5) \| null | Scenario number (1-5) in which the scheme was attempted, or null if not yet assigned. Plans with null `chosenScenario` are ignored on save (not required). Editable while the assigned scenario is `CURRENT`. Default for reversion: null. **Locked behavior:** when `isLocked` is true, this field preserves its value and cannot be changed. | Escenario elegido | Dropdown (Values: 1, 2, 3, 4, 5) |
| `playerSideSchemes[i].isAchieved` | Boolean | Whether the player side scheme was achieved. Requires `chosenScenario` to be assigned first (checkbox disabled when `chosenScenario` is null). Editable while the assigned scenario is `CURRENT`, and — as a campaign-specific exception to the base spec — also toggleable while it is `SUCCESSFUL` (for error correction; see BR-4). Default for reversion: false. **Locked behavior:** when `isLocked` is true, this field cannot be changed. | ¿Conseguida? | Checkbox |
| `playerSideSchemes[i].isLocked` | Boolean | When true, the scheme was not achieved and its scenario reverted — the scheme is removed from the campaign. Locked schemes preserve `chosenScenario` and cannot have `isAchieved` changed. Default: false. | (bloqueado) | Read-only indicator |

**Static row data (derived from `schemeKey` via UI lookup map):**

| Index | `schemeKey` | Plan secundario de jugador | Carta de Encuentro | Entorno |
|---|---|---|---|---|
| 0 | `GATHER_THE_TEAM` | Reunir al equipo | Malicia | Equipo reunido |
| 1 | `ESTABLISH_SAFE_HAVEN` | Establecer un refugio seguro | Desvanecedor | Refugio seguro establecido |
| 2 | `GEAR_UP` | Pertrecharse | Sobrecargado | Pertrechados |
| 3 | `MISSION_PREP` | "Preparativos para la misión" | Disruptor | "Preparados para la misión" |
| 4 | `PRACTICE_MANEUVERS` | Practicar maniobras | Lady Mente Maestra | Maniobras practicadas |
| 5 | `PREPARE_DEFENSES` | Preparar las defensas | Bajo presión | Defensas preparadas |

#### Scenario Expert Healing Record

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].healedPlayers` | Array\<Integer\> | Internal persisted record (not directly edited). Player numbers (1–4) that already used Expert healing during this scenario's setup; valid unique integer values, missing reads as `[]`, reads filter to active players (1..`playerCount`) and never rewrite the stored array; stored per scenario including `scenario5`. Drives `Curar` availability. | — | Internal persisted record (not directly edited) |

#### Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-15–FR-20) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the scenario-specific explanation (the acceleration token or facedown encounter card is applied on the tabletop):

- Scenarios 2 (`A la Fuga`) and 4 (`Mister Siniestro`): `Coloca 1 ficha de aceleración en el esquema principal para curar al héroe hasta sus puntos de vida impresos.`
- Scenarios 3 (`Juggernaut`) and 5 (`Dyscordia`): `Recibe 1 carta de encuentro boca abajo para curar al héroe hasta sus puntos de vida impresos.`

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the scenario-specific result (`{printed}` is replaced by the hero's numeric printed HP):

- Scenarios 2 and 4: `Ficha de aceleración colocada: puntos de vida restaurados a {printed}.`
- Scenarios 3 and 5: `Carta de encuentro boca abajo: puntos de vida restaurados a {printed}.`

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

#### BR-1: Marauder Selection Uniqueness (Scenario 1)

Across the 3 `defeatedMarauders` dropdown slots, each selected Marauder must be unique. When a Marauder is assigned to one slot, hide/disable it in the remaining slots. All 3 slots must be filled with unique Marauders (`defeatedMarauders.length === 3` with unique values) before:
- The "mark as SUCCESSFUL" button for Scenario 1 is enabled.

This is a hard block: the system must block the Scenario 1 `SUCCESSFUL` transition and disable the "mark as SUCCESSFUL" button when fewer than 3 unique Marauders are assigned.

#### BR-2: Manual Marauder Reset (Scenario 1)

If the user reverts Scenario 1 from `"SUCCESSFUL"` to `"CURRENT"` or `"PENDING"`, the 3 Marauders in `defeatedMarauders` are NOT cleared automatically. A manual reset button is available to clear the selection, but it is only enabled when Scenario 1 is in `"CURRENT"` status. This includes after reverting Scenario 1 back to `"CURRENT"` from a later state.

When the user attempts to save after reverting Scenario 1 with 3 Marauders still assigned, the system allows the save but displays a warning that the Marauders may no longer be valid for the current scenario state.

#### BR-3: Scenario 2 Marauder Randomizer

A randomizer tool for Scenario 2 selects one Marauder to include. Its pool contains all Marauders **except** those recorded in `defeatedMarauders` (the 3 eliminated in Scenario 1). The pool has exactly 4 Marauders. The randomizer is presented as a button that generates a random selection from the pool and stores the result in `marauderScenario2`. The button is disabled until `defeatedMarauders.length === 3`. Once the randomizer has been used, it cannot be re-triggered for the same playthrough attempt (no re-randomize). `marauderScenario2` starts as `null` and is set at most once per attempt.

If Scenario 1 or Scenario 2 reverts, `marauderScenario2` reverts to `null` and the button auto-re-enables (subject to the `defeatedMarauders.length === 3` condition). The retry draws anew — the previous draw is not preserved.

#### BR-4: Side Scheme Trackers

Each of the 6 side scheme rows independently tracks:
- `chosenScenario`: the scenario number (1-5) in which the scheme was attempted, or null if not yet assigned. Plans with `chosenScenario: null` are ignored on save (not required). When `isLocked` is true, this field preserves its value and cannot be changed.
- `isAchieved`: boolean completion state. Requires `chosenScenario` to be assigned first — the checkbox is disabled when `chosenScenario` is null. When `isLocked` is true, this field cannot be changed.
- `isLocked`: boolean lock state. Set to `true` when a scheme is not achieved (`isAchieved: false`) and its assigned scenario reverts. Locked schemes are removed from the campaign: `chosenScenario` is preserved, `isAchieved` is frozen, and the row becomes read-only. The user must reuse the same locked scheme on retry (cannot reassign).

`playerSideSchemes` is initialized as a fixed tuple of 6 rows at run creation. Rows cannot be added or removed.

The fields are editable only while the assigned scenario is `CURRENT`. As a campaign-specific exception to the base spec (`specs/campaigns/data_spec.md` — "Scenario Data Editability"), `isAchieved` remains toggleable while the assigned scenario is `SUCCESSFUL`, for error correction after recording (locked schemes are excluded regardless). Locked schemes (`isLocked: true`) are always read-only. Each row gates independently: on a reverted scenario, locked schemes stay frozen while other (unlocked) schemes may still be assigned to that same scenario.

Display labels (scheme name, encounter card name, environment name) are derived from `schemeKey` via a lookup map in the UI layer. They are NOT stored in the data entity.

#### BR-5: Scenario Data Reversion

Reversion semantics follow the common spec (`specs/campaigns/data_spec.md`), with campaign-specific field defaults only for transitions that reset data:

- **`SUCCESSFUL` → `CURRENT`** (unlock): the scenario's specific fields are NOT reset; they become editable again. No locks are applied.
- **`SUCCESSFUL` → `PENDING`** (full revert): campaign-specific fields dependent on that scenario revert to their defined default values, and unachieved side schemes get locked (see below).
- **`CURRENT` → `PENDING`**: same as full revert (fields reset and unachieved side schemes lock).
- **`FAILED` → `CURRENT`** (retry): fields are unlocked and NOT reset (values preserved).

If multiple side schemes are assigned to the same scenario, ALL of them are evaluated together on a full revert.

| Field | Default Value on (full) Reversion |
|---|---|
| `hopeSummersDamageScenario3` | `0` (no damage) — if Scenario 3 reverts |
| `hopeSummersDamageScenario4` | `0` (no damage) — if Scenario 4 reverts |
| `playerSideSchemes[i].chosenScenario` | `null` (unassigned) — for ALL plans assigned to the reverting scenario, UNLESS `isLocked` is true (locked schemes preserve their value) |
| `playerSideSchemes[i].isAchieved` | `false` — for ALL plans assigned to the reverting scenario, UNLESS `isLocked` is true (locked schemes preserve their value) |
| `playerSideSchemes[i].isLocked` | `true` — for ALL plans assigned to the reverting scenario that have `isAchieved: false` (scheme not achieved = removed from campaign) |
| `marauderScenario2` | `null` (unassigned) — if Scenario 1 or Scenario 2 reverts (retry draws anew) |
| `defeatedMarauders` | NOT reverted automatically (see BR-2 Manual Marauder Reset) |

#### BR-6: Saved Morlocks Validation & Locking

`savedMorlocks` records the Morlocks saved in Scenario 1 (Morlock Siege). It is `null` (not assigned) or an integer in the range 1-4. The field is editable only while Scenario 1 is `CURRENT`. It is a hard block while `null`: the Scenario 1 `SUCCESSFUL` transition is disabled until a value 1-4 is selected. 0 is not a selectable/stored value: when the players lose (0 Morlocks saved), the scenario is recorded as `FAILED` via the scenario status control — `savedMorlocks` is not stored and the `FAILED` state is retryable per the common spec (it is not a campaign `LOST`).

Once Scenario 1 is `SUCCESSFUL` (or the campaign is terminal), the field is read-only — the scenario record lock from the common spec covers it; no additional campaign lock is needed.

#### BR-7: Expert Campaign — Scenario 5 Defeat

In Expert campaign difficulty, if Scenario 5 (Stryfe) is defeated by the villains (players fail the objective), the campaign status transitions to `LOST` (Stryfe escapes → players lose the campaign). This overrides the normal scenario advancement.

### Out of Scope

- Player side schemes are **trackers only**; achieving them does not grant modeled benefits.
- No rules link `savedMorlocks` with other campaign counters.
- The Marauder selected for Scenario 2 is not stored in `defeatedMarauders` (only the 3 from Scenario 1).

## 5. Closure

### Completion Criteria

- Every schema field has a corresponding UI mapping (Technical Key → component).
- Business content is faithful to the validated source data.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields.
- `defeatedMarauders` is `Marauder[]` empty at creation; must have exactly 3 unique values before marking Scenario 1 SUCCESSFUL (hard block).
- `marauderScenario2` is nullable and set at most once per playthrough attempt via randomizer; reverts to null on scenario 1 or 2 reversion; button auto-re-enables (retry draws anew).
- `chosenScenario` is `number | null`; null = ignored on save, 1-5 = assigned.
- `isLocked` prevents reassignment of `chosenScenario` and changes to `isAchieved`.
- `savedMorlocks` is `number | null`; null = unassigned; required (1–4) to mark Scenario 1 SUCCESSFUL; 0 = scenario FAILED.
- `playerSideSchemes` is a fixed tuple of 6.
- Display labels are derived from `schemeKey` in the UI layer, not stored in the schema.
- `hopeSummersDamage*` uses range 0-3 (damage, not remaining HP); default at creation and on reversion = 0.
- `isAchieved` requires `chosenScenario` assigned first (checkbox disabled when null).
- Save after reverting scenario 1 with Marauders: allowed with warning.
- Exceptions to base spec editability rules are explicitly documented.
- Scenario reversion locks unachieved side schemes (isLocked=true) and resets achieved ones.
- UI labels are in Spanish (Spain).
- Expert Scenario 5 defeat transitions to `LOST` (BR-7).
- `savedMorlocks` read-only follows the scenario record lock (no extra campaign lock).
- Reversion differentiates `SUCCESSFUL → CURRENT` (unlock, no reset) from full reverts (reset + side scheme locks).

### Open Questions

- None.

---

## Appendix (optional)

### Marauder Reference

| Key | Spanish Name |
|---|---|
| ARCLIGHT | Arco Voltaico |
| BLOCKBUSTER | Demoledor |
| CHIMERA | Quimera |
| GREY_CROW | Cuervo Gris |
| HARPOON | Arpón |
| RIPTIDE | Marea |
| VERTIGO | Vértigo |

### Player Side Schemes Reference

| Index | schemeKey | Plan secundario | "Carta de Encuentro" | Entorno |
|---|---|---|---|---|
| 0 | GATHER_THE_TEAM | Reunir al equipo | Malicia | Equipo reunido |
| 1 | ESTABLISH_SAFE_HAVEN | Establecer un refugio seguro | Desvanecedor | Refugio seguro establecido |
| 2 | GEAR_UP | Pertrecharse | Sobrecargado | Pertrechados |
| 3 | MISSION_PREP | "Preparativos para la misión" | Disruptor | "Preparados para la misión" |
| 4 | PRACTICE_MANEUVERS | Practicar maniobras | Lady Mente Maestra | Maniobras practicadas |
| 5 | PREPARE_DEFENSES | Preparar las defensas | Bajo presión | Defensas preparadas |
