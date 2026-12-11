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
import { CommonCampaignState, CommonPlayerData } from '../data_spec';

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

// Full Campaign State Schema
export interface AgeOfApocalypseCampaignState extends CommonCampaignState {
  campaignName: "The Age of Apocalypse";
  players: CommonPlayerData[];
  campaignResult: CampaignResult;  // WIN or LOST, determined after Scenario 5 by "Protect the Professor" outcome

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

## 4. Rules and Constraints

### Business Logic & Campaign Rules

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

### Out of Scope

- Side missions are **trackers only**; defeating them does not grant modeled benefits/rewards/advantages.
- The random assignment logic (randomizer implementation) is not defined in this data spec; it is a functional concern.
- No rules link `overseers` availability with side mission results; they are independent.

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
- UI labels are in Spanish (Spain).

### Open Questions

- None. All questions from the clarification review have been resolved.
