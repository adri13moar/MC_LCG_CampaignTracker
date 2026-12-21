# Spec 010 — Campaign 004 Run Detail

**Feature Branch**: `010-campaign-004-run-detail`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Open campaign 004 with the same run-detail foundation campaign 001 already has, so the reputation engine and the S.H.I.E.L.D. Tech assistant can be mounted on a real screen."

Campaign 004 rules are cited as `004 FR-x` (see
`specs/campaigns/004-sinister-motives/spec.md`); this feature's own requirements use
`F010-FR-xxx`. The reference table in section 4 is the only place where both namespaces meet.

## 1. Context and objective

Campaign `004-sinister-motives` already has a complete functional contract, data model, visual
identity, source datasets and theme tokens, but it has no run detail screen. Feature 005 built
the shared detail view around campaign 001 definitions, and feature 006 added the campaign-001
decision controls. Campaign 004 is the next implementation target, and feature 009 is already
specified as a S.H.I.E.L.D. Tech assistant that needs a player panel to mount on.

This feature delivers the common run-detail slice for campaign 004: entry, the five ordered
scenarios, result recording, the Expert final defeat, the Normal retry of the final scenario,
Expert hit points, aspects, notes, lifecycle actions, read mode, tab synchronization and a
preview demo. It deliberately stops before the reputation engine, so feature 011 can implement
the calculator, the track, the milestones and the campaign assets as one coherent unit.
Without this feature, a 004 run is neither presentable nor a valid host for feature 009.

The screen reuses the persistence, lifecycle, retry and tab-sync contracts of feature 004, the
theme and tokens of feature 003, the shared detail layout of feature 005 and the single
development preview page of feature 007. It introduces no router, no runtime dependency and no
run creation flow; runs are supplied by seeds and the preview until a common creation feature
exists.

## 2. Needs

### Users / actors

- Marvel Champions LCG player continuing a campaign 004 run with 1–4 players.
- Player group using Normal or Expert campaign difficulty.
- System that enforces the common scenario progression and the campaign 004 final-defeat rule
  without reinterpreting the campaign contract.
- Developer reviewing the screen through the development preview with a seeded run.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Enter and review a campaign 004 run (Priority: P1)

The player activates `Entrar` on a 004 run and sees the themed header, the run summary and the
five ordered scenarios with their source Spanish labels.

**Why this priority**: A stored 004 run currently opens a screen that renders campaign 001
scenario names. The first product value is opening the correct campaign without mutating it.

**Independent Test**: Seed one 004 run, activate `Entrar`, verify the header, summary and five
004 scenario rows, compare the stored run before and after, then activate `Volver`.

**Acceptance Scenarios**:

1. **Given** a stored 004 run, **When** the player activates `Entrar`, **Then** the detail view opens for that run and no stored field changes.
2. **Given** the detail view is open, **When** the player reads the scenario list, **Then** the five 004 scenarios appear in campaign order with the labels from `campaignData.json`.
3. **Given** the detail view is open, **When** the player activates `Volver`, **Then** the run selection for campaign 004 reappears.
4. **Given** a campaign without a scenario definition, **When** a run for that campaign is opened, **Then** an explicit unsupported state is shown instead of another campaign's labels.
5. **Given** a terminal 004 run, **When** the detail view opens, **Then** the run is presented read-only.

### User Story 2 — Record results and complete the campaign (Priority: P1)

The player marks the current scenario successful, advances to the next scenario and completes
the campaign after the fifth success.

**Why this priority**: Scenario progression is the core purpose of the tracker and the base on
which the reputation engine will be added.

**Independent Test**: Open a fresh 004 run, mark all five scenarios successful in order and
verify the run status becomes `COMPLETED` with today's `endDate`.

**Acceptance Scenarios**:

1. **Given** `scenario1` is `CURRENT`, **When** the player records success, **Then** `scenario1` becomes `SUCCESSFUL` and `scenario2` becomes `CURRENT`.
2. **Given** `scenario5` is `CURRENT`, **When** the player records success, **Then** the run status becomes `COMPLETED` and `endDate` becomes today.
3. **Given** a scenario is `PENDING`, **When** the player looks for a result action, **Then** no success action is offered.
4. **Given** a scenario is `FAILED`, **When** the player looks for a success action, **Then** the scenario must be retried first.
5. **Given** a scenario result is being saved, **When** persistence fails, **Then** the error is reported, the previous state is kept and retry remains available.

### User Story 3 — Record the Expert final defeat and reopen the run (Priority: P1)

In an Expert run, losing the final scenario ends the campaign as `LOST`; reopening it restores
the final scenario to `CURRENT`.

**Why this priority**: The Expert defeat is the only losing campaign state campaign 004 defines
and it must not be confused with a normal retry.

**Independent Test**: Open a 004 Expert run with `scenario5` current, record defeat, verify
`LOST` and `endDate`, then reopen and verify `scenario5` is `CURRENT` and `endDate` is null.

**Acceptance Scenarios**:

1. **Given** `scenario5` is `CURRENT` in an Expert run, **When** the player records defeat, **Then** `scenario5` becomes `FAILED`, the run becomes `LOST` and `endDate` becomes today.
2. **Given** an Expert run, **When** the player inspects scenarios 1–4, **Then** no defeat action is offered for them.
3. **Given** a `LOST` 004 run, **When** the player activates `Reabrir`, **Then** the run returns to `IN_PROGRESS`, `scenario5` becomes `CURRENT` and `endDate` is null.
4. **Given** a reopened run, **When** the detail view re-renders, **Then** result, HP, aspect and notes controls are editable again.

### User Story 4 — Retry the final scenario after a Normal defeat (Priority: P1)

In a Normal run, losing the final scenario records a retryable `FAILED` scenario without ending
the campaign.

**Why this priority**: Campaign 004 explicitly keeps the Normal final defeat retryable; treating
it as `LOST` would invent a campaign rule.

**Independent Test**: Open a 004 Normal run with `scenario5` current, record defeat, verify
`FAILED` and `IN_PROGRESS`, retry, verify `CURRENT`, then win and verify `COMPLETED`.

**Acceptance Scenarios**:

1. **Given** `scenario5` is `CURRENT` in a Normal run, **When** the player records defeat, **Then** `scenario5` becomes `FAILED`, the run stays `IN_PROGRESS` and `endDate` stays null.
2. **Given** `scenario5` is `FAILED`, **When** the player looks at the scenario row, **Then** a `Reintentar` action is offered.
3. **Given** `scenario5` is `FAILED` in a Normal run, **When** the player activates `Reintentar`, **Then** `scenario5` becomes `CURRENT` and the run stays `IN_PROGRESS`.
4. **Given** the retried `scenario5` is `CURRENT`, **When** the player records success, **Then** the run becomes `COMPLETED` and `endDate` becomes today.
5. **Given** an Expert run, **When** the player inspects a non-final scenario, **Then** no retry action is offered because no defeat can be recorded there.

### User Story 5 — Track Expert hit points, aspects and notes (Priority: P2)

The player records current HP in Expert runs, changes aspects between scenarios and keeps
campaign notes.

**Why this priority**: These are common player-data rules already implemented for campaign 001;
the 004 screen must not regress them.

**Independent Test**: Open a four-player 004 Expert run, edit HP, aspects and notes, complete a
scenario and verify the stored values and `endingHp` capture.

**Acceptance Scenarios**:

