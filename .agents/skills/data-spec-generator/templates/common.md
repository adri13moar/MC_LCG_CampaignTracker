# {Feature Name} Data Specification

> **Common** base template for the `data-spec-generator` skill. Specifies the
> **data model** of a feature: schema, UI mapping, and business rules. Does
> not describe functionality (that goes in `functional-spec-generator`) nor
> aesthetics (that goes in `visual-spec-generator`). Derived templates
> (`campaign.md`, `menu.md`, `options.md`, ...) extend this structure with
> content specific to their feature type.

## 1. Context

This document defines the specific data model, UI field mappings, [dynamic calculations / selection rules / persistence mechanics], and business rules for "{Feature Name}". It describes what is persisted and how it is presented.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Needs

### Actors
<Who generates or consumes this data.>

## 3. Requirements

### Entity Schema Definition

```typescript
// {Group of enumerations used across the feature}
export type {Prefix}Tag =
  | "VALUE_A"          // Label A (ES)
  | "VALUE_B"          // Label B (ES)
  | "VALUE_C";         // Label C (ES)

// {Per-entity specific extensions}
export interface {Prefix}EntityData {
  aField: {Type};               // {Description}
  anotherField?: {Type};        // {Description (ES)}
}

// {Feature-state / top-level data structure}
export interface {Prefix}State {
  {groupedFields}: {Type};      // {Comment grouping related fields}
  notes?: string;               // Optional freeform notes
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: feature in CamelCase (e.g. `Menu`, `Options`, `Campaign`).
> - Grouped enums with inline ES comments per option (`// Label (ES)`).
> - Optional fields marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in Spanish when describing user content; identifiers in English.

### Field Specifications & User Interface (UI) Mapping

#### {UI Group} (Descriptive text)

[Brief introduction of what this section exposes]:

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

### Business Logic & Business Rules

#### {Rule/validation name}

[Description of the rule: when it applies, what validation it triggers, expected outcome.]

#### {Another rule}

[Description.]

### Out of Scope

[What data/states are NOT yet covered: e.g. advanced calculations, external integrations, etc.]

## 5. Closure

### Completion Criteria

<Consistent schema + pattern reviewers + no unmapped UI fields.>

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Any auxiliary reference: tables, listings, external datasets.]
