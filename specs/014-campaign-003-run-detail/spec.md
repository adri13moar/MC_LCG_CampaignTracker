# Spec 014 — Campaign 003 Run Detail, Narrative Flags and Playable Creation

**Feature Branch**: `014-campaign-003-run-detail`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Implement campaign 003 The Mad Titan's Shadow: run detail, narrative checkboxes and playable creation, so the fourth campaign can be played end to end."

Campaign 003 rules are cited as `003 FR-x` (see
`specs/campaigns/003-the-mad-titans-shadow/spec.md`); this feature's own requirements use
`F014-FR-xxx`. The reference table in section 4 is the only place where both namespaces meet.

## 1. Context and objective

Campaign `003-the-mad-titans-shadow` already has a complete functional contract, data model, visual
identity and theme tokens, but no implementation. Features 005, 010 and 013 built the shared run
detail around campaigns 001, 004 and 002, and feature 012 gates creation to campaigns with a run
detail (D-49). Campaign 003 remains unreachable even though its rules are the lightest of the
remaining active campaigns: nine optional narrative checkboxes across scenarios 1–4, no campaign
defeat, and completion on the fifth success.

This feature delivers the campaign 003 slice: entry and review of a 003 run, the five ordered
scenarios, result recording and retry, the nine narrative checkboxes with their campaign-specific
editability, the two-status reversion actions, preview demos, and the expansion of the playable set
so `Nueva partida` can create 003 runs. Creation itself is reused unchanged (D-51, D-52, D-53).

The screen reuses the persistence, lifecycle, retry and tab-sync contracts of feature 004, the
shared detail layout of features 005/010/013, the theme and tokens of feature 003, the single
development preview page of feature 007 and the creation flow of feature 012. It introduces no
router, no runtime dependency, no second persistence mechanism and no generic campaign engine.

## 2. Needs

### Users / actors

- Marvel Champions LCG player continuing a campaign 003 run with 1–4 players.
- Player group recording narrative campaign-log states while a scenario is current or already
  successful.
- System that enforces the 003 checkboxes and progression without inventing a defeat condition.
- Player starting a new campaign 003 run from `Nueva partida`.
- Developer reviewing the screen through the development preview with a seeded run.

### User stories

- **US1 (P1)**: Enter and review a stored campaign 003 run with its five scenarios.
- **US2 (P1)**: Record results, complete the campaign, fail and retry the final scenario, and revert
  a scenario when the group corrects a result.
- **US3 (P1)**: Record the nine narrative checkboxes with their status-dependent editability.
- **US4 (P2)**: Keep correcting narrative flags after the campaign is completed.
- **US5 (P1)**: Create a campaign 003 run and verify the screen through the preview.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Enter and review a campaign 003 run (Priority: P1)

The player activates `Entrar` on a 003 run and sees the themed header, the run summary and the five
ordered scenarios with their source Spanish labels.

**Why this priority**: A stored 003 run currently opens an unsupported state. The first product
value is opening the correct campaign without mutating it.

**Independent Test**: Seed one 003 run, activate `Entrar`, verify the header, summary and the five
003 scenario rows, compare the stored run before and after, then activate `Volver`.

**Acceptance Scenarios**:

1. **Given** a stored 003 run, **When** the player activates `Entrar`, **Then** the detail view
   opens for that run and no stored field changes.
2. **Given** the detail view is open, **When** the player reads the scenario list, **Then** the
   labels `Fauces Negras`, `Defender la Torre`, `Thanos`, `Hela` and `Loki` appear in campaign
   order.
3. **Given** the detail view is open, **When** the player activates `Volver`, **Then** the run
   selection for campaign 003 reappears.
4. **Given** a campaign without a scenario definition, **When** a run for that campaign is opened,
   **Then** an explicit unsupported state is shown instead of another campaign's labels.
