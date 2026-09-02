# Galaxy's Most Wanted Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, dynamic calculations, and business rules for "Galaxy's Most Wanted" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

// Galactic Artifact Enumeration
export type GalacticArtifact =
  | "HUJAHDARIAN_MONARCH_EGG" // Huevo del monarca hujahdariano
  | "MAGICAL_TEAPOT"          // Tetera mágica
  | "PHILOSOPHERS_STONE"      // Piedra filosofal
  | "CRYSTAL_BALL";           // Bola de cristal

// Market Card Item instance in a player's collection
export interface PurchasedMarketCard {
  cardId: string;        // Unique Identifier for the market card
  cardNameEn: string;    // Name in English
  cardNameEs: string;    // Name in Spanish
  creditCost: number;    // Cost in credits
}

// Headhunter encounter set tracking
export type HeadhunterSetCard =
  | "HEADHUNTER"            // El Cazador de cabezas
  | "ON_THE_HUNT"           // De cacería
  | "DEAD_TO_RIGHTS"        // Culpable de un delito
  | "HEADHUNTERS_HENCHMAN"  // Secuaz de cazador de cabezas
  | "FUGITIVE_RECOVERY";    // Captura de fugitivos

// Per-Player Specific Extensions
interface GmwPlayerSpecificData {
  purchasedMarketCards: PurchasedMarketCard[]; // Dynamic list of bought market cards
  // Calculated fields (read-only in UI)
  totalCreditsEarned: number; // Derived: sum of group earned credits across played scenarios
  creditsSpent: number;       // Derived: sum of creditCost of purchasedMarketCards
  availableCredits: number;   // Derived: totalCreditsEarned - creditsSpent
}

// Full Player Interface combining common and specific data
export interface GmwPlayerData extends CommonPlayerData, GmwPlayerSpecificData {}

// Scenario Progress & Rewards
export interface ScenarioProgress {
  scenarioNumber: number;      // 1 to 5
  earnedCredits: number;       // Global credits earned by the group in this scenario (>= 0)
  headhunterDefeated: boolean; // Indicates if Headhunter was defeated in this scenario
}

// Full Campaign State Schema
export interface GalaxysMostWantedCampaignState extends CommonCampaignState {
  campaignName: "Galaxy's Most Wanted";
  players: GmwPlayerData[];
  scenarios: ScenarioProgress[]; // Array of 5 scenario entries

  // Campaign Achievements & Assets
  cardsInCollection: string;    // Free text string for removed cards from player decks
  galacticArtifacts: GalacticArtifact[]; // Checkboxes for artifacts in victory display
  hasPowerGemControl: boolean; // Indicates if group has control of the Power Gem

  // Headhunter Mechanics (Calculated)
  headhunterDefeatCount: number;      // Calculated total of defeated instances (0 to 4)
  activeHeadhunterCards: HeadhunterSetCard[]; // Cumulative cards added to Encounter deck
}
```

### Field Specifications & User Interface (UI) Mapping

#### 1. Player Credit & Market Card Management (Datos de los Jugadores)

For each active player (1 to 4), credit fields are displayed as Read-Only / Calculated values, alongside a dynamic Market Card purchasing list:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `totalCreditsEarned` | Integer | Sum of credits earned by the group across completed scenarios. | Créditos totales conseguidos | Read-only Numeric Display |
| `creditsSpent` | Integer | Sum of credit costs of all market cards bought by the player. | Créditos consumidos | Read-only Numeric Display |
| `availableCredits` | Integer | Remaining credits available to buy items (totalCreditsEarned - creditsSpent). | Créditos disponibles | Read-only Numeric Display |
| `purchasedMarketCards` | Array\<Object\> | Dynamic list of Market Cards added to the player's deck. | Cartas del Mercado en el mazo | Dynamic List + "Añadir Carta" (+) Button |

**Market Card Selection Item Component Structure:**

When clicking the "Añadir Carta" (+) button, a row is inserted containing:

- **Dropdown (Market Cards):** Pre-populated with available Market Cards from the expansion. Must filter out cards already owned by other players (no duplicates allowed across players).
- **Numeric Display:** Shows the fixed credit cost (`creditCost`) for the selected card.
- **Delete Button (Eliminar):** Removes the item from the list and restores available credits.

#### 2. Scenario Progress & Rewards Track (Escenarios 1 al 5)

For each scenario (1 to 4), the UI presents global tracking inputs:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[i].earnedCredits` | Integer | Global credits won by the group in scenario i (Min: 0). | Créditos conseguidos | Number Input / Stepper (+ / -) |
| `scenarios[i].headhunterDefeated` | Boolean | Flag indicating if the Headhunter minion was defeated during scenario i. | ¿Ha sido derrotado el Cazador de cabezas? | Checkbox |

