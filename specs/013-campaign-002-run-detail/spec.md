# Spec 013 — Campaign 002 Run Detail, Rules and Playable Creation

**Feature Branch**: `013-campaign-002-run-detail`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Implement campaign 002 Galaxy's Most Wanted: run detail, campaign rules and playable creation, so the third campaign can be played end to end."

Campaign 002 rules are cited as `002 FR-x` (see
`specs/campaigns/002-galaxys-most-wanted/spec.md`); this feature's own requirements use
`F013-FR-xxx`. The reference table in section 4 is the only place where both namespaces meet.

## 1. Context and objective

Campaign `002-galaxys-most-wanted` already has a complete functional contract, data model,
visual identity, source datasets and theme tokens, but no implementation. Features 005 and 010
built the shared run-detail view around the campaign 001 and 004 definitions, and feature 012
added validated run creation gated to campaigns that already have a run detail (D-49). That gate
leaves campaign 002 without a creation path.

This feature delivers the missing campaign 002 slice: entry and review of a 002 run, the five
ordered scenarios, result recording and reversion, the Expert final defeat, the units economy and
market cards, Headhunter tracking, galactic artifacts, the cards collection, evasion counters,
Power Gem control, Expert eliminated players, preview demos, and the expansion of the playable set
so `Nueva partida` can create 002 runs. Creation itself stays unchanged: the feature 012 form,
canonical identifier and counter infrastructure are reused (D-51, D-52, D-53).

The screen reuses the persistence, lifecycle, retry and tab-sync contracts of feature 004, the
shared detail layout of features 005 and 010, the theme and tokens of feature 003, the single
development preview page of feature 007 and the creation flow of feature 012. It introduces no
router, no runtime dependency, no second persistence mechanism and no generic campaign engine.

## 2. Needs

### Users / actors

- Marvel Champions LCG player continuing a campaign 002 run with 1–4 players.
- Player group playing Normal or Expert campaign difficulty, tracking group units, individual
  purchases, the Headhunter, artifacts and the Power Gem.
- System that enforces the campaign 002 rules without reinterpreting the campaign contract.
- Player starting a new campaign 002 run from `Nueva partida`.
- Developer reviewing the screen through the development preview with a seeded run.

### User stories

- **US1 (P1)**: Enter and review a stored campaign 002 run with its five scenarios.
- **US2 (P1)**: Record results, complete the campaign, record the final defeat, retry and revert
  scenarios.
- **US3 (P1)**: Earn group units and spend them per player on market cards.
- **US4 (P2)**: Track Headhunter defeats and read the cumulative encounter set.
- **US5 (P1)**: Record evasion counters and control the Power Gem.
- **US6 (P2)**: Manage galactic artifacts and the cards in the collection.
- **US7 (P2)**: Mark eliminated players in Expert difficulty.
- **US8 (P1)**: Create a campaign 002 run and verify the screen through the preview.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Enter and review a campaign 002 run (Priority: P1)

The player activates `Entrar` on a 002 run and sees the themed header, the run summary and the five
ordered campaign 002 scenarios with their source Spanish labels.

**Why this priority**: A stored 002 run currently opens an unsupported state. The first product
value is opening the correct campaign without mutating it.

**Independent Test**: Seed one 002 run, activate `Entrar`, verify the header, summary and the five
002 scenario rows, compare the stored run before and after, then activate `Volver`.

**Acceptance Scenarios**:

1. **Given** a stored 002 run, **When** the player activates `Entrar`, **Then** the detail view
   opens for that run and no stored field changes.
2. **Given** the detail view is open, **When** the player reads the scenario list, **Then** the
   labels `Hermandad de los Badoon`, `Infiltrados en el museo`, `Huida del museo`, `Nébula` and
   `Ronan el Acusador` appear in campaign order.
3. **Given** the detail view is open, **When** the player activates `Volver`, **Then** the run
   selection for campaign 002 reappears.
4. **Given** a campaign without a scenario definition, **When** a run for that campaign is opened,
   **Then** an explicit unsupported state is shown instead of another campaign's labels.
5. **Given** a terminal 002 run, **When** the detail view opens, **Then** the run is presented
   read-only.

### User Story 2 — Record results, complete the campaign and handle defeat (Priority: P1)

The player marks the current scenario successful, advances to the next scenario, completes the
campaign after the fifth success, records the final defeat, retries a failed final scenario and
reverts a scenario when the group corrects a result.

**Why this priority**: Progression is the backbone of the run; the 002 economy and reversion rules
depend on correct scenario status transitions.

**Independent Test**: Seed a 002 run, mark scenarios successful in order, complete the campaign,
then repeat with an Expert and a Normal final defeat and with a scenario reversion.

**Acceptance Scenarios**:

1. **Given** a `CURRENT` scenario 1–4, **When** the player marks it successful, **Then** it becomes
   `SUCCESSFUL` and the next scenario becomes `CURRENT`.
2. **Given** `scenario5` is `CURRENT`, **When** the player marks it successful, **Then** the run
   becomes `COMPLETED` and `endDate` is the current date.
3. **Given** an Expert run with `scenario5` `CURRENT`, **When** the player records the defeat,
   **Then** `scenario5` becomes `FAILED`, the run becomes `LOST` and `endDate` is set.
4. **Given** a Normal run with `scenario5` `CURRENT`, **When** the player records the defeat,
   **Then** `scenario5` becomes `FAILED`, the run stays `IN_PROGRESS` and `endDate` stays null.
5. **Given** a `FAILED` scenario, **When** the player retries it, **Then** it becomes `CURRENT`
   with its entered data preserved.