5. **Given** a terminal 003 run, **When** the detail view opens, **Then** result, retry and
   reversion controls are disabled while the narrative checkboxes of successful scenarios remain
   editable (US4).
6. **Given** a stored 003 run whose scenario map is missing a key or contains an unknown key,
   **When** the detail opens, **Then** an explicit inconsistent state appears with `Volver` and no
   003 editing controls.

### User Story 2 — Record results, complete and retry (Priority: P1)

The player marks the current scenario successful, advances to the next scenario, completes the
campaign after the fifth success, records a final defeat and retries it in either difficulty, and
reverts a scenario when the group corrects a result.

**Why this priority**: Progression is the backbone of the run, and campaign 003 has no defeat
condition: a failed scenario must always be retryable.

**Independent Test**: Seed a 003 run, mark scenarios successful in order, complete the campaign,
then repeat with a Normal and an Expert final defeat and with a scenario reversion.

**Acceptance Scenarios**:

1. **Given** a `CURRENT` scenario 1–4, **When** the player marks it successful, **Then** it becomes
   `SUCCESSFUL` and the next scenario becomes `CURRENT`.
2. **Given** `scenario5` is `CURRENT`, **When** the player marks it successful, **Then** the run
   becomes `COMPLETED` and `endDate` is the current date.
3. **Given** an Expert run with `scenario5` `CURRENT`, **When** the player records the defeat,
   **Then** `scenario5` becomes `FAILED`, the run stays `IN_PROGRESS` and `endDate` stays null; the
   run never becomes `LOST` (`003 FR-5`, campaign no-defeat rule).
4. **Given** a Normal run with `scenario5` `CURRENT`, **When** the player records the defeat,
   **Then** `scenario5` becomes `FAILED` and the run stays `IN_PROGRESS`.
5. **Given** a `FAILED` scenario, **When** the player retries it, **Then** it becomes `CURRENT`
   with its narrative flags preserved (`003 FR-5`).
6. **Given** an `IN_PROGRESS` run whose last `SUCCESSFUL` scenario is followed by a `CURRENT`
   scenario, **When** the player chooses `Reabrir escenario` and confirms, **Then** the reopened
   scenario becomes `CURRENT` with its flags preserved and the following scenario becomes
   `PENDING` with its flags reset to `false`.
7. **Given** an `IN_PROGRESS` run with a `SUCCESSFUL` scenario, **When** the player chooses
   `Revertir a pendiente` and confirms, **Then** that scenario and every later scenario return to
   `PENDING` with their flags set to `false`, and the reverted scenario becomes `CURRENT`
   (`003 FR-6`, `003 FR-7`).
8. **Given** `scenario5` is `CURRENT`, **When** the detail renders, **Then** the scenario 5 result
   control is the only defeat action; no campaign-level defeat or manual completion control exists,
   and recording the defeat keeps the run `IN_PROGRESS`.

### User Story 3 — Record the narrative checkboxes (Priority: P1)

The player toggles the nine campaign-log checkboxes while their scenario is current or successful.

**Why this priority**: These flags are the only campaign-specific data in 003.

**Independent Test**: Seed a 003 run, toggle every flag in scenarios 1–4, verify the stored
booleans, lock states in `PENDING`/`FAILED`, preservation on retry, and reset on reversion.

**Acceptance Scenarios**:

1. **Given** scenarios 1–4, **When** the detail opens, **Then** the nine flags are grouped under
   their scenario with the exact Spanish labels from `data_spec.md`.
2. **Given** `scenario1` is `CURRENT`, **When** the player toggles `Cosmo añadido a la reserva`,
   **Then** `hasCosmoBeenAdded` is stored as `true`.
3. **Given** a `SUCCESSFUL` scenario, **When** the player toggles a flag, **Then** the change is
   stored (the 003 editability override).
4. **Given** `PENDING` or `FAILED` scenarios, **When** the detail renders, **Then** their flags are
   disabled; on retry the flags unlock and keep their values (`003 FR-5`).
