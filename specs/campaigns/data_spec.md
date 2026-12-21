# Common Campaign Data Specification

## Overview

This document defines the common data model, schema constraints, and user interface field specifications for Marvel Champions campaign tracking. It serves as a foundational specification for software development agents implementing campaign management tools.

> **Layer precedence:** See [`README.md`](./README.md) for the authoritative boundary between `spec.md`, `data_spec.md`, and `visual_spec.md`.

> **Source provenance:** The versioned campaign inputs live in
> `.sources/data/campaigns/<campaign>/`: the JSON transcriptions plus the English
> rulebooks/campaign logs and Spanish sheets they are derived from. The original
> external `.sources/campaigns/` publication tree (whose filenames may use the
> publication slug) is outside this repository; `data_spec.md` source lines cite
> the in-repo copies and keep the publication filename in parentheses.

> **Amended by feature 032 (D-155–D-160):** `CommonPlayerData.aspect` is
> replaced by `aspects: HeroAspect[]` under the hero aspect policy; run IDs may
> use `MULTIASPECT`, IndexedDB is at schema version 4 and backups are at schema
> version 2. See
> [`specs/032-hero-aspect-exceptions/spec.md`](../032-hero-aspect-exceptions/spec.md)
> and `specs/decisions-2026-12-18-hero-aspect-exceptions.md`.

---

## Technical Specifications & Data Model

### Data Types & Entity Schema

```typescript
type CampaignStatus = "IN_PROGRESS" | "COMPLETED" | "ABANDONED" | "LOST";
type ScenarioStatus = "SUCCESSFUL" | "CURRENT" | "PENDING" | "FAILED";
type CampaignDifficulty = "NORMAL" | "EXPERT";
type ScenarioDifficulty = "NORMAL" | "EXPERT";

type HeroAspect = "LEADERSHIP" | "JUSTICE" | "AGGRESSION" | "PROTECTION" | "POOL";

interface ScenarioEntry {
  status: ScenarioStatus;
  endingHp?: Record<number, number>; // playerNumber → HP. Only in EXPERT. Captured when scenario becomes SUCCESSFUL.
  endingAspects?: Record<number, HeroAspect[]>; // playerNumber → ordered aspect snapshot. Only in EXPERT. Captured with endingHp when a scenario becomes SUCCESSFUL.
  // Campaign-specific fields are added by extending this interface per campaign.
}

interface HeroData {
  heroeId: string;        // Unique identifier (e.g., "SMPP", "CAAM")
  heroeName: string;      // Display name (e.g., "Spider-Man", "Captain America")
  heroePrintedHp: number; // Base hit points as printed on the hero card
  heroeAlterEgo: string;  // Alter ego name
}

interface CommonPlayerData {
  playerNumber: number;  // Auto-assigned: array position + 1
  playerName: string;    // Player name entered at run creation (AGENTS.md: "Player names are entered for each new Campaign Run")
  heroeName: string;     // Selected from predefined hero catalog (dropdown)
  heroeId: string;       // Copied from catalog at run creation
  aspects: HeroAspect[]; // Hero aspect policy by heroeId: one aspect normally, [] for ADWA, two distinct (catalog order) for SPWO
  currentHp: number | null; // null in NORMAL; non-negative integer in EXPERT (validated at runtime with Number.isInteger())
}

interface CommonCampaignState {
  campaignId: string;
  startDate: string;           // ISO 8601 Date string (YYYY-MM-DD)
  endDate: string | null;      // null until COMPLETED/ABANDONED; ISO 8601 Date string
  playerCount: number;         // Integer range: 1 to 4
  campaignDifficulty: CampaignDifficulty;
  scenarioDifficulty: ScenarioDifficulty;
  status: CampaignStatus;
  players: CommonPlayerData[]; // Array length must match playerCount
  scenarios: Record<string, ScenarioEntry>; // Map: scenario key → ScenarioEntry. Keys defined per campaign. Campaign-specific specs extend ScenarioEntry.
  notes?: string;              // Optional free-form campaign notes. Max 2000 characters.
}

type RunId = string; // Format: {campaignId}-{heroeId}-{aspectId}-{autoincrement}; aspectId may be MULTIASPECT
```

### ID Generation

The unique identifier for a Campaign Run (`RunId`) is generated using the following formula:

```
{campaignId}-{heroeId}-{aspectId}-{autoincrement}
```

- `campaignId`: Identifier of the campaign being played.
- `heroeId`: Identifier copied from the `heroeId` of the selected hero catalog entry at run creation (e.g., `SMPP`, `CAAM`).
- `aspectId`: Aspect segment resolved from the first player's `aspects`: the single aspect identifier (e.g., `LEADERSHIP`, `AGGRESSION`) when the first player has exactly one aspect, or `MULTIASPECT` when the first player has zero or two aspects (Adam Warlock, Spiderwoman). Existing run IDs with one of the five aspect identifiers remain valid and unchanged (feature 032, D-155).
- `autoincrement`: Sequential number per unique combination of campaign + hero + aspect segment (`aspectId`, including `MULTIASPECT`). Always 3 digits with zero-padding (e.g., `001`, `002`, `003`). Maximum value is `999`. Never resets; continues even if runs are deleted.

