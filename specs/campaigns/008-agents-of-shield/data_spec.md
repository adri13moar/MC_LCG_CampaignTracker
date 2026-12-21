<!-- spec-meta
{"campaignId":"008","document":"data_spec"}
-->

# Agents of S.H.I.E.L.D. Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, dynamic deduplication mechanics, and deduction grid integration for the "Agents of S.H.I.E.L.D." campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/008-agents-of-shield/` — `rulebook_en.pdf` (publication name `mc50_rulebook.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `shield-campaign-log-insert.pdf`), and `campaign-sheet_es.png` (no campaign-sheet PDF).
- The campaign has 5 scenarios played in order.
- Victory or defeat of each scenario is determined and recorded manually by the player. No automatic calculation is performed.
- The campaign `status` is derived automatically from scenario statuses: if all scenarios are `SUCCESSFUL`, the campaign status becomes `"COMPLETED"`. If at least one scenario is `CURRENT`, the status is `"IN_PROGRESS"`. If no scenario is `CURRENT` and not all are `SUCCESSFUL` (e.g., all `PENDING`/`FAILED`), the status is also `"IN_PROGRESS"`. An explicit player `"ABANDONED"` action always wins over the derived status: the run stays `"ABANDONED"` even if all scenarios end up `SUCCESSFUL`. The derived `COMPLETED` status is never applied while the campaign is `"ABANDONED"`; the ABANDONED state is terminal until the user manually reverts it. A `NORMAL` scenario 5 defeat keeps the campaign `IN_PROGRESS` and is retryable. An `EXPERT` scenario 5 defeat is the exception: it sets the campaign status to `"LOST"` and `endDate` to the current date (FR-26/FR-27).
- The mole (which board member is the traitor) is determined randomly at run creation: one evidence card per type (MEANS, MOTIVE, OPPORTUNITY) is chosen, mapping to exactly one suspicion row among the 27. This `moleTruth` is persisted hidden in the run, is immutable, and determines the mole for the whole campaign. The app reveals the mole automatically when exactly one suspicion row remains non-eliminated, or when the player records a failed accusation (`scenario5.guessedMole === false`). The reveal is **permanent**: `moleRevealed` is set to `true` and the mole stays visible even if the deduction changes later.
- Scenario data can be entered while the scenario is `CURRENT`. When a scenario is marked `SUCCESSFUL`, all its scenario-specific fields become locked (no further edits). Reverting the scenario to `PENDING` or `CURRENT` unlocks them again.
- Per the common spec, on manual `ABANDONED` all scenarios that are not `SUCCESSFUL` are set to `PENDING`. Scenario 5 is never forcibly set to `SUCCESSFUL` on transition (so `guessedMole` is never violated). `COMPLETED` is derived (all scenarios `SUCCESSFUL`), not set manually.
- Player configuration, campaign difficulty, and scenario difficulty rules per `specs/campaigns/data_spec.md`.
- Evidence is accumulated in a dedicated section and feeds the deduction grids and final accusation; it is not a gate for marking scenarios 1-4 `SUCCESSFUL` (resolution 2026-12-10). The reveal slot is available while the scenario is `CURRENT` or `SUCCESSFUL`: the reveal slot for each scenario 1-4 is enabled while that scenario is `CURRENT` (stays available while `SUCCESSFUL`); pressing it randomly assigns one card from the pool (6 cards total, excluding the 3 `moleTruth` cards). Scenario 5 has a button (pressable up to 2 times) to add the remaining cards. The player cannot change a revealed card manually; reverting a scenario returns its card to the pool. Scenario 5 is marked `SUCCESSFUL` only when the `guessedMole` radio button is explicitly set (true or false); assigned evidence cards (0-2) and the `neededExtraAttempts` checkbox are optional records.
- Expert healing follows the campaign rulebook Expert Campaign Only setup instructions for Scenarios 2–5: "Each player may place one secret counter on a Board Member environment to heal damage from their identity equal to their REC." The first `Curar` use asks for the hero's REC and stores it per player in the optional additive `heroeRec` field for the rest of the run; healing damage equal to REC clamped to printed HP increments the selected Board Member's `remainingSecrets` entry for the active scenario row (scenarios 2–4; scenario 5 has no persisted row) up to the extended cap of 3 in Expert / 4 in Normal (D-166, D-171, D-172, D-173).
- Reversion follows the common spec (`specs/campaigns/data_spec.md`): `SUCCESSFUL → CURRENT` unlocks the scenario's fields WITHOUT resetting them; `SUCCESSFUL → PENDING` and `CURRENT → PENDING` (full revert) revert specific fields to their default values. `remainingSecrets[scenarioNumber]` copies the previous scenario's values (initial 2 secrets for scenario 1) only on a full revert. `heroeRec` is per-player run data and is unaffected by scenario reversion.
- **Exception to base spec — scenario 1-4 evidence and Scenario 5 assigned cards:** on ANY reversion of a scenario 1-4 (to `CURRENT` or `PENDING`), its revealed evidence card is removed from the section and returned to the pool; on any reversion of scenario 5, `assignedEvidence` is cleared and the "Añadir carta" button resets to 0 presses. Evidence cards are a reward for completing the scenario, so revoking the completion revokes the cards.
- If the reverted scenario is scenario 5, the campaign status reverts to `"IN_PROGRESS"` and `endDate` becomes `null` — unless the campaign is `"ABANDONED"`, in which case it stays `"ABANDONED"`. `moleRevealed` persists and is NEVER reset. After reversion, the reverted scenario's fields are validated against required field rules.
- The deduction grid is 100% derived from revealed evidence cards; no additional schema fields are needed to persist grid state. A revealed evidence card eliminates every suspicion row (in any of the 3 director grids) in which the card appears.

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | Evidence reveal slots stay available while a scenario is `SUCCESSFUL`; other scenario fields are locked on `SUCCESSFUL`. | `[OVERRIDE, declared]` |
| Reversion | Any reversion of a scenario 1-4 returns its evidence card to the pool; reverting Scenario 5 clears `assignedEvidence` and resets the add button. `remainingSecrets` is preserved on `SUCCESSFUL → CURRENT`. | `[OVERRIDE, declared]` |
| Campaign status | `COMPLETED` is derived when all scenarios are `SUCCESSFUL`; `ABANDONED` always wins over the derived status; a `NORMAL` scenario 5 defeat is retryable, while an `EXPERT` one sets `LOST`. | `[BASE RULE, aligned]` |