5. **Given** a scenario reverts to `PENDING`, **When** the change is stored, **Then** each of its
   flags is stored as `false` (`003 FR-6`).
6. **Given** `scenario5`, **When** the detail renders, **Then** no narrative flags appear.
7. **Given** a run whose flags were never toggled, **When** the run is read, **Then** the flags
   render unchecked and nothing is written back.
8. **Given** two different flags in one scenario, **When** one is toggled, **Then** the other does
   not change (`003 FR-8`).

### User Story 4 — Correct flags after completion (Priority: P2)

The player reopens a completed run and still corrects the narrative flags of successful scenarios.

**Why this priority**: The 003 campaign log is corrected after the fact in real play, and the
campaign data contract explicitly keeps the checkboxes editable after the run ends.

**Independent Test**: Open a `COMPLETED` 003 run, toggle a flag in `scenario1`, verify the stored
boolean without changing the run status or `endDate`.

**Acceptance Scenarios**:

1. **Given** a `COMPLETED` run, **When** the detail opens, **Then** the narrative checkboxes of the
   successful scenarios are enabled and every other gameplay control is disabled.
2. **Given** a `COMPLETED` run, **When** the player toggles a flag, **Then** the run stays
   `COMPLETED` with the same `endDate` and the flag is stored.
3. **Given** an `ABANDONED` run, **When** the detail opens, **Then** the checkboxes of its
   successful scenarios are enabled and the reset scenarios stay disabled.
4. **Given** a `COMPLETED` run, **When** the player edits `Notas de campaña`, **Then** the notes are
   stored (the common and 003 rule that notes remain editable in every status).
5. **Given** a `COMPLETED` 003 run, **When** the detail opens, **Then** the successful scenarios'
   flags and the notes are enabled, while result, retry, reversion, HP, aspects and every other
   gameplay control are disabled.

### User Story 5 — Create a campaign 003 run and review the preview (Priority: P1)

The player starts a 003 run from `Nueva partida`, lands on its detail, and the developer can review
representative 003 states in the development preview.

**Why this priority**: Without creation the campaign remains unreachable from the production flow.

**Independent Test**: From campaign 003, activate `Nueva partida`, complete the form, verify the
created run and its defaults, reload, then open the preview demos.

**Acceptance Scenarios**:

1. **Given** campaign 003 is selected, **When** the run list renders, **Then** `Nueva partida` is
   enabled and the unavailable message is absent.
2. **Given** a valid creation form, **When** the player creates the run, **Then** the canonical
   identifier uses `003-{heroeId}-{aspect}-{NNN}` and the detail view opens.
3. **Given** a newly created run, **When** the stored data is read, **Then** scenario 1 is
   `CURRENT`, scenarios 2–5 are `PENDING`, no narrative flag is stored, and the readers expose
   `false` (D-59 pattern).
4. **Given** the development preview, **When** it opens, **Then** campaign 003 demos cover an early
   run, a mid-campaign run with flags, and a terminal run.
5. **Given** any created or seeded 003 run, **When** it is duplicated or exported and re-imported,
   **Then** the flags are preserved and identifiers stay canonical.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 003 (`specs/campaigns/003-the-mad-titans-shadow/spec.md`), its data contract
(`specs/campaigns/003-the-mad-titans-shadow/data_spec.md`), the common contracts
(`specs/campaigns/data_spec.md`, `specs/campaigns/visual_spec.md`) and the source data own the
rules. This feature owns the 003 implementation of the shared detail view and its narrative
controls. If a sentence below restates a rule, the campaign, common or referenced feature artifact
wins.

