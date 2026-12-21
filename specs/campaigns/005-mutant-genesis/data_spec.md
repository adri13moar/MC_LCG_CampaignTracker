<!-- spec-meta
{"campaignId":"005","document":"data_spec"}
-->

# Mutant Genesis Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Based on source data:
> `campaignData.json`, `campaignRoles.json`, `modularSetsData.json`.

## 1. Context

This document defines the specific data model, UI field mappings, dynamic card-pool selection rules, and business logic for the "Mutant Genesis" campaign in Marvel Champions. It extends the core campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**, while end-user UI labels, instructions, and localizations are provided in **Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/005-mutant-genesis/` — `rulebook_en.pdf` (publication name `mutant-genesis-rulebook.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `mutant-genesis-campaign-log.pdf`), and `campaign-sheet_es.pdf` (image-only).
- The campaign has 5 scenarios played in order: Sabretooth → Project Wideawake → Master Mold → Mansion Attack → Magneto.
- Each player selects a role (Brawler, Commander, Defender, or Peacekeeper) that determines their associated aspects and role upgrade cards. Role is immutable after Scenario 1 is completed.
- Future Past cards are recorded per scenario's encounter deck (Scenarios 1–4); multiple cards may be recorded in one scenario and the same card may appear in several scenarios. The victory display is a single list of cards defeated in Scenarios 1–4. Legacy single-card values are read as one-element lists.
- Jubilee tracking follows a cascading removal mechanic: removal only applies in Scenarios 3 and 4. Scenario 2 InPlay is an independent checkbox.
- Captured allies are tracked in scenarios 2 and 3 with no interdependencies beyond scenario gating.
- Role upgrades are random per scenario, retired at the end of each scenario, and gated on the previous scenario's side-scheme defeat (Scenario 1 is unconditional).
- In Expert difficulty, defeating Scenario 5 (Magneto) results in campaign `LOST`.
- Expert healing follows the campaign rulebook Expert Campaign Only setup instructions for Scenarios 2–5 (`Proyecto Despertar`, `Molde Maestro`, `Ataque a la Mansión`, `Magneto`): each player may place 1 acceleration token on the main scheme to heal their identity to its full hit point value. Use is recorded per scenario in the optional additive `healedPlayers` field (D-166, D-170, D-173).

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Scenario data editability | Gated fields remain editable while their scenario is `SUCCESSFUL`, for error correction (BR-6). | `[OVERRIDE, declared]` |
| Campaign status | Defeating Scenario 5 (Magneto) in `EXPERT` makes the campaign `LOST`. | `[BASE RULE, aligned]` |
| Role aspects | `roleAspects` stores the English keys from `campaignRoles.json`; the UI maps them to Spanish labels. | `[BASE RULE, aligned]` |

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking, required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

export type PlayerRole = "BRAWLER" | "COMMANDER" | "DEFENDER" | "PEACEKEEPER";

export type FuturePastCard =
  | "NIMROD"
  | "BASTION"
  | "NIMROD_GATE"
  | "BASTIONS_MACHINATIONS"
  | "NANOSENTINEL_TECH";

export type CapturedAlly = "CANNONBALL" | "BOOM_BOOM" | "RICTOR" | "WOLFSBANE";

export interface MutantGenesisPlayerData extends CommonPlayerData {
  role: PlayerRole;
  roleAspects: string[];                    // Copied from campaignRoles.json on role selection (e.g., ["Aggression", "Protection"])
  roleUpgradesUsed: Record<number, number[]>; // Key = scenario number (1-5), value = card numbers used in that scenario
}

export interface ScenarioDefeatTrack {
  scaredPoliceDefeated: boolean;     // Esc. 1 — Policías asustados
  enemyOfMyEnemyDefeated: boolean;   // Esc. 2 — El enemigo de mi enemigo (172A)
  locatePrisonersDefeated: boolean;  // Esc. 3 — Localizar a los prisioneros (173A)
  surpriseAttackDefeated: boolean;   // Esc. 4 — Ataque sorpresa
  magnetoFortressDefeated: boolean;  // Esc. 5 — Informativo; editable solo cuando Esc. 5 es CURRENT
}