## Contract resolutions (2026-12-10)

The following resolutions supersede conflicting sentences elsewhere in this document and in
`spec.md`:

- The persisted scenario shape is `scenarios: Record<string, ScenarioEntry>`. The typed
  `scenario1`…`scenario5` interfaces are views, never a second copy; the map entry status is
  authoritative.
- On a full reset (`SUCCESSFUL`/`CURRENT` → `PENDING`), the scenario's evidence assignment is cleared
  and `Revelar` becomes available again.
- Abandonment follows `specs/campaigns/data_spec.md`: non-successful scenarios become `PENDING`.
- `SUCCESSFUL` → `CURRENT` preserves fields and unlocks them; it does not reset them.
- Scenario reversion is offered only while the run is `IN_PROGRESS`.
- Evidence cards are not required to mark scenarios 1–4 successful; they feed the final accusation.
- No JOLT entry exists; the survival list equals the ten Thunderbolt names.

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

- Players keep the same hero throughout the campaign run.
- Aspects may change between scenarios in **all** difficulties (`NORMAL` and `EXPERT`) (rulebook; confirmed by developer decision 2026-09-18 — see the "Aspect Mutability" section in `specs/campaigns/data_spec.md`).

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

// --- Specific Enumerations ---

export type Thunderbolt =
  | "ATLAS"             // Atlas
  | "BATROC"            // Batroc
  | "BLACK_WIDOW"       // Viuda Negra
  | "BLIZZARD"          // Ventisca
  | "FIXER"             // Arreglador
  | "JOYSTICK"          // Joystick
  | "MACH_IV"           // MACH-IV
  | "MOONSTONE"         // Piedra lunar
  | "RADIOACTIVE_MAN"   // Hombre Radiactivo
  | "SONGBIRD";         // Pájaro Cantor

// Thunderbolts that can survive Scenario 4. Identical to `Thunderbolt`: JOLT is not part
// of this campaign's Thunderbolt roster (verified: 10 modular sets in thunderboltsModularSetsData.json).
export type SurvivableThunderbolt = Thunderbolt;

export type BoardMemberKey = "MEDICAL" | "SURVEILLANCE" | "OPERATIONS";

export type EvidenceType = "MEANS" | "MOTIVE" | "OPPORTUNITY";

// --- Scenario Key Types ---

export type ScenarioKey = 1 | 2 | 3 | 4 | 5;
export type ScenarioKey1To4 = 1 | 2 | 3 | 4; // Restricted to scenarios with evidence selection

// --- Board Member Secrets ---

export interface BoardMemberSecrets {
  medicalDirector: number;      // Integer: 0-4 (Normal) or 0-3 (Expert). Remaining secrets of the Medical Director. Initial: 2.
  surveillanceDirector: number; // Integer: 0-4 (Normal) or 0-3 (Expert). Remaining secrets of the Surveillance Director. Initial: 2.
  operationsDirector: number;   // Integer: 0-4 (Normal) or 0-3 (Expert). Remaining secrets of the Chief Tactical Officer. Initial: 2.
}

// --- Evidence Card ---

export interface EvidenceCard {
  id: string;                   // Unique identifier (e.g., "EVD-001")
  setNumber: number;            // Physical card number (1-9)
  nameEs: string;               // Display name in Spanish (e.g., "Expedientes médicos")
  englishName: string;          // Display name in English (e.g., "Medical Records")
  type: EvidenceType;           // "MEANS" | "MOTIVE" | "OPPORTUNITY"
}

// --- Scenario Data ---

export interface Scenario1Data extends ScenarioEntry {
  totalThreat: number;          // Integer >= 0. Total count of Minions and Side Schemes in play.
}

export interface Scenario2Data extends ScenarioEntry {
  rescuedCaptives: number;     // Integer dropdown: 0 to 4. Number of rescued captives.
}

export interface Scenario3Data extends ScenarioEntry {
  adaptoidUpgrades: {
    flightUpgrade: boolean;     // Default: false. Mejora de vuelo.
    sarahGarzaUpgrade: boolean; // Default: false. Mejora de Sarah Garza.
    psionicUpgrade: boolean;    // Default: false. Mejora de psiónica.
    strengthUpgrade: boolean;   // Default: false. Mejora de fuerza.
  };
}

export interface Scenario4Data extends ScenarioEntry {
  survivingThunderbolts: SurvivableThunderbolt[]; // Thunderbolts that survived Scenario 4 (0 to 10). Shuffled into Scenario 5 encounter deck.
}

export interface Scenario5Data extends ScenarioEntry {
  assignedEvidence: string[];     // 0-2 card IDs from the remaining pool (the cards not in moleTruth and not revealed in scenarios 1-4). Added via "Añadir carta" button in Scenario 5 section. Optional.
  guessedMole: boolean | null;    // Radio button "¿Acertó el topo?": whether the player correctly identified the mole. null until set. REQUIRED before scenario 5 can be marked `SUCCESSFUL`.
  neededExtraAttempts: boolean;   // Checkbox "¿Se necesitó más de un intento?". Default: false. Optional record.
}

// --- Deduction Grid Types ---

export interface DeductionGridRow {
  id: string;                   // Unique row identifier (e.g., "MED-001")
  means: string;                // Evidence card ID for Means column
  motive: string;               // Evidence card ID for Motive column
  opportunity: string;          // Evidence card ID for Opportunity column
}

export interface DeductionGrid {
  nameEs: string;               // Display name in Spanish (e.g., "Director médico")
  rows: DeductionGridRow[];     // 9 rows (suspicions) per grid
}

