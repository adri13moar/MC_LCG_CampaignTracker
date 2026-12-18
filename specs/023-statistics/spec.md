# Spec 023 — Statistics

This feature's requirements use the `F023-FR-xxx` namespace. It adds the `Estadísticas` view
announced by spec 021 and reuses the in-memory navigation contract of spec 020.

## 1. Context and objective

`Estadísticas` is the last main-menu entry without a destination. This feature defines it as a
read-only dashboard over all stored campaign runs: a global summary, per-campaign run counts, the
distribution of player counts, heroes, aspects and campaign difficulties, and the most recently
started runs. There are no filters, no time range and no charts; every section is a table or a
list. All figures are derived on read from stored runs, so no aggregate is persisted. This spec
enables the `Estadísticas` entry and leaves no unavailable entry in the main menu.

## 2. Needs

### Users / actors

- Campaign Tracker player who wants an overview of everything played so far.
- Assistive-technology user who needs labelled sections, table headers and an announced trail.

### User stories

- US1 (P1): As a player I want global totals and a completion rate so that I can judge my overall
  history.
- US2 (P1): As a player I want a per-campaign breakdown of run statuses so that I can compare
  campaigns.
- US3 (P2): As a player I want to see which player counts, heroes, aspects and difficulties I use
  most.
- US4 (P2): As a player I want the most recently started runs so that I can see recent activity.
- US5 (P2): As a player I want clear loading, failure, empty and accessibility behaviour.

## 3. User scenarios and testing

### User Story 1 — Global summary (Priority: P1)

The top of the view summarizes every stored run.

**Why this priority**: It answers the broadest question about the player's history at a glance.

**Independent Test**: Seed runs in several statuses and campaigns and verify each summary figure.

**Acceptance scenarios**:

1. **Given** stored runs, **When** the view opens, **Then** the summary shows total runs, runs in
   progress, completed, abandoned and lost.
2. **Given** runs in several campaigns, **When** the summary renders, **Then** it shows the number
   of campaigns started and the number of campaigns with at least one completed run.
3. **Given** at least one run in a closed status, **When** the summary renders, **Then** it shows
   the completion rate over closed runs as a whole percentage.
4. **Given** every run is in progress, **When** the summary renders, **Then** the completion rate
   is shown as `—`.
5. **Given** runs stored in any status, **When** the summary renders, **Then** every stored run is
   counted once.

### User Story 2 — Campaign breakdown (Priority: P1)

A table compares campaigns by run status.

**Why this priority**: Comparing campaigns is the main reason to keep history beyond a single
run.

**Independent Test**: Seed different statuses across campaigns and verify the table rows and
ordering.

**Acceptance scenarios**:

1. **Given** runs in several campaigns, **When** the table renders, **Then** each campaign with at
   least one run has one row.
2. **Given** a campaign row, **When** it renders, **Then** it shows in-progress, completed,
   abandoned, lost and total counts.
3. **Given** several rows, **When** the table renders, **Then** rows are ordered by total runs
   descending and by campaign name ascending on ties.
4. **Given** a run whose campaign is missing from the catalog, **When** the table renders,
   **Then** that run appears under `Campaña no disponible`.
5. **Given** the completion rate is shown per campaign or overall, **When** it is calculated,
   **Then** it uses closed runs only, never runs in progress.

### User Story 3 — Player, hero, aspect and difficulty distributions (Priority: P2)

Tables show how often each configuration is used.

**Why this priority**: These distributions explain how the group plays and are cheap to derive.

**Independent Test**: Seed runs with different player counts, heroes, aspects and difficulties and
verify each count and order.

**Acceptance scenarios**:

1. **Given** runs with different player counts, **When** the player-count table renders, **Then**
   each observed count from 1 to 4 appears once with the number of runs using it, ordered
   ascending.
2. **Given** runs using different heroes, **When** the hero table renders, **Then** each hero
   appears once with the number of runs that include them, ordered by count descending and name
   ascending on ties.