export interface FuturePastVictoryDisplayTrack {
  nimrodInVictoryDisplay: boolean;
  bastionInVictoryDisplay: boolean;
  nimrodGateInVictoryDisplay: boolean;
  bastionsMachinationsInVictoryDisplay: boolean;
  nanosentinelTechInVictoryDisplay: boolean;
}

export interface JubileeTrack {
  scenario2InPlay: boolean;          // Independent checkbox; preserves value on revert
  scenario3InPlay: boolean;          // Forced false if scenario3Removed=true or any earlier scenario has Removed=true
  scenario3Removed: boolean;         // Removal only exists in Scenarios 3 and 4
  scenario4InPlay: boolean;          // Forced false if scenario4Removed=true or any earlier scenario has Removed=true
  scenario4Removed: boolean;         // Forced true and locked if any earlier Removed=true
}

export interface CapturedAlliesTrack {
  scenario2CapturedAllies: CapturedAlly[]; // Checkbox selection for Scenario 2 (0 to 4)
  scenario3RemovedAllies?: string;          // Free text for Scenario 3 removed allies (gated by Esc. 3)
}

export interface MutantGenesisScenarioEntry extends ScenarioEntry {
  healedPlayers?: number[];               // Optional; missing reads as []. Player numbers (1-4) that used Expert healing during this scenario's setup. Valid unique values; reads filter to active players (1..playerCount); stored per scenario, including scenario5; never rewritten on read.
}

export interface MutantGenesisCampaignState extends CommonCampaignState {
  campaignName: "Mutant Genesis";
  players: MutantGenesisPlayerData[];
  scenarios: Record<string, MutantGenesisScenarioEntry>; // Keys: "scenario1".."scenario5". Each scenario entry may carry optional healedPlayers usage.

  // Scenario Defeat Trackers (optional side missions, 1-to-1 with scenarios 1-5)
  scenarioDefeats: ScenarioDefeatTrack;

  // Future Past Cards Tracking (5 cards, scenarios 1-4)
  futurePastEncounterDeck: Partial<Record<number, FuturePastCard[]>>; // Keys 1-4; each value lists the Future Past cards in that scenario's encounter deck. Multiple cards allowed; the same card may appear in several scenarios. Legacy single-card values are read as one-element arrays. Scenario 5 consumes the recorded cards but adds no new record.
  futurePastVictoryDisplay: FuturePastVictoryDisplayTrack;

  // Jubilee Tracking
  jubileeState: JubileeTrack;