6. **Given** an `IN_PROGRESS` run whose last `SUCCESSFUL` scenario is followed by a `CURRENT`
   scenario, **When** the player chooses `Reabrir escenario` and confirms, **Then** the reopened
   scenario becomes `CURRENT` with its campaign-specific data preserved and the following scenario
   becomes `PENDING` with its campaign-specific data reset.
7. **Given** an `IN_PROGRESS` run with a `SUCCESSFUL` scenario, **When** the player chooses
   `Revertir a pendiente` and confirms, **Then** that scenario and every later scenario return to
   `PENDING` with their campaign-specific data reset, and the reverted scenario becomes `CURRENT`
   so the run can be replayed.

### User Story 3 — Earn and spend units on market cards (Priority: P1)

The player records the units earned in scenarios 1–4, sees the group total, and each player spends
their own available units on market cards without exceeding them.

**Why this priority**: The units economy is the defining campaign 002 mechanic and drives most
scenario data.

**Independent Test**: Play scenarios 1–2 successfully with different unit rewards, purchase cards
for one and two players, attempt an unaffordable purchase, revert a scenario and verify the guard
and the refund.

**Acceptance Scenarios**:

1. **Given** successful scenarios 1–4, **When** the player reads the unit summary, **Then** each
   player's total earned units equal the sum of the successful scenarios' `earnedUnits`.
2. **Given** an Expert scenario where a player is marked eliminated, **When** the totals are
   computed, **Then** that player's total excludes the scenario's units while the other players
   include them.
3. **Given** a player with available units, **When** the player purchases a market card, **Then**
   the card joins `purchasedMarketCards`, the spent and available values recompute and the card is
   disabled for every other player.
4. **Given** a card whose cost exceeds the player's available units, **When** the player attempts
   the purchase, **Then** the card is not inserted and an error explains the missing units.
5. **Given** a purchased card, **When** the player removes it, **Then** the card returns to the
   global pool and the available units are restored.
6. **Given** a manual reduction of `earnedUnits` that would leave any player negative, **When** the
   player confirms it, **Then** the change is blocked with an error.

### User Story 4 — Track the Headhunter (Priority: P2)

The player records whether the Headhunter was defeated in each scenario and reads the cumulative
encounter set for the next scenario.

**Why this priority**: The rule is informational but easy to get wrong, and it is part of the
campaign log.

**Independent Test**: Seed a 002 run, toggle the Headhunter checkbox across scenarios 1–4 and 5,
and verify the derived count and encounter set thresholds.

**Acceptance Scenarios**:

1. **Given** scenarios 1–4, **When** the player toggles `¿Ha sido derrotado el Cazador de cabezas?`,
   **Then** the value is stored for that scenario and the derived count recomputes.
2. **Given** `scenario5`, **When** the player toggles the same checkbox, **Then** it is stored as an
   informational record and does not change the count.
3. **Given** a derived count of 0, 1, 2, 3 and 4, **When** the encounter set is shown, **Then** the
   cumulative cards match the campaign table, including `FUGITIVE_RECOVERY` at 4.
4. **Given** a scenario reverted to `PENDING`, **When** the count recomputes, **Then** that
   scenario's Headhunter value returns to false.

### User Story 5 — Record evasion counters and control the Power Gem (Priority: P1)

The player records the evasion counters while scenario 4 is current and assigns the Power Gem
controller; scenario 5 shows the derived Pincer Maneuver threat.

**Why this priority**: Both values gate progression and scenario 5 setup.

**Independent Test**: Move scenario 4 to `CURRENT`, record counters, assign the Power Gem, mark
scenario 4 successful, read the scenario 5 threat, then revert scenario 4 and verify the resets.

**Acceptance Scenarios**:

1. **Given** `scenario4` is `CURRENT` and the counters are empty, **When** the player attempts to
   mark it successful, **Then** the change is blocked with an error.
2. **Given** `scenario4` is `CURRENT`, **When** the player records counters outside 0–3, **Then**
   the stored value is clamped to 0 or 3.
3. **Given** `scenario4` is `SUCCESSFUL` with counters 2 and `scenario5` is `CURRENT`, **When** the
   player reads the scenario 5 summary, **Then** `Amenaza en Pincer Maneuver` shows 1.
4. **Given** `scenario4` is `CURRENT`, **When** the player assigns the Power Gem, **Then** the
   dropdown is enabled and the hero name is stored.
5. **Given** `scenario4` reverts from `CURRENT` to `PENDING`, **When** the detail re-renders,
   **Then** the Power Gem dropdown is disabled and its value is null.

### User Story 6 — Manage artifacts and the collection (Priority: P2)

The player records galactic artifacts in the global victory display and the cards removed from
player decks.

**Why this priority**: Both lists are campaign log data with uniqueness and validation rules, but
they do not gate progression.

**Independent Test**: Add artifacts 6–9 and one attachment, attempt a duplicate, add and trim
collection cards, remove entries, and verify the stored lists.

**Acceptance Scenarios**:

1. **Given** the artifact dropdown, **When** it opens, **Then** only victory side-scheme artifacts
   (setNumbers 6–9) appear and artifacts already in the display are disabled.
2. **Given** an artifact already in the display, **When** the player selects it again, **Then** the
   duplicate is rejected.
3. **Given** a collection entry with surrounding spaces, **When** the player saves it, **Then** the
   stored value is trimmed; an empty trimmed value is rejected.
4. **Given** a stored artifact or collection card, **When** the player removes it, **Then** it leaves
   the list and the artifact returns to the dropdown.