Components are separated by hyphens (`-`).

### Campaign ID Origin

The `campaignId` is the first 3 characters of the campaign folder name (e.g., `001-the-rise-of-red-skull` → `001`). This value is static and assigned when the campaign is defined.

### Additive Field Policy

Campaign-specific data extends this contract without changing the meaning of the
common fields:

- Campaign-specific fields are **optional** on the persisted run. A missing field
  means "not yet recorded", never a silent zero or empty array.
- Campaign-specific fields live on the player entries and on `scenarios[key]`.
  A campaign specification must not redeclare a common field; it only documents
  its own additive fields and their defaults.
- Reading a run written by an earlier schema version must not write back defaults.
  Missing additive fields render placeholders/defaults at read time and stay
  untouched on disk until the user edits them (D-28).
- Every additive field that can be edited MUST define its default value and its
  reversion behaviour in the campaign `data_spec.md`.
- Unknown additive fields are preserved in the stored run; import/export must not
  drop them silently when the campaign is still recognised.

### Campaign Catalog (static UI metadata)

The application uses a static, versioned catalog of campaign definitions; it is not
persisted user data. Each entry carries `campaignId`, `campaignSpanishName`, an
optional `description` (European Spanish, maximum 160 characters, omitted when
empty) and the cover path `public/campaigns/{campaignId}/cover.webp`. The catalog
feeds the selection grid and is ordered by `campaignId` ascending (D-01, D-02).
The JSON files under `.sources/data/campaigns/` remain the external transcription
inputs and are not modified by the application.

### Hero Catalog

Heroes are loaded from a predefined JSON catalog located at `.sources/data/superheroes/superheroesData.json`. Each entry contains:

- `heroeId`: Unique identifier for the hero.
- `heroeName`: Display name shown in the UI.
- `heroePrintedHp`: Base hit points for the hero as printed on the hero card.
- `heroeAlterEgo`: Alter ego name.
- `heroeSpecificAlly`: Ordered list of the hero's specific ally card names (`string[]`), empty when the hero has none; a hero may have zero, one or more entries. Standardized from the single/numbered source fields and added by feature 029 for campaign 001 Scenario 4 removed-ally options; campaign runs never persist this value.

The hero selection in the player form uses a dropdown populated from this catalog. When a hero is selected, `heroeName` is set to the catalog entry's `heroeName`, `heroeId` is copied from the catalog entry's `heroeId`, and `heroeAlterEgo`/`heroePrintedHp` are referenced live from the catalog (never persisted in the run). The catalog is read-only at runtime; only `heroeId` and `heroeName` are preserved locally in each run (developer decision 2026-09-20: live reference for `heroeAlterEgo`/`heroePrintedHp`). `heroeSpecificAlly` is also read live from the catalog (D-146).

If the JSON catalog fails to load (missing, corrupted, or network error), the hero dropdown will be empty and the user cannot select heroes. Run creation is blocked until the catalog is available.

---

## Enum Display Labels (ES)

The following enum values are used internally in code. The UI must display them in Spanish:

**CampaignStatus:**

- `IN_PROGRESS` → En curso
- `COMPLETED` → Completada
- `ABANDONED` → Abandonada
- `LOST` → Derrotada

**ScenarioStatus:**

- `SUCCESSFUL` → Superado
- `CURRENT` → Actual
- `PENDING` → Pendiente
- `FAILED` → Fallido

**CampaignDifficulty / ScenarioDifficulty:**

- `NORMAL` → Normal
- `EXPERT` → Experto

**HeroAspect:**

- `LEADERSHIP` → `Liderazgo`
- `JUSTICE` → `Justicia`
- `PROTECTION` → `Protección`
- `AGGRESSION` → `Agresividad`
- `POOL` → `Masacrismo`

The aspect identifiers, Spanish and English names and display order are read from
`.sources/data/player/aspects.json` through the aspect catalog
(`src/features/run-lifecycle/domain/aspect-catalog.ts`); the persisted identifiers are unchanged.

---

## Field Descriptions & Validation Rules

### 1. General Campaign Metadata

