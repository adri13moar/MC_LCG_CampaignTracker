<!-- spec-meta
{"campaignId":"007","document":"data_spec"}
-->

# The Age of Apocalypse Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, dynamic assignment rules, and business rules for "The Age of Apocalypse" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/007-age-of-apocalypse/` — `rulebook_en.pdf` (publication name `mc45_age_of_apocalypse_rulebook.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `mc45_age_of_apocalypse_campaign_log.pdf`), and `campaign-sheet_es.pdf`.
- The campaign has 5 scenarios played in order.
- 5 side missions (4 regular + 1 professor) are randomly assigned to scenarios as they become CURRENT. The professor mission is always assigned to scenario 5. Assignments persist across sessions.
- Each side mission tracks a defeated/not-defeated result as mutually exclusive checkboxes.
- 5 Overseers (Mister Sinister, Shadow King, Abyss, Sugar Man, Mikhail Rasputin) are tracked independently of side mission results.
- `playerCardsData.json` is transcribed from the campaign player cards. The Spanish names (`Destino`, `Destello`, `Morfo`, `Hombre-X`, `Equipo para la misión`, `Medidas desesperadas`) were confirmed by the developer against the physical cards (2026-12-11).
- Campaign outcome is determined by the "Protect the Professor" mission result after Scenario 5: if defeated → WIN; if not defeated → LOST.
- Expert healing follows the campaign rulebook Expert Campaign Only setup instructions for Scenarios 2–5 (`Cuatro Jinetes`, `Apocalipsis`, `Bestia Oscura`, `En Sabah Nur`): each player may place 3 threat on the MISSION side scheme to heal their identity to its full hit point value. Heal usage is recorded per scenario in the optional additive `healedPlayers` field (D-166, D-170, D-173).

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | Mission result is editable while the mission's assigned scenario is `CURRENT` (Scenario 5 for the professor mission). | `[OVERRIDE, declared]` |
| Campaign outcome | Outcome is mission-gated after Scenario 5: professor mission defeated → `COMPLETED`, not defeated → `LOST`. | `[BASE RULE, aligned]` |
| Terminal result lock | The mission result is locked once Scenario 5 is `SUCCESSFUL` or `FAILED` (campaign `COMPLETED` or `LOST`). | `[OVERRIDE, declared]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

// Side Mission Keys (5 total: 4 regular + 1 professor)
export type SideMissionKey =
  | "SEATTLE_CORE"      // Liberar el Núcleo de Seattle (setNumber: 1)
  | "EVACUATE"          // Evacuar a los supervivientes (setNumber: 2)
  | "SEA_WALL"          // Sabotear la Muralla Marina (setNumber: 3)
  | "MISSING_MUTANTS"   // Encontrar a los mutantes desaparecidos (setNumber: 4)
  | "PROTECT_PROFESSOR"; // Proteger al Profesor (setNumber: 5)

// Overseer Keys
export type OverseerKey =
  | "MISTER_SINISTER"   // Mister Siniestro
  | "SHADOW_KING"       // El Rey Sombra
  | "ABYSS"             // Abismo
  | "SUGAR_MAN"         // Hombre de Azúcar
  | "MIKHAIL_RASPUTIN"; // Mikhail Rasputin

export type CampaignResult = "WIN" | "LOST" | null;

// Side Mission Progress per mission
export interface SideMissionProgress {
  missionKey: SideMissionKey;
  missionNameEs: string;
  setNumber: number;                // Static mission set identifier from missionsData.json (1-5). Stored as string ("1"..."5") in the JSON source and normalized to a number when loaded into the model.
  assignedScenario: number | null;  // Scenario where this mission is assigned (1-5). null when not yet assigned.
  isDefeated: boolean;              // Whether the players defeated the mission (mission succeeded). Initially false. Mutually exclusive with isNotDefeated once a result is recorded.
  isNotDefeated: boolean;           // Whether the players did not defeat the mission (mission failed). Initially false. Mutually exclusive with isDefeated once a result is recorded.
}

// Scenario Progress (extends common ScenarioEntry)
export interface AgeOfApocalypseScenarioEntry extends ScenarioEntry {
  healedPlayers?: number[]; // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario including scenario5; never rewritten on read.
}

// Full Campaign State Schema
export interface AgeOfApocalypseCampaignState extends CommonCampaignState {
  campaignName: "The Age of Apocalypse";
  players: CommonPlayerData[];
  campaignResult: CampaignResult;  // WIN or LOST, determined after Scenario 5 by "Protect the Professor" outcome
  scenarios: Record<string, AgeOfApocalypseScenarioEntry>; // Keys: "scenario1".."scenario5". Each scenario entry may carry optional healedPlayers usage.

  // Side Missions Table Data (exactly 5 missions, one per SideMissionKey, ordered by setNumber)
  sideMissions: SideMissionProgress[];

  // Overseers Defeated Status
  overseers: Record<OverseerKey, boolean>;
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `AgeOfApocalypse` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.
> - `scenarios[key].healedPlayers` is an optional additive per-scenario array of unique integer player numbers (1-4), missing reads as `[]`, reads filter to active players (1..`playerCount`), and it is never rewritten on read. The field requires no persisted-shape, IndexedDB schema or backup format version bump (D-170).

### Field Specifications & User Interface (UI) Mapping

#### Side Missions Table ("Misiones Secundarias")

Structured layout matching the physical campaign log table.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `sideMissions[i].missionKey` | SideMissionKey | Unique identifier for the mission. | (interno) | (n/a) |
| `sideMissions[i].missionNameEs` | string | Display name of the mission in Spanish. | Misión secundaria | Read-only text |
| `sideMissions[i].setNumber` | number | Static mission set identifier from missionsData.json (1-5). Stored as a string in the JSON source (`"1"`…`"5"`) and normalized to a number when loaded into the model. | (interno) | (n/a) |
| `sideMissions[i].assignedScenario` | number \| null | Scenario where this mission is assigned (1-5). null when not yet assigned. When a scenario passes from PENDING to CURRENT (or at creation for Scenario 1), a mission is randomly assigned. Editable only while the mission's assigned scenario is `CURRENT`; read-only once that scenario is `SUCCESSFUL` or `FAILED`. User can manually edit to correct errors, subject to the 1:1 and professor-5 invariants (BR-2). | Escenario asignado | Dropdown (Values: 1, 2, 3, 4, 5) |
| `sideMissions[i].isDefeated` | boolean | Whether the players defeated the mission (mission succeeded). Initially false. Mutually exclusive with isNotDefeated once a result is recorded. Editable while the scenario to which the mission is assigned is `CURRENT` (for the professor mission, Scenario 5): read-only once that scenario is `SUCCESSFUL` or `FAILED`. | Derrotada | Checkbox |
| `sideMissions[i].isNotDefeated` | boolean | Whether the players did not defeat the mission (mission failed). Initially false. Mutually exclusive with isDefeated once a result is recorded. Editable while the scenario to which the mission is assigned is `CURRENT` (for the professor mission, Scenario 5): read-only once that scenario is `SUCCESSFUL` or `FAILED`. | No derrotada | Checkbox |

**Mission Rows (Static Text):**

| Row | Misión secundaria | setNumber |
|---|---|---|
| 1 | "Liberar el Núcleo de Seattle" | 1 |
| 2 | "Evacuar a los supervivientes" | 2 |
| 3 | "Sabotear la Muralla Marina" | 3 |
| 4 | "Encontrar a los mutantes desaparecidos" | 4 |
| 5 | "Proteger al Profesor" | 5 |

#### Overseers Defeated Status ("Overseers derrotados")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `overseers` | Map\<`OverseerKey`, Boolean\> | Whether each Overseer has been defeated. | Overseers derrotados | 5 Individual Checkboxes |

**Option Display Labels (ES):**

- `MISTER_SINISTER` → Mister Siniestro (Mister Sinister)
- `SHADOW_KING` → El Rey Sombra (Shadow King)
- `ABYSS` → Abismo (Abyss)
- `SUGAR_MAN` → Hombre de Azúcar (Sugar Man)
- `MIKHAIL_RASPUTIN` → Mikhail Rasputin

#### Scenario Expert Healing Record

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].healedPlayers` | Array\<Integer\> | Internal persisted record (not directly edited). Player numbers (1–4) that already used Expert healing during this scenario's setup; valid unique integer values, missing reads as `[]`, reads filter to active players (1..`playerCount`) and never rewrite the stored array; stored per scenario including `scenario5`. Drives `Curar` availability. | — | Internal persisted record (not directly edited) |

#### Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-11–FR-17) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the campaign's explanation:

- Explanation: `Coloca 3 de amenaza en el esquema de misión para curar al héroe hasta sus puntos de vida impresos.`

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the result (`{printed}` is replaced by the hero's numeric printed HP):

- Result: `3 de amenaza en el esquema de misión: puntos de vida restaurados a {printed}.`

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

`scenarios[key].healedPlayers` is optional on the persisted run and a missing value reads as `[]`. Existing defaults remain unchanged: `assignedScenario` is `null` until assigned, `isDefeated` and `isNotDefeated` are `false`, each `overseers` entry defaults to `false`, and `campaignResult` is `null`. Reading a run never writes these defaults back; creation writes only common fields and scenario statuses (`healedPlayers` per D-170).

#### BR-1: Mission Assignment Timing

When a scenario transitions from `"PENDING"` to `"CURRENT"` (i.e., when the previous scenario is marked `"SUCCESSFUL"`), a side mission is automatically assigned to that scenario:
- **Scenario 1:** Since Scenario 1 starts as `"CURRENT"` at run creation (per the common spec), its mission is assigned **at creation time** — it does not wait for a status transition.
- **Scenarios 2-4:** One of the 4 regular missions (setNumbers 1-4) is randomly assigned. Missions already assigned to previous scenarios are excluded from the pool.
- **Scenario 5:** The professor mission (setNumber 5, "Proteger al Profesor") is always assigned.

The assignment is randomized at the moment of assignment (creation for Scenario 1, transition for scenarios 2-5) and stored in `assignedScenario`. **This assignment persists** across sessions — it is stored in the campaign state and does not change on reload.

#### BR-2: Mission Assignment Editability

The `assignedScenario` field is editable by the user to correct errors, even though campaign rules do not permit manual reassignment. The system allows manual changes to `assignedScenario` for error correction purposes **only while the mission's assigned scenario is `CURRENT`** and **only if** the change preserves:
- the 1:1 scenario–mission relationship (no two missions assigned to the same scenario), and
- the professor invariant: the professor mission (setNumber 5) remains assigned to scenario 5.

Once the mission's assigned scenario is `SUCCESSFUL` or `FAILED`, the assignment is read-only; correcting it requires reverting that scenario first (scenario record lock, per the common "Scenario Data Editability" rule).

#### BR-3: Mission Result Mutual Exclusivity

The fields `isDefeated` and `isNotDefeated` are mutually exclusive **only after a result is recorded**:
- **Initial state:** Both `isDefeated: false` and `isNotDefeated: false` (no result recorded). Both-false is always a valid state and represents "no result recorded"; the system does not track a separate "result was recorded" flag, so both-false is never rejected.
- **After recording:** Exactly one must be `true`, the other `false` (radio behavior: checking one unchecks the other).
- **Validation:** The system must reject a mission where both are `true` (ambiguous). Both `false` is valid (no result recorded / result cleared).

> The intended semantics of the field names: `isDefeated: true` means "the players defeated the mission" (mission succeeded → WIN outcome). `isNotDefeated: true` means "the players did not defeat the mission" (mission failed → LOST outcome). These are used consistently in the UI labels "Derrotada" / "No derrotada".

#### BR-4: Scenario-Mission Relationship

Each side mission is assigned to exactly one scenario (1:1 relationship). A scenario can have at most one side mission assigned. Missions already assigned to previous scenarios are excluded from the random pool when assigning to subsequent scenarios. The professor mission (setNumber 5) is always assigned to scenario 5. The user can manually edit `assignedScenario` to correct errors, even though campaign rules do not permit this — edits must preserve the 1:1 relationship and the professor invariant (BR-2).

#### BR-5: Overseers Defeated Status

The `overseers` record tracks whether each Overseer has been defeated. The boolean value means:
- `true` = The Overseer has been defeated.
- `false` = The Overseer has not been defeated (default).

#### BR-6: Overseers Independence

The status of Overseers (`overseers`) is independent of side mission results. There is no rule linking Overseer defeat to side mission outcomes.

#### BR-7: Campaign Completion Rule

Scenario 5's completion is gated by the "Protect the Professor" mission result (FR-6/FR-7/FR-8):

- If `isNotDefeated` is `true` for the "Protect the Professor" mission (mission failed), Scenario 5 can only be marked `FAILED`; when it is, the campaign status transitions to `LOST`, `campaignResult` is set to `"LOST"`, and `endDate` is set to the current date.
- If `isDefeated` is `true` for the "Protect the Professor" mission (mission succeeded), Scenario 5 can be marked `SUCCESSFUL`; when it is, the campaign status transitions to `COMPLETED`, `campaignResult` is set to `"WIN"`, and `endDate` is set to the current date.
- If neither result has been recorded (both booleans `false`), Scenario 5 cannot be marked `SUCCESSFUL` or `FAILED`; the outcome is deferred until the mission result is recorded, and the campaign `status` remains `IN_PROGRESS` during the deferral.

**Result editability and re-derivation:** The professor-mission result fields (`isDefeated`/`isNotDefeated`) are editable only while Scenario 5 is `CURRENT` — once Scenario 5 is `SUCCESSFUL` or `FAILED`, they are read-only (scenario record lock, per the common "Scenario Data Editability" rule). This prevents silent outcome flips after the campaign end. Correcting a mis-recorded outcome requires reverting Scenario 5 first. Reverting Scenario 5 that determined the outcome also reverts it: campaign `status` → `IN_PROGRESS`, `campaignResult` → `null`, `endDate` cleared; the outcome is recomputed the next time Scenario 5 is marked `SUCCESSFUL` or `FAILED`.

#### Scenario Data Reversion

Reversion follows the common scenario status reversion rules (`specs/campaigns/data_spec.md`). For Expert healing usage:

- Clearing a scenario to `PENDING` (a full revert, or the reset of later scenarios during a reopen) clears that scenario's `healedPlayers` to `[]`.
- Reopening a `SUCCESSFUL` scenario to `CURRENT` preserves the reopened target's `healedPlayers`.

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/007-age-of-apocalypse/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5 (`Cuatro Jinetes`, `Apocalipsis`, `Bestia Oscura`, `En Sabah Nur`): "Each player may place 3 threat on the MISSION side scheme to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers` (D-166, D-170, D-173).

- **Eligibility:** `campaignDifficulty === "EXPERT"`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` (D-173).
- **Effect:** Confirming `Curar` re-reads the latest run, repeats eligibility, appends the player number to the active scenario's `healedPlayers`, restores the player's `currentHp` to printed HP, persists the run in one write, and shows the result only after a successful save. Save failure uses the existing save-error handling with no success result; a domain refusal shows its mapped Spanish message.
- **Limits and cost:** Each player may heal at most once per scenario setup (recorded in that scenario's `healedPlayers`); healing restores `currentHp` to the hero's full printed HP. The heal's cost is the tabletop 3 threat placed on the MISSION side scheme described in the dialog copy; no MISSION-scheme threat or other field is persisted (D-170). The policy never calls the random port. Normal runs hide the heal UI; terminal runs keep the shared `Curar` button visible but disabled and read-only.
- **Persisted field:** `scenarios[key].healedPlayers` is optional, defaults to `[]` when missing, accepts unique integer player numbers 1–4, is stored per scenario including `scenario5`, and is never rewritten on read. Reads filter entries to active players (1..`playerCount`). This additive field requires no persisted-shape, IndexedDB schema or backup format version bump (D-170).
- **Reversion, duplication, backup and import:** Resetting a scenario to `PENDING` (full revert or the reset of later scenarios during reopen) clears its `healedPlayers` to `[]`; reopening a scenario `SUCCESSFUL → CURRENT` preserves the reopened target's `healedPlayers`; `duplicateRun` preserves it via structured clone; JSON backup export/import round-trips it. A run whose `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 007 import validation.

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 007 run is invalid when any scenario's `healedPlayers` is not an array of unique integer player numbers 1–4 (non-array, non-integer, out-of-range or duplicate values). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, deduplicate or silently drop individual entries. Local runs are never modified by an invalid run. Existing mission assignment, mission result and `campaignResult` import checks remain in force.

### Out of Scope

- Side missions are **trackers only**; defeating them does not grant modeled benefits/rewards/advantages.
- The random assignment logic (randomizer implementation) is not defined in this data spec; it is a functional concern.
- No rules link `overseers` availability with side mission results; they are independent.
- Tabletop effects of Expert healing (the 3 threat placed on the MISSION side scheme) — only per-scenario `healedPlayers` usage and player `currentHp` are persisted (D-170).

## 5. Closure

### Completion Criteria

- Each schema field has a corresponding UI mapping.
- Business rules are faithful to the validated physical sheet content.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields (e.g., `currentHp`).
- All 5 side missions are defined with their static data from `missionsData.json` (`setNumber` normalized to a number at load).
- Mission assignments persist across sessions (not volatile); Scenario 1 receives its mission at creation.
- Scenario-mission invariants hold on manual edits: 1:1 relationship and professor mission on Scenario 5; manual edits are allowed only while the mission's assigned scenario is `CURRENT` (BR-2).
- Mutual exclusivity of mission results: both-true rejected; both-false is the valid "no result recorded" state.
- Mission result fields are read-only once Scenario 5 is `SUCCESSFUL` or `FAILED`; reverting Scenario 5 re-derives the campaign outcome.
- Campaign completion is determined by "Protect the Professor" mission result after Scenario 5.
- `campaignResult` is `"WIN"` or `"LOST"` based on mission defeat.
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, full printed-HP restoration, once-per-player-per-scenario limit, tabletop 3-threat MISSION-side-scheme cost copy, `healedPlayers` persistence (including scenario 5), reversion/duplication/backup/import handling, and mapped Spanish copy are specified (feature 034, D-166, D-170, D-173).
- UI labels are in Spanish (Spain).

### Open Questions

- None. All questions from the clarification review have been resolved.