1. **Given** an Expert 004 run, **When** the player views the player panel, **Then** `Vida actual` and the read-only printed HP are shown.
2. **Given** a Normal 004 run, **When** the player views the player panel, **Then** the current HP field is hidden.
3. **Given** an Expert run, **When** the player enters a value below 0 or above the printed HP, **Then** the stored value is clamped.
4. **Given** an Expert scenario becomes `SUCCESSFUL`, **When** the result is saved, **Then** each player's current HP is copied into that scenario's `endingHp`.
5. **Given** the next Expert scenario becomes `CURRENT`, **When** it is displayed, **Then** current HP is initialized from the most recent earlier successful scenario, or from printed HP when none exists.
6. **Given** the player changes an aspect or writes notes, **When** the change is saved, **Then** it is persisted immediately and the hero, player count and campaign difficulty remain immutable.
7. **Given** notes longer than 2000 characters, **When** the value is submitted, **Then** it is rejected and the previous notes are kept.

### User Story 6 — Verify the screen through the preview (Priority: P2)

The developer opens the single development preview page, selects the campaign 004 demos and
exercises the screen in a browser before the run creation form exists.

**Why this priority**: Manual responsive, keyboard and persistence checks need a reachable
screen; the preview is the established mechanism and cannot alter the production build.

**Independent Test**: Open `preview.html`, select the 004 one-player Expert demo, complete a
scenario, reload and verify the change persisted; repeat with the four-player Normal demo.

**Acceptance Scenarios**:

1. **Given** the development preview page, **When** the developer selects the 004 one-player demo, **Then** a fresh Expert run detail opens.
2. **Given** the development preview page, **When** the developer selects the 004 four-player demo, **Then** a fresh Normal run detail opens.
3. **Given** the preview is open, **When** the developer edits a value and reloads the page, **Then** the value persists through the real repository.
4. **Given** the manual review, **When** the layout is checked at 360, 640 and 1024 pixels, **Then** the screen remains usable with keyboard focus and touch targets verified.

### Edge Cases

- The requested run ID does not exist or was deleted in another tab.
- A run stores more than four players, zero players, or an unknown hero ID from corrupt data.
- A 004 run stores a missing, duplicated or extra scenario key; it is reported, not silently reinterpreted.
- A stored run belongs to a campaign without a scenario definition.
- Expert current HP is null, fractional or negative when a result is saved.
- Notes contain exactly 2000 characters or one more than 2000.
- A tab receives a sync notification while a result is being saved.
- A Normal failure is recorded on `scenario5`, then the run is abandoned; abandonment follows the common rule and returns non-successful scenarios to `PENDING`.
- A `LOST` run is reopened while `scenario5` is `FAILED`; the common reversion sets it to `CURRENT`.
- The player opens a terminal run that still contains `CURRENT` scenarios from an older state.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 004 (`specs/campaigns/004-sinister-motives/spec.md`), the common contracts
(`specs/campaigns/data_spec.md`, `specs/campaigns/visual_spec.md`) and feature 005 own the
rules. This feature owns the 004 implementation of the shared detail view. If a sentence below
restates a rule, the campaign, common or referenced feature artifact wins.

| Area | Authoritative reference | Delta owned by this feature |
|---|---|---|
| Scenario order, keys and labels | Campaign 004 `data_spec.md`; `.sources/data/campaigns/004-sinister-motives/campaignData.json` | Typed 004 definition, registry lookup and rendered labels |
| Progression and completion | `004 FR-1`, `004 FR-2`, `004 FR-3`; common scenario progression | Result actions for 004 |
| Expert final defeat and Normal retry | `004 FR-3b`; common scenario retry; D-38 | Failure action limited to `scenario5`, `LOST` versus retryable `FAILED` |
| Scenario status labels | Common data contract display labels | Shared screen alignment from `En curso`/`Derrotado` to `Actual`/`Fallido` |
| Expert HP, aspects and notes | Common data contract; feature 005 `F005-FR-017`–`F005-FR-028` | 004 reuse without rule changes |
| Lifecycle, read mode and sync | Feature 004 `F004-FR-006`, `F004-FR-033`; feature 005 `F005-FR-029`–`F005-FR-032` | 004 reuse without a second mechanism |
| Theme, layout and preview | Feature 003 `RV-8`; common visual contract; feature 007 D-29/D-30; D-40 | Additive 004 preview demos |