| Technical Key | Type | Description / Constraints | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `playerCount` | Integer | Total number of participating players. Range: 1 - 4. Immutable after creation. | `Número de jugadores` | Dropdown / Numeric Input |
| `campaignDifficulty` | Enum | Global campaign difficulty. Values: `NORMAL`, `EXPERT`. Immutable after creation. | `Dificultad de campaña` | Radio / Toggle |
| `scenarioDifficulty` | Enum | Base difficulty of the scenarios. Values: `NORMAL`, `EXPERT`. Editable after creation. | `Dificultad de escenarios` | Radio / Toggle |
| `startDate` | Date | Start date of the playthrough (format: YYYY-MM-DD). Cannot be a future date. | `Fecha de inicio` | Date Picker |
| `endDate` | Date | End date of the playthrough (format: YYYY-MM-DD). Automatically assigned to the current day when the status changes to `COMPLETED`, `ABANDONED` or `LOST`. Optional until then. Editable after assignment (only >= startDate). | `Fecha de finalización` | Date Picker |
| `status` | Enum | Current status of the playthrough. Values: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`, `LOST`. See the valid transition rules. | `Estado actual de la partida` | Badge / Status Selector |
| `scenarios` | Map | Map of the campaign's scenarios. Keys defined per campaign. Each entry contains `status` (SUCCESSFUL, CURRENT, PENDING, FAILED) and `endingHp`/`endingAspects` (Expert only). See the progression rules. | (internal) | (internal — UI derived from the scenario statuses and data) |

### 2. Player Data (Per Player)

| Technical Key | Type | Description / Constraints | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `playerNumber` | Integer | Unique identifying index of the player within the playthrough (1 to 4). Automatically assigned by position in the array. | `Jugador N` | Section Header |
| `playerName` | String | Player name (person/seat), entered when creating the run (AGENTS.md). Stored in IndexedDB. | `Jugador` | Text Input |
| `heroeName` | String | Name of the superhero selected from the predefined catalog. Two players cannot pick the same hero in the same playthrough. | `Superhéroe` | Dropdown (catalog) |
| `heroeId` | String | Hero identifier copied from the catalog when creating the run. Stored in IndexedDB for RunId stability. | (internal) | (n/a) |
| `aspects` | Array\<String\> | Hero aspect policy by `heroeId` (see "Hero Aspect Policy"): one aspect value (`LEADERSHIP`, `JUSTICE`, `AGGRESSION`, `PROTECTION`, `POOL`) for standard heroes, none for Adam Warlock (`ADWA`), and two distinct values in aspect-catalog order for Spiderwoman (`SPWO`). Two players may share the same aspect. Editable between scenarios at all difficulties (`NORMAL` and `EXPERT`), per the rulebook (developer decision 2026-09-18); edits validate against the hero aspect policy. `Multiaspecto` is a display-only tag for the empty Adam Warlock list, not a selector option. | `Aspecto` | Dropdown (one `Aspecto` for standard heroes; `Aspecto 1` and `Aspecto 2` for Spiderwoman, each disabling the aspect chosen in the other selector; no selector for Adam Warlock, `Multiaspecto` tag only) |
| `currentHp` | Integer \| null | Hit points remaining between scenarios. Required when `campaignDifficulty` is `EXPERT` (non-negative integer, validated with `Number.isInteger()`). `null` when `campaignDifficulty` is `NORMAL`. For Expert runs of active campaigns 001–008 it is the read-only carried HP shown as `HP actual` and entered per player in the scenario success modal; campaign 010 keeps its inline numeric input (feature 030, D-150–D-153). | `Vida actual` / `HP actual` | Read-only text (Expert, campaigns 001–008); Numeric Input (campaign 010) |

### 3. Campaign Notes (Run-Level, Optional)

| Technical Key | Type | Description / Constraints | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `notes` | String (optional) | Free-form campaign annotations. Maximum 2000 characters. Remains editable in every campaign status, including `COMPLETED`, `ABANDONED` and `LOST`. Preserved by duplication and export/import. | `Notas de campaña` | Textarea |

---

## Business Logic Rules

### Player Count Constraint

The size of the `players` array must strictly equal `playerCount`. This constraint is enforced at persistence time. If `players.length ≠ playerCount`, the system must reject the data and log an error.

### Expert HP Rule

If `campaignDifficulty === "EXPERT"`, the field `currentHp` must be a non-negative integer for each player. Validation uses `Number.isInteger(currentHp)` at runtime. If `currentHp` is negative, it is forced to 0. `currentHp` must not exceed the hero's base HP from the catalog (`heroData.heroePrintedHp`). If `currentHp` exceeds the base HP, it is capped at the base HP value. For active campaigns 001–008, Expert `currentHp` is the read-only carried value in the hero panel and is entered through the scenario success modal (feature 030; see the amendment below).

If `campaignDifficulty` is `"NORMAL"`, `currentHp` is `null` and the field is not displayed. If `currentHp` is `null` when `campaignDifficulty` is `"EXPERT"`, the system must reject the save and display an error.

### Current HP Cap

`currentHp` can never exceed the hero's base HP defined in the hero catalog (`heroData.heroePrintedHp`). The system must cap `currentHp` at the base HP value whenever it is set or updated. This applies both during gameplay and at persistence time.

### Ending HP Capture

When a scenario transitions to `"SUCCESSFUL"` and `campaignDifficulty === "EXPERT"`, the system automatically captures `endingHp` and `endingAspects` for each player. `endingHp[playerNumber]` stores the current `currentHp` value and `endingAspects[playerNumber]` stores a copy of the player's current `aspects` in aspect-catalog order (including `[]` for Adam Warlock). These values are stored in `scenarios[key]`. For active campaigns 001–008 (feature 030, D-151), the HP values come from the scenario success modal's `HP al final` fieldset and are persisted with the `SUCCESSFUL` result in one write together with the aspect snapshot (feature 037, D-182); campaign 010 does not use `endingHp` or `endingAspects` (D-153).

When a scenario transitions to `"SUCCESSFUL"` and `campaignDifficulty === "NORMAL"`, neither `endingHp` nor `endingAspects` is captured; any stored values are deleted.

### Current HP Initialization

When a scenario becomes `"CURRENT"`, if `campaignDifficulty === "EXPERT"`, `currentHp` for each player is initialized with the `endingHp` value from the last completed scenario (the most recent `"SUCCESSFUL"` scenario with a stored `endingHp`). If no previous `endingHp` exists (e.g., first scenario), `currentHp` is initialized with the hero's base HP from the catalog.

### Shared Expert Healing Policy (Feature 034, D-165–D-173)

Expert healing is a shared contract (`ExpertHealPolicy`) with one registered policy per active
campaign (`001`–`008`, `010`) in `src/features/campaign-run-detail/ui/campaign-expert-heal-registry.ts`;
unknown or inactive identifiers return no policy and never fall back to another campaign.
Eligibility, handicap selection/effects, persisted field changes and Spanish
explanation/result/error copy belong to each campaign's domain/UI module and its `spec.md` /
`data_spec.md` (D-166, D-169–D-173). Shared UI renders one `Curar` button inside
`[data-role="expert-heal-panel"]` on each Expert player card, `[data-role="heal-dialog"]` with
`Cancelar`, `Curar` and `Cerrar`, optional policy-declared fields `[data-role="heal-fields"]`
(number/select controls with `data-field` keys), pending-disable, latest-run re-read, one
save, save-failure handling and focus restoration; Normal runs render no heal UI and terminal
runs keep the button visible but disabled/read-only (D-166). No generic persisted heal or
handicap field exists; each campaign's optional additive fields (per-scenario `healedPlayers`
for `002`–`007`, per-player `heroeRec` for `008`/`010`, and campaign 008's `remainingSecrets`
cap 0–4 Normal / 0–3 Expert) are documented in its own `data_spec.md`, default safely when
missing and require no internal schema or backup envelope version bump (D-169–D-172).

### Feature 030 Amendment — Expert Ending HP Modal (D-150–D-154)

- **Hero panel:** For Expert runs of active campaigns 001–008, `currentHp` is the read-only carried value displayed as `Vida actual`/`HP actual` with no numeric input; `HP impreso` stays read-only from the hero catalog (D-150).
- **Success modal:** The shared scenario success modal renders a `HP al final` fieldset with one numeric input per player, prefilled from the scenario's preserved `endingHp` when present or from carried `currentHp` (falling back to printed HP). On confirm, inputs are validated and clamped to 0..printed HP: empty or non-integer input shows `Los puntos de vida no son válidos.`, and an unknown hero shows `No se encontró el héroe en el catálogo.`, both inside the modal without saving (D-151).
- **Persistence and carry:** Confirming a valid Expert modal stores `scenarios[key].endingHp[playerNumber]` and the `SUCCESSFUL` result in one write, and initializes the next scenario's `currentHp` from the captured ending HP (D-151).
- **Scenario card:** Expert `SUCCESSFUL` scenario cards rendered `HP al final: J1 10, J2 9`, one entry per player in ascending player-number order; Normal runs and scenarios without stored `endingHp` rendered no ending HP line (D-152). The text format is superseded by feature 037 per-player aspect-coloured chips while the Expert-only, ascending-order and absence semantics remain (see the feature 037 amendment below, D-181).
- **Campaign 010 and compatibility:** Campaign 010 keeps its existing inline Expert HP input, scenario grid and `scenario-completed` checkbox, and does not use `endingHp` (D-153). Persisted data shapes, IndexedDB schema and backup format are unchanged; existing reversion, retry, campaign 001 obligation restoration and post-success behavior keep their semantics (D-154).

### Feature 037 Amendment — Expert Ending HP Chips (D-181–D-183)

- **Scenario card:** For Expert `SUCCESSFUL` scenarios of active campaigns 001–008 with stored `endingHp`, the scenario row renders `[data-role="ending-hp"]` (preserving `data-field="ending-hp"` and the accessible name `HP al final`) containing one `[data-role="ending-hp-chip"]` per stored ending HP entry in ascending player-number order. Each chip shows `{heroeName}: {hp}` using the matching run player's hero name, or `J{playerNumber}: {hp}` when no player matches; the former visible `HP al final:` text prefix is removed (D-181).
- **Aspect colour:** Each chip uses the shared aspect chip hooks and tokens: a single aspect sets `data-value` to that aspect and its `--aspect-*` background; an empty aspect list sets `data-value="MULTIASPECT"` with the purple `--aspect-multiaspect`; two aspects set `data-split="{first},{second}"` with inline `--aspect-chip-primary`/`--aspect-chip-secondary` and the diagonal split gradient. The chip's aspects come from the scenario's stored `endingAspects[playerNumber]` when that key exists (including `[]`), otherwise from the matching run player's current `aspects` for legacy rows, with no persistence or load writes (D-182, D-183).
- **Snapshot lifecycle:** `endingAspects` is captured with `endingHp` in the same Expert success write from the committed run's ordered player `aspects`; later aspect edits do not modify it. It is preserved on `SUCCESSFUL` → `CURRENT`, retry and duplication, and cleared wherever `endingHp` is cleared (campaign 001/002/004 `PENDING` resets and abandonment of non-`SUCCESSFUL` entries). Normal runs, non-successful scenarios and campaign 010 render no ending HP chips (D-182).

### Catalog Data Preservation

When a run is created, the hero's `heroeId` and `heroeName` are copied from the catalog and stored in the run. `heroeAlterEgo` and `heroePrintedHp` are NOT persisted: they are read live from the catalog via `heroeId` at display/validation time (developer decision 2026-09-20). The catalog is the single source of truth for these two values, so a catalog update is reflected in existing runs. `heroeId` remains the stable anchor (it is never modified), so `heroeName`/alter-ego/HP lookups stay reliable even after catalog edits.

### Completion Date

`endDate` is automatically set to the current date when `status` transitions to `"COMPLETED"`, `"ABANDONED"`, or `"LOST"`. This includes automatic transitions triggered by the last scenario becoming `"SUCCESSFUL"` or by a campaign defeat rule (see Scenario Status Progression). The user may edit it afterwards (must be >= `startDate`). `endDate` must be greater than or equal to `startDate`.

When the campaign `status` reverts from `"COMPLETED"`, `"ABANDONED"`, or `"LOST"` back to `"IN_PROGRESS"`, `endDate` is cleared to `null`.

### Difficulty Immutability

`campaignDifficulty` is immutable after run creation. The system must not allow changes to this field once the campaign run has been persisted.

`scenarioDifficulty` is editable after run creation. The system must allow changes to this field at any time.

### Player Count Immutability

During the creation flow, the user may modify `playerCount` and the `players` array freely before confirming. Once the run is persisted, `playerCount` is immutable and the system must not allow changes to this field.

### Unique Hero Constraint

No two players in the same campaign run may have the same `heroeName`. The system must reject any attempt to assign a duplicate hero within a run.

### Valid Status Transitions

Transitions are defined by their trigger. Only `ABANDONED` and reversion to
`IN_PROGRESS` are user-controlled; `COMPLETED` and `LOST` are outcomes of
campaign rules (see `AGENTS.md`, "Campaign Run").

| From | To | Trigger |
|---|---|---|
| `IN_PROGRESS` | `ABANDONED` | User, after explicit confirmation |
| `IN_PROGRESS` | `COMPLETED` | Automatic campaign completion rule (e.g. final scenario or mission outcome) |
| `IN_PROGRESS` | `LOST` | Automatic campaign-specific defeat rule (campaigns defining one only) |
| `COMPLETED` | `IN_PROGRESS` | User reversion |
| `ABANDONED` | `IN_PROGRESS` | User reversion |
| `LOST` | `IN_PROGRESS` | User reversion (campaign permitting) |

Direct transitions between terminal states (`COMPLETED`, `ABANDONED`, `LOST`)
are not valid. To change a terminal run into another terminal state, revert it
to `IN_PROGRESS` first and let the campaign rules determine the new outcome.

### Date Validation

- `startDate` must not be set to a future date. The system must reject dates after the current date.
- `endDate` must be greater than or equal to `startDate`. The system must reject dates before `startDate`.

### Relationship Between Difficulties

`campaignDifficulty` and `scenarioDifficulty` are independent fields that control different aspects of the game:

- `campaignDifficulty`: Controls campaign-level rules, specifically whether HP is carried over between scenarios. This is the only field that triggers the HP tracking requirement.
- `scenarioDifficulty`: Controls the base difficulty of each individual scenario. Does not affect HP tracking.

### Auto-increment Lifecycle

The auto-increment component of `RunId` is always formatted as 3 digits with zero-padding (e.g., `001`, `002`, ... `999`). The maximum value per campaign + hero + aspect segment (`aspectId`, including `MULTIASPECT`) combination is 999. The counter never resets. If a run is deleted, the next run for the same combination continues from the highest previously used number. This guarantees uniqueness even after deletions.

### Player Number Assignment

`playerNumber` is automatically assigned based on the player's position in the `players` array (index + 1). The system must not allow manual assignment or reordering of player numbers. During the creation flow (before persistence), removing a player causes subsequent players' numbers to be renumbered sequentially. After persistence, players cannot be removed.

### Player Immutability After Creation

Once a campaign run is persisted, players cannot be added or removed. The `players` array and `playerCount` remain fixed for the entire duration of the campaign run. The system must not allow any modifications to the player roster after creation.

### Player Non-Abandonment

Individual players cannot abandon a campaign run. The only way to end a campaign run is through the campaign-level status transitions (`IN_PROGRESS` → `COMPLETED`, `ABANDONED`, or `LOST`). All players participate until the campaign run is completed or the entire run is abandoned.

### Scenario Status Progression

The `scenarios` map tracks the progression of scenarios within a campaign run. Each campaign defines its own scenario keys (e.g., `scenario1`, `scenario2`, etc.), but the status values and progression rules are common. A campaign must have at least 1 scenario.

- **At creation**: The first scenario is initialized with `status: "CURRENT"`. All remaining scenarios are initialized with `status: "PENDING"`.
- **Advancing**: When a scenario with `status: "CURRENT"` is marked `"SUCCESSFUL"`, the next scenario (if any) automatically becomes `"CURRENT"`. Scenarios must be completed in sequential order — the UI must not allow marking a `PENDING` scenario as `"SUCCESSFUL"` directly.
- **Campaign completion trigger**: When the last scenario becomes `"SUCCESSFUL"`, the campaign `status` automatically transitions to `"COMPLETED"` and `endDate` is set to the current date. The user may subsequently change the campaign `status` manually (e.g., from `"COMPLETED"` back to `"IN_PROGRESS"`).
- **Campaign defeat trigger**: Campaign-specific rules may define a defeat condition (e.g., losing the final scenario in Expert difficulty). When such a condition occurs, the campaign `status` automatically transitions to `"LOST"` and `endDate` is set to the current date. Campaign-specific specs define the exact trigger and whether reversion is allowed.
- **Manual campaign reversion**:
  - `COMPLETED` → `IN_PROGRESS`: The last scenario (the final one in the campaign) is set to `"CURRENT"`. `endDate` is cleared to `null`. The user may subsequently change the last scenario's status.
  - `ABANDONED` → `IN_PROGRESS`: The first scenario that is not `"SUCCESSFUL"` is set to `"CURRENT"`. `endDate` is cleared to `null`. If all scenarios are `"SUCCESSFUL"`, no scenario changes status.
  - `LOST` → `IN_PROGRESS`: Mirrors `COMPLETED` → `IN_PROGRESS` (the last scenario is set to `"CURRENT"`). `endDate` is cleared to `null`. The user may subsequently change the last scenario's status.
- **Manual campaign abandonment**: When the user manually sets `status` to `"ABANDONED"`, all scenarios that are not `"SUCCESSFUL"` are set to `"PENDING"`. Scenarios that are already `"SUCCESSFUL"` remain unchanged.
- **Scenario failure**: A scenario may reach status `"FAILED"` (for example after exhausting its attempts in a campaign, incl. Expert mode in campaign scenarios). A `"FAILED"` scenario is not sequential: it can be re-attempted (retry) and, when won, becomes `"SUCCESSFUL"`. Retrying reopens the scenario via `FAILED` → `CURRENT` (see "Scenario Status Reversion — Scenario retry"). Campaign-specific specs define exactly when `"FAILED"` is reachable and how attempts are tracked. In some campaigns, losing the final scenario in Expert difficulty triggers a campaign defeat (`"LOST"`) instead of a simple retry (see campaign-specific specs).

### Scenario Status Reversion

If a scenario status changes from `"SUCCESSFUL"` back to `"PENDING"`, all campaign-specific data fields dependent on that scenario revert to their default values. `endingHp` and `endingAspects` are cleared.

If a scenario status changes from `"SUCCESSFUL"` back to `"CURRENT"`, campaign-specific data fields are **not** reset. The fields are simply unlocked for editing. `endingHp` and `endingAspects` are preserved.

If a scenario status changes from `"CURRENT"` back to `"PENDING"` (e.g., manual abandonment), all campaign-specific data fields dependent on that scenario revert to their default values and the fields are locked. `endingHp` and `endingAspects` are cleared.

**Scenario retry (`FAILED` → `CURRENT`):** If a scenario status changes from `"FAILED"` back to `"CURRENT"`, its campaign-specific data fields are **not** reset — they are unlocked and the failed attempt's entered data is preserved while the scenario is replayed (the field editability row for `FAILED` above is lifted once the retry reopens the scenario). When the retry is replayed and a new result is recorded — the scenario transitions from `"CURRENT"` to `"SUCCESSFUL"` (or to `"FAILED"` again) — the new attempt supersedes the failed one: campaign-specific retry rules discard the previous attempt's data at that point (e.g., `004-sinister-motives` "Scenario Retry (FAILED → SUCCESSFUL)"). While the retry is `CURRENT`, the `SUCCESSFUL` → `CURRENT` unlock semantics above also apply to any reversion within it.

### Hero Aspect Policy

The hero aspect policy determines the valid `aspects` list from the persisted `heroeId` (feature 032, D-155–D-160):

- **Standard heroes:** exactly one aspect (`aspects` length 1).
- **Adam Warlock (`ADWA`):** zero aspects (`aspects: []`). The UI displays the purple `Multiaspecto` tag using the `--aspect-multiaspect` token (`#7B1FA2`). The English name `Multiaspect` is exposed as a constant; `Multiaspecto` is display-only and is not a selectable aspect, filter option or statistics row.
- **Spiderwoman (`SPWO`):** two distinct aspects (`aspects` length 2).

