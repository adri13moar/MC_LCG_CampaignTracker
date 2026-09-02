# Agents of S.H.I.E.L.D. Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, dynamic deduplication mechanics, and deduction grid integration for the "Agents of S.H.I.E.L.D." campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

export type Thunderbolt =
  | "ATLAS"             // Atlas
  | "BATROC"            // Batroc
  | "BLACK_WIDOW"       // Viuda Negra
  | "BLIZZARD"          // Ventisca
  | "FIXER"             // Arreglador
  | "JOLT"              // Jolt
  | "JOYSTICK"          // Joystick
  | "MACH_IV"           // MACH-IV
  | "MOONSTONE"         // Piedra lunar
  | "RADIOACTIVE_MAN"   // Hombre Radiactivo
  | "SONGBIRD";         // Pájaro Cantor

export interface BoardMemberSecrets {
  medicalDirector: number;      // Integer (0-3 Normal, 0-2 Expert)
  surveillanceDirector: number; // Integer (0-3 Normal, 0-2 Expert)
  operationsDirector: number;   // Integer (0-3 Normal, 0-2 Expert)
}

export type EvidenceType = "MEANS" | "MOTIVE" | "OPPORTUNITY";

export interface EvidenceCard {
  id: string;
  nameEs: string;
  type: EvidenceType;
  boardMember: "MEDICAL" | "SURVEILLANCE" | "OPERATIONS";
}

export interface AgentsOfShieldCampaignState extends CommonCampaignState {
  campaignName: "Agents of S.H.I.E.L.D.";
  players: CommonPlayerData[];

  // Board Member Secrets Track (Secretos restantes por escenario)
  remainingSecrets: Record<number, BoardMemberSecrets>; // Scenario numbers 1 to 4

  // Scenario Trackers
  scenario1InPlayCards: string[];               // Dynamic list of string items (Esbirros y Planes secundarios en juego)
  scenario2RescuedPrisoners: number;            // Integer dropdown (1 to 4)
  scenario3AdaptoidUpgrades: {                  // Entornos de Adaptoides
    flightUpgrade: boolean;     // Mejora de vuelo
    sarahGarzaUpgrade: boolean; // Mejora de Sarah Garza
    psionicUpgrade: boolean;    // Mejora de psiónica
    strengthUpgrade: boolean;   // Mejora de fuerza
  };
  scenario4SurvivingThunderbolts: Thunderbolt[]; // Array of selected Thunderbolts (Unique per campaign)

  // Evidence & Clue Deduction System
  revealedEvidenceScenarios1To4: Record<number, string | null>; // Map scenario number (1-4) to single selected evidence card ID
  scenario5RevealedEvidence: string[];                         // Array of evidence/clue IDs selected in Scenario 5
}
```

### Field Specifications & User Interface (UI) Mapping

#### Remaining Secrets Matrix (Secretos restantes por escenario)

Table mapping 3 Board Members across Scenarios #1 to #4:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `remainingSecrets[i].medicalDirector` | Integer (0-3/0-2) | Remaining secrets of the Medical Director. | Director médico | Integer Input |
| `remainingSecrets[i].surveillanceDirector` | Integer (0-3/0-2) | Remaining secrets of the Surveillance Director. | Director de vigilancia | Integer Input |
| `remainingSecrets[i].operationsDirector` | Integer (0-3/0-2) | Remaining secrets of the Operations Director. | Directora de operaciones | Integer Input |

**Rows (Directores):** Director médico, Director de vigilancia, Directora de operaciones

**Columns (Escenarios):** Escenario #1, #2, #3, #4

**Input Rule:** Integer fields constrained between 0 and 3 in Normal difficulty, or 0 and 2 in Expert difficulty.

#### Scenario Specific Trackers (Escenarios 1 al 4)

**Escenario 1 (Esbirros y Planes secundarios en juego):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1InPlayCards` | Array\<String\> | Minions and side schemes in play during Scenario 1. | Esbirros y Planes secundarios en juego | Dynamic list (add/remove free-text lines manually) |

