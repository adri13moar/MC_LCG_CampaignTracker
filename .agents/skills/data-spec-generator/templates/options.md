# {Feature Name} Data Specification — Options / Settings

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of options and settings: settings key/value, types,
> defaults, scope (global / per user / per profile), and persistence.
> Settings functionality goes in `functional-spec-generator/templates/options.md`
> and aesthetics go in `visual-spec-generator/templates/options.md`.

## 1. Context

This document defines the data model, UI field mappings, and business rules for the options/settings of the application: what settings exist, their types, defaults, scope and how they are persisted.

All technical keys are in **English**; user-facing labels in **Spanish (Spain)**.

## 2. Needs

### Actors
<Who configures and at what scope (global, per user, per profile/run).>

## 3. Requirements

### Entity Schema Definition

```typescript
// {Settings group}
export interface {Prefix}Settings {
  aSetting: {Type};                // {Description + range/constraint (ES)}
  optionalSetting?: {Type};        // {Description (ES)}
  // Section: {Provider / profile}
  scopedSetting?: {Type};          // {Description (ES)}
}

// {Defaults}
const {PREFIX}_DEFAULTS: {Prefix}Settings = {
  aSetting: {defaultValue},
};
```

> **Conventions:** prefix `{Prefix}` = `Options`/`Settings` in CamelCase. Each
> setting with its constraint in the comment. Defaults always explicitly
> defined (not invented).

### Field Specifications & User Interface (UI) Mapping

#### {UI Group: settings form}

[Brief intro of what this section exposes]:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `aSetting` | `{Type}` | {Description + range} | {UI Label (ES)} | {Select / Toggle / Input} |
| `scopedSetting` | `{Type}` | {Description (ES)} | {UI Label (ES)} | {UI Component} |

**Option Display Labels (ES):**

- `VALUE_A` → Label A
- ...

## 4. Rules and Constraints

### Business Logic & Business Rules

#### {Persistence / scope}

[Whether it is persisted immediately, at what scope (global/per user/per profile), and behavior on persistence failure.]

#### {Value validation}

[Out of range, dependencies between settings, reset to defaults.]

### Out of Scope

[What settings are not yet covered.]

## 5. Closure

### Completion Criteria

<Consistent schema + defaults defined + no unmapped UI fields + verifiable persistence rules.>

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Auxiliary references.]