5. **Given** a terminal run, **When** the detail opens, **Then** both lists are read-only.

### User Story 7 — Mark eliminated players in Expert (Priority: P2)

In Expert difficulty, the player marks which players were eliminated in scenarios 1–4 so their unit
rewards are excluded.

**Why this priority**: It changes the unit calculation but only applies to Expert runs.

**Independent Test**: Seed an Expert 002 run, mark a player eliminated in a successful scenario and
verify that player's totals; repeat in Normal and verify the control is hidden.

**Acceptance Scenarios**:

1. **Given** an Expert run, **When** a scenario 1–4 is `CURRENT`, **Then** a checkbox group labelled
   with the active hero names is shown for `Jugadores eliminados`.
2. **Given** a Normal run, **When** the detail opens, **Then** the eliminated-players control is not
   rendered and the stored list stays empty.
3. **Given** an eliminated player in a successful scenario, **When** the totals recompute, **Then**
   that player's earned units exclude the scenario's units.
4. **Given** a scenario reverted to `PENDING`, **When** the detail re-renders, **Then** its
   eliminated-players list is empty.

### User Story 8 — Create a campaign 002 run and review the preview (Priority: P1)

The player starts a 002 run from `Nueva partida`, lands on its detail, and the developer can review
representative 002 states in the development preview.

**Why this priority**: Without creation the campaign remains unreachable from the production flow,
and without preview states the screen cannot be reviewed efficiently.

**Independent Test**: From campaign 002, activate `Nueva partida`, complete the form, verify the
created run and its default campaign data, reload, then open the preview demos.

**Acceptance Scenarios**:

1. **Given** campaign 002 is selected, **When** the run list renders, **Then** `Nueva partida` is
   enabled and the unavailable message is absent.
2. **Given** a valid creation form, **When** the player creates the run, **Then** the canonical
   identifier uses `002-{heroeId}-{aspect}-{NNN}` and the detail view opens.
3. **Given** a newly created run, **When** the stored data is read, **Then** scenario 1 is `CURRENT`,
   scenarios 2–5 are `PENDING`, and all campaign-specific fields hold their defaults.
4. **Given** the development preview, **When** it opens, **Then** campaign 002 demos cover an early
   run, an Expert run with units and purchases, and a terminal run.
5. **Given** any created or seeded 002 run, **When** it is duplicated or exported and re-imported,
   **Then** the campaign-specific data is preserved and identifiers stay canonical.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 002 (`specs/campaigns/002-galaxys-most-wanted/spec.md`), its data contract
(`specs/campaigns/002-galaxys-most-wanted/data_spec.md`), the common contracts
(`specs/campaigns/data_spec.md`, `specs/campaigns/visual_spec.md`) and the source datasets own the
rules. This feature owns the 002 implementation of the shared detail view and the campaign-specific
controls. If a sentence below restates a rule, the campaign, common or referenced feature artifact
wins.

| Area | Authoritative reference | Delta owned by this feature |
|---|---|---|
| Scenario order, keys and labels | Campaign 002 `data_spec.md`; `.sources/data/campaigns/002-galaxys-most-wanted/campaignData.json` | Typed 002 definition, registry lookup and rendered labels |
| Progression, completion and final defeat | `002 FR-1`–`002 FR-3`, `002 FR-19a`; common progression and retry | Result, defeat, retry and reset controls for 002 |
| Units and market cards | `002 FR-4`–`002 FR-12b`; `marketCardsData.json` | Derived unit displays, purchase, refund and guard |
| Headhunter | `002 FR-13`–`002 FR-16` | Checkbox, derived count and encounter-set summary |
| Evasion counters | `002 FR-16a`, `002 FR-16b` | Scenario 4 input and scenario 5 derived threat |
| Galactic artifacts and collection | `002 FR-17`–`002 FR-19`, `002 FR-24`; `galacticArtifactsData.json` | Victory-display list, dropdown and collection list |
| Power Gem | `002 FR-20`–`002 FR-23` | Gating, preservation and reset behaviour |
| Expert eliminated players | `002 FR-12` | Checkbox group and unit exclusion |
| Detail foundation, HP, aspects, notes, lifecycle, sync | Features 005 and 010; feature 004 `F004-FR-006`, `F004-FR-033` | 002 reuse without a second mechanism |
| Theme, layout and preview | Feature 003; campaign 002 `visual_spec.md`; feature 007 D-29/D-30 | Additive 002 preview demos |
| Creation and canonical identifiers | Feature 012 `F012-FR-001`–`F012-FR-078`; D-48–D-53 | Playable-set expansion and 002 creation defaults |

### Entry and scenario definitions

- **F013-FR-001**: WHEN the player activates `Entrar` on a stored campaign 002 run, THE SYSTEM SHALL
  open the detail view for that run WITHOUT changing its status, dates, scenarios or players
  (feature 004 `F004-FR-006`).
- **F013-FR-002**: THE SYSTEM SHALL offer a `Volver` action that returns to run selection for
  campaign 002.
- **F013-FR-003**: THE SYSTEM SHALL keep the selected campaign and open run in ephemeral application
  state only; no router, URL deep link or browser history entry is introduced (D-20).
- **F013-FR-004**: WHEN the detail view opens, THE SYSTEM SHALL load the run by ID and show skeleton
  placeholders; IF loading fails, THEN THE SYSTEM SHALL show an error state with `Reintentar`; IF the
  run no longer exists, THEN THE SYSTEM SHALL show a not-found state with `Volver` (D-03).
