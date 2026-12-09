<!-- spec-meta
{"campaignId":"101","document":"data_spec"}
-->

# Mojo Mania Campaign Data Specification

> **⚠️ BLOCKED** — The only citable source is `mojomania-insert.pdf`, an image-only
> PDF (no text layer), and there is no Spanish campaign sheet for this product.
> Campaign-specific content remains **PENDING** until OCR or manual transcription
> makes the source legible. The content of this file is placeholder and must **not**
> be treated as a final data model.

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, and business rules for the "Mojo Mania" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/campaigns/101-mojo-mania/` — English rulebook `mojomania-insert.pdf` (image-only PDF; requires OCR/manual review).
- [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]
- Campaign-specific notes are pending extraction from the source campaign sheet.

### Common contract deviations

> Blocked by source availability: the image-only PDF prevents verifying any campaign-specific deviation.

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Full common contract | Cannot be evaluated until the source is OCR'd or transcribed. | `[BLOCKED]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
import { CommonCampaignState, CommonPlayerData, ScenarioStatus } from '../data_spec';

// [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]
// Campaign-specific enumerations are pending extraction from the source campaign sheet.

// --- Scenario Status Map ---

// [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]
// The number of scenarios and their keys are pending extraction.

// --- Full Campaign State Schema ---

// [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]
// The campaign state interface is pending definition once the source data is extracted.
// The schema will extend CommonCampaignState with campaign-specific fields.
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `MojoMania` in CamelCase.
> - Grouped enums with inline English comments (with the Spanish UI label in parentheses).
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

### Field Specifications & User Interface (UI) Mapping

> [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]
> All field specifications, UI mappings, and option display labels are pending
> extraction from the source campaign sheet.

## 4. Rules and Constraints

### Business Logic & Campaign Rules

> [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed]
> Campaign-specific business rules are pending extraction from the source campaign sheet.
> Common rules (scenario progression, auto-completion, reversion) are defined in
> `specs/campaigns/data_spec.md`.

### Out of Scope

- Number of scenarios and scenario-specific data: pending validation against the physical product.
- Campaign log narrative states: pending validation.
- Scenario progression and auto-completion: defined in `specs/campaigns/data_spec.md`.

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business content is faithful to the validated source material.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields.
- UI labels are in Spanish (Spain).

### Open Questions

- [PENDING: extraction from .sources/campaigns/101-mojo-mania/ — blocked until the image-only PDF is OCR'd/transcribed] All campaign-specific data content is pending extraction from the source campaign sheet. No schema, UI mapping, or business rules can be finalized until the source data is available.
