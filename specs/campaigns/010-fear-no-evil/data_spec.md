<!-- spec-meta
{"campaignId":"010","document":"data_spec"}
-->

# Fear No Evil Campaign Data Specification

> **Derived** template from `templates/common.md` (`data-spec-generator` skill)
> for the **data model** of a campaign: schema, UI mapping, and business rules.
> Extends `specs/campaigns/data_spec.md`. Functional specs go in
> `./spec.md` and aesthetics go in
> `./visual_spec.md`.

## 1. Context

This document defines the specific data model, UI field mappings, scenario
randomizer mechanics, and exclusive rules for the "Fear No Evil"
("No temeré ningún mal") campaign in Marvel Champions. It extends the core
campaign structure defined in `specs/campaigns/data_spec.md`.

All technical keys, code variables, and schema types are defined in **English**,
while end-user UI labels, instructions, and localizations are provided in
**Spanish (Spain)**.

### Campaign-specific notes

- **Source document:** `.sources/data/campaigns/010-fear-no-evil/` — `rulebook_en.pdf` (publication name `mc60_rulebook-web.pdf`), `rulebook_es.pdf`, `campaign-log_en.pdf` (publication name `mc60_campaign_log.pdf`), and `campaign-sheet_es.png` (a 545×544 thumbnail, not usable for transcription).
- **Non-linear progression:** Fear No Evil is a **non-linear** campaign
  (scenarios are selected by a randomizer, not in sequential order).
  Scenario progress is tracked exclusively in
  `scenarios[]` (`isCompleted`, `attemptState`). The common `FAILED`
  scenario status (see `specs/campaigns/data_spec.md`) is represented here per-scenario
  via `attemptState = "FAILED"`, reachable in **both** Normal and Expert
  campaign difficulty.
- **[OVERRIDE, declared]** Common per-scenario status model: The base
  `scenarios[]` sequential model (`status: CAMPAIGN/PENDING/CURRENT/SUCCESSFUL`,
  first scenario initialized `CURRENT`, COMPLETED triggered when the last
  scenario becomes `SUCCESSFUL` — common data_spec.md) is **overridden** for
  this campaign. Progress is tracked via `isCompleted`/`attemptState` only; the
  inherited `status`/`endingHp` fields from `ScenarioEntry` are **unused**.
  Campaign completion is driven by the Kingpin lock rules (`kingpin.isDefeated`
  = `true` → `COMPLETED`), not by the last scenario's status.
- **[BASE RULE, aligned]** Expert aspect-change: aspects may be changed between
  scenarios at all difficulties. This was previously recorded as a campaign-specific
  override because the base rule and `AGENTS.md` restricted Expert; that
  restriction has been removed globally (developer decision 2026-09-18), so 010
  now follows the common contract without deviation.
- **Field locking:** `assignedVillain` is frozen on the FIRST attempt (when `attemptState` transitions from `"NONE"` to any other value). Retries must keep the same villain (overrides the common "Scenario Data Editability" rule for this specific field only).
- The campaign has 5 fixed scenarios (IDs 205–209) plus a final Kingpin scenario.
- Each scenario has a villain assigned from a shared pool of 5 villains. Villains are unique across scenarios.
- **Villain selection mode:** chosen at run creation (`villainMode`): `ORDER` follows the rulebook list order (Hammerhead → Bullseye → Electro → Purple Man → Typhoid Mary), with a free player choice when only 2 villains remain; `RANDOM` draws villains randomly among the remaining free ones ("Sortear Villano"). The mode is immutable for the run.
- A scenario randomizer tool selects 2 available scenarios and increments their attempt state.
- The Kingpin scenario is locked until all 5 scenarios are resolved (completed or failed).
- Expert healing follows the campaign rulebook CAMPAIGN SETUP step 11 (before each game, any scenario): "Expert Campaign Only: Each player may deal themself one facedown encounter card to heal damage from their identity equal to its REC." Because the hero catalog has no REC value, the first `Curar` use for a player in the run asks for `REC del héroe` and persists it per player in the optional additive `heroeRec` field for the remainder of the run; later uses reuse it. Healing is clamped to printed HP and repeated uses are allowed while HP remains damaged; there is no scenario gate and no per-scenario usage marker (non-linear campaign; D-166, D-171, D-173).

### Common contract deviations

