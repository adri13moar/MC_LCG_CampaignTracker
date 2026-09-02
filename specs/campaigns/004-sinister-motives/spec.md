# Sinister Motives Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, dynamic reputation track logic, and business rules for "Sinister Motives" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

export type ShieldTechCard = string; // Selectable card ID from S.H.I.E.L.D. Tech expansion dataset

export interface ShieldTechItem {
  cardId: ShieldTechCard;
  isUpgraded: boolean; // Toggled to true when reaching Reputation milestone 15
}

export type OsbornTechCard =
  | "ARM_CANNON"        // Cañón de antebrazo
  | "IONIC_BOOTS"       // Botas iónicas
  | "KINETIC_ARMOR"     // Blindaje cinético
  | "NEOCARBON_SCALES"  // Malla de necarbono
  | "SPIKED_GAUNTLET"   // Guantelete con pinchos
  | "TRACKING_DISPLAY"; // Visor de localización

export interface SinisterMotivesPlayerData extends CommonPlayerData {
  shieldTech?: ShieldTechItem;
  advantageAspectCard?: string;       // Free text string (Aspecto de ventaja)
  preventativePlanningCard?: string;  // Free text string (Planificación preventiva)
}

export interface ScenarioEndReputationCalculator {
  scenarioNumber: number;          // Scenarios 1 to 4
  victoryPoints: number;           // Integer >= 0 (+X)
  noMinionsInPlay: boolean;        // (+1) No hay Esbirros en juego
  noSideSchemesInPlay: boolean;    // (+1) No hay Planes secundarios en juego
  noMainSchemeThreat: boolean;     // (+1) No hay Amenaza sobre el Plan principal
  under18AccelerationTokens: boolean; // (+1) Hay menos de 18 fichas de Aceleración en juego
  noHeroDefeated: boolean;         // (+1) Ningún Superhéroe ha sido derrotado
}

export interface SinisterMotivesCampaignState extends CommonCampaignState {
  campaignName: "Sinister Motives";
  players: SinisterMotivesPlayerData[];

  // Reputation Mechanics
  reputationTrackValue: number; // Integer between 0 and 25
  osbornTechAdded: OsbornTechCard[]; // Selected Osborn Tech cards (unlocked at milestones 5, 15, 20, etc.)
  scenarioReputationCalculators: ScenarioEndReputationCalculator[]; // Array for scenarios 1-4

  // Scenario Victories & Milestones
  communityServiceVictories: boolean[]; // Array of 4 booleans for Scenarios 1 to 4 (Servicios comunitarios)
  isLivingNightmareWon: boolean;        // Scenario 3 (Mysterio) victory
  isLastStandsWon: boolean;             // Scenario 4 (Sinister Six) victory
  isFinalReputationWon: boolean;        // Scenario 5 (Venom Goblin) victory
}
```

### Field Specifications & User Interface (UI) Mapping

#### Player Data Extensions (Tabla de Jugadores)

The player-specific assets are presented as a grid/table where rows represent the asset types and columns represent each active Hero (labeled by active Hero names):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `shieldTech.cardId` + `shieldTech.isUpgraded` | Object | Selected S.H.I.E.L.D. Tech card and its upgraded state. | Tecnologías de S.H.I.E.L.D. | Dropdown (S.H.I.E.L.D. Tech Cards) + Checkbox/Toggle ("MEJORADO" / "Upgraded") |
| `advantageAspectCard` | String | Free text entry for the Advantage aspect card. | Aspecto de ventaja | Free Text Input |
| `preventativePlanningCard` | String | Free text entry for the Preventative Planning card. | Planificación preventiva | Free Text Input |

#### Interactive Reputation Track Widget (Medidor de Reputación)

A visual linear scale representing scores from 0 to 25 faithful to the physical campaign log:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `reputationTrackValue` | Integer (0-25) | Clicking on any slot (0-25) updates `reputationTrackValue` and visually highlights/activates all unlocked Advantage thresholds (left side) and Penalty thresholds (right side) up to that current level. | Reputación | Interactive 26-slot track widget |

#### Osborn Tech Management (Tecnologías de Osborn)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `osbornTechAdded` | Array\<Enum\> | Osborn Tech cards selected/unlocked in the campaign. | Tecnologías de Osborn | Multi-select dropdown / Dynamic list |

**Option Display Labels (ES):**

- `ARM_CANNON` → Cañón de antebrazo
- `IONIC_BOOTS` → Botas iónicas
- `KINETIC_ARMOR` → Blindaje cinético
- `NEOCARBON_SCALES` → Malla de necarbono
- `SPIKED_GAUNTLET` → Guantelete con pinchos
- `TRACKING_DISPLAY` → Visor de localización

#### Scenario End Reputation Calculator (Calculadora de Reputación)

Four separate sections/modal cards (one for each of Scenarios 1 through 4) containing:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarioReputationCalculators[i].victoryPoints` | Integer >= 0 | Victory points in the victory display. | Puntos de Victoria en la zona de victoria (+X) | Number Input |

