<!-- spec-meta
{"campaignId":"NNN","document":"data_spec"}
-->

# {Campaign Name} Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `functional-spec-generator/templates/campaign.md` and aesthetics go in
> `visual-spec-generator/templates/campaign.md`.

## 1. Context

This document defines the specific data model, UI field mappings, [dynamic calculations / selection rules / persistence mechanics], and business rules for "{Campaign Name}" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Needs

### Actors
Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from '../data_spec';

// {Group of enumerations used across the campaign}
export type {CampaignPrefix}Tag =
  | "VALUE_A"          // Label A (ES)
  | "VALUE_B"          // Label B (ES)
  | "VALUE_C";         // Label C (ES)

// {Per-player specific extensions}
interface {CampaignPrefix}PlayerSpecificData {
  aField: {Type};               // {Description}
  anotherField?: {Type};        // {Description (ES)}
}

// Full Player Interface combining common and specific data
export interface {CampaignPrefix}PlayerData extends CommonPlayerData, {CampaignPrefix}PlayerSpecificData {}

// {Scenario-specific / per-entry data structures (grouped)}
export interface Scenario{N}Data {
  aTrackedValue: {Type};        // {Description (ES, constraints)}
}

// Full Campaign State Schema
export interface {CampaignPrefix}CampaignState extends CommonCampaignState {
  campaignName: "{Campaign Name}";
  players: {CampaignPrefix}PlayerData[];
  {groupedFields}: {Type};      // {Comment grouping related fields}
  notes?: string;               // Optional freeform campaign notes
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: campaign in CamelCase (e.g. `RedSkull`, `Gmw`).
> - Grouped enums with inline ES comments per option (e.g. `// Laser Cannon`).
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in Spanish when describing sheet content; identifiers in English.

### Field Specifications & User Interface (UI) Mapping

#### {UI Group} (Descriptive text)

For each active player (1 to 4), [brief introduction of what this section exposes]:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `field` | {Type} | {Description} | {UI Label (ES)} | {UI Component} |
| `field.option` | {Type} | {Description} | {UI Label (ES)} | {UI Component} |

**Option Display Labels (ES):**

- `VALUE_A` → Label A
- `VALUE_B` → Label B
- ...

#### {Other UI Group} (Descriptive text in parentheses when relevant)

[Brief optional intro]

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `fieldA` | {Type} | {Description} | {UI Label (ES)} | {UI Component} |

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### {Rule/validation name}

[Description of the rule: when it applies, what validation it triggers, expected outcome.]

#### {Another rule}

[Description.]

### Out of Scope

[What rules/states are NOT yet covered: e.g. advanced calculations, external integrations, etc.]

## 5. Closure

### Completion Criteria

<Consistent schema + pattern reviewers + no unmapped UI fields.>

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Any auxiliary reference: card tables, listings, external datasets.]