| Area | Authoritative reference | Delta owned by this feature |
|---|---|---|
| Scenario order, keys and labels | Campaign 003 `data_spec.md`; `.sources/data/campaigns/003-the-mad-titans-shadow/campaignData.json` | Typed 003 definition, registry lookup and rendered labels |
| Progression, completion and final defeat | `003 FR-1`–`003 FR-3`, campaign no-defeat rule; common progression and retry | Result, defeat, retry and reset controls for 003; policy extension |
| Narrative flags and editability | `003 FR-4`–`003 FR-8`; 003 `data_spec.md` field mapping | Optional flags, reading, mutation and terminal editability |
| Detail foundation, HP, aspects, notes, lifecycle, sync | Features 005 and 010; feature 004 | 003 reuse without a second mechanism |
| Theme, layout and preview | Feature 003; campaign 003 `visual_spec.md`; feature 007 | Additive 003 preview demos |
| Creation and canonical identifiers | Feature 012 `F012-FR-001`–`F012-FR-078`; D-48–D-53 | Playable-set expansion and 003 creation defaults |

### Entry and scenario definitions

- **F014-FR-001**: WHEN the player activates `Entrar` on a stored campaign 003 run, THE SYSTEM SHALL
  open the detail view for that run WITHOUT changing its status, dates, scenarios, players or
  narrative flags (feature 004 `F004-FR-006`).
- **F014-FR-002**: THE SYSTEM SHALL offer a `Volver` action that returns to run selection for
  campaign 003.
- **F014-FR-003**: THE SYSTEM SHALL keep navigation in ephemeral application state only; no router,
  URL deep link or browser history entry is introduced (D-20).
- **F014-FR-004**: WHEN the detail view opens, THE SYSTEM SHALL load the run by ID and show skeleton
  placeholders; IF loading fails, THEN THE SYSTEM SHALL show an error state with `Reintentar`; IF the
  run no longer exists, THEN THE SYSTEM SHALL show a not-found state with `Volver` (D-03).
- **F014-FR-005**: THE SYSTEM SHALL render the themed campaign header with campaign name, cover or
  placeholder, and the run summary: start date, player count, campaign difficulty and status
  (feature 003 `RV-8`).
- **F014-FR-006**: THE SYSTEM SHALL show run status with the labels `En curso`, `Completada`,
  `Abandonada` and `Derrotada` for `IN_PROGRESS`, `COMPLETED`, `ABANDONED` and `LOST`.
- **F014-FR-007**: THE SYSTEM SHALL display the five campaign 003 scenarios in this order and with
  these labels: `scenario1` as `Fauces Negras`, `scenario2` as `Defender la Torre`, `scenario3` as
  `Thanos`, `scenario4` as `Hela`, and `scenario5` as `Loki`, sourced from `campaignData.json`.
- **F014-FR-008**: THE SYSTEM SHALL show scenario status with the labels `Superado`, `Actual`,
  `Pendiente` and `Fallido` for `SUCCESSFUL`, `CURRENT`, `PENDING` and `FAILED`.
- **F014-FR-009**: IF a stored run belongs to a campaign without a scenario definition, THEN THE
  SYSTEM SHALL show an explicit unsupported state with `Volver` and SHALL NOT render another
  campaign's scenario labels or editing controls.
- **F014-FR-010**: IF a stored 003 run's `scenarios` map contains a missing, duplicated or unknown
  scenario key, THEN THE SYSTEM SHALL show an explicit inconsistent-run state with `Volver`, SHALL
  NOT render 003 editing controls, and SHALL NOT reinterpret, rewrite or silently drop stored data.
  The duplicate check applies to the stored key list before it is converted to a map.
- **F014-FR-011**: THE SYSTEM SHALL NOT offer a success action for a `PENDING` or `FAILED` scenario;
  a `FAILED` scenario must be retried first.

### Progression, defeat, retry, reversion and lifecycle

- **F014-FR-012**: WHEN a `CURRENT` scenario is marked successful, THE SYSTEM SHALL set it to
  `SUCCESSFUL` and the next scenario to `CURRENT` (`003 FR-2`).