**Condition Checkboxes (+1 point each):**

- No hay Esbirros en juego
- No hay Planes secundarios en juego
- No hay Amenaza sobre el Plan principal
- Hay menos de 18 fichas de Aceleración en juego
- Ningún Superhéroe ha sido derrotado

#### Scenario Milestones & Victories (Hitos de los Escenarios)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `communityServiceVictories` | Array\<Boolean\> (Length: 4) | Community service victories in scenarios 1-4. | Servicios comunitarios (Victorias en los escenarios 1-4) | 4 Checkboxes (Escenario 1, 2, 3, 4) |
| `isLivingNightmareWon` | Boolean | Victory in scenario 3 (Mysterio). | Pesadilla viviente (Victoria en el escenario 3 - Mysterio) | Checkbox |
| `isLastStandsWon` | Boolean | Victory in scenario 4 (Sinister Six). | Los únicos en pie (Victoria en el escenario 4 - Los Seis Siniestros) | Checkbox |
| `isFinalReputationWon` | Boolean | Victory in scenario 5 (Venom Goblin). | Reputación final (Victoria en el escenario 5 - El Duende Veneno) | Checkbox |

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Automatic Reputation Calculation

For each completed scenario (1-4), total points earned = `victoryPoints` + (sum of `true` condition checkboxes).

Upon submitting a scenario's calculator form, the resulting points are automatically added to `reputationTrackValue` (capped at maximum 25).

#### S.H.I.E.L.D. Tech Upgraded State

When `reputationTrackValue` reaches 15 or higher, the UI automatically highlights or allows toggling the `isUpgraded` state on players' S.H.I.E.L.D. Tech cards.

#### Reputation Milestones

As the `reputationTrackValue` crosses the following levels, the campaign unlocks assets. Each milestone is only relevant once its threshold is reached:

| Reputation Level | Unlock | Modeled Field |
|---|---|---|
| 1 | Players choose a S.H.I.E.L.D. Tech card. | `shieldTech.cardId` |
| 9 | Players choose an aspect card from their collection and add the maximum copies to their deck. This card is recorded in a text field. | `advantageAspectCard` |
| 13 | Players add an Osborn Tech card. | `osbornTechAdded` |
| 15 | S.H.I.E.L.D. Tech cards become upgraded. | `shieldTech.isUpgraded` |
| 17 | Players record a card from their deck in the Preventative Planning field. | `preventativePlanningCard` |
| 21 | Players add an Osborn Tech card. | `osbornTechAdded` |

#### Unique Osborn Tech Selection

Cards selected in `osbornTechAdded` must be unique (each Osborn Tech card can only be added once to the campaign log).

### Fuera de alcance

- Dataset de cartas S.H.I.E.L.D. Tech (`ShieldTechCard` como `string`) no reside en esta spec; se referencia a un CSV de S.H.I.E.L.D. Tech pendiente de crear.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- La fuente del dataset de S.H.I.E.L.D. Tech será un CSV pendiente de crear.