| Common rule | Campaign behavior | Declaration |
|---|---|---|
| Per-scenario status model | Progress uses `isCompleted`/`attemptState`; inherited `status`/`endingHp` are unused and completion is driven by the Kingpin lock rules. | `[OVERRIDE, declared]` |
| Scenario data editability | `assignedVillain` is frozen on the first attempt; retries keep the same villain. | `[OVERRIDE, declared]` |
| Expert aspect mutability | Aspects may change between scenarios at all difficulties. | `[BASE RULE, aligned]` |

## Contract resolutions (2026-12-10)

The following resolutions supersede conflicting sentences elsewhere in this document and in
`spec.md`:

- `Sortear Villano` assigns a free villain to an unassigned scenario before its first attempt. The
  villain freezes once `attemptState` leaves `NONE` (D-87).
- The campaign overrides the common sequential progression: `scenarios[]` entries track
  `isCompleted` and `attemptState`; inherited `status`/`endingHp` are unused. Completion is evaluated
  from the five completed scenarios plus the Kingpin accusation.
- Aspect changes are allowed in Expert for this campaign only.
- `kingpin.isDefeated` resets whenever the lock condition fails, including on retry.
- Marking a scenario `FAILED` in Expert records `FAILED` and shows the localized progress message;
  no additional automatic advance is applied (D-88).
- Removed card names are trimmed, non-empty, unique by `(type, name)` and at most 100 characters.
- The shared run lifecycle governs terminal runs: they open read-only, so attempts are edited after
  `Reabrir` (D-89). This is the standard F004/F005 lifecycle, not a 010 exception.
- The missing-progress message uses the scenario's Spanish display name.

## 2. Needs

### Actors

Players (1 to 4), inheriting player configuration (including HP tracking,
required only in Expert campaign difficulty) from `specs/campaigns/data_spec.md`.

## 3. Requirements

### Entity Schema Definition

```typescript
// Imports common definitions from base campaign schema
import { CommonCampaignState, CommonPlayerData, ScenarioEntry } from '../data_spec';

export type FearNoEvilVillainMode = "ORDER" | "RANDOM"; // Chosen at creation, immutable (ORDER = rulebook list order; RANDOM = random among free villains)

export type FearNoEvilVillain =
  | "BULLSEYE"        // Bullseye
  | "ELECTRO"         // Electro
  | "HAMMERHEAD"      // Cabeza de Martillo
  | "PURPLE_MAN"      // Hombre Púrpura
  | "TYPHOID_MARY";   // María Tifoidea

export type ScenarioAttemptState = "NONE" | "ATTEMPT_1" | "ATTEMPT_2" | "FAILED";

export type FearNoEvilScenarioId =
  | "205"  // Robo al Museo de Arte
  | "206"  // La huida
  | "207"  // Red de extorsión
  | "208"  // Fuga de La Balsa
  | "209"; // ¡Paren las rotativas!

export interface FearNoEvilScenarioEntry extends ScenarioEntry {
  scenarioId: FearNoEvilScenarioId; // schemeNumber from source data (205-209)
  isCompleted: boolean;             // Completado checkbox
  assignedVillain: FearNoEvilVillain | null; // Selected Villain from available pool
  attemptState: ScenarioAttemptState;        // Tracks NONE, 1, 2, or Fracasado
}

// Derived display name — not persisted; derived from scenarioId at display time.
// Mapping: 205 → "Robo al Museo de Arte", 206 → "La huida", 207 → "Red de extorsión",
// 208 → "Fuga de La Balsa", 209 → "¡Paren las rotativas!"

export interface FearNoEvilKingpinProgress {
  isDefeated: boolean; // Victory checkbox (Victoria). Editable only when every scenario is `isCompleted` OR `attemptState == "FAILED"`.
}

export type RemovedCardType = "ALLY" | "SUPPORT"; // Removed card kind: Ally or Support (Aliado/Apoyo)

export interface RemovedCard {
  type: RemovedCardType;
  name: string; // Trimmed, non-empty, max 100 chars; (type, name) must be unique within `removedCards`.
}

// Per-player specific extensions

export interface FearNoEvilPlayerData extends CommonPlayerData {
  heroeRec?: number; // Optional; positive integer. Hero's REC value, asked on the first `Curar` use for that player in the run and persisted for the remainder of the run. Missing = not yet asked. Never rewritten on read; unaffected by scenario changes or reversion.
}

export interface FearNoEvilCampaignState extends CommonCampaignState {
  campaignName: "Fear No Evil";
  players: FearNoEvilPlayerData[]; // Array length must match playerCount. Players are fixed at creation. Optional per-player heroeRec additive extension.

  // Villain selection mode, chosen at creation (FR-12/FR-13)
  villainMode: FearNoEvilVillainMode;

  // Scenarios & Villain Assignments (5 fixed rows — validated at persistence)
  scenarios: Record<string, FearNoEvilScenarioEntry>;

  // Final Scenario (Kingpin)
  kingpin: FearNoEvilKingpinProgress;

  // Campaign Losses & Removals
  removedCards: RemovedCard[]; // Dynamic list of allies and supports removed from campaign (Aliados y Apoyos)

  // Mary Outcome — two independent checkboxes
  trustEstablished: boolean;   // ¿Confianza establecida?
  maryDefeated: boolean;       // ¿María derrotada?
}
```