### Entry, header and progress

- **F010-FR-001**: WHEN the player activates `Entrar` on a stored campaign 004 run, THE SYSTEM SHALL open the detail view for that run WITHOUT changing its status, dates, scenarios or players (feature 004 `F004-FR-006`).
- **F010-FR-002**: THE SYSTEM SHALL offer a `Volver` action that returns to run selection for campaign 004.
- **F010-FR-003**: THE SYSTEM SHALL keep the selected campaign and open run in ephemeral application state only; no router, URL deep link or browser history entry is introduced (D-20).
- **F010-FR-004**: WHEN the detail view opens, THE SYSTEM SHALL load the run by ID and show skeleton placeholders; IF loading fails, THEN THE SYSTEM SHALL show an error state with `Reintentar`; IF the run no longer exists, THEN THE SYSTEM SHALL show a not-found state with `Volver` (D-03).
- **F010-FR-005**: THE SYSTEM SHALL render the themed campaign header with campaign name, cover or placeholder, and the run summary: start date, player count, campaign difficulty and status (feature 003 `RV-8`).
- **F010-FR-006**: THE SYSTEM SHALL show run status with the labels `En curso`, `Completada`, `Abandonada` and `Derrotada` for `IN_PROGRESS`, `COMPLETED`, `ABANDONED` and `LOST`.
- **F010-FR-007**: THE SYSTEM SHALL display the five campaign 004 scenarios in this order and with these labels: `scenario1` as `Hombre de Arena`, `scenario2` as `Veneno`, `scenario3` as `Mysterio`, `scenario4` as `Los Seis Siniestros`, and `scenario5` as `Duende Veneno`, sourced from `campaignData.json`.
- **F010-FR-008**: THE SYSTEM SHALL show scenario status with the labels `Superado`, `Actual`, `Pendiente` and `Fallido` for `SUCCESSFUL`, `CURRENT`, `PENDING` and `FAILED`, aligning the shared screen with the common data contract for both supported campaigns.
- **F010-FR-009**: IF a stored run belongs to a campaign without a scenario definition, THEN THE SYSTEM SHALL show an explicit unsupported state with `Volver` and SHALL NOT render another campaign's scenario labels or editing controls.
- **F010-FR-010**: IF a stored run for a supported campaign contains a missing, duplicated or unknown scenario key, THEN THE SYSTEM SHALL report the inconsistency and SHALL NOT reinterpret or silently drop stored data.
- **F010-FR-011**: THE SYSTEM SHALL NOT offer a success action for a `PENDING` or `FAILED` scenario; a `FAILED` scenario must be retried first.

### Results, progression and reversion

