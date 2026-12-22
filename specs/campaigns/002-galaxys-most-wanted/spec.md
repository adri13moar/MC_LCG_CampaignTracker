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

This document defines the **functional requirements** of "Galaxy's Most Wanted" campaign tracking experience. The campaign has 5 scenarios played in order: Brotherhood of Badoon → Infiltrate the Museum → Escape the Museum → Nebula → Ronan the Accuser. The system manages:

- A **unit economy**: players earn group-shared units by completing scenarios 1–4 and spend them individually on market cards.
- A **headhunter cumulative encounter system**: the Badoon Headhunter minion is always shuffled; defeating it across scenarios adds cumulative encounter cards.
- A **galactic artifact victory display**: side-scheme artifacts won during scenarios are tracked globally and may not be duplicated.
- A **Power Gem control** assignment gated to scenario 4.
- An **Evasion Counters** record on scenario 4 that drives scenario 5 setup.

The data persisted to support this behaviour is defined in `data_spec.md`. The Milano (ship HP/repairs) is **out of scope** per the campaign sheet.

## Clarifications

### Session 2026-12-10

- Q: Which campaign 002 fields should remain editable after a scenario is marked `SUCCESSFUL`, overriding the common read-only rule? → A: Only `earnedUnits` keeps the override (editable in `CURRENT`, `SUCCESSFUL` and `FAILED`); `evasionCounters` and `eliminatedPlayers` follow the common lock.
- Q: When a successful scenario is reopened to `CURRENT`, should its earned units stop counting immediately, even if that leaves a player with negative available units? → A: Stop counting immediately; `earnedUnits` is preserved, and purchases stay blocked until the player removes cards.
- Q: Should campaign 002's theme be scoped to its own campaign view and mapped onto the shared semantic tokens? → A: Scope the tokens to `:root[data-campaign="002"]` and map the palette onto the shared semantic tokens (primary, hovers, surfaces, text, icon).
- Q: What should happen when an imported or legacy 002 run contains campaign data that violates the 002 invariants, such as duplicate market cards or artifacts? → A: Treat the affected run as invalid and discard it with the existing discarded-run count, importing the valid runs; no normalization or silent rewrite.
- Q: Should campaign 002's campaign-specific fields be optional on persisted runs, with missing values read as defaults, or stay required as the schema currently declares? → A: Optional with read-time defaults; missing values read as defaults and are not written back.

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
- FR-6: WHILE a scenario (1–4) is in `SUCCESSFUL`, `CURRENT`, or `FAILED` status, THE SYSTEM SHALL allow editing its `earnedUnits` field (≥ 0, integer), subject to the guard rule (FR-11). **Note:** Only `earnedUnits` receives this override; `headhunterDefeated`, `evasionCounters` and `eliminatedPlayers` follow the common Scenario Data Editability rule, which locks fields in `SUCCESSFUL` and `FAILED` status.
- FR-7: WHEN a scenario (1–4) transitions from `SUCCESSFUL` to `PENDING`, THEN THE SYSTEM SHALL revert its `earnedUnits` to the default value (0) and recalculate `availableUnits` for all players. WHEN a `SUCCESSFUL` scenario is reopened to `CURRENT`, THEN THE SYSTEM SHALL preserve its `earnedUnits` but stop counting it toward `totalUnitsEarned` until the scenario is `SUCCESSFUL` again, and any later `CURRENT`/`FAILED` scenario reset to `PENDING` SHALL lose its `earnedUnits`. This automatic reversion and reopen recovery is NOT subject to the FR-11 guard; if a player's `availableUnits` becomes negative as a result, they must remove market cards (delete button) until the value is non-negative before any further purchase can be made. No purchased card is removed automatically.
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

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/002-galaxys-most-wanted/rulebook_en.pdf`, Victory instructions for Scenarios 1–5. Victory instructions are followed only when the players win; a lost scenario may be reset and retried with no penalty. Units are recorded in each player's "Unspent Units" box and spent on Market cards. Expert campaigns record each identity's remaining hit points (capped at base hit points) and exclude a defeated player from the Victory steps. The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Drang (Brotherhood of Badoon) | Record 1 unit per player; up to 3 units per player equal to the victory values in the victory display; 1 unit if no minions are in play; 1 unit if the main scheme is on stage 1B (Terrestrial Invasion). Mark Headhunter defeated if he is in the victory display. Expert: record remaining hit points. | `earnedUnits` (the reference formula is 1 base unit plus victory values), `headhunterDefeated`. |
| 2 — Collector (Infiltrate the Museum) | Units as in Scenario 1, plus 1 unit if The Collection holds 1 or fewer cards and 1 unit if the main scheme has no threat. Record the title of each player card left in The Collection. Mark Headhunter defeated. Expert: record remaining hit points. | `earnedUnits`, `cardsInCollection`, `headhunterDefeated`. |
| 3 — Collector A1 (Escape the Museum) | Units as in Scenario 1, plus 1 unit per player for every 2 Galactic Artifacts side schemes in the victory display. Record the title of each Galactic Artifacts side scheme in the victory display. Mark Headhunter defeated. Expert: record remaining hit points. | `earnedUnits`, `galacticArtifacts`, `headhunterDefeated`. |
| 4 — Nebula | Units as in Scenario 1, plus 1 unit if there are 1 or fewer evasion counters on Nebula's Ship and 1 unit if the main scheme is on stage 1B (The Art of Evasion). Mark Headhunter defeated. Record the Power Stone holder's identity and the evasion counter count. Expert: record remaining hit points. | `earnedUnits`, `headhunterDefeated`, `evasionCounters`; the Power Stone Control record is informational (not persisted). |
| 5 — Ronan the Accuser | Ronan is defeated and the players win the campaign; the conclusion is read outside the app. No campaign-log entries are listed. | Campaign `status` becomes `COMPLETED`. |

Consequences of recorded wins applied at later setups:

- Cards recorded in The Collection at Scenario 2 victory are searched for and removed from the game at Scenario 3 setup.
- Galactic Artifacts side schemes recorded at Scenario 3 victory are shuffled back into the encounter deck at Scenario 4 setup.
- The identity recorded in Power Stone Control receives the "You Stand Accused!" treachery at Scenario 5 setup; the recorded evasion counters set Pincer Maneuver threat = 3 − evasion counters.

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/002-galaxys-most-wanted/rulebook_en.pdf`, per-scenario Setup instructions for Scenarios 2–5 (`Infiltrados en el museo`, `Huida del museo`, `Nébula`, `Ronan el Acusador`): "Expert Campaign Only: Each player may subtract 1 unit from their respective 'Unspent Units' box in the campaign log to heal their identity to its printed hit point value." The persisted cost marker is `scenarios[key].healedPlayers`; developer decisions D-169 and D-173 apply.

