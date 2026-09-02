# Fear No Evil Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, scenario randomizer mechanics, and exclusive rules for the "Fear No Evil" ("No temeré ningún mal") campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

export type FearNoEvilVillain =
  | "BULLSEYE"        // Bullseye
  | "ELECTRO"         // Electro
  | "HAMMERHEAD"      // Cabeza de Martillo
  | "PURPLE_MAN"      // Hombre Púrpura
  | "TYPHOID_MARY";   // María Tifoidea

export type ScenarioAttemptState = "NONE" | "ATTEMPT_1" | "ATTEMPT_2" | "FAILED";

export interface FearNoEvilScenarioProgress {
  scenarioId: string;
  scenarioNameEs: string;       // Static names: Robo al Museo de Arte, La huida, Red de extorsión, Fuga de La Balsa, ¡Parón rotativas!
  isCompleted: boolean;         // Completado checkbox
  assignedVillain: FearNoEvilVillain | null; // Selected Villain from available pool
  attemptState: ScenarioAttemptState; // Tracks 1, 2, or Fracasado
}

export type MaryOutcome = "NONE" | "CONFIDENCE_GAINED" | "MARY_DEFEATED";

export interface FearNoEvilCampaignState extends CommonCampaignState {
  campaignName: "Fear No Evil";
  players: CommonPlayerData[];

  // Scenarios & Villain Assignments
  scenarios: FearNoEvilScenarioProgress[];

  // Campaign Losses & Removals
  removedCards: string[]; // Dynamic list of allies and supports removed from campaign (Aliados y Apoyos)

  // Mary Outcome Radio Choice
  maryOutcome: MaryOutcome; // Exclusive selection: ¿Confianza ganada? vs ¿María derrotada?
}
```

### Field Specifications & User Interface (UI) Mapping

#### Scenarios & Villains Main Grid (Tabla de Escenarios y Villanos)

**Fixed Scenario Rows:**

- Robo al Museo de Arte
- La huida
- Red de extorsión
- Fuga de La Balsa
- ¡Parón rotativas!

**Columns & Controls:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[i].isCompleted` | Boolean | Marks the scenario as completed. | Completado | Checkbox |
| `scenarios[i].assignedVillain` | Enum | Villain assigned to the scenario from the available pool. | Villano | Dropdown (Lista de Villanos) |
| `scenarios[i].attemptState` | Enum | Number of attempts / result state of the scenario. | Intentos / Resultado | Checkbox group (1, 2, Fracasado) |

**Option Display Labels (ES) for Villains (`assignedVillain`):**

- `BULLSEYE` → Bullseye
- `ELECTRO` → Electro
- `HAMMERHEAD` → Cabeza de Martillo
- `PURPLE_MAN` → Hombre Púrpura
- `TYPHOID_MARY` → María Tifoidea

**Villain Dropdown Behavior:** Selecting a villain visually updates the "Lista de Villanos" section and removes that villain from subsequent dropdowns.

#### Scenario Randomizer Tool (Herramienta Aleatorizadora)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `(action)` | Button | Triggers the scenario randomizer. | Generar Escenarios | Button |

**Pool Filter:** Only considers scenarios where `isCompleted == false` and `attemptState != "FAILED"`.

**Randomizer Execution Logic:**

- **Standard Roll (>1 scenario available):** Randomly selects 2 available scenarios. Automatically increments their attempt checkboxes:
  - If current state is `NONE` → moves to 1.
  - If current state is 1 → moves to 2.
  - If current state is 2 → moves to `FAILED`.
- **Final Scenario Roll (1 scenario available):** If only 1 scenario remains available in the pool, drawing it automatically increments its attempt state by 2 steps directly (e.g., from `NONE` directly to 2).

#### Campaign Card Removals (Aliados y Apoyos eliminados de la campaña)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `removedCards` | Array\<String\> | Dynamic list of allies and supports removed from the campaign. | Aliados y Apoyos eliminados de la campaña | Dynamic list (freely add/delete text lines) |

#### Exclusive Mary Outcome (Resultado de María)

Single exclusive Radio Button Group (Mutually Exclusive Choice):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `maryOutcome` | Enum | Exclusive Mary outcome selection. | Resultado de María | Radio Button Group |

**Option Display Labels (ES):**

- `NONE` → Neither / None
- `CONFIDENCE_GAINED` → ¿Confianza ganada?
- `MARY_DEFEATED` → ¿María derrotada?

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Villain Unique Selection Pool

Each villain from the "Lista de Villanos" can only be assigned to a single scenario row. Once selected, mark as taken in the visual list and exclude from other villain selection fields.

#### Randomizer Eligibility & Removal

Once a scenario's `isCompleted` checkbox is marked `true` OR its `attemptState` reaches `FAILED`, it is permanently removed from the randomizer selection pool.

#### Exclusive Mary State Constraint

The user cannot select both "¿Confianza ganada?" and "¿María derrotada?" simultaneously. Enforce strict single-choice radio button interaction.

#### Villain Randomizer

A randomizer tool for villains randomly assigns a villain to a scenario. Its pool contains all villains from the "Lista de Villanos" **except** those already assigned to a scenario. All villains are eligible for all scenarios; the only restrictions are (a) a scenario cannot be chosen if it is already `isCompleted` or `FAILED`, and (b) a villain cannot be assigned to more than one scenario.

### Fuera de alcance

- Otras reglas exclusivas de victoria/derrota de la campaña (p. ej. condición de victoria final) no declaradas.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- Ninguna duda conocida.