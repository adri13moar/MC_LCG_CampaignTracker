<!-- spec-meta
{"campaignId":"009","document":"data_spec"}
-->

# Civil War Campaign Data Specification

> **\u26a0\ufe0f OUT OF SCOPE** \u2014 This product **is not a campaign** (no campaign mode; 4
> prebuilt standalone scenarios + competitive mode). This spec documents the
> current state of the analysis but **will not be implemented** in the tracker.

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `functional-spec-generator/templates/campaign.md` and aesthetics go in
> `visual-spec-generator/templates/campaign.md`.

## 1. Context

This document defines the specific data model, UI field mappings, and business rules for the "Civil War" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/campaigns/009-civil-war/` — English rulebook `civil-war-pdf.pdf`.
- The campaign follows the Civil War mechanic: at creation, the player chooses a **side**: Registration or Resistance.
- The chosen side determines available leaders, main schemes, and modular sets.
- The chosen side is immutable after creation.
- Number of scenarios is defined by the physical product (pending validation).
- Scenario status tracking (`SUCCESSFUL | CURRENT | PENDING`), progression, reversion, and auto-completion are defined in `specs/campaigns/data_spec.md` (common rules).
- Player configuration, campaign difficulty, and scenario difficulty rules per `specs/campaigns/data_spec.md`.

### Common contract deviations

> Out of scope: the rows below describe the analysis-only state and are not an implementation contract.

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario status | `ScenarioStatus` omits `FAILED`. | `[OUT OF SCOPE, analysis only]` |
| Reversion | Some fields are documented as reverting to defaults. | `[OUT OF SCOPE, analysis only]` |
| Aspect mutability | Expert aspects are documented as immutable. | `[OUT OF SCOPE, analysis only]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

- Players keep the same hero throughout the campaign run.
- Aspects may change between scenarios in Normal difficulty but not in Expert difficulty.

## 3. Requirements

### Entity Schema Definition

```typescript
import { CommonCampaignState, CommonPlayerData, ScenarioStatus } from '../data_spec';

// --- Specific Enumerations ---

export type CivilWarSide = "REGISTRATION" | "RESISTANCE";

// --- Campaign Side Configuration ---

export interface CivilWarScenarioConfig {
  leaderEnglishName: string;
  leaderSpanishName: string;
  mainSchemes: Array<{
    schemeEnglishName: string;
    schemeSpanishName: string;
  }>;
  modularSets: string[];
}

export interface CivilWarSideConfig {
  sideEnglishName: string;
  sideSpanishName: string;
  scenarios: CivilWarScenarioConfig[];
}

// --- Full Campaign State Schema ---

export interface CivilWarCampaignState extends CommonCampaignState {
  campaignName: "Civil War";
  players: CommonPlayerData[];           // Array length must match playerCount
  chosenSide: CivilWarSide;             // Immutable after creation
  registration: CivilWarSideConfig;     // Static data from campaign JSON
  resistance: CivilWarSideConfig;       // Static data from campaign JSON
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `CivilWar` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in Spanish when describing sheet content; identifiers in English.

### Field Specifications & User Interface (UI) Mapping

#### 1. Side Selection ("Elección de bando")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `chosenSide` | Enum (`"REGISTRATION"` \| `"RESISTANCE"`) | The side chosen by the players at campaign creation. Immutable after creation. | Bando elegido | Radio button (2 options) |

**Option Display Labels (ES):**

- `REGISTRATION` → Registro
- `RESISTANCE` → Resistencia

#### 2. Side Configuration (Static, loaded from JSON)

**Registration Side:**

| Leader (scenario) | Main Schemes | Modular Sets |
|---------|-------------|--------------|
| Iron Man | `Cut Off Support` / `Retirar el apoyo`; `Negative Zone Prison` / `Prisión en la Zona Negativa` | Mighty Avengers, The Initiative, Maria Hill, Dangerous Recruits |
| Captain Marvel | `S.H.I.E.L.D. Recruits` / `Reclutas de S.H.I.E.L.D.`; `Hunting Rebel Heroes` / `Caza de héroes rebeldes` | Cape-Killers, Martial Law, Heroes for Hire, Paladin |

**Resistance Side:**

| Leader (scenario) | Main Schemes | Modular Sets |
|---------|-------------|--------------|
| Captain America | `Gathering Support` / `Obtener apoyo`; `Secret Avengers` / `Vengadores Secretos` | New Avengers, Secret Avengers, Namor, Atlanteans |
| Spider-Woman | `Open Rebellion` / `Rebelión abierta`; `Neighborhood Protectors` / `Protectores del barrio` | Spider-Man, Defenders, Hell's Kitchen, Cloak & Dagger |

#### 3. Campaign Notes ("Notas")

| Technical Key | Type | UI Label (ES) | UI Component |
|---|---|---|---|
| `notes` | String (optional) | Notas de campaña (max 2000 chars) | Textarea |

#### 4. Campaign Name ("Nombre de Campaña")

| Technical Key | UI Label (ES) | Notes |
|---|---|---|
| `campaignName` | Guerra Civil | Technical value is `"Civil War"`. UI displays the Spanish label. |

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Side Selection Immutability

The `chosenSide` field is set once at campaign creation and cannot be changed afterward. The available leaders, main schemes, and modular sets are determined by this choice.

#### Scenario Data Reversion

Per the common reversion rule in `specs/campaigns/data_spec.md`: if a scenario status changes from `SUCCESSFUL` back to `PENDING` or `CURRENT`, all campaign-specific data for that scenario reverts to defaults. Since this campaign has no per-scenario data beyond the common status, reversion only affects `scenarios`.

#### Notes

The `notes` field is a free-form text area for any campaign-related annotations the player wishes to record. Max 2000 characters. The `notes` field remains editable at any time, including after the campaign ends (`COMPLETED` or `ABANDONED`).

### Out of Scope

- Number of scenarios and scenario-specific data: pending validation against the physical product.
- Campaign log narrative states: pending validation.
- Scenario progression and auto-completion: defined in `specs/campaigns/data_spec.md`.

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business rules are faithful to the validated product content.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields.
- UI labels are in Spanish (Spain) per constitution rule 6.
- Side selection is immutable after creation.

### Open Questions

- [NEEDS CLARIFICATION] Number of scenarios: the physical product defines the exact scenario count. Pending validation.
- [NEEDS CLARIFICATION] Scenario names: display names for UI need to be defined once the product content is validated.
- [NEEDS CLARIFICATION] Any campaign-specific per-scenario data fields: pending validation against the physical product.
- [NEEDS CLARIFICATION] Campaign log narrative states: pending validation.
