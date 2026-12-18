# Spec 002 — Campaign Run Selection Screen

This feature's requirements use the `F002-FR-xx` namespace. Older plans and tasks
cite `RF-n`; map them by numeric suffix. The responsive filter panel placement and per-group
dropdown behaviour are amended by `specs/028-run-filter-responsive-panel/spec.md` (D-131–D-136).

## 1. Context and objective

After selecting a campaign from the campaign grid (Spec 001), the user needs a screen to view all existing runs of that campaign, start a new one, or manage existing ones (duplicate, delete). This screen is the bridge between campaign selection and gameplay.

## 2. Needs

### Users / actors

- Marvel Champions LCG player who wants to view, start, duplicate, or delete a campaign run.

### User stories

- **H1**: As a player I want to see all existing runs of a campaign to choose which one to continue.
- **H2**: As a player I want to start a new run for a campaign.
- **H3**: As a player I want to duplicate an existing run to replay the same campaign setup.
- **H4**: As a player I want to delete a run I no longer need.
- **H5**: As a player I want to sort runs by different criteria to find the one I am looking for.

## 3. User scenarios and testing

### User Story 1 — Review the runs of a campaign (Priority: P1)

The player reaches the run selection after choosing a campaign and sees every run with its key data.

**Why this priority**: Continuing an existing run is the most frequent action.

**Independent Test**: Open a campaign with several runs and verify that each card shows date, player count, heroes, aspects, campaign difficulty and the completed-scenario count.

**Acceptance scenarios**:

1. **Given** a campaign has runs, **When** the screen opens, **Then** every run appears in a single-column list.
2. **Given** a run card, **When** it renders, **Then** it shows start date, player count, hero names, aspects, `campaignDifficulty` (D-06) and the completed-scenario count defined by `specs/024-run-progress-summary/spec.md` (F024-FR-001–F024-FR-011).
3. **Given** the run list is loading, **When** the screen renders, **Then** skeleton cards are shown (D-03).
4. **Given** the run list fails to load, **When** the failure is reported, **Then** an error state offers retry.

### User Story 2 — Start, duplicate or delete a run (Priority: P1)

The player can create a new run, duplicate an existing one, or delete one after confirmation.

**Why this priority**: These are the management actions the screen exists for.

**Independent Test**: Duplicate a run and verify the copy follows Spec 004; delete a run and verify the confirmation warning.

**Acceptance scenarios**:

1. **Given** the campaign has a run, **When** the player duplicates it, **Then** a new run is created with a new ID, today's start date and every other field copied (Spec 004).
2. **Given** the player requests deletion, **When** the confirmation appears, **Then** it warns that recovery requires a backup; cancelling changes nothing.
3. **Given** duplication or deletion fails, **When** the error is reported, **Then** the player can retry.
4. **Given** the last run is deleted, **When** the list refreshes, **Then** the screen stays on run selection and shows the empty state (D-10).

### User Story 3 — Sort the run list (Priority: P2)

The player changes the sort field and direction to find a run.

**Why this priority**: It improves navigation once several runs exist.

**Independent Test**: Sort by each field in both directions and verify the order.

**Acceptance scenarios**:

1. **Given** several runs, **When** the player selects a sort field, **Then** the list orders by player count, `startDate`, aspect, hero or `Estado`; sorting by `Estado` follows the fixed order `En curso` → `Completada` → `Derrotada` → `Abandonada` (D-07, D-113).
2. **Given** a selected field, **When** the player toggles direction, **Then** the order reverses; the default is descending (D-08).
3. **Given** no runs exist, **When** the screen renders, **Then** the invitation message and `Nueva partida` button are shown (D-09).

### Edge cases

- A run has no heroes or aspects yet (newly created, not yet started).
- All runs are deleted (empty state; D-10).
- Attempting to duplicate when storage is full.
- The run list is loading (skeleton cards; retry error state on failure; D-03).

## 4. Functional requirements

