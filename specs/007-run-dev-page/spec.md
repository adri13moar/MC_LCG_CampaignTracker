# Spec 007 — Campaign 001 Run Development Page

**Created**: 2026-11-23

**Status**: Accepted

**Input**: Developer request: "Prepare a functional campaign 001 run page to review validations and interactions as an end user, without changing production navigation."

## 1. Context and objective

Feature 006 completed the campaign-001 decision controls inside `createRunDetailScreen`, but the
only way to exercise them is the `preview.html` harness with in-memory data or the production
flow that starts at campaign selection. The production flow deliberately keeps navigation in
memory (D-20), so a refresh returns to campaign selection, and run creation is still a no-op
boundary callback.

This feature adds an isolated development page that opens the real detail screen directly on a
seeded campaign-001 run. It uses the real IndexedDB repository, the notifying wrapper and tab
synchronization, so edits, validation messages and persistence behave exactly as they do for a
player. It is not part of the production entry point and does not introduce a router or a new
runtime dependency.

## 2. Needs

### Users / actors

- Developer reviewing the campaign-001 run detail screen in a browser.
- Developer verifying validation messages and interaction gating without creating a run first.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Open a seeded run directly (Priority: P1)

The developer opens the development page and lands on a playable campaign-001 run without
using campaign selection or run creation.

**Why this priority**: It removes the only obstacle to end-user testing of the existing detail
screen.

**Independent Test**: Open `run.html` with an empty IndexedDB and verify that the detail
screen renders the default one-player Expert run and that the run is stored locally.

**Acceptance Scenarios**:

1. **Given** no run has been seeded, **When** the page loads, **Then** the default one-player
   demo is written through the real repository and its run detail is displayed.
2. **Given** a seed run ID already exists in IndexedDB, **When** the page loads, **Then** the
   stored run is left untouched and displayed.
3. **Given** a run ID is supplied as a query parameter, **When** the page loads, **Then** the
   detail screen shows that run.
4. **Given** the page is reloaded after an edit, **When** it loads again, **Then** the edited
   run is displayed from IndexedDB.

### User Story 2 — Review validations and interactions (Priority: P1)

The developer can trigger the real validation and interaction paths of the detail screen and
read their messages without a blocking native dialog.

**Why this priority**: The purpose of the page is functional review, not visual polish.

**Independent Test**: Force a save failure while editing the seeded run and verify that the
Spanish error text appears in the page status region.

**Acceptance Scenarios**:

1. **Given** the detail screen reports a validation or save error, **When** the message is
   shown, **Then** it appears in an `aria-live` status region in European Spanish.
2. **Given** the seed links are visible, **When** a different seed is selected, **Then** the
   detail screen reloads with that run and its own scenario state.
3. **Given** the detail screen is mounted, **When** the page is left, **Then** the tab-sync
   subscription is disposed exactly as in the production app.
4. **Given** either demo starts with `scenario1` as `CURRENT`, **When** the player records
   successes through the campaign, **Then** all five scenarios and their campaign-001
   decisions become reachable in order without editing stored data by hand.

## 4. Requirements *(mandatory)*

- **FR-001**: THE SYSTEM SHALL provide a development-only `run.html` entry point and a
  `src/dev/run-page-entry.ts` module that are not imported by `src/main.ts`.
- **FR-002**: THE SYSTEM SHALL accept a `runId` query parameter and SHALL default to the
  one-player Expert demo when the parameter is absent.
- **FR-003**: THE SYSTEM SHALL build seed runs with a pure builder and SHALL write a seed only
  when its run ID is not already present in the repository.
- **FR-004**: THE SYSTEM SHALL provide exactly two fresh runs starting at `scenario1`:
  - **FR-004a**: A one-player `EXPERT` campaign and `EXPERT` scenario run with
    `Spiderman (Peter Parker)` using the `PROTECTION` aspect.
  - **FR-004b**: A four-player `NORMAL` campaign and `NORMAL` scenario run with
    `Iron Man` using `PROTECTION`, `Hulka` using `AGGRESSION`,
    `Pantera Negra (T'chala)` using `JUSTICE`, and `Capitana Marvel` using `LEADERSHIP`,
    in that player order.
- **FR-005**: THE SYSTEM SHALL mount the unmodified `createRunDetailScreen` with the real
  IndexedDB repository, notifying wrapper and tab-sync implementation.
- **FR-006**: THE SYSTEM SHALL expose a non-blocking `aria-live` status region for all
  validation and save messages instead of `window.alert`.
- **FR-007**: THE SYSTEM SHALL offer links that switch between the seeded runs and SHALL use
  `Volver` to return to the production entry point.
- **FR-008**: THE SYSTEM SHALL NOT change production navigation, business rules, persisted
  data semantics, or add a runtime dependency or router.
- **FR-009**: THE SYSTEM SHALL keep code, test names and documentation in English, with
  player-facing strings in European Spanish.

## 5. Key entities

- **Seed Run**: A valid campaign-001 `CampaignRun` built in development code with a fixed ID
  and a fresh start-of-campaign scenario state.
- **Run Page Handle**: The mounted development page, exposing `load` and `dispose` so tests
  can verify lifecycle behaviour.

## 6. Success criteria

- `run.html` opens directly on a seeded run and edits survive reload.
- Both demos start at `scenario1` and allow the full campaign flow with the requested rosters.
- Validation and save failures are visible in the status region.
- `npm run test:ci`, `npm run build`, `npm run lint` and `npm run lint:lang` pass.