- **F013-FR-005**: THE SYSTEM SHALL render the themed campaign header with campaign name, cover or
  placeholder, and the run summary: start date, player count, campaign difficulty and status
  (feature 003 `RV-8`).
- **F013-FR-006**: THE SYSTEM SHALL show run status with the labels `En curso`, `Completada`,
  `Abandonada` and `Derrotada` for `IN_PROGRESS`, `COMPLETED`, `ABANDONED` and `LOST`.
- **F013-FR-007**: THE SYSTEM SHALL display the five campaign 002 scenarios in this order and with
  these labels: `scenario1` as `Hermandad de los Badoon`, `scenario2` as
  `Infiltrados en el museo`, `scenario3` as `Huida del museo`, `scenario4` as `Nébula`, and
  `scenario5` as `Ronan el Acusador`, sourced from `campaignData.json`.
- **F013-FR-008**: THE SYSTEM SHALL show scenario status with the labels `Superado`, `Actual`,
  `Pendiente` and `Fallido` for `SUCCESSFUL`, `CURRENT`, `PENDING` and `FAILED`.
- **F013-FR-009**: IF a stored run belongs to a campaign without a scenario definition, THEN THE
  SYSTEM SHALL show an explicit unsupported state with `Volver` and SHALL NOT render another
  campaign's scenario labels or editing controls.
- **F013-FR-010**: IF a stored 002 run contains a missing, duplicated or unknown scenario key, THEN
  THE SYSTEM SHALL report the inconsistency and SHALL NOT reinterpret or silently drop stored data.
- **F013-FR-011**: THE SYSTEM SHALL NOT offer a success action for a `PENDING` or `FAILED` scenario;
  a `FAILED` scenario must be retried first.

### Progression, defeat, retry, reversion and lifecycle

- **F013-FR-012**: WHEN a `CURRENT` scenario is marked successful, THE SYSTEM SHALL set it to
  `SUCCESSFUL` and the next scenario to `CURRENT` (`002 FR-2`).
- **F013-FR-013**: WHEN `scenario5` is marked successful, THE SYSTEM SHALL set the run status to
  `COMPLETED` and `endDate` to the current date (`002 FR-3`).
- **F013-FR-014**: THE SYSTEM SHALL offer a defeat action only for `scenario5` while it is `CURRENT`;
  no defeat action is offered for scenarios 1–4.
- **F013-FR-015**: WHEN `scenario5` is marked as defeated in an `EXPERT` run, THE SYSTEM SHALL set it
  to `FAILED`, set the run status to `LOST` and set `endDate` to the current date (`002 FR-19a`).
- **F013-FR-016**: WHEN `scenario5` is marked as defeated in a `NORMAL` run, THE SYSTEM SHALL set it
  to `FAILED`, SHALL keep the run `IN_PROGRESS` and SHALL keep `endDate` null (common retry rule).
- **F013-FR-017**: WHEN a `FAILED` scenario is retried, THE SYSTEM SHALL set it back to `CURRENT`,
  SHALL keep the run `IN_PROGRESS` and SHALL preserve the scenario's entered data (common retry
  rule).
- **F013-FR-018**: WHILE the run is `IN_PROGRESS`, THE SYSTEM SHALL offer `Reabrir escenario` only
  for the last `SUCCESSFUL` scenario and `Revertir a pendiente` for any `SUCCESSFUL` scenario; a
  terminal run SHALL offer neither action (common lifecycle).
- **F013-FR-019**: WHEN `Reabrir escenario` is confirmed, THE SYSTEM SHALL set the scenario to
  `CURRENT`, preserve its campaign-specific data, and set any later `CURRENT` or `FAILED` scenario
  to `PENDING` with its campaign-specific data reset; `endDate` SHALL remain null (`002 FR-22`,
  common reversion).
- **F013-FR-020**: WHEN `Revertir a pendiente` is confirmed, THE SYSTEM SHALL set the scenario and
  every later scenario to `PENDING` with their campaign-specific data reset and then set the
  reverted scenario to `CURRENT`; for each reset scenario it SHALL set `earnedUnits` to `0`
  (scenarios 1–4), `headhunterDefeated` to `false`, `evasionCounters` to `null` (`scenario4`) and
  `eliminatedPlayers` to `[]` (scenarios 1–4), SHALL clear `endingHp`, and SHALL reset
  `hasPowerGemControl` to `null` when `scenario4` is reset; the automatic cascade SHALL be exempt
  from the units reduction guard (`002 FR-7`, common reversion). The same resets SHALL apply when a
  scenario transitions from `CURRENT` to `PENDING` outside the explicit cascade, for example when
  the run is abandoned (`002 FR-23`, common reversion).
- **F013-FR-021**: WHEN the run is reopened from `COMPLETED` or `LOST`, THE SYSTEM SHALL set the last
  scenario to `CURRENT`; WHEN it is reopened from `ABANDONED`, THE SYSTEM SHALL set the first
  non-successful scenario to `CURRENT`; `endDate` SHALL be cleared (common lifecycle).
- **F013-FR-022**: THE SYSTEM SHALL offer `Abandonar` only for `IN_PROGRESS` runs and `Reabrir` only
  for terminal runs, reusing the feature 004 lifecycle rules.
- **F013-FR-023**: WHILE the run is `COMPLETED`, `ABANDONED` or `LOST`, THE SYSTEM SHALL disable
  result, retry, reset, unit, market, Headhunter, evasion, artifact, collection, Power Gem and
  eliminated-player controls while keeping `Volver` and the allowed status action available.