Only heroes with an explicit policy entry receive an exception; every other hero is standard. A two-aspect pair is stored in aspect-catalog order (the order of `.sources/data/player/aspects.json`), independent of selection order. During creation, selecting a different hero resets the player's aspect entries, an empty selector shows `Selecciona un aspecto.`, and a duplicate Spiderwoman pair shows `Selecciona dos aspectos diferentes.`; nothing invalid is persisted. Run-detail edits reject policy violations with `INVALID_ASPECT` and `El aspecto no es válido.`. Persisted legacy Spiderwoman players with one stored aspect remain valid until edited (D-160).

### Aspect Mutability

The `aspects` field is editable between scenarios in **all** campaign difficulties
(`NORMAL` and `EXPERT`). The rulebook allows aspect changes in Expert; the
system must not restrict aspect edits between scenarios based on
`campaignDifficulty` (developer decision 2026-09-18; see
`010-fear-no-evil/data_spec.md` for the declared override).

Edits stay available for all heroes and are validated against the hero aspect
policy (feature 032): standard heroes keep one aspect, Adam Warlock has no
aspect selector, and Spiderwoman requires two distinct aspects. A two-aspect
pair is stored in aspect-catalog order. Run-detail validation rejects a
policy-violating edit with `INVALID_ASPECT` and `El aspecto no es válido.`,
persisting nothing; a migrated legacy Spiderwoman player with one stored aspect
can choose the second distinct aspect (D-160).