- FR-25: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` button (feature 034) on each Expert player card. `NORMAL` runs SHALL render no Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (feature 034, D-166).
- FR-26: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, the player has at least 1 available unit (`computePlayerUnits`), and the player number is not already in the active scenario's `healedPlayers` list (D-169, D-173).
- FR-27: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog without writes or randomness. Cancelling, pressing Escape or the native cancel event SHALL change nothing (feature 034, D-166).
- FR-28: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, append the player number to the active scenario's `healedPlayers` (spending exactly 1 unit), restore the player's `currentHp` to printed HP, persist the run in one write, and show the result only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on domain refusal the shared dialog SHALL show the mapped Spanish message (D-166, D-169).
- FR-29: Each Expert heal SHALL spend exactly 1 unit from the player's available units, SHALL be allowed at most once per player per scenario setup (recorded in that scenario's `healedPlayers`), and SHALL NOT use random selection; the policy SHALL never call the injected random port (D-169).
- FR-30: `scenarios[key].healedPlayers` SHALL be an optional additive field on every campaign 002 scenario entry (including `scenario5`), defaulting to `[]` when missing and never rewritten on read. The field SHALL require no persisted-shape, IndexedDB schema or backup format version bump; existing runs remain readable and backup/import round-trips the field (D-169).

#### Step-1 Instructions (scenario success modal)

- FR-31: WHEN Scenarios 1–4 are `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="earned-units-group"`) with the legend `Unidades conseguidas` and a helper paragraph (`data-role="scenario-instruction"`) with the scenario's exact unit formula from the Scenario Rewards table:
  - Scenario 1: `Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego y 1 si el Plan principal está en la etapa 1B («Invasión extraterrestre»).`
  - Scenario 2: `Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego, 1 si hay como mucho 1 carta en la Colección y 1 si no hay Amenaza sobre el Plan principal.`
  - Scenario 3: `Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego y 1 por cada 2 Planes secundarios de Artefactos galácticos en la zona de victoria.`
  - Scenario 4: `Anota las unidades que gana cada jugador: 1 unidad, más el valor de victoria de las cartas de la zona de victoria (máximo 3), más 1 si no hay ningún Esbirro en juego, 1 si hay como mucho 1 contador de Evasión sobre la Nave de Nébula y 1 si el Plan principal está en la etapa 1B («El arte de la evasión»).`

  The units input SHALL live inside the fieldset.
- FR-32: WHEN Scenarios 1–4 are `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="headhunter-group"`) with the legend `Cazador de cabezas badoon` and the helper text `Marca esta casilla si el «Cazador de cabezas badoon» está en la zona de victoria.`; the `headhunter-defeated` checkbox SHALL live inside it.
- FR-33: WHEN Scenario 4 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="evasion-counters-group"`) with the legend `Contadores de Evasión` and the helper text `Anota el número de contadores de Evasión que haya sobre la Nave de Nébula.`; the evasion input SHALL live inside it.
- FR-34: WHEN `campaignDifficulty` is `EXPERT`, THEN the `Jugadores eliminados` fieldset SHALL contain the helper text `Marca los jugadores derrotados durante el escenario; en Experto no participan en las instrucciones de victoria.` after its legend.
- FR-35: The helper texts SHALL derive only from the Scenario Rewards table and the rulebook's elimination rule, introducing no new rule (D-196). Expert ending HP uses the shared helper from feature 029 (D-193).

