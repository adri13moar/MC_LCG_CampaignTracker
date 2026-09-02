# The Age of Apocalypse Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, dynamic scenario dropdown constraints, and business rules for "The Age of Apocalypse" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

export type SideMissionKey =
  | "SEATTLE_CORE"      // Liberar el Núcleo de Seattle
  | "EVACUATE"          // Evacuar a los supervivientes
  | "SEA_WALL"          // Sabotear la Muralla Marina
  | "MISSING_MUTANTS";  // Encontrar a los mutantes desaparecidos

export type PrelateMinionKey =
  | "MISTER_SINISTER"   // Mister Siniestro
  | "SHADOW_KING"       // El Rey Sombra
  | "ABYSS"             // Abismo
  | "SUGAR_MAN"         // Hombre de Azúcar
  | "MIKHAIL_RASPUTIN"; // Mikhail Rasputin

export interface SideMissionProgress {
  missionKey: SideMissionKey;
  missionNameEs: string;
  chosenScenario?: number; // Scenario assigned (1 to 4)
  isDefeated: boolean;      // Derrotada
  isNotDefeated: boolean;   // No derrotada
}

export interface AgeOfApocalypseCampaignState extends CommonCampaignState {
  campaignName: "The Age of Apocalypse";
  players: CommonPlayerData[];

  // Side Missions Table Data
  sideMissions: SideMissionProgress[];

  // Prelate Minions Available
  prelateMinions: Record<PrelateMinionKey, boolean>;
}
```

### Field Specifications & User Interface (UI) Mapping

#### Side Missions Table (Misiones Secundarias)

Structured full layout matching the physical campaign log table.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `sideMissions[i].chosenScenario` | Integer (1-4) | Scenario assigned to the side mission. | Escenario asignado | Dropdown (Values: 1, 2, 3, 4) |
| `sideMissions[i].isDefeated` | Boolean | Whether the side mission was defeated. | Derrotada | Checkbox |
| `sideMissions[i].isNotDefeated` | Boolean | Whether the side mission was not defeated. | No derrotada | Checkbox |

**Mission Rows (Static Text):**

| Fila | Misión secundaria |
|---|---|
| 1 | Liberar el Núcleo de Seattle |
| 2 | Evacuar a los supervivientes |
| 3 | Sabotear la Muralla Marina |
| 4 | Encontrar a los mutantes desaparecidos |

**Unique Selection Constraint:**

Selecting a scenario number (1 to 4) for one mission removes that number as an available choice in the dropdowns for the other side missions.

#### Prelate Minions Available (Esbirros Capataz disponibles)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `prelateMinions` | Map\<`PrelateMinionKey`, Boolean\> | Availability of each Prelate minion in the campaign. | Esbirros Capataz disponibles | 5 Individual Checkboxes |

**Option Display Labels (ES):**

- `MISTER_SINISTER` → Mister Siniestro (Mister Sinister)
- `SHADOW_KING` → El Rey Sombra (Shadow King)
- `ABYSS` → Abismo (Abyss)
- `SUGAR_MAN` → Hombre de Azúcar (Sugar Man)
- `MIKHAIL_RASPUTIN` → Mikhail Rasputin

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Scenario Assignment Uniqueness

Across the 4 Side Missions, each scenario number (1, 2, 3, or 4) can only be assigned to a single mission. When assigned, hide/disable that number in the scenario selection dropdowns of the remaining side missions.

#### Side Mission Results Tracking

Each mission tracks its status via independent "Derrotada" and "No derrotada" boolean checkboxes based on the outcome in the designated scenario.

### Fuera de alcance

- Las misiones secundarias son **solo trackers**; derrotarlas no otorga beneficios/recompensas/ventajas modelados.
- No existen reglas que vinculen `prelateMinions` disponibles con el resultado de las side missions; son independientes.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- Ninguna duda conocida.