### Scenario Data Editability

Campaign-specific scenario data fields have different editability states depending on the scenario status:

| Status | Fields | Data Display |
|---|---|---|
| `CURRENT` | Editable (unlocked) inside the scenario success modal, only while the run is `IN_PROGRESS` (feature 029) | Entered data |
| `SUCCESSFUL` | Read-only (locked) | Read-only Spanish summary of recorded values |
| `PENDING` | Read-only (locked) | Visual indicator (not yet reached) |
| `FAILED` | Read-only (locked; reopens on retry via `FAILED` → `CURRENT`) | Entered data from failed attempt |

`endingHp` and `endingAspects` follow the same editability rules: editable while `CURRENT`, read-only when `SUCCESSFUL` or `FAILED`, cleared when `PENDING`.

- When a scenario transitions from `"SUCCESSFUL"` to `"CURRENT"`, fields are unlocked and existing data is preserved for editing.
- When a scenario transitions from `"CURRENT"` to `"PENDING"`, fields are locked and data is reset to defaults.
- **Amendment by feature 029 (D-140, D-141):** for active campaigns 001–008, scenario-row option fields are editable only inside the shared scenario success modal opened from a `CURRENT` scenario row's `Superado` action while the run is `IN_PROGRESS`. The modal edits an in-memory draft and persists options plus the `SUCCESSFUL` result in one write; `Cancelar` discards the draft. After success, the scenario row shows a read-only summary and no inline option controls; reverting to `CURRENT` reopens the modal pre-filled, and reverting to `PENDING` resets the options. Campaign 010 keeps its own scenario grid. Terminal runs are read-only. Campaign-level section tracks keep their existing editability.

