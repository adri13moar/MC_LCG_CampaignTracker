# Mutant Genesis Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, dynamic card-pool selection rules, and business logic for "Mutant Genesis" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

export type PlayerRole = "COMMANDER" | "DEFENDER" | "FIGHTER" | "PEACEKEEPER";

export type FuturePastCard =
  | "NIMROD"                   // Nimrod
  | "BASTION"                  // Bastión
  | "NIMROD_GATE"              // Portal de Nimrod
  | "BASTIONS_MACHINATIONS"    // Las maquinaciones de Bastión
  | "NANOSENTINEL_TECH";       // Tecnología de Nanocentinela

export type CapturedAlly = "CANNONBALL" | "BOOM_BOOM" | "RICTOR" | "WOLFSBANE";

export interface RoleConfig {
  role: PlayerRole;
  aspects: string[]; // Read-only associated aspects (e.g., ["Agresividad", "Liderazgo"])
}

export interface MutantGenesisPlayerData extends CommonPlayerData {
  role?: PlayerRole;
  roleUpgrades: string[];          // List of role upgrade card IDs (consumed from future CSV)
  customUpgradeCard?: string;      // Free text string for added custom upgrade card
  customEventCard?: string;        // Free text string for added custom event card
}

export interface ScenarioDefeatTrack {
  scaredPoliceDefeated: boolean;     // Policías asustados Derrotado
  locatePrisonersDefeated: boolean;  // Localizar a los prisioneros Derrotado
  enemyOfMyEnemyDefeated: boolean;   // El enemigo de mi enemigo Derrotado
  surpriseAttackDefeated: boolean;   // Ataque sorpresa Derrotado
}

export interface FuturePastVictoryDisplayTrack {
  nimrodInVictoryDisplay: boolean;
  bastionInVictoryDisplay: boolean;
  nimrodGateInVictoryDisplay: boolean;
  bastionsMachinationsInVictoryDisplay: boolean;
  nanosentinelTechInVictoryDisplay: boolean;
}

export interface JubileeTrack {
  scenario2InPlay: boolean;
  scenario3InPlay: boolean;
  scenario3Removed: boolean;
  scenario4InPlay: boolean;
  scenario4Removed: boolean;
}

export interface CapturedAlliesTrack {
  scenario2CapturedAllies: CapturedAlly[]; // Checkbox selection for Scenarios 2 (Rescatar a los cautivos / Localizar a los prisioneros)
  scenario3RemovedAllies?: string;          // Free text for Scenario 3 removed allies
}

export interface MutantGenesisCampaignState extends CommonCampaignState {
  campaignName: "Mutant Genesis";
  players: MutantGenesisPlayerData[];

  // Scenario Defeat Trackers
  scenarioDefeats: ScenarioDefeatTrack;

  // Future Past Cards Tracking
  futurePastEncounterDeck: Record<number, FuturePastCard | null>; // Map scenario number (1-4) to selected Future Past card
  futurePastVictoryDisplay: FuturePastVictoryDisplayTrack;

  // Role Upgrades in Play (Scenarios 1-4)
  roleUpgradesInPlay: Record<string, string | null>; // Map key "playerIndex_scenarioIndex" to selected Role Upgrade ID

  // Jubilee Tracking
  jubileeState: JubileeTrack;

  // Captured Allies Tracking
  capturedAllies: CapturedAlliesTrack;
}
```

### Field Specifications & User Interface (UI) Mapping

#### Player Roles & Cards Setup (Datos de los Jugadores)

Presented for each active player (1 to 4):

**Role Selector** (Dropdown):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `role` | Enum | Selected player role. | Rol | Dropdown |

**Option Display Labels (ES) & Associated Aspects (read-only):**

- `COMMANDER` → Comandante (Agresividad + Liderazgo)
- `DEFENDER` → Defensor (Justicia + Protección)
- `FIGHTER` → Luchador (Agresividad + Protección)
- `PEACEKEEPER` → Pacificador (Justicia + Liderazgo)

**UI Behavior:** Displays both associated aspects below dropdown. Triggers duplicate validation error/highlight if two players select the same role.

**Role Upgrades & Custom Deck Additions:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `roleUpgrades` | Array\<String\> | Role Upgrade cards assigned to the player (consumed from global pool). | Mejoras de función | Dynamic Dropdown (from CSV dataset) |
| `customUpgradeCard` | String | Extra Upgrade Card added by the player. | Carta de mejora extra | Free text input |
| `customEventCard` | String | Extra Event Card added by the player. | Carta de evento extra | Free text input |

Selecting a Role Upgrade removes it from other players' available selection pools.

#### Scenario Milestones (Escenarios 1 al 4)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarioDefeats.scaredPoliceDefeated` | Boolean | Indicates the "Policías asustados" scenario was defeated. | Policías asustados Derrotado | Checkbox |
| `scenarioDefeats.locatePrisonersDefeated` | Boolean | Indicates the "Localizar a los prisioneros" scenario was defeated. | Localizar a los prisioneros Derrotado | Checkbox |
| `scenarioDefeats.enemyOfMyEnemyDefeated` | Boolean | Indicates the "El enemigo de mi enemigo" scenario was defeated. | El enemigo de mi enemigo Derrotado | Checkbox |
| `scenarioDefeats.surpriseAttackDefeated` | Boolean | Indicates the "Ataque sorpresa" scenario was defeated. | Ataque sorpresa Derrotado | Checkbox |