**Escenario 2 (Prisioneros rescatados):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario2RescuedPrisoners` | Integer | Rescued prisoners count. | Prisioneros rescatados | Numeric Input / Dropdown (Values: 1 to 4) |

**Escenario 3 (Entornos de Adaptoides):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario3AdaptoidUpgrades.flightUpgrade` | Boolean | Adaptoid Flight upgrade present. | Mejora de vuelo | Checkbox |
| `scenario3AdaptoidUpgrades.sarahGarzaUpgrade` | Boolean | Adaptoid Sarah Garza upgrade present. | Mejora de Sarah Garza | Checkbox |
| `scenario3AdaptoidUpgrades.psionicUpgrade` | Boolean | Adaptoid Psionic upgrade present. | Mejora de psiónica | Checkbox |
| `scenario3AdaptoidUpgrades.strengthUpgrade` | Boolean | Adaptoid Strength upgrade present. | Mejora de fuerza | Checkbox |

**Escenario 4 (Thunderbolts supervivientes):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4SurvivingThunderbolts` | Array\<Enum\> | Thunderbolts that survived in Scenario 4. | Thunderbolts supervivientes | Addable dropdown list |

**Option Display Labels (ES):**

- `ATLAS` → Atlas
- `BATROC` → Batroc
- `BLACK_WIDOW` → Viuda Negra
- `BLIZZARD` → Ventisca
- `FIXER` → Arreglador
- `JOLT` → Jolt
- `JOYSTICK` → Joystick
- `MACH_IV` → MACH-IV
- `MOONSTONE` → Piedra lunar
- `RADIOACTIVE_MAN` → Hombre Radiactivo
- `SONGBIRD` → Pájaro Cantor

#### Evidence & Clues Dropdowns Flow (Selección de Pruebas y Pistas)

- **Scenarios 1 to 4:** 1 single evidence selection dropdown at the end of each scenario (populates 4 revealed cards total across scenarios 1-4).
- **Scenario 5:** Multi-select dropdown field containing the 5 remaining unrevealed cards (the 2 leftover campaign evidence cards + the 3 initial hidden cards) to make final deductions.
- **Global Pool Rule:** Any card chosen in a scenario dropdown is immediately removed from available pools in subsequent dropdowns.

#### Evidence Combinations Deduction Grid (Combinaciones de Pruebas)

Visual representation of the campaign sheet grid (Director médico, Director de vigilancia, Directora de operaciones) containing 9 combination rows of Means, Motive, and Opportunity icons for each director.

**Deductive Visual Behavior:**

- Selecting an evidence card in any scenario dropdown strikes through/crosses out that specific icon across all relevant rows in the grid.
- Crossing out an icon automatically invalidates and visually marks/greys out that entire combination row, indicating that combination is impossible and helping the user identify the mole.

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Dynamic Deductive Grid Strike-through

Selecting an evidence/clue ID dynamically triggers a visual state update on the "Combinaciones de Pruebas" grid. It crosses out all matching icons (MEANS, MOTIVE, or OPPORTUNITY) associated with that evidence card type and marks the affected combination rows as eliminated (`isEliminated: true`).

#### Thunderbolt Selection Uniqueness

Selected Thunderbolts in Scenario 4 must be globally unique within the campaign. Once added to the list, disable that Thunderbolt in subsequent dropdown additions.

#### Scenario 5 Evidence Visibility

The dropdown in Scenario 5 must dynamically resolve to show all evidence cards from the CSV dataset that have not been selected in Scenarios 1 through 4 (guaranteeing a pool of 5 remaining choices: 2 unrevealed + 3 hidden).

### Fuera de alcance

- Dataset CSV de Evidence Cards (`EvidenceCard`) no reside en esta spec; se referencia a un CSV de Evidence Cards pendiente de crear.
- Lógica que determina al "topo" final (quién es el culpable) más allá de tachar combinaciones imposibles en el grid no está modelada.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- La fuente del dataset CSV de Evidence Cards y sus `boardMember`/`type` será un CSV pendiente de crear.