  // Captured Allies Tracking
  capturedAllies: CapturedAlliesTrack;
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `MutantGenesis` in CamelCase.
> - Grouped enums with inline Spanish comments per option.
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.
> - **Default values:** All boolean fields initialize to `false`. All arrays initialize to `[]`. All `Record` fields initialize to `{}`. Optional strings initialize to `undefined`.

### Field Specifications & User Interface (UI) Mapping

#### Player Roles & Cards Setup (Player Data)

Presented for each active player (1 to 4):

**Role Selector** (Dropdown):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `role` | Enum | Selected player role. Mandatory. Editable only while `scenarios["scenario1"].status === "CURRENT"`. | Rol | Dropdown |
| `roleAspects` | Array\<String\> | Associated aspects copied from `campaignRoles.json` on role selection. Read-only. | Aspectos del rol | Read-only display |

**Option Display Labels (ES) & Associated Aspects (read-only from JSON):**

Aspects are stored in English in `roleAspects` (read from `campaignRoles.json`). The UI localizes them through the aspect catalog using this EN→ES mapping (consistent with the common data_spec):

- `Aggression` → Agresividad
- `Justice` → Justicia
- `Leadership` → Liderazgo
- `Protection` → Protección

Role labels:

- `BRAWLER` → Luchador (Agresividad + Protección)
- `COMMANDER` → Comandante (Agresividad + Liderazgo)
- `DEFENDER` → Defensor (Justicia + Protección)
- `PEACEKEEPER` → Pacificador (Justicia + Liderazgo)

**UI Behavior:** Displays associated aspects below dropdown. Triggers duplicate validation error/highlight if two players select the same role. Role field is disabled once Scenario 1 is no longer `CURRENT`.

**Role Upgrades (per-scenario):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `roleUpgradesUsed` | Record\<Number, Array\<Number\>\> | Key = scenario number (1–5), value = card numbers used in that scenario. Each scenario independently gated. | "Mejoras de función utilizadas (Escenario N)" | Per-scenario checklist with random selection button |

**Role Upgrades UI Behavior:**
- Displays the 5 role upgrade cards associated with the player's selected role (from `campaignRoles.json`) for each scenario.
- **Gating:** Upgrades for Scenario N are only available if `scenarioDefeats` for Scenario N-1 is `true` (Scenario 1 is unconditional).
- Each card has a checkbox per scenario: checked = "used", unchecked = "available".
- A "Random Selection" button picks one available (unused) upgrade at random for the current scenario and marks it as used. Button is disabled when all 5 are used for that scenario.
- Used cards can be unchecked (marked as unused) manually per scenario.
- Used cards are visually distinguished (strikethrough or reduced opacity).
- Upgrades are retired at the end of each scenario (per-scenario persistence, not cumulative).

#### Scenario Milestones (Scenarios 1 to 5)

| Technical Key | Type | Gated by Scenario | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarioDefeats.scaredPoliceDefeated` | Boolean | Esc. 1 | Policías asustados Derrotado | Checkbox |
| `scenarioDefeats.enemyOfMyEnemyDefeated` | Boolean | Esc. 2 | "El enemigo de mi enemigo Derrotado" | Checkbox |
| `scenarioDefeats.locatePrisonersDefeated` | Boolean | Esc. 3 | Localizar a los prisioneros Derrotado | Checkbox |
| `scenarioDefeats.surpriseAttackDefeated` | Boolean | Esc. 4 | Ataque sorpresa Derrotado | Checkbox |
| `scenarioDefeats.magnetoFortressDefeated` | Boolean | Esc. 5 (CURRENT only) | Fortaleza de Magneto Derrotado | Checkbox (informational) |

#### Future Past Card Tracking (Futuro Pasado)

**In Encounter Deck (Scenarios 1–4):** 5×4 checkbox matrix (one row per card, one column per scenario):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `futurePastEncounterDeck` | Partial\<Record\<number, FuturePastCard[]\>\> | Future Past cards in each scenario's encounter deck (Scenarios 1–4). Multiple cards per scenario; no uniqueness across scenarios. | "Carta de Futuro Pasado (Escenario N)" | 5×4 checkbox matrix |

**Option Display Labels (ES):**

- `NIMROD` → Nimrod
- `BASTION` → Bastión
- `NIMROD_GATE` → Portal de Nimrod
- `BASTIONS_MACHINATIONS` → "Las maquinaciones de Bastión"
- `NANOSENTINEL_TECH` → Tecnología de Nanocentinela

**Selection Rule:** Any card can be checked in any scenario 1–4. Multiple cards may be checked in one scenario, and the same card may be checked in several scenarios. Scenario 5 has no record (it only consumes the recorded cards). A scenario may have zero cards; there is no completeness requirement.

**In Victory Display (Scenarios 1–4):** 5 Checkboxes (single list of cards removed from the campaign):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `futurePastVictoryDisplay.nimrodInVictoryDisplay` | Boolean | "Nimrod" in Victory Display. | "Nimrod en la zona de victoria" | Checkbox |
| `futurePastVictoryDisplay.bastionInVictoryDisplay` | Boolean | "Bastión" in Victory Display. | "Bastión en la zona de victoria" | Checkbox |
| `futurePastVictoryDisplay.nimrodGateInVictoryDisplay` | Boolean | "Portal de Nimrod" in Victory Display. | "Portal de Nimrod en la zona de victoria" | Checkbox |
| `futurePastVictoryDisplay.bastionsMachinationsInVictoryDisplay` | Boolean | "Las maquinaciones de Bastión" in Victory Display. | "Las maquinaciones de Bastión en la zona de victoria" | Checkbox |
| `futurePastVictoryDisplay.nanosentinelTechInVictoryDisplay` | Boolean | "Tecnología de Nanocentinela" in Victory Display. | "Tecnología de Nanocentinela en la zona de victoria" | Checkbox |

**Victory Display Visual Behavior:** The victory display is a single list of cards defeated in Scenarios 1–4 and removed from the campaign. A card can be in a scenario's encounter deck and in the victory display simultaneously; the UI may mark it as struck through in the encounter-deck matrix.

#### Jubilee Status Tracking (Júbilo)

| Technical Key | Type | Cascade Rule | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `jubileeState.scenario2InPlay` | Boolean | — (independent checkbox) | "Júbilo está en juego (Escenario 2)" | Checkbox |
| `jubileeState.scenario3InPlay` | Boolean | Forced false if scenario3Removed=true or any earlier Removed=true. | "Júbilo está en juego (Escenario 3)" | Checkbox |
| `jubileeState.scenario3Removed` | Boolean | Forced true and locked if any earlier Removed=true. | "Júbilo retirada de la campaña (Escenario 3)" | Checkbox |
| `jubileeState.scenario4InPlay` | Boolean | Forced false if scenario4Removed=true or any earlier Removed=true. | "Júbilo está en juego (Escenario 4)" | Checkbox |
| `jubileeState.scenario4Removed` | Boolean | Forced true and locked if any earlier Removed=true. | "Júbilo retirada de la campaña (Escenario 4)" | Checkbox |

**Jubilee UI Behavior:**
- `scenario2InPlay` is an independent checkbox: it preserves its previous value when unchecked/rechecked. It is not affected by cascade rules.
- Removal only applies in Scenarios 3 and 4 (the rulebook's "remove from campaign log" step exists only in those scenarios).
- When a `Removed` field is force-set to `true` by cascade, the corresponding checkbox is locked (disabled, not clickable, visually greyed out).
- The cascade does NOT overwrite the stored `scenarioNInPlay` value: while a `Removed` flag is `true`, the affected `scenarioNInPlay` box is forced to an effective `false` and locked, but its stored value is untouched. Reverting the cause restores the stored value without needing transient storage.
- When the cause is unchecked (reverted to `false`), all cascaded fields revert to `false` and become editable again; the affected `scenarioNInPlay` box shows its preserved stored value.
- For any scenario N (N >= 3): if `scenarioNRemoved` is `true`, `scenarioNInPlay` is effectively forced to `false` (locked).
- Reverting `scenarioNRemoved` to `false` preserves the previous value of `scenarioNInPlay` (does not force it to `false`).
- Locked checkboxes cannot be interacted with by the user.

#### Captured Allies ("Aliados de Protocolos de captura")

**Scenario 2 (under "Rescatar a los cautivos"):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `capturedAllies.scenario2CapturedAllies` | Array\<Enum\> | Captured allies under the Scenario 2 table. 0 to 4 selections allowed. | Aliados capturados (Escenario 2) | 4 Checkboxes |

**Option Display Labels (ES):**

- `CANNONBALL` → Bala de cañón
- `BOOM_BOOM` → Bum bum
- `RICTOR` → Rictor
- `WOLFSBANE` → Loba venenosa

**Scenario 3 (allies removed from the campaign; under "Localizar a los prisioneros" (173A), gated by Scenario 3):**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `capturedAllies.scenario3RemovedAllies` | String | Allies removed in Scenario 3. Free-text note. Optional; trimmed of leading/trailing whitespace. Gated by Scenario 3 status (BR-6). | "Aliados retirados de la campaña (Escenario 3)" | Textarea |

#### Expert Healing Record (Scenarios 2–5)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].healedPlayers` | Array\<Integer\> | Internal persisted record (not directly edited). Player numbers (1–4) that already used Expert healing during this scenario's setup; valid unique integer values, missing reads as `[]`, reads filter to active players (1..`playerCount`) and never rewrite the stored array; stored per scenario including `scenario5`. Drives `Curar` availability. | — | Internal persisted record (not directly edited) |

#### Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-15–FR-20) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the campaign's explanation:

- Explanation: `Coloca 1 ficha de aceleración en el esquema principal para curar al héroe hasta sus puntos de vida impresos.`

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the result (`{printed}` is replaced by the hero's numeric printed HP):

- Result: `Ficha de aceleración colocada: puntos de vida restaurados a {printed}.`

Domain refusals show their mapped Spanish message:

- `La curación Experta solo está disponible en Experto.`
- `La partida no es editable.`
- `Supera el escenario 1 antes de curar.`
- `No hay un escenario en curso para curar.`
- `Jugador desconocido.`
- `No se encontró el héroe en el catálogo.`
- `El héroe ya tiene sus puntos de vida completos.`
- `Este jugador ya ha usado la curación en este escenario.`

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Additive Field Defaults

Campaign-specific fields are optional on the persisted run. Missing values read as: `role` `undefined`, `roleAspects` `[]`, `roleUpgradesUsed` `{}`, `scenarioDefeats` (all booleans `false`), `futurePastEncounterDeck` `{}`, `futurePastVictoryDisplay` (all booleans `false`), `jubileeState` (all booleans `false`), `capturedAllies` (`scenario2CapturedAllies` `[]`, `scenario3RemovedAllies` `undefined`) and scenario `healedPlayers` `[]`. Reading a run never writes these defaults back; creation writes only common fields and scenario statuses (D-59; `healedPlayers` per D-170).

#### BR-1: Player Role Uniqueness Validation

Duplicate roles across active players are invalid. If two or more players share the same selected role, trigger an inline visual warning/highlight on the affected player role fields.

#### BR-2: Role Immutability

`role` is editable only while `scenarios["scenario1"].status === "CURRENT"`. Once Scenario 1 is marked `SUCCESSFUL` or the campaign status changes, the role field becomes immutable for all players.

#### BR-3: Role Change Reset

If a player changes their role while `role` is still editable (Scenario 1 = CURRENT):
- `roleAspects` is re-copied from `campaignRoles.json` for the new role.
- `roleUpgradesUsed` is reset to `{}` (all scenarios cleared).

> **Note:** If the player reverts to a previous role, the previous `roleUpgradesUsed` state is NOT restored. The record remains `{}` and must be re-populated manually.

#### BR-4: Future Past Per-Scenario Recording

- **Per-scenario lists:** `futurePastEncounterDeck` maps scenario 1–4 to an array of unique Future Past cards. Multiple cards may be recorded in one scenario, and the same card may appear in several scenarios. Scenario 5 has no record.
- **Legacy values:** A single card stored under a scenario key (the old shape) is read as a one-element array and is rewritten as an array on the next change. Legacy key 5 is tolerated on read/import and is not displayed or written.
- **Assignment timing:** The matrix cell for scenario N is editable while scenario N is `CURRENT` or `SUCCESSFUL` (error correction), and disabled when scenario N is `PENDING` or `FAILED` — so a PENDING scenario cannot be recorded ahead of time. There is no completeness or cross-scenario uniqueness constraint.
- **Victory Display:** The victory-display flags are independent of the encounter-deck records. A card can be in both at the same time; the UI may mark it struck through in the matrix.

#### BR-5: Role Upgrade Usage Tracking

Each player's `roleUpgradesUsed` (`Record<number, number[]>`) tracks which role upgrade cards have been used per scenario. Rules:
- Maximum 5 upgrades per scenario (one per card in `campaignRoles.json` for the player's role).
- **Gating:** Upgrades for Scenario N are only available if `scenarioDefeats` for Scenario N-1 is `true`. Scenario 1 upgrades are unconditional.
- The "Random Selection" button picks one available (unused) card at random for the current scenario and marks it as used. Button is disabled when all 5 are used for that scenario.
- Used cards can be unchecked (marked as unused) manually per scenario.
- `roleUpgradesUsed` resets to `{}` when the player's role changes (see BR-3).
- **Editability:** The per-scenario upgrade checkboxes for scenario N are editable while scenario N is `CURRENT` or `SUCCESSFUL` (error correction; see the "Exception to base spec" note in BR-6), and disabled when scenario N is `PENDING` or `FAILED` (values preserved on `FAILED`; retry unlocks them).
- Upgrades are retired at the end of each scenario (per-scenario persistence, not cumulative across scenarios).
- **Import validation:** The import process must reject any backup file where a player has more than 5 entries in any scenario's upgrade array, where any card number is duplicated within a scenario's upgrade array, where any card number does not belong to the player's current role card set, or where the player's `role` does not exist in `campaignRoles.json`.

#### BR-6: Scenario Gating

> **Exception to base spec:** This section overrides the common `Scenario Data Editability` rule (common data_spec.md, where `SUCCESSFUL` is read-only). In 005, the gated fields below remain editable after `SUCCESSFUL` for error correction.

The following fields are gated by their corresponding scenario status. Editable only when `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING` or `FAILED` (`FAILED` preserves the current values; retry to `CURRENT` unlocks them).

| Field | Gated by Scenario |
|---|---|
| `scenarioDefeats.scaredPoliceDefeated` | Scenario 1 |
| `scenarioDefeats.enemyOfMyEnemyDefeated` | Scenario 2 |
| `scenarioDefeats.locatePrisonersDefeated` | Scenario 3 |
| `scenarioDefeats.surpriseAttackDefeated` | Scenario 4 |
| `scenarioDefeats.magnetoFortressDefeated` | Scenario 5 (CURRENT only — informational) |
| `capturedAllies.scenario2CapturedAllies` | Scenario 2 |
| `capturedAllies.scenario3RemovedAllies` | Scenario 3 |

`scenarios[key].healedPlayers` is an internal persisted record written only by the Expert healing flow (not directly editable) and cleared when its scenario resets to `PENDING`; reopening `SUCCESSFUL` to `CURRENT` preserves it. Existing scenarios are never rewritten on read to add or normalize `healedPlayers`.

#### BR-7: Independent Boolean Persistence

Checkboxes for scenario defeats, victory display tracking, and captured allies function as independent campaign persistence flags without requiring cascading calculations.

> **Exception:** Jubilee status fields follow the cascade rules defined in BR-8.

#### BR-8: Jubilee Removal Cascade (Data Rule)

Removal only applies in Scenarios 3 and 4 (the rulebook's "remove from campaign log" step exists only in those scenarios). `scenario2InPlay` is an independent checkbox.

If any `jubileeState.scenarioNRemoved` (N >= 3) is set to `true`:
- All `scenarioMRemoved` for M > N are forced to `true` and locked (non-editable).
- `scenarioNInPlay` is effectively forced to `false` and locked (non-editable); its stored value is preserved (see BR-8, "preserve semantics").
- All `scenarioMInPlay` for M > N are forced to `false` and locked (non-editable).

If any `jubileeState.scenarioNRemoved` (N >= 3) is reverted to `false`:
- All previously cascaded `scenarioMRemoved` (M > N) revert to `false` and become editable.
- All previously cascaded `scenarioMInPlay` (M > N) preserve their previous value (not forced to `false`) and become editable.
- `scenarioNInPlay` shows its preserved stored value and becomes editable again.

For any scenario N (N >= 3): if `scenarioNRemoved` is `true`, `scenarioNInPlay` is effectively forced to `false`. Reverting `scenarioNRemoved` to `false` preserves the previous value of `scenarioNInPlay`. The cascade never mutates the stored `scenarioNInPlay` value; it only locks the control and forces the effective state to `false` while the `Removed` flag is `true`.

`scenario2InPlay` is independent: it preserves its previous value when toggled and is not affected by cascade rules.

#### BR-9: Expert Campaign — Scenario 5 Defeat

In Expert campaign difficulty, if Scenario 5 (Magneto) is defeated (side scheme not completed or objective failed), the campaign status transitions to `LOST` (Magneto rules the world). This overrides the normal scenario advancement.

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/005-mutant-genesis/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5 (`Proyecto Despertar`, `Molde Maestro`, `Ataque a la Mansión`, `Magneto`): "Each player may place 1 acceleration token on the main scheme to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers` (D-166, D-170, D-173).

- **Eligibility:** `campaignDifficulty === "EXPERT"`, run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` (D-173).
- **Effect:** Confirming `Curar` re-reads the latest run, repeats eligibility, appends the player number to the active scenario's `healedPlayers`, restores the player's `currentHp` to printed HP, persists the run in one write, and shows the result only after a successful save. Save failure uses the existing save-error handling with no success result; a domain refusal shows its mapped Spanish message.
- **Limits and cost:** Each player may heal at most once per scenario setup (recorded in `healedPlayers`); healing restores `currentHp` to the hero's full printed HP. The heal's cost is the tabletop acceleration token described in the dialog copy (1 acceleration token on the main scheme); only per-scenario `healedPlayers` usage and player `currentHp` are persisted (D-170). The policy never calls the random port. Normal runs hide the heal UI; terminal runs keep the shared `Curar` button visible but disabled and read-only.
- **Persisted field:** `scenarios[key].healedPlayers` is optional, defaults to `[]` when missing, accepts unique integer player numbers 1–4, is stored per scenario including `scenario5`, and is never rewritten on read. Reads filter entries to active players (1..`playerCount`). This additive field requires no persisted-shape, IndexedDB schema or backup format version bump (D-170).
- **Reversion, duplication, backup and import:** Resetting a scenario to `PENDING` (full reversion or the reset of later scenarios during reopen) clears its `healedPlayers` to `[]`; reopening a scenario `SUCCESSFUL → CURRENT` preserves it; `duplicateRun` preserves it via structured clone; JSON backup export/import round-trips it. A run whose `healedPlayers` is a non-array, contains non-integers, values outside 1–4 or duplicate values fails campaign 005 import validation.

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 005 run is invalid when any scenario's `healedPlayers` is not an array of unique integer player numbers 1–4 (non-array, non-integer, out-of-range or duplicate values). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, deduplicate or silently drop individual entries. Local runs are never modified by an invalid run. Existing role, aspect and role-upgrade import checks (FR-14, BR-5) remain in force.

### Out of Scope

- Rules for scenario titles/rewards beyond the `scenarioDefeats` boolean flags are not modeled.
- Campaign-specific modular set selection mechanics (modular sets are defined in `modularSetsData.json` but selection behavior is not part of this data spec).
- Tabletop effects of Expert healing (the physical acceleration token placed on the main scheme) — only per-scenario `healedPlayers` usage is persisted (D-170).

## 5. Closure

### Completion Criteria

- Every schema field has a corresponding UI mapping (Technical Key → component).
- Business content is faithful to the validated source data.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields.
- All clarification issues have been resolved and reflected in this spec.
- Business rules are numbered (BR-1 through BR-9) and independently verifiable.
- UI labels are in Spanish (Spain).
- Role aspects localization: `roleAspects` stores English strings from JSON; UI labels are derived from a mapping table (see "Option Display Labels (ES)" in UI Mapping).
- Testable acceptance criteria: each BR has at least one testable condition (see `spec.md` for EARS requirements).
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, full printed-HP restoration, once-per-player-per-scenario limit, tabletop acceleration-token cost copy, `healedPlayers` persistence (including scenario 5), reversion/duplication/backup/import handling, and mapped Spanish copy are specified (feature 034, D-166, D-170, D-173).

### Open Questions

None. All questions from the clarification reviews have been resolved.

---

## Appendix: Source Data Reference

### Roles (campaignRoles.json)

| roleId | English Name | Spanish Name | Aspects | Cards |
|--------|-------------|--------------|---------|-------|
| 1 | Brawler | Luchador | Aggression, Protection | #176–180 |
| 2 | Commander | Comandante | Aggression, Leadership | #181–185 |
| 3 | Defender | Defensor | Justice, Protection | #186–190 |
| 4 | Peacekeeper | Pacificador | Justice, Leadership | #191–195 |

### Scenarios (campaignData.json)

| # | English Name | Spanish Name | Required Modular Sets | Recommended Modular Sets |
|---|-------------|--------------|----------------------|------------------------|
| 1 | Sabretooth | Dientes de Sable | — | Brotherhood, Mystique |
| 2 | Project Wideawake | Proyecto Despertar | Zero Tolerance | Sentinels |
| 3 | Master Mold | Molde Maestro | Sentinels | Zero Tolerance |
| 4 | Mansion Attack | Ataque a la Mansión | Brotherhood | Mystique |
| 5 | Magneto | Magneto | — | Acolytes |

### Modular Sets (modularSetsData.json)

| ID | English Name | Spanish Name |
|----|-------------|--------------|
| 1 | Brotherhood | Hermandad de mutantes |
| 2 | Mystique | Mística |
| 3 | Sentinels | Centinelas |
| 4 | Zero Tolerance | Tolerancia Cero |
| 5 | Acolytes | Acólitos |
| 6 | Future Past | Futuro pasado |