### Campaign Minimum Scenarios

A campaign must define at least 1 scenario. The system must reject campaign definitions with zero scenarios.

### Scenario Key Validation

The system must validate that all keys in the `scenarios` map match the scenario keys defined in the campaign specification. Keys not recognized by the campaign definition must be rejected.

### Tab Synchronization

When multiple browser tabs or windows are open with the same campaign run, changes made in one tab must be reflected in others. The system uses `BroadcastChannel` to notify other tabs of data changes. Each tab listens for changes and reloads the relevant data when notified.

### Hero Sheet (Derived View)

The hero sheet is a derived view computed from existing data. It is always available during the campaign run. The hero sheet displays:

- **Hero identity**: `heroeName`, `heroeAlterEgo` (from hero catalog via `heroeId`)
- **Base HP**: `heroePrintedHp` (from hero catalog, read-only reference)
- **Aspect**: `aspects` (from player data; one aspect, the `Multiaspecto` tag for Adam Warlock, or two aspects for Spiderwoman)
- **Current HP**: `currentHp` (from player data; read-only carried HP as `HP actual` in Expert campaigns 001–008, inline editable input in Expert campaign 010, hidden in Normal mode)
- **HP progression**: Array of `{ scenarioName, endingHp }` for each completed scenario (from `scenarios[key].endingHp` in Expert mode, captured by the scenario success modal for active campaigns 001–008; unused in campaign 010). Empty in Normal mode.
- **Campaign context**: `campaignName`, `campaignDifficulty`, `scenarioDifficulty`, `status`

