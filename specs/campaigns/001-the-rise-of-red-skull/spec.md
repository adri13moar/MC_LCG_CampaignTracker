# The Rise of Red Skull Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, and business rules for "The Rise of Red Skull" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

// Specific Enumerations
export type RedSkullObligation =
  | "ZOLA_ALGORITHM"     // Algoritmo de Zola
  | "MEDICAL_EMERGENCY"  // Emergencia médica
  | "MARTIAL_LAW"        // Ley marcial
  | "ANTI_HERO_PROPAGANDA"; // Propaganda antiheroica

export type RedSkullTechUpgrade =
  | "LASER_CANNON"        // Cañón Láser
  | "EMERGENCY_TELEPORTER"// Teletransportador de emergencia
  | "TACTICAL_SCANNER"    // Escáner Táctico
  | "ADRENAL_STIMS";      // Estimulantes adrenales

export type BasicUpgradeType = "RECOVERY" | "DEFENSE" | "ATTACK" | "THWART";
export type BasicUpgradeTier = "BASIC" | "IMPROVED";

export interface RedSkullBasicUpgrade {
  type: BasicUpgradeType;  // Recovery | Defense | Attack | Thwart
  tier: BasicUpgradeTier;  // Basic | Improved
}

export type RedSkullRescuedAlly =
  | "SHANG_CHI"
  | "WHITE_TIGER"   // Tigre blanco
  | "MOON_KNIGHT"   // Caballero Luna
  | "ELEKTRA";

export type ExperimentalWeapon =
  | "LASER_RIFLE"     // Fusil láser
  | "ENERGY_SHIELD"   // Escudo de energía
  | "POWER_GAUNTLETS" // Servopuños
  | "EXO_SUIT";       // Exoarmadura

// Per-Player Specific Extensions
interface RedSkullPlayerSpecificData {
  obligation?: RedSkullObligation;
  techUpgrade?: RedSkullTechUpgrade;
  basicUpgrade?: RedSkullBasicUpgrade;
  rescuedAllies: RedSkullRescuedAlly[];
}

// Full Player Interface combining common and specific data
export interface RedSkullPlayerData extends CommonPlayerData, RedSkullPlayerSpecificData {}

// Scenario 1 Data
export interface Scenario1Data {
  experimentalWeaponsAdded: ExperimentalWeapon[];
}

// Scenario 2 Data
export interface Scenario2Data {
  delayCountersOnMainScheme: number; // Integer >= 0
}

// Scenario 4 Data
export interface Scenario4Data {
  playersEngagedWithMinions: number[]; // Array of player numbers (1..4)
  heroSignatureAlliesRemoved: number[]; // Array of player numbers (1..4) whose signature allies were removed
  isHydraPrisonInPlay: boolean; // Whether the "Prisión de Hydra" side scheme is in play
}

// Full Campaign State Schema
export interface RedSkullCampaignState extends CommonCampaignState {
  campaignName: "The Rise of Red Skull";
  players: RedSkullPlayerData[];
  scenario1: Scenario1Data;
  scenario2: Scenario2Data;
  scenario4: Scenario4Data;
  notes?: string;
}
```

### Field Specifications & User Interface (UI) Mapping

#### 1. Player Data Extensions (Datos de los Jugadores)

For each active player (from 1 to 4), the following specific dropdowns and selectors are added to their player profile:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `obligation` | Enum | Single obligation card assigned to the hero. | Obligaciones | Dropdown |
| `techUpgrade` | Enum | Single Tech Upgrade card assigned. | Mejora de Tecnología | Dropdown |
| `basicUpgrade.type` | Enum | Type of Basic/Improved Upgrade card. | Mejora básica | Dropdown |
| `basicUpgrade.tier` | Enum | Allows toggling between Basic and Improved status. | Nivel de Mejora | Toggle / Switch |
| `rescuedAllies` | Array\<Enum\> | Allies rescued by the player. | Aliados rescatados | Multi-select Dropdown / Checkboxes |

**Option Display Labels (ES):**

- **Obligations:** Algoritmo de Zola, Emergencia médica, Ley marcial, Propaganda antiheroica.
- **Tech Upgrades:** Cañón Láser, Teletransportador de emergencia, Escáner Táctico, Estimulantes adrenales.
- **Basic Upgrades:** Mejora básica de Recuperación, Mejora básica de Defensa, Mejora básica de Ataque, Mejora básica de Intervención (Dynamic tier title change to *Mejora superior de...* when upgraded).
- **Rescued Allies:** Shang-Chi, Tigre blanco, Caballero Luna, Elektra.

#### 2. Scenario 1: Crossbones (Escenario 1)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1.experimentalWeaponsAdded` | Array\<Enum\> | Experimental Weapons added to the Encounter Deck. | Armas experimentales añadidas al mazo de Encuentros | Checkbox Group |

**Option Display Labels (ES):**

- `LASER_RIFLE` → Fusil láser
- `ENERGY_SHIELD` → Escudo de energía
- `POWER_GAUNTLETS` → Servopuños
- `EXO_SUIT` → Exoarmadura

#### 3. Scenario 2: Absorbing Man (Escenario 2)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario2.delayCountersOnMainScheme` | Integer | Total Delay counters remaining on the main scheme. (Min value: 0). | Número de contadores de Demora sobre el Plan principal | Stepper / Number Input with +/- buttons |

#### 4. Scenario 4: Zola (Escenario 4)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4.playersEngagedWithMinions` | Array\<Integer\> | Dynamically generated list based on active players. Indicates which players finished the scenario engaged with a minion. | Jugadores enfrentados a Esbirros | Dynamic Checkbox Group (Labeled by active Hero Names) |
| `scenario4.heroSignatureAlliesRemoved` | Array\<Integer\> | Dynamically generated list based on active players. Indicates which players had their signature ally removed from the campaign. | Aliados retirados de la campaña | Dynamic Checkbox Group (Labeled by active Hero Names) |
| `scenario4.isHydraPrisonInPlay` | Boolean | Marks whether the "Prisión de Hydra" side scheme is in play at the end of Scenario 4. It unlocks/caps the Basic→Improved upgrade rule. | ¿Está en juego el plan secundario Prisión de Hydra? | Checkbox |

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Dynamic Checkbox Generation (Scenario 4)

The UI components for `scenario4.playersEngagedWithMinions` and `scenario4.heroSignatureAlliesRemoved` must dynamically generate checkboxes using the `heroName` defined in `players[]`.

#### Basic to Improved Upgrade Dynamic UI

At specific campaign milestones, the UI must allow upgrading `basicUpgrade.tier` from `"BASIC"` to `"IMPROVED"`. The UI display label should adjust accordingly (e.g., changing "Mejora básica de Ataque" to "Mejora superior de Ataque").

#### Basic to Improved Upgrade Milestone Rule

The `basicUpgrade.tier` can only be upgraded from `"BASIC"` to `"IMPROVED"` after **completing Scenario 4**, and **only if** `scenario4.isHydraPrisonInPlay === false`. If the "Prisión de Hydra" side scheme is in play at the end of Scenario 4, the upgrade is not permitted.

#### Notes Synchronization

The overall notes section of the physical campaign sheet consolidates state annotations across all four scenarios into the unified notes text field.

### Fuera de alcance

- Cálculo automático de victoria/derrota de cada escenario no está modelado.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- Ninguna duda conocida.