// --- Mole Truth (hidden until revealed) ---

export interface MoleTruth {
  means: string;       // Card ID of the MEANS evidence in the mole combination
  motive: string;      // Card ID of the MOTIVE evidence in the mole combination
  opportunity: string; // Card ID of the OPPORTUNITY evidence in the mole combination
}

// --- Per-player specific extensions ---

export interface AgentsOfShieldPlayerData extends CommonPlayerData {
  heroeRec?: number; // Optional; positive integer. Hero's REC value, asked on the first `Curar` use for that player in the run and persisted for the remainder of the run. Missing = not yet asked. Never rewritten on read; unaffected by scenario reversion.
}

// --- Full Campaign State Schema ---

export interface AgentsOfShieldCampaignState extends CommonCampaignState {
  campaignName: "Agents of S.H.I.E.L.D."; // Technical key; UI label: "Agentes de S.H.I.E.L.D."
  players: AgentsOfShieldPlayerData[];     // Array length must match playerCount. Players are fixed at creation. Optional per-player heroeRec additive extension.

  // Scenario state is persisted in the inherited `scenarios: Record<string, ScenarioEntry>` map.
  // The typed `scenario1`…`scenario5` members are compile-time views over the same entries; the map
  // entry status is authoritative (D-76).

  // Mole truth: random 1 card per type chosen at creation; immutable; hidden from UI until revealed.
  moleTruth: MoleTruth;
  moleRevealed: boolean; // True once the mole has been revealed to the player (deduction or failed accusation). Permanent: never reset.

  // Board Member Secrets Track (Secretos restantes por escenario)
  remainingSecrets: Record<ScenarioKey1To4, BoardMemberSecrets>; // Keys restricted to 1-4 (scenario 5 has no persisted row). Initial value: 2 per director. Range: 0-3 (Expert) or 0-4 (Normal).

  // Scenario-specific data
  scenario1: Scenario1Data;
  scenario2: Scenario2Data;
  scenario3: Scenario3Data;
  scenario4: Scenario4Data;
  scenario5: Scenario5Data;

  // Evidence & Clue Selection (revealed across scenarios)
  revealedEvidenceScenarios1To4: Record<ScenarioKey1To4, string | null>; // Keys restricted to 1-4, values are card IDs or null

}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `AgentsOfShield` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

### Field Specifications & User Interface (UI) Mapping

#### 1. Remaining Secrets Matrix ("Secretos restantes por escenario")

Table mapping 3 Board Members across Scenarios #1 to #4:

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `remainingSecrets[i].medicalDirector` | Integer (0-4/0-3) | Remaining secrets of the Medical Director. Range depends on `campaignDifficulty` (0-4 Normal, 0-3 Expert). | Director médico | Integer Input |
| `remainingSecrets[i].surveillanceDirector` | Integer (0-4/0-3) | Remaining secrets of the Surveillance Director. Range depends on `campaignDifficulty` (0-4 Normal, 0-3 Expert). | Director de vigilancia | Integer Input |
| `remainingSecrets[i].operationsDirector` | Integer (0-4/0-3) | Remaining secrets of the Operations Director. Range depends on `campaignDifficulty` (0-4 Normal, 0-3 Expert). | Directora de operaciones | Integer Input |

**Rows ("Directores"):** `Director médico`, `Director de vigilancia`, `Directora de operaciones`

**Columns (Scenarios):** "Escenario #1, #2, #3, #4"

**Input Rule:** Integer fields constrained between 0 and 4 when `campaignDifficulty === "NORMAL"`, or between 0 and 3 when `campaignDifficulty === "EXPERT"`. The extended cap (previously 0–3 Normal / 0–2 Expert) records the secret counter that flips a Board Member environment; existing 0–2 (Expert) and 0–3 (Normal) values remain valid. Values outside the range are clamped to the nearest valid boundary.

**Expert Healing Increment:** When Expert healing places a secret counter on a Board Member during an active scenario 2–4, the selected director's `remainingSecrets[scenarioNumber]` value increases by 1, capped at the difficulty maximum (3 in Expert, 4 in Normal). Scenario 5 has no persisted row in this matrix (its Board Members take counters from scenario 4), so healing in scenario 5 does not change `remainingSecrets`.

**Initial & Reversion:** New runs start with 2 secrets per director in every scenario 1-4 row. The matrix is a per-scenario tracking record (progression); when scenario N reverts to `PENDING`/`CURRENT`, `remainingSecrets[N]` copies the values recorded for scenario N-1 (scenario 1 copies the initial 2 secrets per director). Per-player `heroeRec` is not part of the matrix and is unaffected by reversion.

#### 1b. Hero REC (REC del héroe)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `players[i].heroeRec` | Positive Integer (optional) | REC value of the player's hero, asked on the first `Curar` use for that player in the run and persisted for the remainder of the run; later `Curar` uses reuse it (D-171). Missing = `undefined` (not yet asked). Never rewritten on read; unaffected by scenario reversion; preserved by duplication and backup round-trip. | REC del héroe | Positive Integer Input, shown only in the `Curar` dialog when `heroeRec` is not yet stored |

**Field rules:** `heroeRec` accepts positive integers (`>= 1`) only when newly entered in the `Curar` confirmation dialog; non-integers or values `<= 0` are rejected with `Introduce un REC válido.` without persisting. The `REC del héroe` input is not shown when the player's `heroeRec` is already stored. `heroeRec` is an optional additive per-player field: no persisted-shape, IndexedDB schema or backup format version bump is required, and existing runs without it remain valid.

#### 2. Scenario Specific Trackers ("Escenarios 1 al 5")

Evidence for scenarios 1-4 is NOT displayed within the scenario cards. Instead, it is managed in the "Evidencias acumuladas" section (see Section 2b below). Each scenario card shows only its scenario-specific fields.