The hero sheet is computed in real-time from the campaign run data. No separate persistence is required.

---

## Backup/Export Wire Format

> Behavioral contract: `specs/004-run-lifecycle-and-backup/spec.md` (FR-021…FR-031). This section defines the versioned JSON wire format and schema versioning rules. The format is independent from the internal storage schema.

### File Identity

- **Filename convention:** `marvel-champions-backup-YYYY-MM-DD.json` (developer-chosen default; confirmable before implementation).
- **MIME/content:** JSON text.

### Top-Level Structure

```json
{
  "format": "marvel-champions-campaign-backup",
  "schemaVersion": 2,
  "exportedAt": "2026-09-20T12:00:00.000Z",
  "runs": [  ...  ]
}
```

- `format`: Fixed literal `"marvel-champions-campaign-backup"`. Import validates it before doing anything.
- `schemaVersion`: Positive integer. `2` is the current version. Valid version `1` backups are converted on import to the version `2` shape (legacy `aspect` → `aspects`; see "Schema Versioning Rules"). Import rejects files whose `schemaVersion` is unsupported (higher than the application supports) without modifying local data (FR-026). Feature 037 (D-182) adds the optional additive scenario field `endingAspects`; valid version `2` backups without it remain accepted.
- `exportedAt`: ISO 8601 UTC timestamp of the export.
- `runs`: Array of Campaign Run serializations (below). May be empty.