- **F014-FR-013**: WHEN `scenario5` is marked successful, THE SYSTEM SHALL set the run status to
  `COMPLETED` and `endDate` to the current date (`003 FR-3`).
- **F014-FR-014**: THE SYSTEM SHALL offer a defeat action only for `scenario5` while it is `CURRENT`
  and in both campaign difficulties; no defeat action is offered for scenarios 1–4.
- **F014-FR-015**: WHEN `scenario5` is marked as defeated in either difficulty, THE SYSTEM SHALL set
  it to `FAILED`, SHALL keep the run `IN_PROGRESS`, SHALL keep `endDate` null and SHALL NEVER set the
  run to `LOST` (campaign no-defeat rule; D-62).
- **F014-FR-016**: WHEN a `FAILED` scenario is retried, THE SYSTEM SHALL set it back to `CURRENT`,
  SHALL keep the run `IN_PROGRESS` and SHALL preserve its narrative flags (`003 FR-5`).
- **F014-FR-017**: WHILE the run is `IN_PROGRESS`, THE SYSTEM SHALL offer `Reabrir escenario` only
  for the last `SUCCESSFUL` scenario and `Revertir a pendiente` for any `SUCCESSFUL` scenario.
- **F014-FR-018**: WHEN `Reabrir escenario` is confirmed, THE SYSTEM SHALL set the scenario to
  `CURRENT`, preserve its narrative flags, and set any later `CURRENT` or `FAILED` scenario to
  `PENDING` with its flags set to `false` (`003 FR-7`, common reversion).
- **F014-FR-019**: WHEN `Revertir a pendiente` is confirmed, THE SYSTEM SHALL set the scenario and
  every later scenario to `PENDING` with their flags set to `false` and then set the reverted
  scenario to `CURRENT`; the target scenario's flags are `false` (`003 FR-6`).
- **F014-FR-020**: WHEN a scenario transitions from `CURRENT` to `PENDING` outside the explicit
  reset cascade (for example when the run is abandoned), THE SYSTEM SHALL ensure its narrative flags
  read as `false` (`003 FR-6`).
- **F014-FR-021**: WHEN the run is reopened from `COMPLETED` or from an `ABANDONED` run, THE SYSTEM
  SHALL reuse the feature 004 lifecycle rules (last scenario or first non-successful scenario becomes
  `CURRENT`, `endDate` cleared) and SHALL NOT reset the flags of scenarios that stay `SUCCESSFUL`.
- **F014-FR-022**: THE SYSTEM SHALL offer `Abandonar` only for `IN_PROGRESS` runs and `Reabrir` only
  for terminal runs, reusing the feature 004 lifecycle rules.
- **F014-FR-023**: WHILE the run is terminal, THE SYSTEM SHALL disable result, retry, reversion,
  HP/aspect editing and every other gameplay control, EXCEPT the narrative flags of scenarios that
  remain `SUCCESSFUL` (`F014-FR-030`), `Notas de campaña` (`F014-FR-034`), `Volver` and the allowed
  lifecycle action (`Reabrir`).
- **F014-FR-024**: WHEN another tab changes the open run, THE SYSTEM SHALL reload the detail view and
  recompute its read-only and derived state (feature 004 tab synchronization).
- **F014-FR-025**: IF persisting a result, retry, reset or flag change fails, THEN THE SYSTEM SHALL
  surface the error, SHALL NOT report the change as saved, SHALL keep the previous state and SHALL
  allow retry (feature 004 `F004-FR-033`).

### Narrative flags

- **F014-FR-026**: THE SYSTEM SHALL model the nine flags as optional booleans on the scenario
  entries: `scenario1.hasCosmoBeenAdded`, `scenario1.hasSecurityBreachBeenAdded`,
  `scenario2.hasShawarmaBeenAdded`, `scenario2.hasBlackSwanBeenAdded`,
  `scenario2.isAvengersTowerDamaged`, `scenario3.hasZapBeenAdded`,
  `scenario3.isInfinityGauntlet1BCompleted`, `scenario4.hasNornStoneBeenAdded` and
  `scenario4.hasOdinBeenAdded`.
