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
- Expert healing follows the campaign rulebook Expert Campaign Only setup instructions for Scenarios 2–5: each player may place one acceleration token on one of the main schemes (scenario 2) or on the main scheme (scenarios 3–5) to heal their identity to its full hit point value. Use is recorded per scenario in the optional additive `healedPlayers` field (D-170, D-173).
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
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 2: Tower Defense
export interface Scenario2TowerDefenseData extends ScenarioEntry {
  hasShawarmaBeenAdded?: boolean;         // Optional: missing = not recorded yet (renders unchecked)
  hasBlackSwanBeenAdded?: boolean;        // Optional: missing = not recorded yet (renders unchecked)
  isAvengersTowerDamaged?: boolean;       // Optional: missing = not recorded yet (renders unchecked)
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 3: Thanos
export interface Scenario3ThanosData extends ScenarioEntry {
  hasZapBeenAdded?: boolean;              // Optional: missing = not recorded yet (renders unchecked)
  isInfinityGauntlet1BCompleted?: boolean; // Optional: missing = not recorded yet (renders unchecked)
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 4: Hela
export interface Scenario4HelaData extends ScenarioEntry {
  hasNornStoneBeenAdded?: boolean;        // Optional: missing = not recorded yet (renders unchecked)
  hasOdinBeenAdded?: boolean;             // Optional: missing = not recorded yet (renders unchecked)
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
}

// Scenario 5: Loki
export interface Scenario5LokiData extends ScenarioEntry {
  // No campaign log narrative fields; only base ScenarioEntry data plus Expert healing usage.
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario; never rewritten on read.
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

Loki has no campaign log narrative checkboxes. Only base `ScenarioEntry` data (status and, in Expert, `endingHp`) plus the internal `healedPlayers` record is tracked. The scenario renders scenario header and status only.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario5.status` | Enum | Scenario status per common spec. | Estado del escenario | Badge / Status Selector |
| `scenario5.endingHp` | Record (optional) | Ending HP per player, only in Expert. Per common spec. | Vida final | Numeric Input (Expert only) |

#### 6. Expert Healing Record (All Scenarios)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].healedPlayers` | Array\<Integer\> | Internal persisted record (not directly edited). Player numbers (1–4) that already used Expert healing during this scenario's setup; valid unique values, missing reads as `[]`, reads filter to active players (1..`playerCount`) and never rewrite the stored array; stored per scenario including `scenario5`. Drives `Curar` availability. | — | Internal persisted record (not directly edited) |

#### 7. Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-9–FR-14) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the campaign-specific explanation for the active scenario:

- Scenario 2 (`Defender la Torre`): `Coloca 1 ficha de aceleración en uno de los esquemas principales para curar al héroe hasta sus puntos de vida impresos.`
- Scenarios 3–5 (`Thanos`, `Hela`, `Loki`): `Coloca 1 ficha de aceleración en el esquema principal para curar al héroe hasta sus puntos de vida impresos.`

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the result:

- Result: `Ficha de aceleración colocada: puntos de vida restaurados a {printed}.` (`{printed}` is replaced by the hero's numeric printed HP)

Domain refusals show their mapped Spanish message:

- `La curación Experta solo está disponible en Experto.`
- `La partida no es editable.`
- `Supera el escenario 1 antes de curar.`
- `No hay un escenario en curso para curar.`
- `Jugador desconocido.`
- `No se encontró el héroe en el catálogo.`
- `El héroe ya tiene sus puntos de vida completos.`
- `Este jugador ya ha usado la curación en este escenario.`

#### 8. Campaign Notes (Notas)

| Technical Key | Type | UI Label (ES) | UI Component |
|---|---|---|---|
| `notes` | String (optional) | Notas de campaña (max 2000 chars) | Textarea |

#### 9. Campaign Name

| Technical Key | UI Label (ES) | Notes |
|---|---|---|
| `campaignName` | "La Sombra del Titán Loco" | Technical value is `"The Mad Titan's Shadow"`. UI displays the Spanish label. |

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Scenario Storage Shape

`scenarios` is the only persisted shape: each campaign scenario is stored once, under its own key (`scenario1`…`scenario5`). The typed interfaces (`Scenario1EbonyMawData` … `Scenario5LokiData`) are compile-time views of `scenarios["scenario1"]`…`scenarios["scenario5"]` — the same objects, never a second stored copy. All campaign-specific fields, including `healedPlayers`, live on the same scenario entry. A change written through either name is the same write, and export/import serializes the map only.

#### Additive Field Defaults

Campaign-specific fields are optional on the persisted run. Missing values read as: `hasCosmoBeenAdded` `false`, `hasSecurityBreachBeenAdded` `false`, `hasShawarmaBeenAdded` `false`, `hasBlackSwanBeenAdded` `false`, `isAvengersTowerDamaged` `false`, `hasZapBeenAdded` `false`, `isInfinityGauntlet1BCompleted` `false`, `hasNornStoneBeenAdded` `false`, `hasOdinBeenAdded` `false`, and `healedPlayers` `[]`. Reading a run never writes these defaults back; creation writes only common fields and scenario statuses (common additive-field policy; `healedPlayers` per D-170).

#### Independent Checkboxes

All scenario checkboxes are independent boolean fields. They have no mathematical interdependencies and can be toggled freely by the user when the scenario is editable (`CURRENT` or `SUCCESSFUL`).

Each flag is optional on the persisted run, per the common additive-field policy: a missing flag means "not recorded yet" and renders as an unchecked box; the field is stored only once the user toggles it, and reading a run that omits it never writes a default back. A reverted scenario stores an explicit `false` (see "Scenario Data Reversion").

#### Scenario Data Reversion

Per the common reversion rule in `specs/campaigns/data_spec.md`:

- If a scenario status changes from `SUCCESSFUL` back to `PENDING`, all checkboxes for that scenario revert to `false` and its `healedPlayers` clears to `[]`.
- If a scenario status changes from `SUCCESSFUL` back to `CURRENT`, checkboxes are unlocked for editing but **kept** at their current values; `healedPlayers` is preserved.
- If a scenario status changes from `CURRENT` back to `PENDING` (e.g. manual abandonment), all checkboxes revert to `false` and `healedPlayers` clears to `[]`.
- If a scenario status changes from `FAILED` back to `CURRENT` (retry), checkboxes are unlocked for editing but **kept** at their current values; `healedPlayers` is preserved.

#### Notes

The `notes` field is a free-form text area for any campaign-related annotations the player wishes to record. Max 2000 characters. The `notes` field remains editable at any time, including after the campaign ends (`COMPLETED` or `ABANDONED`).

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/003-the-mad-titans-shadow/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5: Scenario 2 (`Defender la Torre`), "Each player may place one acceleration token on one of the main schemes to heal their identity to its full hit point value."; Scenarios 3–5 (`Thanos`, `Hela`, `Loki`), "Each player may place one acceleration token on the main scheme to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers` (D-166, D-170, D-173).

- **Eligibility:** `campaignDifficulty === "EXPERT"`, run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` (D-173).
- **Effect:** Confirming `Curar` re-reads the latest run, repeats eligibility, appends the player number to the active scenario's `healedPlayers`, restores the player's `currentHp` to printed HP, persists the run in one write, and shows the result only after a successful save. Save failure uses the existing save-error handling with no success result; a domain refusal shows its mapped Spanish message.
- **Limits and cost:** Each player may heal at most once per scenario setup (recorded in `healedPlayers`); healing restores `currentHp` to the hero's full printed HP. The heal's cost is the tabletop acceleration token described in the dialog copy (one acceleration token on one of the main schemes in scenario 2; one on the main scheme in scenarios 3–5); no acceleration-token state or other field is persisted (D-170). The policy never calls the random port. Normal runs hide the heal UI; terminal runs keep the shared `Curar` button visible but disabled and read-only.
- **Persisted field:** `scenarios[key].healedPlayers` is optional, defaults to `[]` when missing, accepts unique integer player numbers 1–4, is stored per scenario including `scenario5`, and is never rewritten on read. Reads filter entries to active players (1..`playerCount`) like other per-player arrays. This additive field requires no persisted-shape, IndexedDB schema or backup format version bump (D-170).
- **Reversion, duplication, backup and import:** Resetting a scenario to `PENDING` (full reversion or the reset of later scenarios during reopen) clears its `healedPlayers` to `[]`; reopening a scenario `SUCCESSFUL → CURRENT` preserves it; `duplicateRun` preserves it via structured clone; JSON backup export/import round-trips it. A run whose `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 003 import validation.

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 003 run is invalid when any scenario's `healedPlayers` is not an array of unique integer player numbers 1–4 (non-array, non-integer, out-of-range or duplicate values). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, deduplicate or silently drop individual entries. Local runs are never modified by an invalid run.

### UI Behavior Rules

#### Scenario-Gated Checkboxes

All scenario checkboxes are disabled in the UI when the scenario status is `PENDING` or `FAILED`. They become enabled when the scenario becomes `CURRENT` and remain enabled after `SUCCESSFUL` (for error correction), including after the campaign ends (`COMPLETED` or `ABANDONED`). In `FAILED` the current values are preserved; on retry (`FAILED` → `CURRENT`) the checkboxes re-enable and keep those values.

#### Expert Healing Control

In Expert runs the shared `Curar` control (feature 034) renders on each player card and is enabled only per the eligibility rules above; Normal runs render no Expert heal UI. Terminal runs keep `Curar` visible but disabled and read-only.

### Out of Scope

- Scenario progression and auto-completion: defined in `specs/campaigns/data_spec.md`.
- Persistence in IndexedDB (implementation concern).
- Separation of business logic from UI (implementation concern).
- Unit and integration tests (implementation concern).
- Persisting or modelling the physical tabletop acceleration token cost; only `healedPlayers` usage and player `currentHp` are tracked (D-170).

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business content is faithful to the validated source material.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields (e.g. `currentHp`, `scenarios`).
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, once-per-player-per-scenario limit, tabletop acceleration-token cost copy, `healedPlayers` persistence (including scenario 5), reversion/duplication/backup/import handling, and mapped Spanish copy are specified (feature 034, D-166, D-170, D-173).
- UI labels are in Spanish (Spain).

### Open Questions

- None known.