Requirement IDs `FR-12b`, `FR-16a`, `FR-16b` and `FR-19a` are stable sub-requirement identifiers retained for traceability with feature 013; they are not numbering gaps.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Unit correction guard (FR-11):** If a user attempts to lower `earnedUnits` below the threshold where any player's `availableUnits` would go negative, the system blocks the change and displays a clear error message.
- **Scenario 5 reversion:** Reverting scenario 5 from `SUCCESSFUL` to `PENDING` does not affect `earnedUnits` (scenario 5 has no unit field).
- **Reopening a successful scenario:** Reopening from `SUCCESSFUL` to `CURRENT` preserves the scenario's `earnedUnits` but removes it from `totalUnitsEarned` while the scenario is not `SUCCESSFUL`; later `CURRENT`/`FAILED` scenarios reset to `PENDING` lose their `earnedUnits`. If any player's `availableUnits` becomes negative, purchases stay blocked until that player removes market cards; no card is removed automatically.
- **Expert eliminated players (FR-12):** In Expert, the user marks eliminated players via `eliminatedPlayers` checkboxes. Eliminated players do not receive that scenario's `earnedUnits`; their `availableUnits` reflects only non-eliminated scenarios. The field is hidden in Normal difficulty.
- **Expert healing (`Curar`, FR-25–FR-30):** In Expert, each player may spend 1 available unit once per scenario setup to restore their hero's `currentHp` to printed HP; the use is recorded in that scenario's `healedPlayers` and counts as 1 unit spent. Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. Resetting a scenario to `PENDING` clears `healedPlayers`; reopening `SUCCESSFUL` to `CURRENT` preserves it. Healing never uses randomness.
- **Evasion Counters unset:** If scenario 4 is not `SUCCESSFUL`, `evasionCounters` has no value and scenario 5 shows no derived threat.
- **Power Gem hero not found on load:** If `hasPowerGemControl` references a hero not present in the current players array, the system SHALL reset it to `null`.
- **Empty market card pool:** If the "Añadir Carta" button is pressed when all market cards are already owned (all disabled in dropdown), the system SHALL display a message: "El Mercado está vacío: todas las cartas del Mercado ya están en los mazos de los jugadores".
- **Market card refund:** Removing a purchased card is allowed at any time while the campaign is not terminal; the card returns to the availability pool (it may be selected by any player again) and `availableUnits` is restored. The refund does not alter `earnedUnits`.
- **Imported duplicate market cards or artifacts:** A 002 run with a duplicate market card, a duplicate artifact or an ineligible artifact is invalid on import; it is discarded with the discarded-run count, valid runs are still imported, and local data is untouched.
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

- All FRs (FR-1 to FR-35) have passing unit tests.
- Campaign-specific unit flow tested: earn → spend → reversion guard.
- Only `earnedUnits` is editable in `SUCCESSFUL`/`FAILED`; `evasionCounters` and `eliminatedPlayers` lock with the scenario record.
- Reopening (`SUCCESSFUL → CURRENT`) and destructive reversion (`SUCCESSFUL → PENDING`) both recompute totals, and any negative `availableUnits` recovers through market-card refunds.
- Headhunter cumulative card thresholds verified (HEADHUNTER always; ≥1/≥2/≥3/≥4 cumulative).
- Expert eliminated-player unit rule verified.
- Expert healing eligibility, shared `Curar` confirmation/result lifecycle, 1-unit cost, once-per-player-per-scenario limit, `healedPlayers` persistence, reversion/duplication/backup/import handling, and mapped Spanish copy verified (feature 034, D-169, D-173).
- Evasion Counters → scenario 5 derived threat verified.
- Expert scenario 5 defeat → campaign `LOST` verified.
- Power Gem gating and reversion behaviour verified.
- Import validation discards a 002 run with duplicate market cards, duplicate artifacts or an ineligible artifact, while valid runs import and local data stays untouched.
- Campaign-specific fields are optional on disk; a run created or imported without them reads the documented defaults and is not rewritten on open.

### Open Questions

- [RESOLVED (2026-09-20)] The exact per-scenario unit reward values use the rulebook formulas as reference (S1–S4 = 1 base unit + victory values; S5 = no units). Specific fixed card values for all 28 market cards are defined in `marketCardsData.json` — confirmed by the developer as the source of truth (2026-09-20); no further manual verification required.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`013-campaign-002-run-detail`) |
| Implemented by | `013-campaign-002-run-detail` |
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