- **F014-FR-027**: THE SYSTEM SHALL label the nine flags, in scenario order, as listed:
  `Cosmo añadido a la reserva`; `Violación de seguridad añadida a la reserva`;
  `Shawarma añadido a la reserva`; `Cisne Negro añadido a la reserva`;
  `Torre de los Vengadores dañada`; `Calambrazo añadido a la reserva`;
  `Las Gemas del Infinito 1B completado`; `Piedra de las nornas añadida a la reserva`;
  `Odín añadido a la reserva`.
- **F014-FR-028**: THE SYSTEM SHALL render the flags grouped under their scenario and SHALL render
  no narrative flags for `scenario5`.
- **F014-FR-029**: WHEN a flag is absent, THE SYSTEM SHALL read it as `false` and render it
  unchecked WITHOUT writing a default; WHEN a flag is toggled, THE SYSTEM SHALL persist an explicit
  boolean (`003 FR-4`, 003 data contract).
- **F014-FR-030**: WHILE a scenario is `CURRENT` or `SUCCESSFUL`, THE SYSTEM SHALL allow toggling its
  flags, including after the run becomes `COMPLETED` or `ABANDONED`; WHILE it is `PENDING` or
  `FAILED`, THE SYSTEM SHALL disable the flags while preserving stored values, except when the
  transition is the reset cascade in `F014-FR-031`, which stores `false` (`003 FR-4`, `003 FR-5`,
  003 UI behavior rules; D-63).
- **F014-FR-031**: WHEN a scenario becomes `PENDING` through the reset cascade, THE SYSTEM SHALL set
  each of its flags to `false` (`003 FR-6`).
- **F014-FR-032**: WHEN a scenario is reopened from `SUCCESSFUL` to `CURRENT` or retried from
  `FAILED` to `CURRENT`, THE SYSTEM SHALL unlock its flags and keep their values (`003 FR-5`,
  `003 FR-7`).
- **F014-FR-033**: THE SYSTEM SHALL treat the flags as independent; toggling one SHALL NOT change
  another (`003 FR-8`).
- **F014-FR-034**: THE SYSTEM SHALL keep `Notas de campaña` editable for a campaign 003 run in every
  status, including terminal runs (common notes rule and 003 data contract; D-63).

### Creation and playability

- **F014-FR-035**: THE SYSTEM SHALL add campaign `003` to the playable campaign set so
  `Nueva partida` is enabled for 003 and the unavailable message is absent (D-49, D-64).
- **F014-FR-036**: THE SYSTEM SHALL reuse the feature 012 creation form unchanged, with the five 003
  scenario keys and no campaign-specific form field (D-51).
- **F014-FR-037**: WHEN a 003 run is created, THE SYSTEM SHALL initialize `scenario1` as `CURRENT`
  and scenarios 2–5 as `PENDING`, SHALL NOT write any narrative flag, and SHALL expose every flag as
  `false` through the readers (D-59 pattern).
- **F014-FR-038**: WHEN a 003 run is created, THE SYSTEM SHALL allocate the canonical identifier
  `003-{heroeId}-{aspect}-{NNN}` from the first player's combination, using the persistent counter
  (D-48, D-52).
- **F014-FR-039**: WHEN the creation succeeds, THE SYSTEM SHALL open the new 003 run detail; a
  cancelled creation SHALL persist nothing and return to the run list (feature 012).
- **F014-FR-040**: THE SYSTEM SHALL preserve the 003 flags when a run is duplicated or exported,
  SHALL keep the feature 004 backup wire format and schema version unchanged, and SHALL advance the
  counters from imported canonical identifiers.
