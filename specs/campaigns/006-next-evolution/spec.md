# NEXT Evolution Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, and business rules for "NEXT Evolution" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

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
  schemeNameEs: string;
  encounterCardEs: string;
  environmentCardEs: string;
  chosenScenario?: number;  // Selected scenario number (1 to 5)
  isAchieved: boolean;      // ¿Conseguida?
}

export interface NextEvolutionCampaignState extends CommonCampaignState {
  campaignName: "NEXT Evolution";
  players: CommonPlayerData[];

  // Global Counters & Trackers
  defeatedMarauders: (Marauder | null)[]; // Array of 3 Marauders (unique dynamic dropdowns)
  savedMorlocks: number;                  // Dropdown (1 to 4)
  hopeSummersDamageScenario3: number;     // Dropdown (0 to 2)
  hopeSummersDamageScenario4: number;     // Dropdown (0 to 2)

  // Campaign Player Side Schemes Table
  playerSideSchemes: PlayerSideSchemeProgress[];
}
```

### Field Specifications & User Interface (UI) Mapping

#### Global Counters (Contadores Globales)

**Merodeadores derrotados (3 slots):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `defeatedMarauders` | Array\<Enum\> (Length: 3) | Marauders defeated in the campaign (3 slots). | Merodeadores derrotados (1, 2, 3) | 3 Dynamic Dropdowns |

**Option Display Labels (ES):**

- `ARCLIGHT` → Arco Voltaico
- `BLOCKBUSTER` → Demoledor
- `CHIMERA` → Quimera
- `GREY_CROW` → Cuervo Gris
- `HARPOON` → Arpón
- `RIPTIDE` → Marea
- `VERTIGO` → Vértigo

**Dynamic Rule:** Selecting a Marauder in one dropdown removes it from available choices in the other two.

**Morlocks a salvo:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `savedMorlocks` | Integer (1-4) | Number of Morlocks saved. | Morlocks a salvo | Dropdown (Values: 1, 2, 3, 4) |

**Daño de Hope Summers:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `hopeSummersDamageScenario3` | Integer (0-2) | Damage taken by Hope Summers in Scenario 3. | Daño de Hope Summers (Escenario 3) | Dropdown (Values: 0, 1, 2) |
| `hopeSummersDamageScenario4` | Integer (0-2) | Damage taken by Hope Summers in Scenario 4. | Daño de Hope Summers (Escenario 4) | Dropdown (Values: 0, 1, 2) |

#### Campaign Player Side Schemes Table (Planes secundarios de jugador de la campaña)

Structured table mapping the 6 predefined player side schemes.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `playerSideSchemes[i].chosenScenario` | Integer (1-5) | Scenario number in which the scheme was attempted. | Escenario elegido | Dropdown (Values: 1, 2, 3, 4, 5) |
| `playerSideSchemes[i].isAchieved` | Boolean | Whether the player side scheme was achieved. | ¿Conseguida? | Checkbox |

**Static row data (Plan secundario · Carta de Encuentro · Entorno):**

| Fila | Plan secundario de jugador | Carta de Encuentro | Entorno |
|---|---|---|---|
| 1 | Reunir al equipo | Malicia | Equipo reunido |
| 2 | Establecer un refugio seguro | Desvanecedor | Refugio seguro establecido |
| 3 | Pertrecharse | Sobrecargado | Pertrechados |
| 4 | Preparativos para la misión | Disruptor | Preparados para la misión |
| 5 | Practicar maniobras | Lady Mente Maestra | Maniobras practicadas |
| 6 | Preparar las defensas | Bajo presión | Defensas preparadas |

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Marauder Selection Uniqueness

Across the 3 "Merodeadores derrotados" dropdown slots, each selected Marauder must be unique. When a Marauder is assigned to one slot, hide/disable it in the remaining slots.

#### Side Scheme Trackers

Each of the 6 side scheme rows independently tracks the scenario number in which it was attempted (1 to 5) and its boolean completion state (`isAchieved`).

#### Scenario 2 Marauder Randomizer

A randomizer tool for Scenario 2 selects remaining Marauders to include. Its pool contains all Marauders **except** those already recorded in `defeatedMarauders` (i.e. those used/recorded in Scenario 1). Selecting a Marauder removes it from the randomizer pool.

### Fuera de alcance

- Los planes secundarios de jugador son **solo trackers**; cumplirlos no otorga beneficios/efectos modelados.
- No existen reglas que vinculen `savedMorlocks` con otros marcadores de la campaña.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- Ninguna duda conocida.