- **F010-FR-012**: WHEN a `CURRENT` scenario is marked successful, THE SYSTEM SHALL set it to `SUCCESSFUL` and the next scenario to `CURRENT`; WHEN the last scenario is marked successful, THE SYSTEM SHALL set the run status to `COMPLETED` and `endDate` to the current date (`004 FR-2`, `004 FR-3`).
- **F010-FR-013**: THE SYSTEM SHALL offer a defeat action only for `scenario5` while it is `CURRENT`; no defeat action is offered for scenarios 1–4 (D-38).
- **F010-FR-014**: WHEN `scenario5` is marked as defeated in an `EXPERT` run, THE SYSTEM SHALL set it to `FAILED`, set the run status to `LOST` and set `endDate` to the current date (`004 FR-3b`).
- **F010-FR-015**: WHEN `scenario5` is marked as defeated in a `NORMAL` run, THE SYSTEM SHALL set it to `FAILED`, SHALL keep the run `IN_PROGRESS` and SHALL keep `endDate` null (`004 FR-3b`, D-38).
- **F010-FR-016**: WHEN a `FAILED` scenario is retried, THE SYSTEM SHALL set it back to `CURRENT` and SHALL keep the run `IN_PROGRESS`; the campaign 004 data clearing that feature 011 performs before the replay starts is delegated to feature 011 (D-47), and shared data not owned by campaign 004 is preserved.
- **F010-FR-017**: THE SYSTEM SHALL NOT offer scenario status reversion in this feature; the `SUCCESSFUL` → `PENDING` reset (`Reiniciar escenario`) and its reputation recalculation belong to feature 011 (D-39, D-42), while `SUCCESSFUL` → `CURRENT` only occurs through the campaign lifecycle reopen (D-41).
- **F010-FR-018**: IF persisting a result or retry fails, THEN THE SYSTEM SHALL surface the error, SHALL NOT report the change as saved, SHALL keep the previous state and SHALL allow retry (feature 004 `F004-FR-033`).
- **F010-FR-019**: WHILE the run status is `COMPLETED`, `ABANDONED` or `LOST`, THE SYSTEM SHALL disable result, retry, HP, aspect and notes controls while keeping `Volver` and the allowed status action available.
- **F010-FR-020**: THE SYSTEM SHALL offer `Abandonar` only for `IN_PROGRESS` runs and `Reabrir` only for terminal runs, reusing the feature 004 lifecycle rules: reopening a `COMPLETED` or `LOST` run sets the last scenario to `CURRENT`, reopening an `ABANDONED` run sets the first non-successful scenario to `CURRENT`, and `endDate` is cleared (`F005-FR-029`, `F005-FR-030`).
- **F010-FR-021**: WHEN another tab changes the open run, THE SYSTEM SHALL reload the detail view and recompute its read-only state (feature 004 tab synchronization).

### Expert hit points, aspects and notes

- **F010-FR-022**: WHILE campaign difficulty is `EXPERT`, THE SYSTEM SHALL show a numeric `Vida actual` field for each player; WHILE it is `NORMAL`, THE SYSTEM SHALL hide that field and keep `currentHp` as null.
- **F010-FR-023**: THE SYSTEM SHALL read each player's printed HP live from the static hero catalog by `heroeId` and SHALL show it as read-only base HP.
- **F010-FR-024**: WHEN current HP is set below 0, THE SYSTEM SHALL store 0; WHEN it exceeds the printed HP, THE SYSTEM SHALL store the printed HP; IF current HP is null or not an integer in an `EXPERT` run when a result is saved, THEN THE SYSTEM SHALL reject the save and show an error.
- **F010-FR-025**: WHEN a scenario becomes `SUCCESSFUL` in an `EXPERT` run, THE SYSTEM SHALL copy each player's current HP into `scenarios[key].endingHp[playerNumber]` (common ending HP capture).
- **F010-FR-026**: WHEN a scenario becomes `CURRENT` in an `EXPERT` run, THE SYSTEM SHALL initialize each player's current HP from the most recent earlier `SUCCESSFUL` scenario with stored `endingHp`, or from printed HP when none exists.
- **F010-FR-027**: THE SYSTEM SHALL show stored ending HP for completed scenarios in `EXPERT` runs and SHALL omit it in `NORMAL` runs.
- **F010-FR-028**: THE SYSTEM SHALL show an aspect selector for each player with the labels `Liderazgo`, `Justicia`, `Protección`, `Agresividad` and `Masacrismo` in aspect catalog order, SHALL allow aspect changes in both difficulties, SHALL persist them immediately, and SHALL NOT allow hero, player count or difficulty changes from this view (developer decision 2026-09-18; common data contract).
- **F010-FR-029**: THE SYSTEM SHALL provide a `Notas de campaña` textarea accepting at most 2000 characters, SHALL persist its value as optional run data and SHALL preserve it in duplication and backup flows without changing the feature 004 wire format.
- **F010-FR-030**: IF notes exceed 2000 characters, THEN THE SYSTEM SHALL reject the value, show an error and keep the previous notes.