- **F014-FR-041**: WHEN an imported or older 003 run omits a flag, THE SYSTEM SHALL read it as
  `false` and SHALL NOT migrate or rewrite the stored run.
- **F014-FR-042**: THE SYSTEM SHALL resolve the 003 scenario definitions through the existing
  campaign registry and SHALL keep campaigns 001, 002 and 004 behavior unchanged.

### Presentation, preview and guardrails

- **F014-FR-043**: THE SYSTEM SHALL present all player-facing text in European Spanish, SHALL use the
  labels from the campaign 003 data contract and SHALL reuse the campaign 003 theme tokens and the
  shared detail layout.
- **F014-FR-044**: THE SYSTEM SHALL keep the layout usable at 360, 640 and 1024 pixels, with keyboard
  order, focus visibility and touch targets verified manually.
- **F014-FR-045**: THE SYSTEM SHALL add campaign 003 demos to the single development preview page,
  using the real repository, retry policy and tab synchronization; the preview SHALL remain outside
  the production entry point (D-29, D-30).
- **F014-FR-046**: THE SYSTEM SHALL NOT introduce a router, URL state, runtime dependency, second
  persistence mechanism or campaign plugin framework, and SHALL NOT change the backup wire format,
  IndexedDB schema version or PWA behavior.
- **F014-FR-047**: THE SYSTEM SHALL complete the campaign only on the fifth success and SHALL never
  transition it to `LOST`. No manual campaign-completion action and no campaign-level defeat action
  are offered; the scenario 5 result control (`F014-FR-014`) is the only defeat action and always
  leaves the run `IN_PROGRESS` (D-45, campaign no-defeat rule).

## 5. Key entities

- **Campaign 003 Scenario Fields**: Optional booleans on `scenario1`–`scenario4` for the nine
  narrative flags; `scenario5` has none.
- **Flag Definition**: Static entry with `scenario`, `field`, `label` and scenario order; the
  campaign 003 data module owns the list and the UI iterates it.
- **Campaign 003 Scenario Definition**: Typed entry with `key` and Spanish `name`, sourced from
  `campaignData.json`; defines `scenario1`–`scenario5`.
- **Campaign Result Policy**: Existing per-campaign policy extended with
  `losesOnExpertFinalDefeat` so campaign 003 never becomes `LOST`.
- **Playable Campaign Set**: Existing constant expanded from `001`/`002`/`004` to include `003`.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every functional requirement has a test derived from an acceptance scenario, written
  before the corresponding production logic.
- **SC-002**: Entering and leaving a 003 run leaves the stored run unchanged, verified by a test.
- **SC-003**: Advancement, completion, Normal and Expert final defeat and retry are verified, and the
  run never becomes `LOST`.
- **SC-004**: All nine flags are read as absent/false, stored on toggle, disabled in `PENDING`/
  `FAILED`, preserved on retry/reopen and reset to `false` on reversion.
- **SC-005**: The five 003 labels and their order match `campaignData.json`.
- **SC-006**: Completed and abandoned runs keep their successful scenarios' flags editable and their
  notes editable, with every other gameplay control disabled.
- **SC-007**: A created 003 run has a canonical identifier, five scenario keys and no stored flags,
  and opens its detail, verified by an integration test plus a real-browser check.
- **SC-008**: Campaign 001, 002 and 004 domain, screen and creation tests remain green.
- **SC-009**: `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` all pass,
  and no runtime dependency is added.

## 7. Assumptions

- Campaign 003 uses `scenario1`–`scenario5`; labels come from
  `.sources/data/campaigns/003-the-mad-titans-shadow/campaignData.json`.
- The defeat action exists only for `scenario5`; the campaign defines no defeat condition, so a
  failed final scenario is retryable in both difficulties.
- The narrative flags are stored directly on the scenario entries, matching the 003 data contract;
  the typed views are compile-time only and never a second stored copy.
