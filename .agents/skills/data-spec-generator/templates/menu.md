# {Feature Name} Data Specification — Menu / Navigation

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of menus and navigation: item structure, navigation tree,
> visibility/permissions, and UI preference persistence. Navigation functionality
> goes in `functional-spec-generator/templates/menu.md` and aesthetics go in
> `visual-spec-generator/templates/menu.md`.

## 1. Context

This document defines the data model, UI field mappings, and business rules for the menu/navigation of the application: what items exist, their hierarchy, how visibility is decided and what is persisted (e.g. collapsed state, latest section).

All technical keys are in **English**; user-facing labels in **Spanish (Spain)**.

## 2. Needs

### Actors
<Who consumes the navigation: end users, and possibly roles if visibility depends on context.>

## 3. Requirements

### Entity Schema Definition

```typescript
// {Node / item of the navigation tree}
export type {Prefix}MenuItemType =
  | "SECTION"     // Section (ES)
  | "LINK"        // Link (ES)
  | "ACTION";     // Action (ES)

export interface {Prefix}MenuItem {
  id: string;               // Unique item identifier
  label: string;            // {UI Label (ES)}
  type: {Prefix}MenuItemType;
  icon?: string;            // {Associated icon (ES)}
  children?: {Prefix}MenuItem[];  // {Subitems, for sections}
}

export interface {Prefix}NavState {
  activeItemId?: string;    // {Currently active item}
  collapsed: boolean;       // {Collapsed state of the bar/drawer}
}
```

> **Conventions:** prefix `{Prefix}` = `Menu`/`Nav` in CamelCase. Enums with
> inline ES comments. Optional fields with `?`.

### Field Specifications & User Interface (UI) Mapping

#### {UI Group: navbar / drawer / items}

[Brief intro of what this section exposes]:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `items[].label` | `string` | {Description} | {UI Label (ES)} | {UI Component} |
| `items[].type` | `enum` | {Description} | {UI Label (ES)} | {UI Component} |
| `activeItemId` | `string` | {Description} | {UI Label (ES)} | {UI Component} |

**Option Display Labels (ES):**

- `SECTION` → Section
- `LINK` → Link
- `ACTION` → Action

## 4. Rules and Constraints

### Business Logic & Business Rules

#### {Visibility / single selection rule}

[When an item is visible, if there is an active single selection, collapsed state persistence.]

#### {Another rule}

[Description.]

### Out of Scope

[What states are not covered: e.g. advanced role-based permissions, per-user customization.]

## 5. Closure

### Completion Criteria

<Consistent schema + no unmapped UI fields + verifiable visibility rules.>

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Auxiliary references.]