3. **Given** runs using different aspects, **When** the aspect table renders, **Then** each aspect
   appears once with the number of player slots currently using it, ordered by count descending
   and aspect label ascending on ties.
4. **Given** runs with different campaign difficulties, **When** the difficulty table renders,
   **Then** each difficulty appears once with its run count, using the labels `Normal` and
   `Experto`.
5. **Given** a player changes aspect between scenarios, **When** the aspect table renders,
   **Then** only the aspect currently stored for that player is counted.

### User Story 4 — Recent activity (Priority: P2)

The view lists the most recently started runs.

**Why this priority**: It gives the history a time anchor without adding filters.

**Independent Test**: Seed runs with different start dates and verify the five shown and their
order.

**Acceptance scenarios**:

1. **Given** more than five runs, **When** the recent table renders, **Then** exactly five runs are
   shown.
2. **Given** five selected runs, **When** the table renders, **Then** they are the runs with the
   latest start dates, ordered descending with the run identifier ascending as the tie-breaker.
3. **Given** a recent row, **When** it renders, **Then** it shows the campaign name, status and
   start date.
4. **Given** a recent run whose campaign is missing from the catalog, **When** it renders,
   **Then** the campaign is shown as `Campaña no disponible`.

### User Story 5 — Loading, failure, empty and accessibility (Priority: P2)

The view never leaves the player without orientation or recovery.

**Why this priority**: Runs and campaign names come from storage and the catalog.

**Independent Test**: Simulate slow loading, both failure sources, retry and an empty repository;
then navigate with the keyboard.

**Acceptance scenarios**:

1. **Given** the runs are loading, **When** the view renders, **Then** skeleton placeholders are
   shown.
2. **Given** loading the runs fails, **When** the failure is reported, **Then** an error message
   and `Reintentar` are shown.
3. **Given** loading the campaign catalog fails, **When** the failure is reported, **Then** the
   same error state is shown and no raw identifier is exposed.
4. **Given** the error state, **When** the player activates `Reintentar` and loading succeeds,
   **Then** the dashboard is shown.
5. **Given** no run exists in any campaign, **When** the view renders, **Then** an empty message
   and an action to open `Campañas` are shown instead of empty tables.
6. **Given** the empty state, **When** the player activates the campaign action, **Then** the
   campaign selection is shown with the trail `Inicio › Campañas`.
7. **Given** the view, **When** it renders, **Then** the trail reads `Inicio › Estadísticas`, focus
   moves to the start of the content and the trail is announced.
8. **Given** the view, **When** the player activates the `Inicio` level, **Then** the main menu
   is shown with the trail `Inicio`.
9. **Given** the view at 320 CSS px width, **When** it renders, **Then** the page does not scroll
   horizontally; a table that exceeds the width scrolls inside its own labelled container.

### Edge cases

- Every run is in progress: the completion rate is `—` and no campaign counts as completed.
- Several runs share a start date: recent activity is deterministic.
- A run belongs to a campaign missing from the catalog: it is grouped under
  `Campaña no disponible` in the campaign table and recent activity.
- The catalog fails: the view shows the error state with retry and never exposes a raw campaign
  identifier.
- A player has no hero or aspect recorded (invalid legacy data): the run still counts in the
  global totals; the distribution tables skip the missing value.
- The last run disappears after a retry: the empty state replaces the tables.
- The player reloads while on the view: the main menu is shown, per spec 020.
- The player activates the `Inicio` level twice in the same tick: a single transition is
  performed, per spec 020.
- Another tab changes a run while the view is open: the view is not required to refresh live; it
  reflects the data loaded when it opened or last retried.

## 4. Functional requirements

- **F023-FR-001**: WHEN the player activates `Estadísticas` in the main menu, THE SYSTEM SHALL show
  the statistics dashboard.
- **F023-FR-002**: THE SYSTEM SHALL show the trail `Inicio › Estadísticas` on that view.
- **F023-FR-003**: WHEN the player activates the `Inicio` trail level on that view, THE SYSTEM SHALL
  show the main menu.