- The feature 012 creation form is reused unchanged; flags are initialized as absent (D-59 pattern).
- The campaign 003 visual specification and tokens already exist; this feature applies them without
  a visual redesign.
- Preview demos are additive and do not change the 001, 002 or 004 demos.

## 8. Dependencies

- `specs/campaigns/003-the-mad-titans-shadow/spec.md` for `003 FR-1`–`003 FR-8`.
- `specs/campaigns/003-the-mad-titans-shadow/data_spec.md` for the schema, UI mapping and rules.
- `specs/campaigns/003-the-mad-titans-shadow/visual_spec.md` for the campaign theme and layout.
- `specs/campaigns/data_spec.md` for progression, reversion, retry, HP, aspects, notes and read mode.
- `.sources/data/campaigns/003-the-mad-titans-shadow/campaignData.json` for scenario labels.
- `specs/003-selection-visual/` for the shared theme and tokens.
- `specs/004-run-lifecycle-and-backup/` for the repository, retry and lifecycle contracts.
- `specs/005-campaign-run-detail/`, `specs/010-campaign-004-run-detail/` and
  `specs/013-campaign-002-run-detail/` for the shared detail, result, retry and reversion patterns.
- `specs/007-run-dev-page/` for the single development preview page.
- `specs/012-campaign-run-creation/` for the creation form, playable set and canonical identifiers.

## 9. Out of scope

- Any campaign 003 theme redesign; the existing visual specification is applied as-is.
- Campaign defeat (`LOST`) and any campaign-level win/loss condition.
- The Infinity Stones track beyond its decorative presentation; no per-stone fields are modeled.
- Rescued allies or other source datasets not required by the 003 data contract.
- Common run editing: player count, heroes, start date and difficulty remain immutable.
- Changes to the creation form, the backup wire format, the IndexedDB schema version or PWA behavior.
- Campaigns other than 003, and any shared campaign plugin framework or generic rule engine.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-04, D-20 | Navigation stays in ephemeral state; no router or URL deep links. |
| D-29, D-30 | The single development preview page hosts the 003 demos and stays out of production entry. |
| D-45 | Completion is automatic on the last scenario success; no manual completion. |
| D-48, D-52 | 003 identifiers use the canonical format and the existing counter. |
| D-49 | Campaign 003 becomes playable in this feature because it gains a detail and ordered scenarios. |
| D-51 | Creation collects only the common run data; 003 flags start absent. |
| D-53 | Creation validation is unchanged. |

The following decisions are recorded in `specs/decisions-2026-12-10-campaign-003-run-detail.md` and
are applied by this specification and its plan:

| ID | Proposal |
|---|---|
| D-61 | Campaign 003 narrative flags are optional booleans read as `false` when absent; toggling writes an explicit boolean and reading never writes defaults back. |
| D-62 | The result policy gains `losesOnExpertFinalDefeat`; campaign 003 sets it to `false`, so an Expert final defeat is a retryable `FAILED` and `LOST` stays unreachable. |
| D-63 | Campaign 003 flag editability follows scenario status, not run status: `CURRENT`/`SUCCESSFUL` flags stay editable after `COMPLETED`/`ABANDONED`, including notes; all other terminal controls remain disabled. |
| D-64 | Campaign 003 joins the playable set; creation writes no campaign fields. |
| D-65 | Campaign 003 implements `Reabrir escenario` (last successful, flags preserved) and `Revertir a pendiente` (cascade reset), mirroring the 001/002 pattern, so `003 FR-6`/`003 FR-7` are reachable. |

### Feature 029 amendment (2026-12-17)

Campaign 003 campaign-log flags move into the shared scenario success modal and edit only while the scenario is `CURRENT` in an `IN_PROGRESS` run; successful rows show read-only Spanish summaries (`Sin registros de campaña.` when none). This supersedes D-63: flags are no longer editable after `COMPLETED`/`ABANDONED`. Row `Superado` opens the modal; reversion actions stay on successful rows. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
