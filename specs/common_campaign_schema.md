# Common Campaign Data Specification

## Overview

This document defines the common data model, schema constraints, and user interface field specifications for Marvel Champions campaign tracking. It serves as a foundational specification for software development agents implementing campaign management tools.

---

## Technical Specifications & Data Model

### Data Types & Entity Schema

```typescript
type CampaignStatus = "IN_PROGRESS" | "COMPLETED" | "ABANDONED";
type CampaignDifficulty = "NORMAL" | "EXPERT";
type ScenarioDifficulty = "NORMAL" | "EXPERT";

type HeroAspect = "LEADERSHIP" | "JUSTICE" | "AGGRESSION" | "PROTECTION" | "POOL";

interface CommonPlayerData {
  playerNumber: number;        // Range: 1-4
  heroName: string;            // Name of the chosen Superhero
  aspect: HeroAspect;          // Deck aspect
  currentHp?: number;          // Required if campaignDifficulty === "EXPERT"
}

interface CommonCampaignState {
  campaignId: string;
  startDate: string;           // ISO 8601 Date string (YYYY-MM-DD)
  endDate?: string;            // ISO 8601 Date string (YYYY-MM-DD)
  playerCount: number;         // Integer range: 1 to 4
  campaignDifficulty: CampaignDifficulty;
  scenarioDifficulty: ScenarioDifficulty;
  status: CampaignStatus;
  players: CommonPlayerData[]; // Array length must match playerCount
}
```

---

## Field Descriptions & Validation Rules

### 1. General Campaign Metadata

| Technical Key | Type | Description / Constraints | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `playerCount` | Integer | Total number of players participating. Range: 1 - 4. | Número de jugadores | Dropdown / Numeric Input |
| `campaignDifficulty` | Enum | Global campaign difficulty setting. Values: `NORMAL`, `EXPERT`. | Dificultad de campaña | Radio / Toggle |
| `scenarioDifficulty` | Enum | Base scenario difficulty setting. Values: `NORMAL`, `EXPERT`. | Dificultad de escenarios | Radio / Toggle |
| `startDate` | Date | Date when the campaign run started (Format: YYYY-MM-DD). | Fecha de inicio | Date Picker |
| `endDate` | Date | Date when the campaign finished or was terminated (Format: YYYY-MM-DD). Optional until completed/abandoned. | Fecha de finalización | Date Picker |
| `status` | Enum | Current execution state of the campaign run. Values: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`. | Estado actual de la partida | Badge / Status Selector |

### 2. Player Data (Per Player)

| Technical Key | Type | Description / Constraints | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `playerNumber` | Integer | Unique player identifier index within the run (1 to 4). | Jugador N | Section Header |
| `heroName` | String | Selected identity/hero for the campaign run. | Superhéroe | Text Input / Autocomplete |
| `aspect` | Enum | Primary aspect chosen for the player's deck. Values: `LEADERSHIP`, `JUSTICE`, `AGGRESSION`, `PROTECTION`, `POOL`. | Aspecto | Dropdown |
| `currentHp` | Integer | Remaining hit points carried over between scenarios. Mandatory when `campaignDifficulty` is set to `EXPERT` (non-negative integer). | Vida actual | Numeric Input |

---

## Business Logic Rules

### Player Count Constraint

The size of the `players` array must strictly equal `playerCount`.

### Expert HP Rule

If `campaignDifficulty` is `"EXPERT"`, the field `currentHp` must be tracked and persisted for each player between scenarios. If `"NORMAL"`, this field is optional/disabled as heroes reset HP between games.

### Completion Date

`endDate` must be greater than or equal to `startDate` and can only be set if `status` is `"COMPLETED"` or `"ABANDONED"`.