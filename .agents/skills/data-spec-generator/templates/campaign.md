# {Campaign Name} Campaign Specification

> Estructura en **5 fases** compartidas con `spec-generator`. Esta plantilla es para
> la spec de **datos** de una campaña (esquema + mapeo UI + reglas de negocio),
> extiende `common_campaign_schema.md`. Las specs de funcionalidad van en
> `spec-generator`.

## 1. Contexto

This document defines the specific data model, UI field mappings, [dynamic calculations / selection rules / persistence mechanics], and business rules for "{Campaign Name}" campaign in Marvel Champions. It extends the core campaign structure defined in `common_campaign_schema.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

## 2. Necesidades

### Actores
Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `common_campaign_schema.md`.

## 3. Requisitos

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData } from './common_campaign_schema';

// {Group of enumerations used across the campaign}
export type {CampaignPrefix}Tag =
  | "VALUE_A"          // Etiqueta A (ES)
  | "VALUE_B"          // Etiqueta B (ES)
  | "VALUE_C";         // Etiqueta C (ES)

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

> **Patrón de convenciones para el bloque TypeScript:**
> - Prefijo de tipos/identificadores: campaña en CamelCase (p. ej. `RedSkull`, `Gmw`).
> - Enums agrupados con comentarios ES inline por opción (`// Cañón Láser`).
> - Unidades obligatorias opcionales marcadas con `?`.
> - Agrupar campos relacionados con comentarios `// Sección` dentro de la interfaz.
> - Comentarios en español cuando describen contenido de la hoja; identificadores en inglés.

### Field Specifications & User Interface (UI) Mapping

#### {Grupo de UI} (Texto descriptivo)

For each active player (1 to 4), [breve introducción de qué expone esta sección]:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `field` | {Type} | {Description} | {Etiqueta UI (ES)} | {Componente UI} |
| `field.option` | {Type} | {Description} | {Etiqueta UI (ES)} | {Componente UI} |

**Option Display Labels (ES):**

- `VALUE_A` → Etiqueta A
- `VALUE_B` → Etiqueta B
- ...

#### {Otro grupo de UI} (Texto descriptivo en paréntesis cuando aporta)

[Breve intro opcional]

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `fieldA` | {Type} | {Description} | {Etiqueta UI (ES)} | {Componente UI} |

## 4. Reglas y límites

### Business Logic & Campaign Rules

#### {Nombre de regla/validación}

[Descripción de la regla: cuándo aplica, qué validación dispara, resultado esperado.]

#### {Otra regla}

[Descripción.]

### Fuera de alcance

[Qué reglas/estados NO se cubren todavía: p. ej. cálculos avanzados, integraciones externas, etc.]

## 5. Cierre

### Criterios de finalización

<Cambios consistentes con el esquema + reviewers del patrón común + sin campos sin mapeo UI.>

### Dudas abiertas

- [NECESITA ACLARACIÓN] <duda>

---

## Appendix (opcional)

[Cualquier referencia auxiliar: tablas de cartas, listados, datasets externos.]