> **TypeScript block conventions:**
> - Type/identifier prefix: `FearNoEvil` in CamelCase.
> - Grouped enums with inline English comments (with the Spanish UI label in parentheses).
> - Optional units marked with `?`.
> - Group related fields with `// Section` comments inside the interface.
> - Comments in English; UI labels and localization values in Spanish.

### Field Specifications & User Interface (UI) Mapping

#### Scenarios & Villains Main Grid ("Tabla de Escenarios y Villanos")

**Fixed Scenario Rows (5):**

- "Robo al Museo de Arte" (205)
- "La huida" (206)
- "Red de extorsión" (207)
- "Fuga de La Balsa" (208)
- "¡Paren las rotativas!" (209)

**Scenario Name (Derived):** `scenarioNameEs` is **not persisted**. It is
derived from `scenarioId` at display time using the mapping defined above.

**Columns & Controls:**

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `scenarios[key].scenarioId` | Enum | Scenario identifier. Equivalent to the `schemeNumber` of the source (205-209). Key is scenario identifier (e.g., "scenario205"). | (interno) | (n/a — fixed row) |
| `scenarios[key].isCompleted` | Boolean | Marks the scenario as completed. `FAILED` blocks this and vice versa (mutual exclusivity, see rules). Requires `assignedVillain != null`. | Completado | Checkbox |
| `scenarios[key].assignedVillain` | Enum | Villain assigned to the scenario from the available pool. Frozen when `attemptState != "NONE"` (first attempt). | Villano | Dropdown (Lista de Villanos) |
| `scenarios[key].attemptState` | Enum | Number of attempts / result state of the scenario. Editable directly at any time, except when `isCompleted == true` (FAILED is blocked on a completed scenario). Three checkboxes: if none is checked = `NONE`. | Intentos / Resultado | Checkbox group (1, 2, Fracasado) |

**Option Display Labels (ES) for Villains (`assignedVillain`):**

- `BULLSEYE` → Bullseye
- `ELECTRO` → Electro
- `HAMMERHEAD` → Cabeza de Martillo
- `PURPLE_MAN` → Hombre Púrpura
- `TYPHOID_MARY` → María Tifoidea

**Villain Dropdown Behavior:** Selecting a villain visually updates the "Lista
de Villanos" section and removes that villain from subsequent dropdowns. The
dropdown always lists the free villains (unassigned ones); the suggested/random
assignment depends on `villainMode`. Once a scenario's `attemptState`
transitions from `"NONE"` (first attempt), its villain is **frozen** (cannot be
changed).

#### Villain Selection Mode ("Modo de Selección de Villano") — creation only

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `villainMode` | Enum | Villain selection mode, chosen at run creation and immutable afterwards (FR-12/FR-13). | Modo de villano | Radio/segmented control (Orden reglamento / Aleatorio) |

**ORDER mode:** The system suggests villains in rulebook list order
(Hammerhead → Bullseye → Electro → Purple Man → Typhoid Mary) as scenarios get
their first villain. When the free pool is down to **2 villains**, the player
chooses freely between them; the last remaining villain is forced.

**RANDOM mode:** The "Sortear Villano" button randomly assigns a free villain
to an unassigned scenario. Manual selection from the free pool remains
available as an override in both modes.

#### Scenario Randomizer Tool ("Herramienta Aleatorizadora")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `(action)` | Button | Triggers the scenario randomizer. | Generar Escenarios | Button |

**Pool Filter:** Only considers scenarios where `isCompleted == false` and `attemptState != "FAILED"`.

**Randomizer Execution Logic:**

