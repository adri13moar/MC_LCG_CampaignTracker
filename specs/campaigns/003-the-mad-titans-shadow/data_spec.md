<!-- spec-meta
{"campaignId":"003","document":"data_spec"}
-->

# The Mad Titan's Shadow Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, and business rules for "The Mad Titan's Shadow" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/003-the-mad-titans-shadow/` — `rulebook_en.pdf` (publication name `mad-titans-shadow-insert.pdf`), `rulebook_es.pdf`, `campaign-log_en.jpg` (publication name `mts-campaign-log.pdf`), and `campaign-sheet_es.pdf` (publication name `Hoja-Campana-La-sombra-del-titan-loco.pdf`).
- The campaign has 5 scenarios played in order: Ebony Maw → Tower Defense → Thanos → Hela → Loki.
- Scenario status tracking (`SUCCESSFUL | CURRENT | PENDING | FAILED`), progression, reversion, and auto-completion are defined in `specs/campaigns/data_spec.md` (common rules).
- Each scenario has boolean checkboxes that track specific campaign log narrative states (except scenario 5, Loki, which has none). Checkboxes are independent — no interdependencies between them.
- `rescuedAlliesData.json` catalogs the four Warrior allies (`Lady Sif`, `Fandral`, `Hogun`, `Volstagg`) that scenario cards reference during play. Those names appear only on card faces, not in the rulebook or sheet text; the current 003 model does not persist them, so the catalog is retained as card-text reference data for future use.
- Player configuration, campaign difficulty, and scenario difficulty rules per `specs/campaigns/data_spec.md`.

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | The boolean narrative fields remain editable while their scenario is `SUCCESSFUL`, for error correction (FR-4, FR-6, FR-7). | `[OVERRIDE, declared]` |
| Infinity Stones track | The six-gem track is decorative and persists no per-stone fields. | `[BASE RULE, aligned]` |
| Campaign defeat | No campaign-defeat rule: a `FAILED` scenario, including scenario 5, is retried (`FAILED` → `CURRENT`); the run never becomes `LOST`. | `[BASE RULE, aligned]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

- Players keep the same hero throughout the campaign run.
- Aspects may change between scenarios in **all** difficulties (`NORMAL` and `EXPERT`) (rulebook; confirmed by developer decision 2026-09-18 — see the "Aspect Mutability" section in `specs/campaigns/data_spec.md`).

## 3. Requirements

### Entity Schema Definition

```typescript
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

// --- Scenario Data ---

// Scenario 1: Ebony Maw
export interface Scenario1EbonyMawData extends ScenarioEntry {
  hasCosmoBeenAdded?: boolean;            // Optional: missing = not recorded yet (renders unchecked)
  hasSecurityBreachBeenAdded?: boolean;   // Optional: missing = not recorded yet (renders unchecked)
}

// Scenario 2: Tower Defense
export interface Scenario2TowerDefenseData extends ScenarioEntry {
  hasShawarmaBeenAdded?: boolean;         // Optional: missing = not recorded yet (renders unchecked)
  hasBlackSwanBeenAdded?: boolean;        // Optional: missing = not recorded yet (renders unchecked)
  isAvengersTowerDamaged?: boolean;       // Optional: missing = not recorded yet (renders unchecked)
}

// Scenario 3: Thanos
export interface Scenario3ThanosData extends ScenarioEntry {
  hasZapBeenAdded?: boolean;              // Optional: missing = not recorded yet (renders unchecked)
  isInfinityGauntlet1BCompleted?: boolean; // Optional: missing = not recorded yet (renders unchecked)
}

// Scenario 4: Hela
export interface Scenario4HelaData extends ScenarioEntry {
  hasNornStoneBeenAdded?: boolean;        // Optional: missing = not recorded yet (renders unchecked)
  hasOdinBeenAdded?: boolean;             // Optional: missing = not recorded yet (renders unchecked)
}

// Scenario 5: Loki
export interface Scenario5LokiData extends ScenarioEntry {
  // No campaign log narrative fields. Only base ScenarioEntry data.
}

// --- Full Campaign State Schema ---