- **F002-FR-01**: THE SYSTEM SHALL display all runs belonging to the selected campaign in a list.
- **F002-FR-02**: Each run entry SHALL display start date, player count, hero names, aspects, `campaignDifficulty` (the immutable campaign-level value; D-06), and the completed-scenario count defined by `specs/024-run-progress-summary/spec.md` (F024-FR-001–F024-FR-011).
- **F002-FR-03**: THE SYSTEM SHALL provide a button to start a new run for the current campaign.
- **F002-FR-04**: WHEN the user activates "duplicate run", THE SYSTEM SHALL create a new run following the duplication rules defined in Spec 004 (new run ID, start date set to today, all other data deep-copied verbatim including scenario progress and status).
- **F002-FR-05**: WHEN the user activates "delete run", THE SYSTEM SHALL ask for confirmation and warn that the action cannot be undone unless a backup exists. No runtime detection of backup existence is performed (D-11).
- **F002-FR-06**: THE SYSTEM SHALL provide a dropdown to select the sort field (player count, `startDate`, aspect, hero or `Estado`; D-07). Sorting by `Estado` SHALL use the fixed order `IN_PROGRESS`, `COMPLETED`, `LOST`, `ABANDONED` (D-113).
- **F002-FR-07**: THE SYSTEM SHALL provide a button to toggle between ascending and descending sort order, defaulting to descending (D-08). The direction toggle SHALL apply only to value-based sort fields and SHALL be hidden while sorting by `Estado` (D-113).
- **F002-FR-08**: IF no runs exist for the campaign, THEN THE SYSTEM SHALL display the invitation message `Aún no hay partidas` next to a prominent `Nueva partida` button (D-09; Spec 003 RV-12).
- **F002-FR-09**: IF run deletion fails, THEN THE SYSTEM SHALL report the error and allow retrying.
- **F002-FR-10**: IF run duplication fails, THEN THE SYSTEM SHALL report the error and allow retrying.
- **F002-FR-11**: THE SYSTEM SHALL show the shared run filter panel used by `Mis partidas` as three checkbox groups: `Jugadores` with the checkboxes `1`, `2`, `3` and `4`, `Estado` with the four campaign statuses (`En curso`, `Completada`, `Abandonada` and `Derrotada`) and `Aspecto` with the five aspects in aspect catalog order (`Liderazgo`, `Justicia`, `Protección`, `Agresividad` and `Masacrismo`); there is no `Todos` option, each group SHALL start with no checkbox checked, an unchecked group SHALL NOT filter the list, checked values within a group SHALL match with OR and groups SHALL combine with AND. Each group SHALL be an inline dropdown per `specs/028-run-filter-responsive-panel/spec.md` (F028-FR-002–F028-FR-025): its trigger SHALL show the group name plus only its checked labels in option order (for example `Jugadores: 2, 4`) and open its option checkboxes inline, laid out as a horizontal wrapping row above the run cards on narrow content widths and with the existing vertical option design in the sidebar. Below the wide-layout threshold the panel SHALL be collapsed by default behind a native `Filtros` toggle; once the screen content column reaches 1200 CSS px it SHALL render as a sticky right-hand sidebar with the toggle hidden. The per-campaign run selection SHALL NOT render the `Campaña` campaign filter (D-131–D-136).
- **F002-FR-12**: WHEN no run matches the active filters, THE SYSTEM SHALL show `No hay partidas que coincidan con los filtros.` while keeping the filter panel available through the `Filtros` toggle and the group dropdowns so the player can clear the filters by unchecking checkboxes.

### Non-functional requirements

- The interface SHALL be responsive and optimized for mobile use.
- UI text SHALL be in European Spanish.

## 5. Key entities

- **Campaign Run**: A user's concrete playthrough of a campaign.
- **Run card**: The visual representation of one run with its summary data and actions.
- **Sort state**: The selected sort field and direction.

## 6. Success criteria

- All F002 requirements are verified with tests or manual demo.
- The run list is visible for a campaign with at least one run.
- Duplicate and delete actions behave as specified.
- Sorting works with all fields and both directions.

## 7. Assumptions

- Runs are already persisted and readable through the data-access layer.
- Duplication and deletion semantics are owned by Spec 004 and reused unchanged.
- A campaign may legitimately have zero runs.

## 8. Dependencies

- Spec 001 (`specs/001-campaign-selection/spec.md`) for the incoming navigation.
- Spec 003 (`specs/003-selection-visual/spec.md`) for the visual contract.
- Spec 004 (`specs/004-run-lifecycle-and-backup/spec.md`) for duplication and deletion.
- `specs/campaigns/data_spec.md` for the Campaign Run shape.

## 9. Out of scope

- Run creation flow (specified in `specs/012-campaign-run-creation/spec.md`).
- Run detail/gameplay screen (specified in another spec).
- Campaign selection (Spec 001).
- Editing run data (players, heroes, aspects).

## 10. Developer decisions applied

| ID | Decision |
|---|---|
| D-03 | Show skeleton placeholders while the run list loads. |
| D-06 | The card shows `campaignDifficulty`, the immutable campaign-level value. |
| D-07 | The sort field `date` means `startDate`. |
| D-08 | Default sort direction is descending. |
| D-09 | The empty state shows the invitation message and `Nueva partida` button. |
| D-10 | Deleting the last run stays on run selection with the empty state. |
| D-11 | Deletion warns about backups without checking whether one exists. |
| D-110 | The card also shows the completed-scenario count defined by spec 024. |
| D-113 | The run list shares the `Jugadores`/`Estado`/`Aspecto` checkbox-group filter panel with `Mis partidas`: there is no `Todos` option, no checkbox checked in a group means that filter is not applied, checked values within a group match with OR, groups combine with AND, and sorting by `Estado` keeps the fixed order `En curso → Completada → Derrotada → Abandonada`. The responsive placement and group presentation part of this decision is superseded by D-131–D-136: the layout is driven by the screen content column reaching 1200 CSS px, each group is an inline dropdown trigger showing only its checked labels, the panel collapses behind a `Filtros` toggle on narrow widths and becomes a sticky right-hand sidebar at 1200 CSS px or wider, and this screen renders no campaign filter. |
