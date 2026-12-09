<!-- spec-meta
{"campaignId":"002","document":"spec"}
-->

# Galaxy's Most Wanted — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features: market card/units economy,
> headhunter cumulative tracking, galactic artifacts, and Power Gem control.
> The data model, UI mapping, and business rules go in `data_spec.md`
> (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "Galaxy's Most Wanted" campaign tracking experience. The campaign has 5 scenarios played in order. The system manages:

- A **unit economy**: players earn group-shared units by completing scenarios 1–4 and spend them individually on market cards.
- A **headhunter cumulative encounter system**: the Badoon Headhunter minion is always shuffled; defeating it across scenarios adds cumulative encounter cards.
- A **galactic artifact victory display**: side-scheme artifacts won during scenarios are tracked globally and may not be duplicated.
- A **Power Gem control** assignment gated to scenario 4.
- An **Evasion Counters** record on scenario 4 that drives scenario 5 setup.

The data persisted to support this behaviour is defined in `data_spec.md`. The Milano (ship HP/repairs) is **out of scope** per the campaign sheet.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to earn and spend units on market cards so that I can customize my deck.
- H3: As a player I want to track headhunter defeats so that cumulative encounter cards are added correctly.
- H4: As a player I want to manage galactic artifacts in the victory display so that campaign progress is recorded.
- H5: As a player I want to assign the Power Gem controller once I reach the final scenarios.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new Galaxy's Most Wanted campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario (scenario 5) becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Units Economy

- FR-4: EACH player (1–4) SHALL have a per-player read-only `availableUnits` derived at runtime: `totalUnitsEarned` − `unitsSpent`.
- FR-5: `totalUnitsEarned` SHALL be calculated at runtime as the sum of `earnedUnits` for all scenarios (1–4) in `SUCCESSFUL` status. In `NORMAL` difficulty `totalUnitsEarned` is equal for all players; in `EXPERT` a player eliminated in a scenario does not receive that scenario's units (FR-12).
- FR-6: WHILE a scenario (1–4) is in `SUCCESSFUL`, `CURRENT`, or `FAILED` status, THE SYSTEM SHALL allow editing its `earnedUnits` field (≥ 0, integer), subject to the guard rule (FR-11). **Note:** This overrides the common Scenario Data Editability rule, which locks fields in `SUCCESSFUL` and `FAILED` status.
- FR-7: WHEN a scenario (1–4) transitions from `SUCCESSFUL` to `PENDING`, THEN THE SYSTEM SHALL revert its `earnedUnits` to the default value (0) and recalculate `availableUnits` for all players. This automatic reversion is NOT subject to the FR-11 guard; if a player's `availableUnits` becomes negative as a result, they must remove market cards (delete button) until the value is non-negative before any further purchase can be made.
- FR-8: Scenario 5 SHALL NOT have an `earnedUnits` field; it records only status (`SUCCESSFUL` or `FAILED`).
- FR-9: `unitsSpent` SHALL be calculated at runtime per player as the sum of `unitCost` (from `marketCardsData.json`) of each card in `purchasedMarketCards`.
- FR-10: WHEN a player attempts to add a market card whose `unitCost` exceeds their `availableUnits`, THEN THE SYSTEM SHALL block the purchase and not insert the card in `purchasedMarketCards`.
- FR-11: WHEN a player manually reduces a scenario's `earnedUnits` and that would leave any player's `availableUnits` negative, THEN THE SYSTEM SHALL block the change. The automatic reversion cascade of FR-7 is exempt from this guard.
- FR-12: WHILE `campaignDifficulty` is `EXPERT`, THE SYSTEM SHALL display a dynamic checkbox group labeled by each active player's hero name in the `eliminatedPlayers` field for each scenario 1–4. The user marks which players were eliminated in that scenario while the scenario is `CURRENT` (before marking it `SUCCESSFUL`); the field is locked once the scenario is `SUCCESSFUL` under the common scenario record lock (correcting requires reverting the scenario). An eliminated player's `totalUnitsEarned` excludes that scenario's `earnedUnits`.

#### Market Card Uniqueness

- FR-12b: THE SYSTEM SHALL enforce global uniqueness of `purchasedMarketCards` across all active players. When rendering the Market Card dropdown for a player, the system SHALL disable cards already selected by any player in the campaign run.

#### Headhunter Cumulative Tracking

- FR-13: THE SYSTEM SHALL display a "¿Ha sido derrotado el Cazador de cabezas?" checkbox in each scenario 1–4 (per the campaign log). Scenario 5 shows the checkbox as an informational record only (not counted).
- FR-14: `headhunterDefeatCount` SHALL be calculated at runtime as the count of `true` values across `scenarios[].headhunterDefeated` for scenarios 1–4. Not persisted. Scenario 5's informational checkbox is excluded from the count.
- FR-15: The Headhunter encounter set SHALL be tracked as: `HEADHUNTER` (Badoon Headhunter) is always in the encounter deck in every scenario, regardless of the count; the following cards are added cumulatively by `headhunterDefeatCount`:

| headhunterDefeatCount | Cards added |
|---|---|
| always | `HEADHUNTER` |
| >= 1 | `ON_THE_HUNT` |
| >= 2 | `DEAD_TO_RIGHTS` |
| >= 3 | `HEADHUNTERS_HENCHMAN` |
| >= 4 | `FUGITIVE_RECOVERY` |

- FR-16: WHEN `headhunterDefeatCount` is >= 4, THEN THE SYSTEM SHALL add `FUGITIVE_RECOVERY` (per FR-15) and no further encounter set cards; the campaign ends at scenario 5 as normal.

#### Evasion Counters

- FR-16a: THE SYSTEM SHALL record the number of evasion counters on Nebula's Ship in the `evasionCounters` field of the campaign log while scenario 4 is `CURRENT` (before marking it `SUCCESSFUL`). The field is required to mark scenario 4 `SUCCESSFUL` (hard block while `null`) and is locked once scenario 4 is `SUCCESSFUL` (common scenario record lock, FR-6). Correcting a mis-recorded value requires reverting scenario 4.
- FR-16b: WHEN scenario 5 is in `CURRENT` status, THE SYSTEM SHALL display a read-only derived value: threat placed on the Pincer Maneuver (112) side scheme = `3 − evasionCounters`. If scenario 4 was not `SUCCESSFUL`, the field shows `—` (no value) and no derived threat is displayed.

#### Galactic Artifacts

- FR-17: `galacticArtifacts` SHALL store `setNumber` values (string) restricted to the side-scheme artifacts with `victory: true` (setNumbers 6–9) from `galacticArtifactsData.json`.
- FR-18: THE SYSTEM SHALL enforce uniqueness of artifacts in the global victory display: each artifact (by `setNumber`) may appear only once.
- FR-19: WHEN rendering the Artifact dropdown, the system SHALL disable artifacts already present in the `galacticArtifacts` list. Attachment artifacts (setNumbers 1–5) SHALL NOT appear in the dropdown.

#### Campaign Defeat (Expert, Scenario 5)

- FR-19a: WHEN `campaignDifficulty` is `EXPERT` and scenario 5 reaches `FAILED` status, THEN THE SYSTEM SHALL transition campaign `status` to `LOST` and set `endDate` to the current date (Ronan keeps the Power Stone → campaign lost).

#### Power Gem Control

- FR-20: THE SYSTEM SHALL show the `hasPowerGemControl` dropdown as disabled until scenario 4 reaches `CURRENT` status.
- FR-21: WHEN scenario 4 is in `CURRENT` status, THE SYSTEM SHALL enable the `hasPowerGemControl` dropdown.
- FR-22: WHEN scenario 4 transitions from `SUCCESSFUL` to `CURRENT`, THEN THE SYSTEM SHALL re-enable the dropdown and preserve the previously assigned value.
- FR-23: WHEN scenario 4 transitions from `CURRENT` to `PENDING`, THEN THE SYSTEM SHALL disable the dropdown and reset `hasPowerGemControl` to `null`.

#### Cards in Collection

- FR-24: `cardsInCollection` entries SHALL be trimmed of leading/trailing whitespace. Empty entries (after trimming) SHALL be rejected.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Unit correction guard (FR-11):** If a user attempts to lower `earnedUnits` below the threshold where any player's `availableUnits` would go negative, the system blocks the change and displays a clear error message.
- **Scenario 5 reversion:** Reverting scenario 5 from `SUCCESSFUL` to `PENDING` does not affect `earnedUnits` (scenario 5 has no unit field).
- **Expert eliminated players (FR-12):** In Expert, the user marks eliminated players via `eliminatedPlayers` checkboxes. Eliminated players do not receive that scenario's `earnedUnits`; their `availableUnits` reflects only non-eliminated scenarios. The field is hidden in Normal difficulty.
- **Evasion Counters unset:** If scenario 4 is not `SUCCESSFUL`, `evasionCounters` has no value and scenario 5 shows no derived threat.
- **Power Gem hero not found on load:** If `hasPowerGemControl` references a hero not present in the current players array, the system SHALL reset it to `null`.
- **Empty market card pool:** If the "Añadir Carta" button is pressed when all market cards are already owned (all disabled in dropdown), the system SHALL display a message: "El Mercado está vacío: todas las cartas del Mercado ya están en los mazos de los jugadores".
- **Market card refund:** Removing a purchased card is allowed at any time while the campaign is not terminal; the card returns to the availability pool (it may be selected by any player again) and `availableUnits` is restored. The refund does not alter `earnedUnits`.
- **Power Gem control and retry:** When scenario 4 is `FAILED` (retryable), the `hasPowerGemControl` dropdown remains disabled and its value is preserved; on retry (`FAILED` → `CURRENT`) the dropdown re-enables.
- **Evasion counters out of range:** Values outside 0–3 are clamped to the nearest bound (`0` or `3`).
- **Headhunter reversion:** On scenario reversion, `headhunterDefeated` reverts to `false` (default). Scenario 5's informational checkbox is excluded from `headhunterDefeatCount` in any case.
- **Headhunter encounter set cards:** The cumulative cards are informational only; no system action is required beyond tracking the count.

### Out of Scope

- Milano damage / Ship Log / hull HP (not contemplated in the campaign sheet).
- Milano title rules and final campaign victory conditions.
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- Campaign-specific unit flow tested: earn → spend → reversion guard.
- Headhunter cumulative card thresholds verified (HEADHUNTER always; ≥1/≥2/≥3/≥4 cumulative).
- Expert eliminated-player unit rule verified.
- Evasion Counters → scenario 5 derived threat verified.
- Expert scenario 5 defeat → campaign `LOST` verified.
- Power Gem gating and reversion behaviour verified.

### Open Questions

- [RESOLVED (2026-09-20)] The exact per-scenario unit reward values use the rulebook formulas as reference (S1–S4 = 1 base unit + victory values; S5 = no units). Specific fixed card values for all 28 market cards are defined in `marketCardsData.json` — confirmed by the developer as the source of truth (2026-09-20); no further manual verification required.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Not implemented |
| Implemented by | — |
| Pending verification | — |
| Last reviewed | 2026-12-04 |
<!-- END GENERATED: implementation-status -->