export interface MadTitansShadowCampaignState extends CommonCampaignState {
  campaignName: "The Mad Titan's Shadow";
  players: CommonPlayerData[];           // Array length must match playerCount
  scenarios: Record<string, ScenarioEntry>; // Persisted storage: key → entry. This is the only stored copy.
  scenario1: Scenario1EbonyMawData;      // Typed view of scenarios["scenario1"] (same object; never stored twice)
  scenario2: Scenario2TowerDefenseData;  // Typed view of scenarios["scenario2"] (same object; never stored twice)
  scenario3: Scenario3ThanosData;        // Typed view of scenarios["scenario3"] (same object; never stored twice)
  scenario4: Scenario4HelaData;          // Typed view of scenarios["scenario4"] (same object; never stored twice)
  scenario5: Scenario5LokiData;          // Typed view of scenarios["scenario5"] (same object; never stored twice)
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `MadTitansShadow` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

### Field Specifications & User Interface (UI) Mapping

#### 1. Scenario 1: Ebony Maw (Escenario 1: Fauces Negras)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1.hasCosmoBeenAdded` | Boolean \| undefined | Whether Cosmo has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 1 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | Cosmo añadido a la reserva | Checkbox |
| `scenario1.hasSecurityBreachBeenAdded` | Boolean \| undefined | Whether Security Breach has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 1 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | "Violación de seguridad añadida a la reserva" | Checkbox |

#### 2. Scenario 2: Tower Defense ("Escenario 2: Defender la Torre")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario2.hasShawarmaBeenAdded` | Boolean \| undefined | Whether Shawarma has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 2 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | Shawarma añadido a la reserva | Checkbox |
| `scenario2.hasBlackSwanBeenAdded` | Boolean \| undefined | Whether Black Swan has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 2 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | Cisne Negro añadido a la reserva | Checkbox |
| `scenario2.isAvengersTowerDamaged` | Boolean \| undefined | Whether Avengers Tower has the Damaged trait. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 2 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | "Torre de los Vengadores dañada" | Checkbox |

#### 3. Scenario 3: Thanos (Escenario 3: Thanos)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario3.hasZapBeenAdded` | Boolean \| undefined | Whether Zap has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 3 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | Calambrazo añadido a la reserva | Checkbox |
| `scenario3.isInfinityGauntlet1BCompleted` | Boolean \| undefined | Whether The Infinity Gauntlet 1B has been completed. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 3 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | "Las Gemas del Infinito 1B completado" | Checkbox |

#### 4. Scenario 4: Hela (Escenario 4: Hela)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4.hasNornStoneBeenAdded` | Boolean \| undefined | Whether Norn Stone has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 4 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | "Piedra de las nornas añadida a la reserva" | Checkbox |
| `scenario4.hasOdinBeenAdded` | Boolean \| undefined | Whether Odin has been added to the campaign reserve. Optional; a missing flag means not yet recorded and renders unchecked. Editable when scenario 4 is `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED`. | Odín añadido a la reserva | Checkbox |

#### 5. Scenario 5: Loki (Escenario 5: Loki)

Loki has no campaign log narrative checkboxes. Only base `ScenarioEntry` data (status and, in Expert, `endingHp`) is tracked. The scenario renders scenario header and status only.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario5.status` | Enum | Scenario status per common spec. | Estado del escenario | Badge / Status Selector |
| `scenario5.endingHp` | Record (optional) | Ending HP per player, only in Expert. Per common spec. | Vida final | Numeric Input (Expert only) |

#### 6. Campaign Notes (Notas)

| Technical Key | Type | UI Label (ES) | UI Component |
|---|---|---|---|
| `notes` | String (optional) | Notas de campaña (max 2000 chars) | Textarea |

#### 7. Campaign Name

| Technical Key | UI Label (ES) | Notes |
|---|---|---|
| `campaignName` | "La Sombra del Titán Loco" | Technical value is `"The Mad Titan's Shadow"`. UI displays the Spanish label. |

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Scenario Storage Shape

`scenarios` is the only persisted shape: each campaign scenario is stored once, under its own key (`scenario1`…`scenario5`). The typed interfaces (`Scenario1EbonyMawData` … `Scenario5LokiData`) are compile-time views of `scenarios["scenario1"]`…`scenarios["scenario5"]` — the same objects, never a second stored copy. A change written through either name is the same write, and export/import serializes the map only.

#### Independent Checkboxes

All scenario checkboxes are independent boolean fields. They have no mathematical interdependencies and can be toggled freely by the user when the scenario is editable (`CURRENT` or `SUCCESSFUL`).

Each flag is optional on the persisted run, per the common additive-field policy: a missing flag means "not recorded yet" and renders as an unchecked box; the field is stored only once the user toggles it, and reading a run that omits it never writes a default back. A reverted scenario stores an explicit `false` (see "Scenario Data Reversion").

#### Scenario Data Reversion

Per the common reversion rule in `specs/campaigns/data_spec.md`:

- If a scenario status changes from `SUCCESSFUL` back to `PENDING`, all checkboxes for that scenario revert to `false`.
- If a scenario status changes from `SUCCESSFUL` back to `CURRENT`, checkboxes are unlocked for editing but **kept** at their current values.
- If a scenario status changes from `CURRENT` back to `PENDING` (e.g. manual abandonment), all checkboxes revert to `false`.
- If a scenario status changes from `FAILED` back to `CURRENT` (retry), checkboxes are unlocked for editing but **kept** at their current values.

#### Notes

The `notes` field is a free-form text area for any campaign-related annotations the player wishes to record. Max 2000 characters. The `notes` field remains editable at any time, including after the campaign ends (`COMPLETED` or `ABANDONED`).

### UI Behavior Rules

#### Scenario-Gated Checkboxes

All scenario checkboxes are disabled in the UI when the scenario status is `PENDING` or `FAILED`. They become enabled when the scenario becomes `CURRENT` and remain enabled after `SUCCESSFUL` (for error correction), including after the campaign ends (`COMPLETED` or `ABANDONED`). In `FAILED` the current values are preserved; on retry (`FAILED` → `CURRENT`) the checkboxes re-enable and keep those values.

### Out of Scope

- Scenario progression and auto-completion: defined in `specs/campaigns/data_spec.md`.
- Persistence in IndexedDB (implementation concern).
- Separation of business logic from UI (implementation concern).
- Unit and integration tests (implementation concern).

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business content is faithful to the validated source material.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields (e.g. `currentHp`, `scenarios`).
- UI labels are in Spanish (Spain).

### Open Questions

- None known.