- **F013-FR-024**: WHEN another tab changes the open run, THE SYSTEM SHALL reload the detail view and
  recompute its read-only and derived state (feature 004 tab synchronization).
- **F013-FR-025**: IF persisting a result, retry, reset, purchase, refund or campaign field fails,
  THEN THE SYSTEM SHALL surface the error, SHALL NOT report the change as saved, SHALL keep the
  previous state and SHALL allow retry (feature 004 `F004-FR-033`).

### Units and market cards

- **F013-FR-026**: THE SYSTEM SHALL derive each player's `totalUnitsEarned` as the sum of
  `earnedUnits` for scenarios 1–4 in `SUCCESSFUL` status (`002 FR-5`).
- **F013-FR-027**: WHILE the campaign difficulty is `EXPERT`, THE SYSTEM SHALL exclude from a
  player's `totalUnitsEarned` every successful scenario whose `eliminatedPlayers` contains that
  player's number; WHILE it is `NORMAL`, THE SYSTEM SHALL compute the same total for all players
  (`002 FR-5`, `002 FR-12`).
- **F013-FR-028**: THE SYSTEM SHALL derive each player's `unitsSpent` as the sum of the `unitCost`
  values of that player's `purchasedMarketCards`, looked up in `marketCardsData.json`
  (`002 FR-9`).
- **F013-FR-029**: THE SYSTEM SHALL derive each player's `availableUnits` as
  `totalUnitsEarned - unitsSpent` and SHALL show `Unidades totales conseguidas`,
  `Unidades consumidas` and `Unidades disponibles` as read-only values (`002 FR-4`).
- **F013-FR-030**: WHILE a scenario 1–4 is `CURRENT`, `SUCCESSFUL` or `FAILED`, THE SYSTEM SHALL
  allow editing its `earnedUnits` as a non-negative integer, overriding the common scenario record
  lock; in `PENDING` the field SHALL NOT be editable (`002 FR-6`).
- **F013-FR-031**: `scenario5` SHALL NOT have an `earnedUnits` field (`002 FR-8`).
- **F013-FR-032**: WHEN the player manually reduces `earnedUnits` and that would leave any player's
  `availableUnits` negative, THE SYSTEM SHALL block the change and show
  `No puedes reducir las unidades conseguidas: algún jugador tendría unidades disponibles negativas.`
  (`002 FR-11`).
- **F013-FR-033**: THE SYSTEM SHALL exempt the automatic `SUCCESSFUL` to `PENDING` reversion from the
  reduction guard; if a player's `availableUnits` becomes negative, purchases SHALL stay blocked
  until the player removes market cards (`002 FR-7`).
- **F013-FR-034**: WHEN the player opens the market card dropdown for a player, THE SYSTEM SHALL list
  the cards from `marketCardsData.json` and SHALL disable cards already in any player's
  `purchasedMarketCards` (`002 FR-12b`).
- **F013-FR-035**: WHEN a player attempts to add a market card whose `unitCost` exceeds their
  `availableUnits`, THE SYSTEM SHALL block the purchase, SHALL NOT insert the card and SHALL show an
  error (`002 FR-10`).
- **F013-FR-036**: THE SYSTEM SHALL show the selected card's `unitCost` as a read-only value and SHALL
  label the list `Cartas del Mercado en el mazo`.
- **F013-FR-037**: WHEN the player removes a purchased market card while the run is not terminal, THE
  SYSTEM SHALL remove it from that player's list, SHALL return it to the global pool and SHALL
  recompute `unitsSpent` and `availableUnits` without altering `earnedUnits` (`002 FR-9`).
- **F013-FR-038**: THE SYSTEM SHALL read card names and costs from the transcribed
  `marketCardsData.json` as the single source of truth; a later cost correction SHALL recompute
  existing runs at load, leaving purchased cards untouched and requiring refunds when a player's
  available units become negative.

### Headhunter

- **F013-FR-039**: THE SYSTEM SHALL show the checkbox `¿Ha sido derrotado el Cazador de cabezas?` in
  scenarios 1–4 and in scenario 5, where the scenario 5 value is informational only
  (`002 FR-13`).
- **F013-FR-040**: THE SYSTEM SHALL derive `headhunterDefeatCount` at runtime as the number of true
  values in scenarios 1–4, SHALL NOT persist the count and SHALL exclude scenario 5
  (`002 FR-14`).
- **F013-FR-041**: WHEN the derived count changes, THE SYSTEM SHALL show the cumulative encounter set:
  `HEADHUNTER` always; `ON_THE_HUNT` at >= 1; `DEAD_TO_RIGHTS` at >= 2; `HEADHUNTERS_HENCHMAN` at
  >= 3; and `FUGITIVE_RECOVERY` at >= 4, with the labels `El Cazador de cabezas (siempre presente)`,
  `De cacería`, `Culpable de un delito`, `Secuaz de cazador de cabezas` and `Captura de fugitivos`
  (`002 FR-15`, `002 FR-16`).
- **F013-FR-042**: WHEN a scenario 1–4 reverts to `PENDING`, THE SYSTEM SHALL reset its
  `headhunterDefeated` to `false` and recompute the count (`002 FR-14`).

### Evasion counters and Power Gem

- **F013-FR-043**: THE SYSTEM SHALL store `evasionCounters` only on `scenario4`, as an integer from
  0 to 3, and SHALL clamp out-of-range input to the nearest bound (`002 FR-16a`).
- **F013-FR-044**: WHILE `scenario4` is `CURRENT`, THE SYSTEM SHALL allow editing `evasionCounters`;
  WHEN it is `SUCCESSFUL` or `FAILED`, the field SHALL be read-only; WHEN it reverts to `PENDING`,
  the value SHALL reset to `null` (`002 FR-16a`, common record lock).