- **Standard Roll (>1 scenario available):** Randomly selects 2 available
  scenarios. Automatically increments their attempt state by 1 step:
  - `NONE` → `ATTEMPT_1`
  - `ATTEMPT_1` → `ATTEMPT_2`
  - `ATTEMPT_2` → `FAILED`
- **Final Scenario Roll (1 scenario available):** If only 1 scenario remains
  available in the pool, it advances by **2 steps**, clamping at `FAILED`:
  - `NONE` → `ATTEMPT_2`
  - `ATTEMPT_1` → `FAILED`
  - `ATTEMPT_2` → `FAILED` (already at the cap, so it stays `FAILED`)

**Empty pool:** When no scenario is available (all `isCompleted` or `FAILED`),
the `Generar Escenarios` button is **disabled**; no action can be triggered.

#### Villain Randomizer Tool ("Sorteo de Villano")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `(action)` | Button | Randomly assigns a free villain to this scenario. | Sortear Villano | Button (per scenario row) |

**Per-scenario action:** Each unassigned scenario row (`assignedVillain == null`,
not `isCompleted`, not `FAILED`) exposes its own "Sortear Villano" button that
randomly assigns one villain from the free pool to that scenario. In `RANDOM`
mode this is the expected first assignment; in `ORDER` mode it also works but
the suggested list order is the default. Disabled when no free villain remains
or when the scenario's villain is already frozen (`attemptState != "NONE"`).

#### Final Scenario — Kingpin ("Escenario final: Kingpin")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `kingpin.isDefeated` | Boolean | Victory over Kingpin. | Victoria | Checkbox |

**Lock rule:** `kingpin.isDefeated` is locked (not editable) until every one of
the 5 scenarios has `isCompleted == true` **or** `attemptState == "FAILED"`.
Even if all scenarios fall (all `FAILED`), Kingpin remains available to face;
the player may choose to do so or to abandon the run.

**Re-lock on revert:** If `isCompleted` is reverted to `false` on any scenario,
or a `FAILED` scenario is retried via an `attemptState` edit, and the lock
condition is no longer met, `kingpin.isDefeated` is automatically reset to
`false`.

**Status revert:** If the campaign `status` is reverted from `COMPLETED` to
`IN_PROGRESS`, `kingpin.isDefeated` is automatically reset to `false`.

#### Campaign Card Removals ("Aliados y Apoyos eliminados de la campaña")

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `removedCards` | `RemovedCard[]` | Dynamic list of allies and supports removed from the campaign. | "Aliados y Apoyos eliminados de la campaña" | Dynamic list: each entry has a dropdown (Aliado/Apoyo) + text field (nombre) |

Each entry is an object `{ type: "ALLY" | "SUPPORT", name: string }`. `name` is
trimmed, non-empty, and at most 100 characters; the pair `(type, name)` must be
unique within `removedCards` (duplicates are rejected at save and at import).

#### Mary Outcome Checkboxes ("Resultado de María")

Two independent checkboxes (can both be checked):

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `trustEstablished` | Boolean | Whether trust was established with Mary. Default: false. | ¿Confianza establecida? | Checkbox |
| `maryDefeated` | Boolean | Whether Mary was defeated. Default: false. | ¿María derrotada? | Checkbox |

**Campaign Rule 13 combination:** When `trustEstablished == true` AND `maryDefeated == false`, the player gains Typhoid Mary as an ally. Both checkboxes can be checked simultaneously (the campaign log records both independently).

#### Player Expert Healing REC (`REC del héroe`)

| Technical Key | Type | Description | UI Label (ES) | UI Component |
|---|---|---|---|---|
| `players[i].heroeRec` | Number (optional) | Hero's REC value as a positive integer. Missing/`undefined` until the first `Curar` use for that player in the run; asked then in the shared confirmation dialog and persisted for the remainder of the run. Never rewritten on read; unaffected by scenario changes or reversion; preserved by duplication and backup export/import. | `REC del héroe` | Numeric Input in the shared confirmation dialog (`[data-role="heal-fields"]`), shown only when `heroeRec` is not yet stored (not on the player card) |

#### Expert Healing Flow (`Curar`)

In Expert runs the shared `Curar` control (feature 034, D-166) renders on each Expert player card as a shared panel `[data-role="expert-heal-panel"]` with a button `[data-action="heal"]`; the panel/button selectors and their token-based styles are owned by feature 034. Normal runs render no Expert heal UI; terminal runs keep the button visible but disabled and read-only. Eligibility and confirmation behavior follow the campaign functional requirements (FR-14–FR-18) and the Expert Healing Policy section below.