### Campaign Run Serialization

Each entry in `runs` is the complete persisted state of one Campaign Run:

```json
{
  "runId": "001-SMPP-LEADERSHIP-001",
  "campaignId": "001",
  "campaignDifficulty": "NORMAL",
  "scenarioDifficulty": "NORMAL",
  "status": "IN_PROGRESS",
  "startDate": "2026-09-19",
  "endDate": null,
  "players": [
    {
      "playerNumber": 1,
      "playerName": "Ana",
      "heroeId": "SMPP",
      "heroeName": "Spider-Man",
      "aspects": ["LEADERSHIP"],
      "currentHp": 9
    }
  ],
  "scenarios": {
    "scenario1": { "status": "CURRENT" },
    "scenario2": { "status": "PENDING" }
  },
  "notes": "Recordar la mejora de la tercera partida."
}
```

Field mapping:

- `runId`: Same format and generation rules as the internal `RunId` (see "ID Generation" above). Used as the merge key on import (FR-027).
- `campaignId`: Identifies the campaign definition. Runs whose `campaignId` has no matching campaign in the application are discarded on import and counted (FR-029).
- `campaignDifficulty` / `scenarioDifficulty`: `NORMAL` or `EXPERT`.
- `status`: `IN_PROGRESS`, `COMPLETED`, `ABANDONED`, or `LOST`.
- `startDate` / `endDate`: ISO 8601 `YYYY-MM-DD`; `endDate` is `null` while the run is `IN_PROGRESS`.
- `players`: Array matching `CommonPlayerData` with `aspects` (feature 032), and `currentHp` `null` in NORMAL and a non-negative integer in EXPERT.
- `scenarios`: Map of scenario keys defined per campaign (as in `CommonCampaignState.scenarios`), each entry containing its campaign-specific fields (common `status`/`endingHp`/optional `endingAspects` plus the campaign extensions).
- `notes`: Optional free-form text, at most 2000 characters. Omitted or `undefined` when never recorded; preserved by duplication and export/import (D-22).

> Note: `heroeAlterEgo`/`heroePrintedHp` are NOT included (they are read live from the catalog; see "Catalog Data Preservation").

### Schema Versioning Rules

- Backward compatibility is preserved through `schemaVersion` bumps, never by ad-hoc field changes within a version.
- A file with an unsupported (newer) `schemaVersion` is rejected in full, without modifying local data, and the user is informed (FR-026).
- Version `2` (feature 032) replaces each player's `aspect` with `aspects` (see `CommonPlayerData`). On import, a valid version `1` backup is converted to the version `2` shape using D-160: a standard hero converts its legacy single `aspect` to `[aspect]`, Spiderwoman keeps `[aspect]` as her legacy single-aspect record, and Adam Warlock (`ADWA`) drops the obsolete aspect to `[]`. Invalid version `1` runs are still discarded per run with a reported count (FR-030); valid runs are still imported.
- Version `2` also accepts the optional scenario field `endingAspects` added by feature 037 (D-182) as an additive, backward-compatible field: backups without it remain valid, import validates it when present as a record keyed by player numbers `1`–`4` whose values are arrays of valid aspect identifiers, and discards a run with a malformed snapshot under the existing per-run discard rule. The IndexedDB storage version remains `4`; no migration or load write is required.
- Files with the current `schemaVersion` but invalid structure: per-run discard with a reported count (FR-030); valid runs are still imported.
- This format is the versioned surface for export/import; the internal storage schema may evolve independently through versioned IndexedDB upgrade transactions.