- **F013-FR-045**: IF `scenario4` has a null `evasionCounters`, THEN THE SYSTEM SHALL block marking it
  `SUCCESSFUL` and SHALL show
  `Registra los Contadores de Evasión antes de superar el escenario.`
  (`002 FR-16a`).
- **F013-FR-046**: THE SYSTEM SHALL label the scenario 4 control `Contadores de Evasión`.
- **F013-FR-047**: WHILE `scenario5` is `CURRENT` and `scenario4` is `SUCCESSFUL`, THE SYSTEM SHALL
  show the derived read-only value `Amenaza en Pincer Maneuver` as `3 - evasionCounters`; otherwise
  it SHALL show `—` (`002 FR-16b`).
- **F013-FR-048**: THE SYSTEM SHALL disable the `Control de la Gema del Poder` dropdown while
  `scenario4` is `PENDING`, `FAILED` or `SUCCESSFUL` (`002 FR-20`, `002 FR-22`, `002 FR-23`).
- **F013-FR-049**: WHILE `scenario4` is `CURRENT`, THE SYSTEM SHALL enable the Power Gem dropdown and
  offer the current players' hero names; the stored value SHALL be the selected hero name
  (`002 FR-21`).
- **F013-FR-050**: WHEN `scenario4` transitions from `SUCCESSFUL` to `CURRENT`, THE SYSTEM SHALL
  re-enable the dropdown and preserve the stored hero name (`002 FR-22`).
- **F013-FR-051**: WHEN `scenario4` transitions from `CURRENT` to `PENDING`, THE SYSTEM SHALL disable
  the dropdown and reset `hasPowerGemControl` to `null` (`002 FR-23`).
- **F013-FR-052**: WHEN `scenario4` is `FAILED`, THE SYSTEM SHALL keep the dropdown disabled and
  preserve the stored hero name; a retry to `CURRENT` SHALL re-enable it with the preserved value
  (campaign 002 data contract).
- **F013-FR-053**: WHEN the detail loads and `hasPowerGemControl` names a hero absent from the
  current players, THE SYSTEM SHALL treat it as `null` and SHALL persist the normalized value with
  the next campaign 002 mutation, so opening a run never triggers a write on its own (D-60).

### Galactic artifacts and collection

- **F013-FR-054**: THE SYSTEM SHALL accept only victory side-scheme artifacts (setNumbers 6–9) from
  `galacticArtifactsData.json` in `galacticArtifacts`; attachment artifacts (setNumbers 1–5) SHALL
  NOT appear in the dropdown (`002 FR-17`, `002 FR-19`).
- **F013-FR-055**: THE SYSTEM SHALL enforce global uniqueness of artifacts by `setNumber` and SHALL
  disable artifacts already present in the victory display (`002 FR-18`, `002 FR-19`).
- **F013-FR-056**: WHEN the player removes an artifact while the run is not terminal, THE SYSTEM
  SHALL remove it from `galacticArtifacts` and return it to the dropdown.
- **F013-FR-057**: THE SYSTEM SHALL store `cardsInCollection` as a list of free-text card names,
  SHALL trim leading and trailing whitespace and SHALL reject empty trimmed entries
  (`002 FR-24`).
- **F013-FR-058**: WHEN the player removes a collection entry while the run is not terminal, THE
  SYSTEM SHALL remove it from the list; no uniqueness constraint applies beyond the campaign
  contract.
- **F013-FR-059**: THE SYSTEM SHALL label the controls `Artefactos galácticos en la zona de victoria`,
  `Añadir Artefacto`, `Cartas en la Colección` and `Añadir Carta`.

### Expert eliminated players

- **F013-FR-060**: WHILE the campaign difficulty is `EXPERT`, THE SYSTEM SHALL show a
  `Jugadores eliminados` checkbox group for each scenario 1–4, labelled with the active players'
  hero names (`002 FR-12`).
- **F013-FR-061**: WHILE the campaign difficulty is `NORMAL`, THE SYSTEM SHALL hide the
  eliminated-players control and SHALL keep `eliminatedPlayers` empty.
- **F013-FR-062**: WHILE a scenario is `CURRENT`, THE SYSTEM SHALL allow editing its
  `eliminatedPlayers`; WHEN it is `SUCCESSFUL` or `FAILED`, the control SHALL be read-only; WHEN it
  reverts to `PENDING`, the list SHALL reset to `[]`. Invalid player numbers SHALL be ignored on
  load (`002 FR-12`, common record lock).
- **F013-FR-063**: WHEN a player is in a successful scenario's `eliminatedPlayers`, THE SYSTEM SHALL
  exclude that scenario's `earnedUnits` from that player's total (`002 FR-5`, `002 FR-12`).

### Creation and playability

- **F013-FR-064**: THE SYSTEM SHALL add campaign `002` to the playable campaign set so
  `Nueva partida` is enabled for 002 and the unavailable message is absent (D-49).
- **F013-FR-065**: THE SYSTEM SHALL reuse the feature 012 creation form unchanged, with the five 002
  scenario keys and no campaign-specific form field (D-51).