The shared native confirmation dialog shows the campaign-specific explanation:

- Explanation: `Recibe 1 carta de encuentro boca abajo para curar daño igual al REC del héroe.`

Only when the player's `heroeRec` is not yet stored, the same dialog renders a positive-integer number input labeled `REC del héroe` inside the shared `[data-role="heal-fields"]` form. A stored `heroeRec` is reused without asking again.

Dialog actions are `Cancelar`, `Curar` and `Cerrar`. After a successful save the same dialog shows the result:

- Result: `Carta de encuentro boca abajo: {healed} puntos de vida curados.` (`{healed}` is replaced by the HP restored)

Domain refusals and invalid REC show their mapped Spanish message:

- `La curación Experta solo está disponible en Experto.`
- `La partida no es editable.`
- `Jugador desconocido.`
- `No se encontró el héroe en el catálogo.`
- `El héroe ya tiene sus puntos de vida completos.`
- `Introduce un REC válido.`

## 4. Rules and Constraints

### Business Logic & Campaign Rules

#### Scenario Initial State

When a run is created, each of the 5 scenarios is initialized with:
- `attemptState = "NONE"`
- `assignedVillain = null`
- `isCompleted = false`

#### Additive Field Defaults

The optional additive per-player field `heroeRec` is absent on persisted runs until the first `Curar` use for that player. A missing value reads as `undefined` (not yet asked) and reading a run never writes it back; creation writes only common fields and scenario statuses (common additive-field policy; `heroeRec` per D-171).

#### Scenario Count Validation

`scenarios[]` must contain exactly **5 entries** at persistence time, one for
each fixed scenario (205–209). The system must reject any run with a different
number of scenarios.

#### Villain Unique Selection Pool

Each villain from the "Lista de Villanos" can only be assigned to a single
scenario row. Once selected, mark as taken in the visual list and exclude from
other villain selection fields. Any villain is valid for any scenario; there is
no per-scenario restriction beyond uniqueness.

#### Villain Required for Completion

`assignedVillain` must be non-null (`!= null`) to set `isCompleted = true`.
The system must reject completion if no villain is assigned.

#### Randomizer Eligibility & Removal

Once a scenario's `isCompleted` checkbox is marked `true` OR its `attemptState`
reaches `FAILED`, it is permanently removed from the **randomizer selection
pool**. Manual editing of `attemptState` is still allowed independently.

#### Attempt State Transitions

`attemptState` advances one step per Standard Roll and two steps (clamped at
`FAILED`) on the Final Scenario Roll. `FAILED` is reachable in both Normal and
Expert campaign difficulty in this campaign.

#### Attempt State Editability

`attemptState` is editable directly by the user while the run is `IN_PROGRESS` and the scenario is
not completed. The user can mark any checkbox (1, 2, Fracasado) directly; unmarking all three sets
the value to `NONE`. Terminal runs follow the shared lifecycle: they open read-only and must be
reopened with `Reabrir` before attempts can be edited (D-89).

#### Completion Blocks `FAILED` (mutual exclusivity)

The states `isCompleted == true` and `attemptState == "FAILED"` are mutually
exclusive: a scenario whose `attemptState` is `FAILED` cannot be marked
`isCompleted`; conversely, a scenario with `isCompleted == true` cannot be set
to `FAILED`. Completing is allowed with `NONE`, `ATTEMPT_1` or `ATTEMPT_2`
**and** requires `assignedVillain != null`.

#### Assigned Villain Frozen on First Attempt

`assignedVillain` is **not editable** once `attemptState` transitions from `"NONE"` to any other value (first attempt). The rulebook fixes the villain on the first attempt; retries must keep the same villain. If the first attempt is reverted back to `"NONE"`, the villain becomes editable again.

#### Scenario Randomizer Empty Pool

The `Generar Escenarios` button is disabled when the pool has no available
scenarios. No randomizer action is possible and no error state is needed.

#### All Scenarios `FAILED`

If all 5 scenarios reach `attemptState == "FAILED"`, the run is **not** closed
automatically. It stays `IN_PROGRESS`; the player may retry scenarios and still
faces Kingpin, or may explicitly abandon the run. Retrying a `FAILED` scenario
is done by directly editing `attemptState` (e.g., back to `NONE` or any other
value).