#### 3. Collection & Galactic Artifacts (Colección y Artefactos)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `cardsInCollection` | String | Manual text entry recording cards removed from player decks. | Cartas en la Colección | Textarea / Tag Input |
| `galacticArtifacts` | Array\<Enum\> | Galactic Artifacts placed in the victory display. | Artefactos galácticos en la zona de victoria | Checkbox Group |
| `hasPowerGemControl` | Boolean | Indicates if the group holds control of the Power Gem. | Control de la Gema del Poder | Checkbox / Toggle |

**Option Display Labels (ES):**

- **Galactic Artifacts:** Huevo del monarca hujahdariano, Tetera mágica, Piedra filosofal, Bola de cristal.

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Credit Calculation Logic

- **Scenario Credits sum:** Sum of `scenarios[i].earnedCredits` for all completed scenarios.
- **Player `totalCreditsEarned`** = Scenario Credits sum.
- **Player `creditsSpent`** = Sum of `creditCost` for all cards in `player.purchasedMarketCards`.
- **Player `availableCredits`** = `totalCreditsEarned` - `creditsSpent`.
- **Validation:** A player cannot add a market card if its `creditCost` exceeds their `availableCredits`.

#### Global Market Card Uniqueness

Across all active players, the set of selected `purchasedMarketCards` must be unique. When rendering the Market Card dropdown for a player, disable or hide cards already selected by any player in the current campaign run.

#### Headhunter Cumulative Encounter Cards

`headhunterDefeatCount` is calculated as the total number of `true` values in `scenarios[].headhunterDefeated`.

Depending on `headhunterDefeatCount`, cumulative cards from the Headhunter encounter set are automatically added:

| headhunterDefeatCount | Cards Added | UI (ES) |
|---|---|---|
| >= 1 | `HEADHUNTER` + `ON_THE_HUNT` | El Cazador de cabezas + De cacería |
| >= 2 | `DEAD_TO_RIGHTS` | Culpable de un delito |
| >= 3 | `HEADHUNTERS_HENCHMAN` | Secuaz de cazador de cabezas |
| >= 4 | `FUGITIVE_RECOVERY` | Captura de fugitivos |

### Fuera de alcance

- Dataset de cartas del Mercado (lista finita de cards y sus costes) no reside en esta spec; se referencia a un CSV pendiente de crear (ver Appendix).
- Reglas de título del Milano / condiciones de victoria final de la campaña no están modeladas en la data model.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- La fuente del dataset de Market Cards y sus `creditCost` será un CSV pendiente de crear (ver Appendix).

---

## Appendix: Galaxy's Most Wanted Campaign Card Reference (MarvelCDB)

Cards from the Galaxy's Most Wanted cycle whose type/class is marked as **Campaign / Campaña**, ordered by card number:

| Nº | Name (English) | Nombre (Español) | Tipo de Carta |
|---|---|---|---|
| 169 | Ship Log | Registro de la nave | Entorno / Environment |
| 170 | The Milano | El Milano | Apoyo / Support |
| 171 | Milano Repairs | Reparaciones del Milano | Mejora / Upgrade |
| 172 | Batar Market | Mercado de Batar | Entorno / Environment |
| 173 | Bounty: Captured Alive | Recompensa: Capturado vivo | Obligación / Obligation |
| 174 | Bounty: Wanted | Recompensa: Se busca | Obligación / Obligation |
| 175-180 | Market Item (Various) | Elemento del Mercado (Varias) | Mejora / Upgrade |