- **F013-FR-066**: WHEN a 002 run is created, THE SYSTEM SHALL initialize `scenario1` as `CURRENT`
  and scenarios 2–5 as `PENDING` (`002 FR-1`) and SHALL expose the campaign 002 defaults through the
  domain readers — `earnedUnits` `0`, `headhunterDefeated` `false`, `evasionCounters` `null`,
  `eliminatedPlayers` `[]`, `purchasedMarketCards` `[]`, `cardsInCollection` `[]`,
  `galacticArtifacts` `[]` and `hasPowerGemControl` `null` — without writing campaign-specific
  fields, so a created run and an imported run that omits them behave identically
  (`F013-FR-070`, D-59).
- **F013-FR-067**: WHEN a 002 run is created, THE SYSTEM SHALL allocate the canonical identifier
  `002-{heroeId}-{aspect}-{NNN}` from the first player's combination, using the persistent counter
  (D-48, D-52).
- **F013-FR-068**: WHEN the creation succeeds, THE SYSTEM SHALL open the new 002 run detail; a
  cancelled creation SHALL persist nothing and return to the run list (feature 012).
- **F013-FR-069**: THE SYSTEM SHALL preserve the campaign 002 fields when a run is duplicated or
  exported, SHALL keep the feature 004 backup wire format and schema version unchanged, and SHALL
  advance the counters from imported canonical identifiers.
- **F013-FR-070**: WHEN an imported or older 002 run omits a campaign-specific field, THE SYSTEM
  SHALL read it as its default and SHALL NOT migrate or rewrite the stored run.
- **F013-FR-071**: THE SYSTEM SHALL resolve the 002 scenario definitions through the existing
  campaign registry and SHALL keep campaigns 001 and 004 behavior unchanged.

### Presentation, preview and guardrails

- **F013-FR-072**: THE SYSTEM SHALL present all player-facing text in European Spanish, SHALL use the
  labels from the campaign 002 data contract and SHALL reuse the campaign 002 theme tokens and the
  shared detail layout.
- **F013-FR-073**: THE SYSTEM SHALL keep the layout usable at 360, 640 and 1024 pixels, with keyboard
  order, focus visibility and touch targets verified manually.
- **F013-FR-074**: THE SYSTEM SHALL add campaign 002 demos to the single development preview page,
  using the real repository, retry policy and tab synchronization; the preview SHALL remain outside
  the production entry point (D-29, D-30).
- **F013-FR-075**: THE SYSTEM SHALL NOT introduce a router, URL state, runtime dependency, second
  persistence mechanism or campaign plugin framework, and SHALL NOT change the backup wire format,
  IndexedDB schema version or PWA behavior.
- **F013-FR-076**: THE SYSTEM SHALL complete or lose the campaign only through the automatic rules of
  `F013-FR-013` and `F013-FR-015`; manual campaign completion SHALL NOT be offered (D-45).

## 5. Key entities

- **Campaign 002 Run Fields**: Optional run-level fields `cardsInCollection: string[]`,
  `galacticArtifacts: string[]` and `hasPowerGemControl: string | null`, additive to the common run.
- **Campaign 002 Player Fields**: Optional `purchasedMarketCards: PurchasedMarketCard[]` per player,
  additive to the common player.
- **Campaign 002 Scenario Fields**: Optional `earnedUnits`, `headhunterDefeated`,
  `evasionCounters` and `eliminatedPlayers` per scenario, additive to the common scenario entry.
- **Derived Unit Totals**: Runtime `totalUnitsEarned`, `unitsSpent` and `availableUnits` per player,
  never persisted.
- **Headhunter Summary**: Runtime count of scenarios 1–4 and the cumulative encounter-set list; not
  persisted.
- **Pincer Maneuver Threat**: Derived scenario 5 value `3 - evasionCounters`; not persisted.
- **Campaign Scenario Definition**: Typed entry with `key` and Spanish `name`, sourced from
  `campaignData.json`; campaign 002 defines `scenario1`–`scenario5`.
- **Market Card Catalog**: Static entries from `marketCardsData.json`, identified by `cardId` and
  carrying `unitCost`.
- **Galactic Artifact Catalog**: Static entries from `galacticArtifactsData.json`, identified by
  `setNumber` and filtered by `victory`.
- **Playable Campaign Set**: Existing constant expanded from `001`/`004` to include `002`.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every functional requirement has a test derived from an acceptance scenario, written
  before the corresponding production logic.
- **SC-002**: Entering and leaving a 002 run leaves the stored run unchanged, verified by a test.
- **SC-003**: All five scenario transitions, campaign completion, the Expert final defeat, the Normal
  final retry and scenario reversion are verified by tests.
- **SC-004**: Unit earning, spending, refund, the reduction guard and the automatic reversion
  exemption are verified for 1, 2, 3 and 4 players, including Expert elimination.
- **SC-005**: All 28 market cards are selectable, globally unique and priced from
  `marketCardsData.json`, verified by tests.
- **SC-006**: The Headhunter count and the five encounter-set thresholds are verified by tests.
- **SC-007**: Evasion counter clamping, the scenario 4 success block and the scenario 5 derived
  threat are verified by tests.
- **SC-008**: Artifact filtering (6–9 only) and global uniqueness are verified by tests.
- **SC-009**: Power Gem gating, preservation, reset and the missing-hero reset are verified by
  tests.
- **SC-010**: A created 002 run has canonical identifiers, the documented defaults and opens its
  detail, verified by an integration test plus a real-browser check.
- **SC-011**: The five 002 scenario labels and their order match `campaignData.json`, including
  `Ronan el Acusador`.
- **SC-012**: The manual responsive check passes at 360, 640 and 1024 pixels, with keyboard focus and
  touch targets verified.
- **SC-013**: Campaign 001 and 004 domain, screen and creation tests remain green.
- **SC-014**: `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` all pass,
  and no runtime dependency is added.