**Scenario 1 ("Total de amenazas en juego"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario1.totalThreat` | Integer | Total count of Minions and Side Schemes in play. | "Total de amenazas en juego" | Numeric Input (>= 0) |

**Scenario 2 ("Prisioneros rescatados"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario2.rescuedCaptives` | Integer | Rescued captives count. | Cautivos rescatados | Dropdown (Values: 0 to 4) |

**Scenario 3 ("Entornos de Adaptoides"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario3.adaptoidUpgrades.flightUpgrade` | Boolean | Adaptoid Flight upgrade present. Default: false. At least one upgrade must be checked. | Mejora de vuelo | Checkbox |
| `scenario3.adaptoidUpgrades.sarahGarzaUpgrade` | Boolean | Adaptoid Sarah Garza upgrade present. Default: false. | Mejora de Sarah Garza | Checkbox |
| `scenario3.adaptoidUpgrades.psionicUpgrade` | Boolean | Adaptoid Psionic upgrade present. Default: false. | Mejora de psiónica | Checkbox |
| `scenario3.adaptoidUpgrades.strengthUpgrade` | Boolean | Adaptoid Strength upgrade present. Default: false. | Mejora de fuerza | Checkbox |

**Scenario 4 ("Thunderbolts supervivientes"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario4.survivingThunderbolts` | SurvivableThunderbolt[] | Thunderbolts that survived Scenario 4. 0 to 10 selections (`SurvivableThunderbolt` = `Thunderbolt`: JOLT is not part of this campaign's roster, so no member is excluded). These Thunderbolts are shuffled into the Scenario 5 encounter deck. | Thunderbolts supervivientes | Multi-select checkboxes (10 options) |

**Option Display Labels (ES):**

- `ATLAS` → Atlas
- `BATROC` → Batroc
- `BLACK_WIDOW` → Viuda Negra
- `BLIZZARD` → Ventisca
- `FIXER` → Arreglador
- `JOYSTICK` → Joystick
- `MACH_IV` → MACH-IV
- `MOONSTONE` → Piedra lunar
- `RADIOACTIVE_MAN` → Hombre Radiactivo
- `SONGBIRD` → Pájaro Cantor

**Note:** JOLT is not part of the Scenario 4 Thunderbolt roster in this campaign (verified data: 10 modular sets); per the rulebook it does not transfer to Scenario 5, so no roster member is excluded from the survival selection.

**Scenario 5 ("Sospecha final del topo"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenario5.guessedMole` | Boolean \| null | Radio button recording whether the player correctly identified the mole. `null` until set. REQUIRED before scenario 5 can be marked `SUCCESSFUL`. | ¿Acertó el topo? | Radio / Toggle (true-false) |
| `scenario5.neededExtraAttempts` | Boolean | Checkbox recording whether more than one attempt was needed to identify the mole. Default: false. Optional record. | "¿Se necesitó más de un intento?" | Checkbox |
| `scenario5.assignedEvidence` | Array\<String\> (0-2) | 0 to 2 evidence card IDs added via the "Añadir carta de evidencia" button. Optional; helps narrow the mole. No duplicates allowed. | "Cartas de evidencia" | Display list (read-only); button: "Añadir carta de evidencia" |

Scenario 5 can be marked `SUCCESSFUL` only when the `guessedMole` radio button is explicitly set (true or false). Assigned evidence cards (0-2) and `neededExtraAttempts` never gate completion.

#### 2b. Accumulated Evidence Section (Evidencias acumuladas)

This section is separate from the scenario cards and is displayed when at least one scenario 1-4 is `CURRENT` or `SUCCESSFUL`.

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `revealedEvidenceScenarios1To4[1]` | String \| null | Evidence card revealed for Scenario 1. Null until the player presses the reveal button. Not a gate for marking the scenario `SUCCESSFUL`. | Escenario 1 | Slot row: scenario label + "Revelar" button (enabled when scenario 1 is CURRENT or SUCCESSFUL and card not yet revealed) + revealed card name (read-only, shown after reveal) |
| `revealedEvidenceScenarios1To4[2]` | String \| null | Evidence card revealed for Scenario 2. Null until the player presses the reveal button. | Escenario 2 | Same as above |
| `revealedEvidenceScenarios1To4[3]` | String \| null | Evidence card revealed for Scenario 3. Null until the player presses the reveal button. | Escenario 3 | Same as above |
| `revealedEvidenceScenarios1To4[4]` | String \| null | Evidence card revealed for Scenario 4. Null until the player presses the reveal button. | Escenario 4 | Same as above |

**Section behavior:**
- The section is visible when at least one scenario 1-4 is `CURRENT` or `SUCCESSFUL`.
- Each row corresponds to a scenario 1-4. The row is visible only when that scenario is `CURRENT` or `SUCCESSFUL`.
- Each visible row has a "Revelar" button. Pressing it randomly assigns one card from the available pool (cards not in `moleTruth` and not already revealed) to `revealedEvidenceScenarios1To4[scenarioNumber]`.
- Once revealed, the card name is displayed as read-only and the "Revelar" button is replaced by the card name. The card is locked (no re-roll).
- The section also displays the Scenario 5 "Añadir carta de evidencia" button when all scenarios 1-4 are `SUCCESSFUL` and scenario 5 is `CURRENT` (see FR-8 in spec.md).

**Scenario 5 Evidence Button:**

| Trigger | Behavior |
|---|---|
| Scenarios 1-4 all `SUCCESSFUL` AND scenario 5 is `CURRENT` | Button "Añadir carta de evidencia" is enabled in the Scenario 5 card. Pressable up to 2 times. Each press randomly assigns one remaining card from the pool to `scenario5.assignedEvidence`. Button disabled after 2 presses or when pool is empty. |
| Scenario 5 is `SUCCESSFUL` | Button is hidden/disabled. Assigned evidence is locked. |
| Scenario 5 reverts to `CURRENT` | Button resets to 0 presses. `assignedEvidence` is cleared (cards return to pool). |

#### 3. Accumulated Evidence Flow ("Flujo de evidencias acumuladas")

- **Available Pool:** 6 cards total (9-card dataset minus 3 `moleTruth` cards). Each card can only be revealed once.
- **Scenarios 1-4:** The reveal slot is enabled while that scenario is `CURRENT` or `SUCCESSFUL`. The evidence card is not a gate for completion; pressing `Revelar` assigns one card from the available pool to `revealedEvidenceScenarios1To4[scenarioNumber]`. The card is locked (no re-roll).
- **Scenario 5:** When all scenarios 1-4 are `SUCCESSFUL` and scenario 5 is `CURRENT`, a button "Añadir carta de evidencia" appears in the Scenario 5 card. Each press randomly assigns one remaining card from the pool to `scenario5.assignedEvidence` (max 2 presses). The button is disabled after 2 presses or when the pool is empty.
- **Global Pool Rule:** Each card can only be revealed once across the entire campaign. The 3 `moleTruth` cards are permanently excluded. On scenario reversion, the card is returned to the pool.
- **Locks and pool stability:** Once a card is revealed, it is locked. On scenario reversion, the card is removed from the accumulated section and returned to the pool. The deduction grids recalculate automatically.

#### 4. Deduction Grids ("Parrillas de Deducción")

There are **3 separate deduction grids**, one per board member. Each grid contains **9 rows × 3 columns**:

- **Rows:** 9 suspicions against that director. Each suspicion is a specific combination of evidence.
- **Columns:** Means (Medios), Motive (Motivo), Opportunity (Oportunidad).
- **Cells:** Each cell contains an evidence card ID. The same card can appear in multiple rows (cards are reused across suspicions).

**Total combinations across all grids:** 3 directors × 9 suspicions = 27 combinations.

The grid data is defined in a JSON file at `.sources/data/campaigns/008-agents-of-shield/agentsOfShieldDeductionGrids.json`. Each grid contains its 9 rows (suspicions), and each row contains 3 evidence card IDs (one per column).

**Deduction Logic (100% derived, no schema fields for grid state):**

- The system maintains the set of revealed evidence card IDs from the accumulated section (scenarios 1-4 reveal slots) plus optional assignments in Scenario 5.
- A suspicion (row) is "eliminated" when any of its 3 columns contains a revealed evidence card. A revealed card eliminates every row in which it appears — in each of the 3 director grids where it appears.
- The system SHALL identify which suspicion(s) remain non-eliminated whenever evidence changes. Only the grid state is derived; it is never persisted.
- **Mole reveal:** When exactly one suspicion row remains non-eliminated, that row matches the hidden `moleTruth` and the system SHALL reveal the mole automatically. The mole is also revealed when the player records `scenario5.guessedMole === false` (the scenario revealed it with penalties).

#### 5. Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-28–FR-33) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the campaign explanation:

- Explanation: `Coloca 1 contador de secreto en un entorno de Miembro de la Junta para curar daño igual al REC del héroe.`

The same dialog contains the shared form `[data-role="heal-fields"]` with the campaign fields:

- `REC del héroe`: positive-integer input, shown only when the player's `heroeRec` is not yet stored (label: `REC del héroe`).
- `Miembro de la Junta`: select with options `Director médico` (`medicalDirector`), `Director de vigilancia` (`surveillanceDirector`) and `Directora de operaciones` (`operationsDirector`).

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the result:

- Result: `Contador de secreto en {director}: {healed} puntos de vida curados.` (`{director}` is the selected Spanish Board Member label, `{healed}` is the HP restored)

Validation and domain refusals show their mapped Spanish message:

- `La curación Experta solo está disponible en Experto.`
- `La partida no es editable.`
- `Supera el escenario 1 antes de curar.`
- `No hay un escenario en curso para curar.`
- `Jugador desconocido.`
- `No se encontró el héroe en el catálogo.`
- `El héroe ya tiene sus puntos de vida completos.`
- `Introduce un REC válido.`
- `Selecciona un miembro de la Junta.`

### Evidence Card JSON Dataset Structure

The Evidence Card dataset resides at `.sources/data/campaigns/008-agents-of-shield/agentsOfShieldEvidence.json`:

```json
{
  "cards": [
    { "id": "EVD-001", "setNumber": 1, "nameEs": "Expedientes médicos", "englishName": "Medical Records", "type": "MEANS" },
    { "id": "EVD-002", "setNumber": 2, "nameEs": "Teléfono pinchado", "englishName": "Wiretap", "type": "MEANS" },
    { "id": "EVD-003", "setNumber": 3, "nameEs": "Escaner de seguridad", "englishName": "Security Scanner", "type": "MEANS" },
    { "id": "EVD-004", "setNumber": 4, "nameEs": "Dinero", "englishName": "Money", "type": "MOTIVE" },
    { "id": "EVD-005", "setNumber": 5, "nameEs": "Chantaje", "englishName": "Blackmail", "type": "MOTIVE" },
    { "id": "EVD-006", "setNumber": 6, "nameEs": "Ideología", "englishName": "Ideology", "type": "MOTIVE" },
    { "id": "EVD-007", "setNumber": 7, "nameEs": "Acreditación de seguridad", "englishName": "Security Clearance", "type": "OPPORTUNITY" },
    { "id": "EVD-008", "setNumber": 8, "nameEs": "Viaje", "englishName": "Travel", "type": "OPPORTUNITY" },
    { "id": "EVD-009", "setNumber": 9, "nameEs": "Autoridad", "englishName": "Authority", "type": "OPPORTUNITY" }
  ]
}
```

The dataset contains exactly 9 cards: 3 per type (MEANS, MOTIVE, OPPORTUNITY).

### Deduction Grids JSON Structure

The deduction grids reside at `.sources/data/campaigns/008-agents-of-shield/agentsOfShieldDeductionGrids.json`:

```json
{
  "grids": {
    "MEDICAL": {
      "nameEs": "Director médico",
      "rows": [
        { "id": "MED-001", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-002", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-003", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-004", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-005", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-006", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-007", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-008", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "MED-009", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" }
      ]
    },
    "SURVEILLANCE": {
      "nameEs": "Director de vigilancia",
      "rows": [
        { "id": "SUR-001", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-002", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-003", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-004", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-005", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-006", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-007", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-008", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "SUR-009", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" }
      ]
    },
    "OPERATIONS": {
      "nameEs": "Directora de operaciones",
      "rows": [
        { "id": "OPS-001", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-002", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-003", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-004", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-005", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-006", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-007", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-008", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" },
        { "id": "OPS-009", "means": "[PENDIENTE]", "motive": "[PENDIENTE]", "opportunity": "[PENDIENTE]" }
      ]
    }
  }
}
```

Each grid has 9 rows (suspicions). Each row has 3 evidence card IDs (one per column). The same card can appear in multiple rows. When any of the 3 cards in a row is selected, that row is eliminated.

> The functional requirements (EARS FR-1 through FR-33) derived from this data
> model are defined in `spec.md` (this directory).

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Secret Range by Difficulty

The valid range for `remainingSecrets` integer fields depends on `campaignDifficulty`:
- `campaignDifficulty === "NORMAL"`: range 0-4.
- `campaignDifficulty === "EXPERT"`: range 0-3.

The extended maximum (previously 0-3 Normal / 0-2 Expert) records the secret counter that flips a Board Member environment (D-172). Existing values in the previous 0-2 (Expert) and 0-3 (Normal) ranges remain valid. Values outside the valid range are clamped to the nearest boundary (0 for minimum, 4 or 3 for maximum depending on difficulty). The Expert healing increment clamps to the same maximum.

Every run starts with **2 secrets per board director** in every scenario 1-4 row. The matrix is a per-scenario tracking record; when scenario N is fully reverted to `PENDING`, `remainingSecrets[N]` copies the values recorded for scenario N-1 (scenario 1 copies the initial 2 secrets per director). On a `SUCCESSFUL` → `CURRENT` reversion (editing unlock) `remainingSecrets[N]` is preserved (data is not reset; see "Evidence Card Removal on Scenario Reversion"). Scenario 5 has no persisted `remainingSecrets` row.

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/008-agents-of-shield/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5: "Each player may place one secret counter on a Board Member environment to heal damage from their identity equal to their REC." The persisted fields are the optional per-player `heroeRec` and the selected Board Member's `remainingSecrets` entry for the active scenario row (scenarios 2–4); scenario 5 has no persisted `remainingSecrets` row, and its Board Members take counters from scenario 4. Developer decisions D-166, D-171, D-172 and D-173 apply.

- **Eligibility:** `campaignDifficulty === "EXPERT"`, run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, and the player's `currentHp` is numeric and below printed HP (D-173). There is no per-scenario usage marker: repeated `Curar` uses are allowed while the player's HP remains damaged, and each use pays the healing cost.
- **Dialog open and cancel:** Clicking an enabled `Curar` button opens the shared native confirmation dialog with the explanation and fields above, without writes or randomness. Cancel, Escape or the native cancel event changes nothing and consumes no randomness. The `REC del héroe` input is shown only when the player's `heroeRec` is not yet stored.
- **Effect:** Confirming `Curar` re-reads the latest run, repeats eligibility, resolves REC (the stored `heroeRec`, otherwise the validated entered positive integer), validates the chosen director, and heals damage equal to REC clamped to printed HP: `currentHp = min(printed HP, currentHp + REC)`. It stores `heroeRec` when newly entered. For active scenarios 2–4 it increments the chosen director's `remainingSecrets[scenarioNumber]` by 1, capped at the difficulty maximum (3 in Expert, 4 in Normal). In scenario 5 no `remainingSecrets` row is persisted, so only `currentHp` and `heroeRec` change.
- **Persistence and failures:** The updated run is persisted in one write and the result is shown only after the save succeeds. Save failure uses the existing save-error handling with no success result; a validation or domain refusal shows its mapped Spanish message without persisting.
- **No randomness:** The policy never calls the random port.
- **Persisted `heroeRec` field:** `heroeRec` is an optional additive per-player positive integer. Missing reads as `undefined` (not asked yet); it is asked on the first `Curar` use for that player in the run, persisted for the remainder of the run, and reused by later uses. Reading never rewrites it. It is unaffected by scenario reversion, preserved by duplication via structured clone, and round-tripped by JSON backup export/import. A player whose `heroeRec` is present but not a positive integer (`<= 0`, non-integer or non-number) fails campaign 008 import validation. No persisted-shape, IndexedDB schema or backup format version bump is required (D-171).
- **Reversion, duplication, backup and import:** Scenario reversion never resets or rewrites `heroeRec`; scenario 5 has no `remainingSecrets` row. `remainingSecrets` rows follow the existing reversion rules with the updated 0–3 (Expert) / 0–4 (Normal) cap, and values recorded by Expert healing revert with their row. `duplicateRun` preserves `heroeRec` and `remainingSecrets` via structured clone; JSON backup export/import round-trips them. A run with invalid `heroeRec` fails import validation (see Import Validation).

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 008 run is invalid when it violates a campaign invariant: invalid `moleTruth` or `moleRevealed`, invalid or duplicate `revealedEvidenceScenarios1To4`, invalid scenario-specific fields, a `remainingSecrets` value that is not an integer in 0–3 (Expert) / 0–4 (Normal), or a player `heroeRec` that is present and not a positive integer (`<= 0`, non-integer or non-number). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, deduplicate or silently drop individual entries. Local runs are never modified by an invalid run.

#### Thunderbolt Survival

In Scenario 4, multiple Thunderbolts can survive (0 to 10). The surviving Thunderbolts are recorded as an array in `scenario4.survivingThunderbolts` (`SurvivableThunderbolt` = `Thunderbolt`; JOLT is not part of this campaign's roster, so nothing is excluded). The surviving Thunderbolts' encounter sets are shuffled into the Scenario 5 encounter deck.

#### Scenario 5 Evidence

When all scenarios 1-4 are `SUCCESSFUL` and scenario 5 is `CURRENT`, the "Añadir carta de evidencia" button becomes available in the Scenario 5 card. Each press adds one random remaining card from the pool to `scenario5.assignedEvidence`. The button may be pressed up to 2 times. Scenario 5 can be marked `SUCCESSFUL` only when `scenario5.guessedMole` is explicitly set (true or false); assigned cards (0-2) and `scenario5.neededExtraAttempts` are optional records.

#### Final Defeat by Difficulty

When scenario 5 is marked `FAILED`:
- **`NORMAL`:** the scenario becomes `FAILED`, the campaign remains `IN_PROGRESS`, and the scenario can be retried (`FAILED` → `CURRENT`) per the common retry rule (FR-27).
- **`EXPERT`:** the campaign `status` becomes `"LOST"` and `endDate` is set to the current date; the run is terminal (FR-26).

The `EXPERT` rule overrides the derived `IN_PROGRESS` status for that terminal state. The `NORMAL` rule keeps the derived status.

#### Required Fields Before Scenario Completion

All scenario-specific fields must be completed before a scenario can be marked as `SUCCESSFUL`. A revealed evidence card is not required (resolution 2026-12-10):
- Scenario 1: `totalThreat` (integer >= 0)
- Scenario 2: `rescuedCaptives` (0-4)
- Scenario 3: at least one `adaptoidUpgrades` checkbox checked (1-4 checkboxes checked is valid)
- Scenario 4: `survivingThunderbolts` explicitly set (array of SurvivableThunderbolt values; empty array `[]` means no Thunderbolts survived). User MUST explicitly set this field before the scenario can be marked as `SUCCESSFUL`.
- Scenario 5: `guessedMole` explicitly set to `true` or `false` via the radio button. `assignedEvidence` (0-2 cards) and `neededExtraAttempts` are optional records.

The system blocks the status change and displays an error message if any required field is incomplete.

#### Evidence Card Removal on Scenario Reversion

When a scenario 1-4 status changes from `SUCCESSFUL` back to `CURRENT` (editing unlock):
- The scenario's fields become editable again, with their data **preserved** (no reset; common unlock rule).
- `revealedEvidenceScenarios1To4[scenarioNumber]` is cleared; the card returns to the available pool. The slot's "Revelar" button is enabled again while the scenario is `CURRENT` (hidden when it is `PENDING`).
- `remainingSecrets[scenarioNumber]` is preserved.
- The deduction grid recalculates without the removed card.

When a scenario 1-4 status changes from `SUCCESSFUL` back to `PENDING` (full revert):
- The scenario's fields become editable again.
- Scenario-specific data fields revert to their default values.
- `revealedEvidenceScenarios1To4[scenarioNumber]` is cleared; the card returns to the available pool. The slot's "Revelar" button is hidden while the scenario is `PENDING`.
- `remainingSecrets[scenarioNumber]` reverts to the values recorded for the previous scenario (for scenario 1, to the initial 2 secrets per director), within the Expert 0–3 / Normal 0–4 cap.
- The deduction grid recalculates without the removed card.

In both cases:
- `moleRevealed` persists (is NOT reset) on any reversion.
- `heroeRec` persists unchanged (per-player run data is never reset or rewritten by scenario reversion).
- If the reverted scenario is scenario 5, the campaign `status` reverts to `"IN_PROGRESS"` and `endDate` becomes `null` — UNLESS the campaign `status` is `"ABANDONED"`, in which case it stays `"ABANDONED"` (FR-20).
- After reversion, the reverted scenario's fields are validated against required field rules. If the reverted data does not satisfy required fields, the scenario remains in `PENDING` or `CURRENT` status until the user completes the required fields.

When a scenario 1-4 reverts while scenario 5 is `SUCCESSFUL`:
- Scenario 5 also reverts to `CURRENT` (per base spec invariant), its fields are unlocked, `assignedEvidence` is cleared (cards return to the pool), and the "Añadir carta" button resets to 0 presses.

When scenario 5 reverts from `SUCCESSFUL` to `PENDING` or `CURRENT`:
- `scenario5.assignedEvidence` is cleared (cards return to the pool).
- The "Añadir carta de evidencia" button resets to 0 presses (re-enabled if all scenarios 1-4 are `SUCCESSFUL`).
- Campaign `status` reverts to `"IN_PROGRESS"` and `endDate` becomes `null`.
- `heroeRec` is unaffected (scenario 5 has no persisted `remainingSecrets` row).

#### Evidence Reveal Behavior

Evidence is revealed by the player pressing the "Revelar" button in the accumulated section. Each scenario 1-4 that is `CURRENT` (or already `SUCCESSFUL`) provides a reveal slot; the reveal is available while the scenario is `CURRENT` or `SUCCESSFUL` and is not a completion gate (D-77). Scenario 5 provides up to 2 additional reveals via the "Añadir carta" button. The card is randomly assigned from the pool and locked (no re-roll). On scenario reversion, the card is removed from the slot and returned to the pool.

#### Evidence Card Pool

The pool contains 6 cards (9-card dataset minus 3 `moleTruth` cards). Each card can only be revealed once across the entire campaign. When a card is revealed, it is removed from the pool. On scenario reversion, the card is returned to the pool. The pool is loaded from the Evidence Card JSON dataset at `.sources/data/campaigns/008-agents-of-shield/agentsOfShieldEvidence.json`.

#### Cross-Scenario Evidence Consistency

The accumulated evidence section ensures no duplicate cards: once a card is revealed, it is removed from the pool and cannot be revealed again. On scenario reversion, the card is returned to the pool. The system:
1. Maintains a single pool of available cards (6 total minus moleTruth).
2. On each reveal, randomly selects from the pool and removes the card.
3. On reversion, returns the card to the pool.

#### Scenario 5 Evidence Button

When all scenarios 1-4 are `SUCCESSFUL` and scenario 5 is `CURRENT`, the "Añadir carta de evidencia" button is enabled in the Scenario 5 card. Each press randomly assigns one remaining card from the pool to `scenario5.assignedEvidence`. The button may be pressed up to 2 times. It is disabled after 2 presses or when the pool is empty. On scenario 5 reversion, `assignedEvidence` is cleared and the button resets to 0 presses.

#### Mole Truth ("Topo")

- At run creation the system randomly selects one evidence card per type (MEANS, MOTIVE, OPPORTUNITY). That combination corresponds 1:1 to one of the 27 suspicion rows and identifies the mole for the whole campaign.
- This 1:1 mapping requires the validated deduction grids to contain every possible 1-card-per-type combination exactly once across the 27 rows; the typed row is the one whose Means, Motive, and Opportunity columns match `moleTruth`.
- The 3 `moleTruth` cards are permanently excluded from the evidence reveal pool (6 cards available for accumulation: 9 total − 3 moleTruth).
- `moleTruth` is stored hidden in the run, is immutable after creation, and is included in exports/imports as plain data.
- It is never shown in the UI before its reveal.
- The mole is revealed (shown to the player) when: (a) exactly one suspicion row remains non-eliminated across the deduction grids, or (b) the player records `scenario5.guessedMole === false`. On reveal, `moleRevealed` is set to `true`; the reveal is permanent (the mole stays visible even if the deduction changes later).

### Out of Scope

- The JSON datasets (Evidence Cards and Deduction Grids) are defined in this spec's appendix but the files themselves are created separately.
- Visual behavior of the deduction grid (icons, colors, layout) is defined in `visual_spec.md`.
- Functional behaviour of the mole deduction flow (evidence reveal, locking, error messages, edge cases) is defined in `spec.md`. The system reveals the mole automatically when exactly one suspicion row remains non-eliminated (FR-11 in spec.md) or when the player records a failed accusation (`scenario5.guessedMole === false`).
- Persisting or modelling the physical Board Member environment flip or its state beyond the secret count; the extended `remainingSecrets` cap (3 Expert / 4 Normal) records the secret counter that flips a Board Member (D-172).
- Static hero REC values in the hero catalogue: REC is asked once per player per run and stored in `heroeRec` (D-171).

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Scenario `status` lives only in the typed `scenario1`…`scenario5` members (the inherited `scenarios` map is unused).
- Business rules are faithful to the validated campaign sheet content.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields.
- `moleTruth` is randomly chosen at creation, hidden and immutable. The 3 moleTruth cards are excluded from the evidence reveal pool.
- `remainingSecrets` range validation uses `campaignDifficulty` with the extended maximum (0–3 Expert / 0–4 Normal; existing 0–2/0–3 values remain valid); initial value is 2 per director; Expert healing increments the selected director's active-scenario row (2–4) by 1 capped at the maximum.
- Expert healing eligibility (no per-scenario usage marker; repeated uses allowed while damaged), shared `Curar` confirmation/result lifecycle, REC input/persistence in `heroeRec`, damage-equal-to-REC healing clamped to printed HP, scenario 5 behavior (no `remainingSecrets` row), reversion/duplication/backup/import handling and mapped Spanish copy are specified (feature 034, D-166, D-171, D-172, D-173).
- Scenarios 1-4 evidence is not a completion gate; it is revealed in the accumulated section via "Revelar" buttons while the scenario is `CURRENT` or `SUCCESSFUL`, and it feeds the deduction grids and final accusation (D-77).
- Scenario 5 requires `guessedMole` set (true/false); `assignedEvidence` is capped at 0-2 via the "Añadir carta" button and `neededExtraAttempts` is optional.
- Scenario 4 Thunderbolt selection supports multiple survivors (0-10) and excludes JOLT.
- All scenario-specific fields are locked when a scenario becomes `SUCCESSFUL`.
- Evidence cards are removed from the accumulated section and returned to the pool on scenario reversion.
- Pool exclusivity is maintained (each card revealed once; moleTruth cards excluded).
- Explicit `ABANDONED` always wins over derived status; reverting scenario 5 reverts campaign status to `IN_PROGRESS` (unless the campaign is `ABANDONED`).
- Scenario reversion validates required fields.
- The mole is revealed automatically when exactly one suspicion remains or when the player records a failed accusation, and the reveal is permanent (`moleRevealed`).
- UI labels are in Spanish (Spain).

### Open Questions

- [RESOLVED] Scenario names are confirmed via rulebook: 1 Black Widow, 2 Batroc, 3 M.O.D.O.K., 4 Thunderbolts, 5 Baron Zemo (matches `campaignData.json`).
- [RESOLVED FOR DATASET] The deduction grids JSON at `.sources/data/campaigns/008-agents-of-shield/agentsOfShieldDeductionGrids.json` was validated: 27 rows across 3 directors, each of the 27 possible 1-card-per-type combinations appears exactly once (so `moleTruth` resolves to a single suspicion row), and every evidence card appears in multiple director grids (a selected card strikes every board where its combo appears). Final cross-check against the physical sheet remains pending (sheet not readable programmatically).
- [DATA PATH DECISION] Datasets are located at `.sources/data/campaigns/008-agents-of-shield/` to align with the physical campaign folder and `campaignId` `008` (developer-approved).

---

## Appendix: Evidence Card Dataset

Full dataset of 9 evidence cards for the campaign:

| ID | setNumber | nameEs | englishName | type |
|----|-----------|--------|-------------|------|
| EVD-001 | 1 | Expedientes médicos | Medical Records | MEANS |
| EVD-002 | 2 | Teléfono pinchado | Wiretap | MEANS |
| EVD-003 | 3 | Escaner de seguridad | Security Scanner | MEANS |
| EVD-004 | 4 | Dinero | Money | MOTIVE |
| EVD-005 | 5 | Chantaje | Blackmail | MOTIVE |
| EVD-006 | 6 | Ideología | Ideology | MOTIVE |
| EVD-007 | 7 | Acreditación de seguridad | Security Clearance | OPPORTUNITY |
| EVD-008 | 8 | Viaje | Travel | OPPORTUNITY |
| EVD-009 | 9 | Autoridad | Authority | OPPORTUNITY |