#### Future Past Card Tracking (Futuro Pasado)

**In Encounter Deck (Escenarios 1-4):** 4 Dropdowns (one per scenario 1-4):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `futurePastEncounterDeck` | Map\<number, Enum\> | Selected Future Past card per scenario (1-4). | Carta de Futuro Pasado (Escenario N) | 4 Dropdowns |

**Option Display Labels (ES):**

- `NIMROD` → Nimrod
- `BASTION` → Bastión
- `NIMROD_GATE` → Portal de Nimrod
- `BASTIONS_MACHINATIONS` → Las maquinaciones de Bastión
- `NANOSENTINEL_TECH` → Tecnología de Nanocentinela

**Selection Rule:** Once a card is selected in one scenario dropdown, it is removed as an available option from the dropdowns of the remaining scenarios.

**In Victory Display (Escenarios 1-4):** 5 Checkboxes:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `futurePastVictoryDisplay.nimrodInVictoryDisplay` | Boolean | Nimrod added to Victory Display. | Nimrod en la zona de victoria | Checkbox |
| `futurePastVictoryDisplay.bastionInVictoryDisplay` | Boolean | Bastión added to Victory Display. | Bastión en la zona de victoria | Checkbox |
| `futurePastVictoryDisplay.nimrodGateInVictoryDisplay` | Boolean | Portal de Nimrod added to Victory Display. | Portal de Nimrod en la zona de victoria | Checkbox |
| `futurePastVictoryDisplay.bastionsMachinationsInVictoryDisplay` | Boolean | Las maquinaciones de Bastión added to Victory Display. | Las maquinaciones de Bastión en la zona de victoria | Checkbox |
| `futurePastVictoryDisplay.nanosentinelTechInVictoryDisplay` | Boolean | Tecnología de Nanocentinela added to Victory Display. | Tecnología de Nanocentinela en la zona de victoria | Checkbox |

#### Role Upgrades in Play Grid (Mejoras de función en juego)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `roleUpgradesInPlay` | Map\<String, Enum\> | Role Upgrade in play per `playerIndex_scenarioIndex` (Scenarios 1-4, Players 1-4). | Mejora de función en juego | Grid of unique-selection Dropdowns |

Selected cards consume from the available global role upgrade pool.

#### Jubilee Status Tracking (Júbilo)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `jubileeState.scenario2InPlay` | Boolean | Jubilee is in play during Scenario 2. | Júbilo está en juego (Escenario 2) | Checkbox |
| `jubileeState.scenario3InPlay` | Boolean | Jubilee is in play during Scenario 3. | Júbilo está en juego (Escenario 3) | Checkbox |
| `jubileeState.scenario3Removed` | Boolean | Jubilee was removed from the campaign in Scenario 3. | Júbilo retirada de la campaña (Escenario 3) | Checkbox |
| `jubileeState.scenario4InPlay` | Boolean | Jubilee is in play during Scenario 4. | Júbilo está en juego (Escenario 4) | Checkbox |
| `jubileeState.scenario4Removed` | Boolean | Jubilee was removed from the campaign in Scenario 4. | Júbilo retirada de la campaña (Escenario 4) | Checkbox |

#### Captured Allies (Aliados de Protocolos de captura)

**Scenario 2 (under "Rescatar a los cautivos" or "Localizar a los prisioneros"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `capturedAllies.scenario2CapturedAllies` | Array\<Enum\> | Captured allies under the Scenario 2 table. | Aliados capturados (Escenario 2) | 4 Checkboxes |

**Option Display Labels (ES):**

- `CANNONBALL` → Bala de cañón
- `BOOM_BOOM` → Bum bum
- `RICTOR` → Rictor
- `WOLFSBANE` → Loba venenosa

**Scenario 3 (allies removed from the campaign):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `capturedAllies.scenario3RemovedAllies` | String | Allies removed in Scenario 3. | Aliados retirados de la campaña (Escenario 3) | Free text input / Textarea |

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Player Role Uniqueness Validation

Duplicate roles across active players are invalid. If two or more players share the same selected role, trigger an inline visual warning/highlight on the affected player role fields.

#### Global Unique Selection Pools

- **Future Past Encounter Deck:** Each Future Past card can only be assigned once across Scenarios 1 to 4.
- **Role Upgrades:** Any assigned Role Upgrade (whether to a player's initial upgrades or marked in play during scenarios) must be globally unique across all players.

#### Independent Boolean Persistence

Checkboxes for scenario defeats, victory display tracking, Jubilee status, and scenario 2 captured allies function as independent campaign persistence flags without requiring complex cascading mathematical calculations.

### Fuera de alcance

- Dataset CSV de Role Upgrades (`roleUpgrades`, `roleUpgradesInPlay`) no reside en esta spec; se referencia a un CSV de Role Upgrades pendiente de crear.
- Reglas de títulos/recompensas de escenario (más allá de los booleanos `scenarioDefeats`) no están modeladas.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- La fuente del dataset CSV de Role Upgrades y la asociación Roles → Aspectos (`RoleConfig.aspects`) será un CSV pendiente de crear.