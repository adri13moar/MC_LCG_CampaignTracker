# The Mad Titan's Shadow Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta spec es de
> **datos** de una campaña (esquema + mapeo UI + reglas de negocio); extiende
> `common_campaign_schema.md`. Las specs de funcionalidad van en `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, and business rules for "The Mad Titan's Shadow" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

export interface Scenario1EbonyMawData {
  hasCosmoBeenAdded: boolean;        // Cosmo añadido a la reserva
  hasSecurityBreachBeenAdded: boolean; // Violación de seguridad añadida a la reserva
}

export interface Scenario2TowerDefenseData {
  hasShawarmaBeenAdded: boolean;     // Shawarma añadido a la reserva
  hasBlackSwanBeenAdded: boolean;    // Cisne Negro añadido a la reserva
  isAvengersTowerDamaged: boolean;   // Torre de los Vengadores con el rasgo Dañado
}

export interface Scenario3ThanosData {
  hasZapBeenAdded: boolean;                 // Calambrazo añadido a la reserva
  isInfinityGauntlet1BCompleted: boolean;   // Las Gemas del Infinito 1B completado
}

export interface Scenario4HelaData {
  hasNornStoneBeenAdded: boolean;    // Piedra de las nornas añadida a la reserva
  hasOdinBeenAdded: boolean;         // Odín añadido a la reserva
}

export interface MadTitansShadowCampaignState extends CommonCampaignState {
  campaignName: "The Mad Titan's Shadow";
  players: CommonPlayerData[];
  scenario1: Scenario1EbonyMawData;
  scenario2: Scenario2TowerDefenseData;
  scenario3: Scenario3ThanosData;
  scenario4: Scenario4HelaData;
  notes?: string;
}
```

### Field Specifications & User Interface (UI) Mapping

#### Scenario 1: Ebony Maw (Escenario 1: Fauces Negras)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1.hasCosmoBeenAdded` | Boolean | Marks whether Cosmo has been added to the campaign reserve. | Marca esta casilla si se ha añadido Cosmo a la reserva de la campaña | Checkbox |
| `scenario1.hasSecurityBreachBeenAdded` | Boolean | Marks whether Security Breach has been added to the campaign reserve. | Marca esta casilla si se ha añadido Violación de seguridad a la reserva de la campaña | Checkbox |

#### Scenario 2: Tower Defense (Escenario 2: Defender la Torre)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario2.hasShawarmaBeenAdded` | Boolean | Marks whether Shawarma has been added to the campaign reserve. | Marca esta casilla si se ha añadido Shawarma a la reserva de la campaña | Checkbox |
| `scenario2.hasBlackSwanBeenAdded` | Boolean | Marks whether Black Swan has been added to the campaign reserve. | Marca esta casilla si se ha añadido Cisne Negro a la reserva de la campaña | Checkbox |
| `scenario2.isAvengersTowerDamaged` | Boolean | Marks whether Avengers Tower has the Damaged trait. | Marca esta casilla si la Torre de los Vengadores tiene el rasgo Dañado | Checkbox |

#### Scenario 3: Thanos (Escenario 3: Thanos)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario3.hasZapBeenAdded` | Boolean | Marks whether Zap has been added to the campaign reserve. | Marca esta casilla si se ha añadido Calambrazo a la reserva de la campaña | Checkbox |
| `scenario3.isInfinityGauntlet1BCompleted` | Boolean | Marks whether The Infinity Gauntlet 1B has been completed. | Marca esta casilla si se ha completado Las Gemas del Infinito 1B | Checkbox |

#### Scenario 4: Hela (Escenario 4: Hela)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4.hasNornStoneBeenAdded` | Boolean | Marks whether Norn Stone has been added to the campaign reserve. | Marca esta casilla si se ha añadido Piedra de las nornas a la reserva de la campaña | Checkbox |
| `scenario4.hasOdinBeenAdded` | Boolean | Marks whether Odin has been added to the campaign reserve. | Marca esta casilla si se ha añadido Odín a la reserva de la campaña | Checkbox |

#### Campaign Notes (Notas)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `notes` | String | General-purpose freeform storage for campaign-level tracking. | NOTAS | Multiline Textarea |

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### Independent State Tracking

All scenario checkboxes act as boolean persistence markers for campaign log narrative states. They do not have complex mathematical interdependencies and can be toggled independently by the user as encounters progress.

#### Notes Synchronization

The notes text area provides general-purpose freeform storage for campaign-level tracking across all scenarios.

### Fuera de alcance

- Ninguna regla adicional detectada más allá del conjunto de checkboxes booleans independientes que la spec ya modela. La spec no declara cálculos derivados ni pools de selección.

## 5. Cierre

### Criterios de finalización

Cada campo del esquema tiene su mapeo UI (Technical Key → componente). El contenido de negocio es fiel a lo ya validado de la hoja. El esquema extiende `common_campaign_schema` sin duplicar campos comunes (p. ej. `currentHp`).

### Dudas abiertas

- Ninguna duda conocida.