### Presentation, preview and guardrails

- **F010-FR-031**: THE SYSTEM SHALL present all player-facing text in European Spanish, SHALL reuse the campaign 004 visual tokens and the shared theme, and SHALL keep the layout usable at 360, 640 and 1024 pixels.
- **F010-FR-032**: THE SYSTEM SHALL add campaign 004 demos to the single development preview page defined by feature 007, using the real repository, retry policy and tab synchronization; the preview SHALL remain outside the production entry point (D-29, D-30, D-40).
- **F010-FR-033**: THE SYSTEM SHALL NOT introduce a router, URL state, runtime dependency, second persistence mechanism or campaign plugin framework, and SHALL keep campaign 001 behavior unchanged except for the shared display-label alignment in `F010-FR-008` and `F010-FR-028`.
- **F010-FR-034**: THE SYSTEM SHALL resolve scenario definitions through an explicit campaign registry and SHALL keep the existing campaign 001 definition and its tests authoritative for campaign 001.

## 5. Key entities

- **Campaign Scenario Definition**: Typed entry with `key` and Spanish `name`, sourced from the campaign's transcribed `campaignData.json`; campaign 004 defines `scenario1`–`scenario5`.
- **Scenario Definition Registry**: Ephemeral lookup from `campaignId` to an ordered scenario definition, used by the shared detail view.
- **Scenario Progress Entry**: Existing `scenario1`–`scenario5` record holding `status` and, in Expert, `endingHp`; no new persisted field is introduced by this feature.
- **Failure Policy**: Campaign-specific rule deciding whether a recorded defeat becomes `LOST` or a retryable `FAILED`; campaign 001 allows only the Expert final defeat, campaign 004 adds the Normal final retry.
- **Run Detail View State**: Ephemeral state holding the selected campaign and open run; not persisted and not represented in the URL.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every functional requirement has a test derived from an acceptance scenario, written before the corresponding production logic.
- **SC-002**: Entering and leaving a 004 run leaves the stored run unchanged, verified by a test.
- **SC-003**: All five 004 scenario transitions, campaign completion, the Expert final defeat and the Normal final retry are verified by tests.
- **SC-004**: Expert HP capping, rejection, `endingHp` capture and next-scenario initialization are verified for 1, 2, 3 and 4 players.
- **SC-005**: The five 004 scenario labels and their order match `campaignData.json`, including `Duende Veneno`.
- **SC-006**: The manual responsive check passes at 360, 640 and 1024 pixels, with keyboard focus and touch targets verified.
- **SC-007**: Terminal runs of all four statuses render read-only, and the `LOST` reopen path is verified.
- **SC-008**: Campaign 001 domain and screen tests remain green; the only accepted 001 change is the shared scenario-status and aspect label alignment.
- **SC-009**: `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` all pass, and no runtime dependency is added.

## 7. Assumptions

- Campaign 004 uses `scenario1`–`scenario5` and its labels are taken from `.sources/data/campaigns/004-sinister-motives/campaignData.json`; `scenario5` is `Duende Veneno`.
- The hero catalog is the existing static transcription and no new catalog is required.
- The feature 004 repository, retry policy, lifecycle operations and tab sync are sufficient; this feature only calls them.
- The shared detail layout, tokens and responsive rules come from features 003 and 005; no new visual spec is required for this slice.
- Run creation is specified by feature 012; the development seeds and the preview remain available for manual review.
- The preview extension is additive and does not change the two campaign 001 demos introduced by feature 007.
- The shared label alignment is a text-only correction of drift against the common data contract and feature 005; it stores no data and changes no rule.
- Feature 011 owns the reputation calculator, track, milestones, campaign assets, S.H.I.E.L.D. Tech integration and scenario-status reversion; feature 009 remains the S.H.I.E.L.D. Tech assistant contract.

## 8. Dependencies

