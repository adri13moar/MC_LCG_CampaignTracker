# Spec 007 — Campaign 001 Run Development Preview

**Created**: 2026-11-23

**Status**: Accepted

**Input**: Developer request: "Prepare a functional campaign 001 run preview to review validations and interactions as an end user, without changing production navigation."

This feature’s requirements use the `F007-FR-xxx` namespace. Older plans and tasks
cite `FR-...` without a namespace; map them by numeric suffix.

## 1. Context and objective

Feature 006 completed the campaign-001 decision controls inside `createRunDetailScreen`, but the
only way to exercise them was the `preview.html` harness with in-memory data or the production
flow that starts at campaign selection. The production flow deliberately keeps navigation in
memory (D-20), so a refresh returns to campaign selection. Run creation is specified by feature 012;
the preview harness remains the fastest way to reach a partially played run.

The old harness exposed many preconfigured run-detail states, which made functional review depend
on picking a fixture instead of playing a run. This feature consolidates development review into a
single `preview.html` page with only the selection screens and two fresh campaign-001 runs: a
one-player Expert run and a four-player Normal run. Both use the real IndexedDB repository, the
notifying wrapper and tab synchronization, so edits, validation messages and persistence behave
exactly as they do for a player. The page is not part of the production entry point, introduces no
router and adds no runtime dependency.

## 2. Needs

### Users / actors

- Developer reviewing selection screens and the campaign-001 run detail screen in a browser.
- Developer verifying validation messages and interaction gating without creating a run first.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Open a full-flow demo directly (Priority: P1)

The developer opens the preview page and selects one of two campaign-001 runs without using run
creation.

**Why this priority**: It removes the only obstacle to end-user testing of the existing detail
screen.

**Independent Test**: Open `preview.html`, select the one-player demo and verify that the detail
screen renders a fresh Expert run stored in IndexedDB.

**Acceptance Scenarios**:

1. **Given** no demo has been seeded, **When** a detail option is selected, **Then** that run is
   written through the real repository and its detail is displayed.
2. **Given** a demo run ID already exists in IndexedDB, **When** the option is selected, **Then**
   the stored run is left untouched and displayed.
3. **Given** the page is reloaded after an edit, **When** the demo is selected again, **Then** the
   edited run is displayed from IndexedDB.
4. **Given** either demo starts with `scenario1` as `CURRENT`, **When** the player records
   successes through the campaign, **Then** all five scenarios and their campaign-001
   decisions become reachable in order without editing stored data by hand.

### User Story 2 — Review selection screens and validations (Priority: P1)

The developer can switch between campaign selection, the run selection states and the two run
details, and read validation messages without a blocking native dialog.

**Why this priority**: The preview must cover the whole menu flow while keeping functional review
of the run detail focused.

**Independent Test**: Force a save failure while editing a seeded run and verify that the Spanish
error text appears in the page status region.

**Acceptance Scenarios**:

1. **Given** the detail screen reports a validation or save error, **When** the message is
   shown, **Then** it appears in an `aria-live` status region in European Spanish.
2. **Given** only the requested preview options are rendered, **When** the toolbar is inspected,
   **Then** it contains campaign selection, the four run selection states and the two run demos,
   and no decision-focused fixtures.
3. **Given** the detail screen is mounted, **When** another option is selected, **Then** the tab
   sync subscription is disposed and no stale listener remains.

## 4. Functional requirements *(mandatory)*

- **F007-FR-001**: THE SYSTEM SHALL provide `preview.html` and `src/dev/preview.ts` as the only
  development preview entry point and SHALL remove the separate `run.html` entry point.
- **F007-FR-002**: THE SYSTEM SHALL expose exactly these preview options: campaign selection,
  `themed`, `neutral fallback`, `empty` and `load error` run selections, and the two campaign-001
  run demos. Decision-focused in-memory detail fixtures SHALL be removed.
- **F007-FR-003**: THE SYSTEM SHALL build seed runs with a pure builder and SHALL write a seed only
  when its run ID is not already present in the repository.
- **F007-FR-004**: THE SYSTEM SHALL provide exactly two fresh runs starting at `scenario1`:
  - **F007-FR-004a**: A one-player `EXPERT` campaign and `EXPERT` scenario run with
    `Spiderman (Peter Parker)` using the `PROTECTION` aspect.
  - **F007-FR-004b**: A four-player `NORMAL` campaign and `NORMAL` scenario run with
    `Iron Man` using `PROTECTION`, `Hulka` using `AGGRESSION`,
    `Pantera Negra (T'chala)` using `JUSTICE`, and `Capitana Marvel` using `LEADERSHIP`,
    in that player order.
- **F007-FR-005**: THE SYSTEM SHALL mount the unmodified `createRunDetailScreen` for both demos with
  the real IndexedDB repository, notifying wrapper and tab-sync implementation.
- **F007-FR-006**: THE SYSTEM SHALL expose a non-blocking `aria-live` status region for all
  validation and save messages in the preview instead of `window.alert` or console-only output.
- **F007-FR-007**: THE SYSTEM SHALL dispose a mounted detail screen when the preview option changes.
- **F007-FR-008**: THE SYSTEM SHALL NOT change production navigation, business rules, persisted
  data semantics, or add a runtime dependency or router.
- **F007-FR-009**: THE SYSTEM SHALL keep code, test names and documentation in English, with
  player-facing strings in European Spanish.

## 5. Key entities

- **Seed Run**: A valid campaign-001 `CampaignRun` built in development code with a fixed ID
  and a fresh start-of-campaign scenario state.
- **Seeded Detail Handle**: The mounted preview detail, exposing `load` and `dispose` so tests
  can verify lifecycle behaviour.

## 6. Success criteria

- `preview.html` shows only the requested selection screens and two full-flow demos.
- Both demos start at `scenario1`, reach all campaign-001 decisions and survive reload.
- Validation and save failures are visible in the status region.
- `npm run test:ci`, `npm run build`, `npm run lint` and `npm run lint:lang` pass.

## 7. Assumptions

- The development preview may write to the same IndexedDB origin used by the local app; the
  developer accepts that seeded runs persist until removed manually.
- Feature 006 already exposes every campaign-001 decision through
  `createRunDetailScreen`; this feature only needs to mount it.
- A fixed seed ID per demo is enough to make reload behaviour deterministic.

## 8. Dependencies

- Feature 006 (`createRunDetailScreen`, campaign-001 controls and persistence wiring).
- Campaign 001 contract (`specs/campaigns/001-the-rise-of-red-skull/`) for labels and rules.
- Feature 004 run repository, notifying wrapper and tab synchronization.
- Decision D-20 (production navigation stays in memory).

## 9. Out of scope

- Production navigation, routing, URL deep links or a replacement for run creation.
- New campaign content, campaign rules or persisted-data semantics.
- Runtime dependencies, a UI framework or snapshot tests.
- Removing the preview page from the repository; it remains a development-only entry point.

## 10. Developer decisions applied

| ID | Decision |
|---|---|
| D-29 | One development preview page; production navigation remains in-memory (D-20). |
| D-30 | Two fresh full-flow demos instead of run-creation and intermediate-state fixtures. |
| D-31 | Validation and save messages use an `aria-live` region, not a native dialog or console-only output. |
| D-32 | Run selection previews keep in-memory fixtures; only the two run-detail demos use real persistence. |