## 7. Assumptions

- Campaign 002 uses `scenario1`–`scenario5`; labels come from
  `.sources/data/campaigns/002-galaxys-most-wanted/campaignData.json`.
- The defeat action exists only for `scenario5`; the campaign contract defines the Expert defeat but
  not a defeat rule for scenarios 1–4, and the established 001/004 screens follow the same shape.
  A Normal final defeat is retryable through the common retry rule.
- Scenario reversion is in scope because `002 FR-7`, `002 FR-22` and `002 FR-23` depend on it; the
  reset semantics follow the common reversion contract.
- The feature 012 creation form is reused unchanged; campaign-specific fields are initialized by the
  domain and are not part of the form (D-51).
- `marketCardsData.json` and `galacticArtifactsData.json` are the source of truth for costs and
  artifact eligibility; no duplicated constants are introduced.
- The existing hero catalog provides player hero names for the Power Gem dropdown and the eliminated
  players labels.
- Imported or legacy 002 runs may omit campaign fields; missing values read as defaults, with no
  schema migration or wire-format change.
- The campaign 002 visual specification already exists; this feature applies its tokens and layout
  without a visual redesign.
- Preview demos are additive and do not change the campaign 001 and 004 demos.

## 8. Dependencies

- `specs/campaigns/002-galaxys-most-wanted/spec.md` for `002 FR-1`–`002 FR-24`.
- `specs/campaigns/002-galaxys-most-wanted/data_spec.md` for the schema, UI mapping and business
  rules.
- `specs/campaigns/002-galaxys-most-wanted/visual_spec.md` for the campaign theme and layout.
- `specs/campaigns/data_spec.md` for progression, reversion, retry, HP, aspects, notes, read mode
  and display labels.
- `.sources/data/campaigns/002-galaxys-most-wanted/` for `campaignData.json`,
  `marketCardsData.json` and `galacticArtifactsData.json`.
- `specs/003-selection-visual/` for the shared theme and tokens.
- `specs/004-run-lifecycle-and-backup/` for the repository, retry and lifecycle contracts.
- `specs/005-campaign-run-detail/` and `specs/010-campaign-004-run-detail/` for the shared detail
  screen, result and HP patterns.
- `specs/006-campaign-001-decisions/` for the existing scenario reversion pattern.
- `specs/007-run-dev-page/` for the single development preview page.
- `specs/012-campaign-run-creation/` for the creation form, playable set and canonical identifiers.

## 9. Out of scope

- Milano ship HP, repairs, title rules and final campaign victory conditions.
- Defeat actions for scenarios 1–4 and any rule not present in the campaign 002 contract.
- Manual campaign completion; completion stays automatic on `scenario5` success.
- Common run editing: player count, heroes, start date and difficulty remain immutable after
  creation; aspects continue to change per the 2026-09-18 decision.
- Changes to the creation form, the backup wire format, the IndexedDB schema version or PWA
  behavior.
- Campaigns other than 002, and any shared campaign plugin framework or generic rule engine.
- Visual refinement of feature 012 and a visual redesign of the campaign 002 contract.
- Browser routing, URL deep links and a back-stack history entry.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-04 | Navigation stays in ephemeral state; no router or URL deep links. |
| D-20 | Campaign and run selection remain in-memory and are not represented in the URL. |
| D-29, D-30 | The single development preview page hosts the 002 demos and stays out of production entry. |
| D-45 | Campaign completion is automatic on the last scenario success; no manual completion. |
| D-48 | Run identifiers use the canonical `{campaignId}-{heroeId}-{aspect}-{NNN}` format and the persistent counter. |
| D-49 | Campaign 002 becomes playable in this feature because it gains a run detail and its ordered scenarios. |
| D-51 | Creation collects only the common run data; 002 campaign fields start at their defaults. |
| D-52 | Duplication uses the same canonical identifier generator as creation. |
| D-53 | Creation validates on submit and then live; this feature does not change that flow. |

The following decisions are proposed by this specification and require developer approval before
planning:

| ID | Proposal |
|---|---|
| D-54 | Campaign 002 ships as one feature covering run detail, campaign rules and playability, because the rules mount directly on the detail and creation must open a complete screen (D-49, D-51). |
| D-55 | Only `scenario5` offers a defeat action; an Expert defeat sets the run to `LOST`, a Normal defeat leaves a retryable `FAILED`, matching `002 FR-19a` and the established 001/004 pattern. |
| D-56 | Scenario reversion is implemented in this feature because the 002 unit, Headhunter, evasion and Power Gem rules depend on it. The feature reuses the campaign 001 two-action pattern: `Reabrir escenario` (last `SUCCESSFUL` scenario, data preserved) and `Revertir a pendiente` (destructive reset, confirmation required because it can drive available units negative). |
| D-57 | Campaign 002 is added to the playable set in this feature, and its creation defaults are initialized by the domain without changing the creation form. |
| D-58 | Market card costs and artifact eligibility come from the transcribed source datasets; the feature applies the existing campaign 002 visual tokens without a visual redesign. |

### Feature 029 amendment (2026-12-17)

Earned units, the Headhunter checkbox, Scenario 4 evasion counters and Expert eliminated-player checkboxes move into the shared scenario success modal and edit only while `CURRENT`; successful rows show read-only Spanish summaries. Scenario 4 evasion validation runs on modal confirm inside the dialog without saving (the former external row block is removed); Scenario 5 has no modal options and keeps its informational pincer-threat summary in the row. Market, artifacts, units totals, collection and Power Gem controls stay unchanged. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