- `specs/campaigns/004-sinister-motives/spec.md` for `004 FR-1`–`004 FR-3b`.
- `specs/campaigns/004-sinister-motives/data_spec.md` for scenario keys, labels and the common data contract extensions.
- `specs/campaigns/004-sinister-motives/visual_spec.md` for the player table, scenario cards and tokens.
- `specs/campaigns/data_spec.md` for progression, retry, HP, aspects, notes, read mode and display labels.
- `specs/004-run-lifecycle-and-backup/` for the repository, retry and lifecycle contracts.
- `specs/005-campaign-run-detail/` for the shared detail screen and its acceptance criteria.
- `specs/007-run-dev-page/` for the single development preview page.
- `.sources/data/campaigns/004-sinister-motives/` for `campaignData.json` and the hero catalog already used by the screen.
- A future feature 011 for reputation and feature 009 for the S.H.I.E.L.D. Tech assistant.

## 9. Out of scope

- The campaign 004 reputation calculator, computed reputation track, milestones, Osborn Tech, advantage aspect card, planning ahead card, community service cards, Last Ones Standing, Waking Nightmare and final reputation score (feature 011).
- The S.H.I.E.L.D. Tech assisted draft and its persistence (feature 009; integrated by feature 011).
- Scenario status reversion from `SUCCESSFUL` to `CURRENT` or `PENDING`, campaign-specific field resets and reputation recalculation (feature 011).
- Manual campaign completion; completion remains automatic on the last scenario success.
- Run creation UI; `onCreateRun` remains a callback.
- Campaigns other than 001 and 004, and any shared campaign plugin framework.
- Browser routing, URL deep links and a back-stack history entry.
- Changes to the backup wire format, IndexedDB schema version or PWA behavior.
- A themed replacement for the native confirmation dialogs.

## 10. Developer decisions applied

- **D-38**: Only `scenario5` can be recorded as failed; an Expert defeat makes the run `LOST`, while a Normal defeat stays retryable as `FAILED`. Scenarios 1–4 have no defeat action.
- **D-39**: Feature 010 owns the screen, progression, results and retry; scenario status reversion and the reputation recalculation belong to feature 011.
- **D-40**: Feature 010 extends the single `preview.html` page with campaign 004 demos instead of creating a second harness; D-29 and D-30 remain in force for the campaign 001 demos.
- **D-19**, **D-20**, **D-21**, **D-22**, **D-23**: the campaign 001 detail-slice decisions reused by the shared screen.
- **D-29**, **D-30**: one development preview page and fresh full-flow demos.
- **2026-09-18**: aspects may change between scenarios in all difficulties.

### Feature 029 amendment (2026-12-17)

Campaign 004 scenario options (calculator, community service, Waking Nightmare, Last Ones Standing and final score) move into the shared scenario success modal; `SUCCESSFUL` rows show read-only Spanish summaries. `Reiniciar escenario` and `Empezar` stay row actions outside the modal. Confirming preserves the reputation transition and milestone dialogs; the section-level reputation track, Osborn Tech and S.H.I.E.L.D. Tech keep their existing behavior. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).

### Feature 030 amendment (2026-12-17)

For Expert runs of campaign 004, the hero-panel `HP actual` becomes a read-only carried value and the shared scenario success modal captures each player's ending HP in its `HP al final` fieldset; confirming stores the ending HP and scenario result in one write and carries the HP into the next scenario, whose scenario card shows one aspect-coloured `[data-role="ending-hp-chip"]` per player with text `{heroeName}: {hp}` in ascending player-number order, coloured from the per-scenario `endingAspects` snapshot (amended by feature 037, `specs/037-expert-ending-hp-chip/spec.md`, D-181–D-183). Normal runs omit the Expert HP fieldset, and stored shape for `endingAspects` aside, behavior is unchanged except for that additive snapshot field. See `specs/030-expert-ending-hp-modal/spec.md` (D-150–D-154) and `specs/037-expert-ending-hp-chip/spec.md` (D-181–D-183).