- **F023-FR-004**: THE SYSTEM SHALL render a level-one heading `Estadísticas`.
- **F023-FR-005**: THE SYSTEM SHALL count every stored run once, regardless of status or campaign.
- **F023-FR-006**: THE SYSTEM SHALL show in the summary the total runs, in progress, completed,
  abandoned and lost counts.
- **F023-FR-007**: THE SYSTEM SHALL show in the summary the number of campaigns started and the
  number of campaigns with at least one completed run, counting the unknown-campaign bucket as one
  campaign.
- **F023-FR-008**: THE SYSTEM SHALL show the completion rate over closed runs as a whole
  percentage, calculated as completed divided by completed plus abandoned plus lost.
- **F023-FR-009**: IF no run is closed, THEN THE SYSTEM SHALL show the completion rate as `—`.
- **F023-FR-010**: THE SYSTEM SHALL show one campaign row per campaign with at least one run, with
  in-progress, completed, abandoned, lost and total counts.
- **F023-FR-011**: THE SYSTEM SHALL order campaign rows by total runs descending and campaign name
  ascending on ties.
- **F023-FR-012**: IF a run belongs to a campaign missing from the catalog, THEN THE SYSTEM SHALL
  group it under `Campaña no disponible` in the campaign table and recent activity.
- **F023-FR-013**: THE SYSTEM SHALL show one player-count row per observed count from 1 to 4 with
  the number of runs using it, ordered ascending.
- **F023-FR-014**: THE SYSTEM SHALL show one hero row per hero used, with the number of runs that
  include that hero, ordered by count descending and hero name ascending on ties.
- **F023-FR-015**: THE SYSTEM SHALL show one aspect row per aspect used, with the number of player
  slots currently using it, ordered by count descending and aspect label ascending on ties.
- **F023-FR-016**: THE SYSTEM SHALL show one difficulty row per difficulty used, with its run
  count, using the labels `Normal` and `Experto`.
- **F023-FR-017**: THE SYSTEM SHALL count only the aspect currently stored for each player and
  SHALL NOT reconstruct historical aspect usage.
- **F023-FR-018**: THE SYSTEM SHALL show the five runs with the latest start dates, ordered
  descending with the run identifier ascending as the tie-breaker.
- **F023-FR-019**: Each recent-activity row SHALL show the campaign name, status and start date.
- **F023-FR-020**: THE SYSTEM SHALL show the status labels `En curso`, `Completada`, `Abandonada`
  and `Derrotada`.
- **F023-FR-021**: WHILE the runs are loading, THE SYSTEM SHALL show skeleton placeholders.
- **F023-FR-022**: IF loading the runs fails, THEN THE SYSTEM SHALL show an error message and a
  `Reintentar` action.
- **F023-FR-023**: IF loading the campaign catalog fails, THEN THE SYSTEM SHALL show the same error
  state and SHALL NOT expose a raw campaign identifier.
- **F023-FR-024**: WHEN the player activates `Reintentar` and loading succeeds, THE SYSTEM SHALL
  show the dashboard.
- **F023-FR-025**: IF no run exists in any campaign, THEN THE SYSTEM SHALL show an empty message
  and an action to open `Campañas` instead of empty tables.
- **F023-FR-026**: WHEN the player activates that action, THE SYSTEM SHALL show the campaign
  selection with the trail `Inicio › Campañas`.
- **F023-FR-027**: THE SYSTEM SHALL provide no filters, no time range and no sorting controls.
- **F023-FR-028**: THE SYSTEM SHALL give each dashboard section a level-two heading and SHALL use
  table headers for every table.
- **F023-FR-029**: WHEN the view renders, THE SYSTEM SHALL move keyboard focus to the start of the
  content and announce the active trail.
- **F023-FR-030**: THE SYSTEM SHALL NOT change the document URL or create browser history entries
  when opening or leaving the view.
- **F023-FR-031**: THE SYSTEM SHALL NOT persist statistics or modify any stored run.

### Non-functional requirements

- Mobile-first: the view remains usable at 320 CSS px width; the page does not scroll
  horizontally, while a wide table may scroll inside its own labelled container.