#### Kingpin Lock & Victory

`kingpin.isDefeated` can only be toggled when all 5 scenarios are resolved
(`isCompleted == true` **or** `attemptState == "FAILED"`). Setting
`kingpin.isDefeated = true` triggers the common campaign completion rule: the
run `status` transitions to `"COMPLETED"` and `endDate` is set to the current
date.

**Re-lock on revert:** If any scenario's `isCompleted` is reverted to `false`,
or a `FAILED` scenario is retried via an `attemptState` edit (e.g., back to
`ATTEMPT_2`), and the lock condition is no longer met, `kingpin.isDefeated` is
automatically reset to `false`.

**Status revert:** If the campaign `status` is reverted from `COMPLETED` to
`IN_PROGRESS`, `kingpin.isDefeated` is automatically reset to `false`; the
scenarios keep their `isCompleted`/`attemptState` (no automatic reset) so the
player can retry or correct them manually.

#### Exclusive Mary State Constraint

The user can check both "¿Confianza establecida?" and "¿María derrotada?" independently. Both checkboxes default to `false`. Campaign Rule 13 uses their combination: `trustEstablished == true` AND `maryDefeated == false` → Typhoid Mary ally.

#### Randomizer as Domain Logic

Randomizer logic (pool eligibility, attempt increments, villain assignment) is
business logic and lives outside UI components. No external randomization
dependency is required; standard platform randomness is used.

#### Expert Campaign — Defeat Progression

In Expert campaign difficulty, when a scenario is marked as `FAILED` (Fracasado),
the campaign log records "Progreso de {scenario} en el registro de campaña" (the
rulebook phrase "Progress {scenario} in the campaign log" is only the English
citation; the displayed/exported log entry is localized to Spanish, Rule 6) —
the scenario is recorded as `FAILED` and the message is shown. No additional
automatic advance is applied; the legacy `ATTEMPT_1` → `ATTEMPT_2` example is
superseded by D-88.

#### Expert Healing Policy (Feature 034)

Source: `.sources/data/campaigns/010-fear-no-evil/rulebook_en.pdf`, CAMPAIGN SETUP step 11 (before each game, any scenario): "Expert Campaign Only: Each player may deal themself one facedown encounter card to heal damage from their identity equal to its REC." The persisted per-player field is `players[i].heroeRec`; there is no scenario gate and no per-scenario usage marker (D-166, D-171, D-173).

- **Eligibility (D-173, non-linear exception):** `campaignDifficulty === "EXPERT"`, run `status` is `IN_PROGRESS`, the player exists, the hero catalog entry exists with numeric printed HP, and the player's `currentHp` is numeric and below printed HP. Campaign 010 has no scenario gate (neither a `scenario1` `SUCCESSFUL` condition nor an active `scenario2`–`scenario5` `CURRENT` condition) and no per-scenario usage marker: repeated `Curar` uses SHALL be allowed while HP remains damaged.
- **Effect:** Clicking an enabled `Curar` opens the shared native confirmation dialog with the explanation and, only when `heroeRec` is not stored yet, the `REC del héroe` positive-integer field. Cancelling, pressing Escape or the native cancel event changes nothing and consumes no randomness. Confirming re-reads the latest run, repeats eligibility, resolves REC (the stored `heroeRec`, otherwise the validated entered value), heals damage equal to REC clamped to printed HP (`currentHp = min(printed HP, currentHp + REC)`), stores `heroeRec` when newly entered, persists the run in one write, and shows the result only after the save succeeds. Save failure uses the existing save-error handling with no success result; invalid REC or domain refusal shows the mapped Spanish message without saving.
- **Limits and cost:** There is no per-run or per-scenario use limit: repeated uses are allowed while HP remains damaged, each paying the tabletop cost of one facedown encounter card described in the dialog copy; the dealt card itself is not persisted. Every heal restores `min(REC, missing HP)` (clamped to printed HP), so a player at full HP is not eligible. The policy never uses randomness and does not draw from the random port.
- **Persisted field:** `players[i].heroeRec` is optional, a positive integer asked on the first `Curar` use for that player in the run and persisted for the remainder of the run; missing reads as `undefined`, reads never rewrite it, and it is unaffected by scenario changes or reversion. It is preserved by `duplicateRun` (structured clone) and round-tripped by JSON backup export/import. This additive field requires no persisted-shape, IndexedDB schema or backup format version bump (D-171).

#### Reversion, Duplication and Backup

The per-player `heroeRec` field is run-level player data: scenario changes, non-linear scenario reversion and campaign status reversion SHALL NOT reset or rewrite it (those rules only affect scenario progress and Kingpin state). Duplicating a run preserves `heroeRec`; JSON backup export/import round-trips it, and import validation rejects a present `heroeRec` that is not a positive integer.

#### Villain Selection Mode (FR-12/FR-13)

The `villainMode` is chosen at run creation and is **immutable** for the run.

- **ORDER mode:** For a scenario without an assigned villain
  (`assignedVillain == null`), the system suggests the next unregistered villain
  in rulebook list order: Hammerhead → Bullseye → Electro → Purple Man → Typhoid
  Mary. When only 2 villains remain unregistered, the player picks freely
  between them; the last remaining villain is forced. The suggestion is based on
  the number of already-assigned villains, not on scenario order (non-linear
  campaign).
- **RANDOM mode:** Villains are assigned randomly among the remaining free
  villains ("Sortear Villano").
- In both modes, manually choosing a villain from the free pool is allowed until
  the first attempt freezes it (`attemptState != "NONE"`).

#### Import Validation

Per the common import contract (`F004-FR-024`–`F004-FR-031`), a 010 run is invalid when any player's `heroeRec` is present and not a positive integer (non-number, non-integer or `<= 0`). An invalid run is discarded with the discarded-run count while valid runs in the same backup are still imported; the system does not normalize, coerce or silently drop the invalid value. Local runs are never modified by an invalid run.

### Out of Scope

- Other exclusive campaign victory/defeat rules (e.g. detailed final victory
  condition) not declared on the sheet beyond the victory over Kingpin.
- Concrete reward/penalty card mechanics from the sheet.
- Persisting or modelling the physical facedown encounter card cost; only `currentHp` and the one-time per-player `heroeRec` record are tracked (D-171).
- Static hero REC values in the hero catalogue: REC is asked once per player per run and stored in `heroeRec` (D-171).

## 5. Closure

### Completion Criteria

- Every schema field has a UI mapping (Technical Key → component).
- Business content is faithful to the validated source material.
- The schema extends `specs/campaigns/data_spec.md` without duplicating common fields, except for the documented deviations in the Context: `assignedVillain` frozen on first attempt, the non-linear progress model override, and the Expert aspect-change override — all declared.
- `removedCards` entries are validated (trimmed, non-empty, max 100 chars, no duplicate `(type, name)`).
- `trustEstablished` and `maryDefeated` are independent booleans (not a radio).
- `assignedVillain` freezes on first attempt (`attemptState != "NONE"`), not on completion.
- `villainMode` is chosen at creation, immutable, and drives assignment: `ORDER` follows list order with a choice between the last 2; `RANDOM` randomizes among free villains.
- Expert defeat progression rule is documented.
- Expert healing eligibility (non-linear, no scenario gate, no per-scenario usage marker), shared `Curar` confirmation/result lifecycle, `REC del héroe` input/persistence in `heroeRec`, damage-equal-to-REC healing clamped to printed HP, repeated uses while damaged, `heroeRec` defaults/reversion/duplication/backup/import handling and mapped Spanish copy are specified (feature 034, D-166, D-171, D-173).
- `players[i].heroeRec` is optional, positive integer, absent until asked on the first `Curar` use, never rewritten on read, unaffected by scenario changes/reversion, preserved by duplication/backup, and invalid values fail import validation.
- UI labels are in Spanish (Spain).

### Open Questions

- [RESOLVED] Expert aspect-change: rulebook allows it; AGENTS.md restricted it.
  Developer decision: follow the rulebook (aspect changes allowed in Expert).
  Declared as a formal override in this file's Context and reflected in
  AGENTS.md and the common `data_spec.md` (aspect no longer immutable under
  `EXPERT` difficulty).
- [RESOLVED] Spanish label "Stop the Presses!": `campaignData.json` uses
  "¡Paren las rotativas!" (authoritative). Update `data_spec.md` and
  `environmentCampaignCards.json` to match.
- [RESOLVED] Villain assignment mechanics (B5-39): a `villainMode` selected at
  creation (`ORDER` = rulebook list order with a free choice between the last 2
  villains, `RANDOM` = random among free villains), immutable for the run.
  FR-5/FR-12/FR-13 + `villainMode` field + "Villain Selection Mode" BR
  implemented.