- Accessibility: every section has a heading, tables expose header cells, the trail is announced
  and focus is visible.
- No navigation is delayed by animation.
- No new runtime dependency is introduced.
- All player-facing text is in European Spanish; campaign names and hero names come from stored
  data and are never translated.

## 5. Key entities

- **Summary figures**: derived counts over all stored runs: total, in progress, completed,
  abandoned, lost, campaigns started, campaigns completed and completion rate.
- **Campaign row**: one campaign with its per-status run counts and total; the unknown-campaign
  bucket is one row.
- **Distribution row**: one player count, hero, aspect or difficulty with its frequency.
- **Recent row**: one of the five latest runs by start date, with campaign, status and date.
- **Closed run**: a run whose status is `COMPLETED`, `ABANDONED` or `LOST`. It is the denominator
  of the completion rate.
- **Derived view**: every figure is computed on read; no aggregate is persisted.

## 6. Success criteria

- Every functional requirement is covered by an automated test that fails before the
  implementation and passes after it.
- A keyboard-only pass opens the view, traverses every section and returns to the menu without
  losing focus.
- A screen-reader pass announces the trail and reads the section headings and table headers.
- A manual check at mobile, tablet and desktop widths shows a usable dashboard with no page-level
  horizontal scrolling.
- Reloading the application shows the main menu, and no navigation step changes the URL or adds a
  history entry.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang` pass.

## 7. Assumptions

- Statistics cover the whole stored history; there is no time range or filter.
- Figures are computed on read from stored runs and are never persisted.
- The completion rate is rounded to the nearest whole percentage and ignores runs in progress.
- Player names are free text and are not ranked; the player distribution uses the player count.
- Hero names come from the stored run data; aspect counts reflect the currently stored aspect per
  player and do not reconstruct changes made between scenarios.
- The expected number of runs is small enough to compute and render in memory without pagination.
- `Estadísticas` becomes available with this feature; the main menu no longer has unavailable
  entries.

## 8. Dependencies

- `specs/021-main-menu/spec.md` for the menu entry this feature enables, amended by this spec.
- `specs/020-navigation-shell/spec.md` for the trail, activatable levels, focus and announcement.
- `specs/004-run-lifecycle-and-backup/spec.md` for the run shape and status contract.
- `specs/002-campaign-run-selection/spec.md` for the status labels and empty-value placeholders.
- `specs/022-my-runs/spec.md` for the cross-campaign run vocabulary introduced before this view.
- `specs/campaigns/data_spec.md` for the common Campaign Run shape.
- `src/features/run-lifecycle/data/run-repository.ts` for reading every stored run.

## 9. Out of scope

- Time ranges, filters or sorting controls.
- Charts, graphs or visual bars; the dashboard is tables and lists only.
- Scenario-level progress or campaign-specific rule interpretation.
- Historical aspect tracking or per-scenario statistics.
- Ranking player names or seats.
- Pagination or virtualization.
- Persisting aggregates, snapshots or filters.
- Live refresh from other tabs while the view is open.
- Exporting statistics.
- A router, URL segments or history entries.
- New dependencies, campaign rule changes or persisted data changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-104 | `Estadísticas` becomes available; all three main-menu entries now have destinations. |
| D-105 | Statistics cover the whole stored history with no time range or filters. |
| D-106 | The dashboard contains global figures, a campaign status table, player/hero/aspect/difficulty tables and the five latest runs. |
| D-107 | The completion rate uses closed runs only and shows `—` when none is closed. |
| D-108 | Sections are tables and lists with fixed orders; no charts or sorting controls. |
| D-109 | Recent activity is the five runs with the latest start dates. |

### Feature 032 amendment (2026-12-18)

The aspect distribution counts every stored aspect: both of a Spiderwoman player's aspects each add a count, while Adam Warlock (`aspects: []`) adds no aspect row count. `Multiaspecto` is a display-only tag and never appears as a statistics row; all other statistics rules are unchanged. See `specs/032-hero-aspect-exceptions/spec.md` (F032-FR-013; D-156).
