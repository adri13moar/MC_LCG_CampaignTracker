# Spec 022 — My Runs

This feature's requirements use the `F022-FR-xxx` namespace. It adds the `Mis partidas` view
announced by spec 021 and reuses the in-memory navigation contract of spec 020.

## 1. Context and objective

The application can list the runs of one campaign at a time, but the main menu already reserves a
`Mis partidas` entry whose destination did not exist. This feature defines that destination: a
single cross-campaign list of every stored campaign run, ordered by start date, with a summary
card per run and the same filter panel as the per-campaign run list, with three filters (player
count, status and aspect). Opening a card enters the existing run detail, and the existing return
path to that campaign's run list is preserved. Run creation,
duplication, deletion and status changes stay in the per-campaign screen. This spec enables the
`Mis partidas` menu entry; `Estadísticas` is enabled by spec 023.

## 2. Needs

### Users / actors

- Campaign Tracker player with runs spread across several campaigns who wants to find and
  continue one without opening each campaign.
- Assistive-technology user who needs labelled filters, an announced trail and cards that state
  which campaign and status they represent.

### User stories

- US1 (P1): As a player I want to see every campaign run in one place so that I can find the one
  I want to continue.
- US2 (P1): As a player I want to filter by player count, status and aspect so that I can narrow
  a long list.
- US3 (P2): As a player I want each run to show enough context to recognise it before entering.
- US4 (P2): As a player I want clear loading, error and empty states so that I know what is
  happening and how to recover.
- US5 (P2): As a keyboard or screen-reader user I want the filters, cards and navigation to be
  operable and announced.

## 3. User scenarios and testing

### User Story 1 — Every run in one place (Priority: P1)

The view lists all stored runs across all campaigns in one flat list.

**Why this priority**: Finding an existing run across campaigns is the reason the view exists.

**Independent Test**: Seed runs in several campaigns and verify every run appears once, ordered
by start date descending, with its campaign name on the card.

**Acceptance scenarios**:

1. **Given** runs exist in several campaigns, **When** the view opens, **Then** every run appears
   once in a single-column flat list.
2. **Given** several runs with different start dates, **When** the list renders, **Then** it is
   ordered by start date descending.
3. **Given** two runs share a start date, **When** the list renders, **Then** their relative
   order is deterministic.
4. **Given** a run card, **When** it renders, **Then** it shows campaign name, status, start date,
   player count, hero names, aspects, campaign difficulty and the completed-scenario count required
   by spec 024 (`3/5` form).
5. **Given** a run without heroes or aspects, **When** its card renders, **Then** the card shows
   the same empty-value placeholders as the per-campaign run list.
6. **Given** the player activates a run card, **When** the detail opens, **Then** the shell back
   control returns to that campaign's run list with the trail
   `Inicio › Campañas › <campaign name> › Partida`.

### User Story 2 — Filter the list (Priority: P1)

The player narrows the list with the shared run filter panel: player count, status and aspect.

**Why this priority**: A cross-campaign list grows quickly and becomes hard to scan.

**Independent Test**: Apply each of the three filters individually and together, and verify the
visible runs, the no-results state and the reset.

**Acceptance scenarios**:

1. **Given** the view opens, **When** the filters render, **Then** `Jugadores`, `Estado` and
   `Aspecto` are checkbox groups with no checkbox checked, so none of the filters is applied;
   there is no `Todos` option.
2. **Given** the player-count filter, **When** it renders, **Then** it shows the checkbox group
   labelled `Jugadores` offering `1`, `2`, `3` and `4`, all unchecked.
3. **Given** the status filter, **When** it renders, **Then** it shows the checkbox group labelled
   `Estado` offering `En curso`, `Completada`, `Abandonada` and `Derrotada`, all unchecked.
4. **Given** the aspect filter, **When** it renders, **Then** it shows the checkbox group labelled
   `Aspecto` offering `Liderazgo`, `Justicia`, `Agresión`, `Protección` and `Pool`, all
   unchecked.
5. **Given** one or more checked values, **When** the filters are applied, **Then** a run matches
   when any checked value in a group matches (OR) and every group with a checked value matches
   (AND); a group with no checkbox checked is not applied.
6. **Given** no run matches the filters, **When** the list renders, **Then** a no-results message
   and `Limpiar filtros` are shown.
7. **Given** the no-results state, **When** the player activates `Limpiar filtros`, **Then** every
   checkbox in all three groups is cleared and the full list is shown.
8. **Given** the player leaves the view and opens it again from the main menu, **When** it
   renders, **Then** every checkbox in all three groups is cleared.

### User Story 3 — Loading, failure and empty states (Priority: P2)

The player always knows whether the list is loading, failed or genuinely empty.

**Why this priority**: Runs and campaign names come from storage and the catalog, both of which
can fail.

**Independent Test**: Simulate slow loading, a storage failure, a catalog failure, an empty
repository and a filtered empty result.

**Acceptance scenarios**:

1. **Given** the runs are loading, **When** the view renders, **Then** skeleton placeholders are
   shown.
2. **Given** loading the runs fails, **When** the failure is reported, **Then** an error message
   and `Reintentar` are shown.
3. **Given** loading the campaign names fails, **When** the failure is reported, **Then** the same
   error state is shown and no identifier is exposed.
4. **Given** the error state, **When** the player activates `Reintentar` and loading succeeds,
   **Then** the list is shown.
5. **Given** no run exists in any campaign, **When** the view renders with no filter checkbox
   checked, **Then** an empty message and an action to open `Campañas` are shown.
6. **Given** the empty state, **When** the player activates the campaign action, **Then** the
   campaign selection is shown with the trail `Inicio › Campañas`.

### User Story 4 — Orientation and accessibility (Priority: P2)

The view behaves like the rest of the application for keyboard and screen-reader users.

**Why this priority**: The new root adds a view that must not trap or disorient the player.

**Independent Test**: Open and leave the view with the keyboard alone and inspect the accessible
names of the filters and cards.

**Acceptance scenarios**:

1. **Given** the main menu, **When** the player activates `Mis partidas`, **Then** the view shows
   the trail `Inicio › Mis partidas`.
2. **Given** the view, **When** it renders, **Then** keyboard focus is at the start of the content
   and the active trail is announced.
3. **Given** the view, **When** the player activates the `Inicio` level, **Then** the main menu
   is shown with the trail `Inicio`.
4. **Given** the filters, **When** they are reached by keyboard, **Then** all three checkbox
   groups are operable with the keyboard and expose visible labels.
5. **Given** a run card, **When** a screen reader reaches it, **Then** its accessible name
   identifies the campaign and the run status.
6. **Given** the view at 320 CSS px width, **When** it renders, **Then** the list and filters are
   usable without horizontal scrolling.

### Edge cases

- A run references a campaign missing from the catalog: the card shows `Campaña no disponible`
  and remains enterable; the three filters still match it by player count, status and aspect.
- The campaign catalog fails: the view shows the error state with retry and never exposes a raw
  campaign identifier.
- A run has no heroes or aspects: the per-campaign placeholders are shown.
- Two runs share the start date: the order is deterministic.
- The last matching run disappears after a retry: the list falls back to the empty or no-results
  state as appropriate.
- The player reloads while on the view: the main menu is shown, per spec 020.
- The player activates the `Inicio` level twice in the same tick: a single transition is
  performed, per spec 020.
- Another tab changes a run while the view is open: the view is not required to refresh live; it
  reflects the data loaded when it opened or last retried.

## 4. Functional requirements

- **F022-FR-001**: WHEN the player activates `Mis partidas` in the main menu, THE SYSTEM SHALL
  show the cross-campaign run list.
- **F022-FR-002**: THE SYSTEM SHALL show the trail `Inicio › Mis partidas` on that view.
- **F022-FR-003**: WHEN the player activates the `Inicio` trail level on that view, THE SYSTEM
  SHALL show the main menu.
- **F022-FR-004**: THE SYSTEM SHALL render a level-one heading `Mis partidas`.
- **F022-FR-005**: THE SYSTEM SHALL list every stored campaign run across all campaigns.
- **F022-FR-006**: THE SYSTEM SHALL order the list by start date descending, with the run
  identifier ascending as the tie-breaker.
- **F022-FR-007**: Each run card SHALL show the campaign name, status, start date, player count,
  hero names, aspects, campaign difficulty and the completed-scenario count defined by
  `specs/024-run-progress-summary/spec.md` (F024-FR-001–F024-FR-011).
- **F022-FR-008**: WHEN a run has no heroes or aspects, THE SYSTEM SHALL show the same
  empty-value placeholders as the per-campaign run list.
- **F022-FR-009**: THE SYSTEM SHALL show the status labels `En curso`, `Completada`, `Abandonada`
  and `Derrotada`.
- **F022-FR-010**: THE SYSTEM SHALL provide a status filter as a checkbox group labelled `Estado`
  with the checkboxes `En curso`, `Completada`, `Abandonada` and `Derrotada`; the group SHALL
  start with no checkbox checked, and an unchecked group SHALL NOT filter the list (there is no
  `Todos` option).
- **F022-FR-011**: THE SYSTEM SHALL provide a player-count filter as a checkbox group labelled
  `Jugadores` with the checkboxes `1`, `2`, `3` and `4`; the group SHALL start with no checkbox
  checked, and an unchecked group SHALL NOT filter the list (there is no `Todos` option).
- **F022-FR-012**: THE SYSTEM SHALL provide an aspect filter as a checkbox group labelled
  `Aspecto` with the checkboxes `Liderazgo`, `Justicia`, `Agresión`, `Protección` and `Pool`; the
  group SHALL start with no checkbox checked, and an unchecked group SHALL NOT filter the list
  (there is no `Todos` option).
- **F022-FR-013**: WHEN one or more checkboxes are checked, THE SYSTEM SHALL match a run when any
  checked value in a group matches (OR) and combine groups with AND, showing only the runs that
  match every group with at least one checked value; a group with no checkbox checked SHALL NOT
  filter the list.
- **F022-FR-014**: WHEN no run matches the active filters, THE SYSTEM SHALL show a no-results
  message and a `Limpiar filtros` action.
- **F022-FR-015**: WHEN the player activates `Limpiar filtros`, THE SYSTEM SHALL clear every
  checkbox in all three groups, leaving none of the filters applied.
- **F022-FR-016**: WHEN the player opens the view from the main menu, THE SYSTEM SHALL clear every
  checkbox in all three groups, leaving none of the filters applied.
- **F022-FR-017**: WHILE the runs are loading, THE SYSTEM SHALL show skeleton placeholders.
- **F022-FR-018**: IF loading the runs fails, THEN THE SYSTEM SHALL show an error message and a
  `Reintentar` action.
- **F022-FR-019**: IF loading the campaign catalog fails, THEN THE SYSTEM SHALL show the same
  error state and SHALL NOT expose a raw campaign identifier.
- **F022-FR-020**: WHEN the player activates `Reintentar` and loading succeeds, THE SYSTEM SHALL
  show the list.
- **F022-FR-021**: IF no run exists in any campaign and no filter is active, THEN THE SYSTEM SHALL
  show an empty message and an action to open `Campañas`.
- **F022-FR-022**: WHEN the player activates that action, THE SYSTEM SHALL show the campaign
  selection with the trail `Inicio › Campañas`.
- **F022-FR-023**: WHEN the player activates a run card, THE SYSTEM SHALL open that run's detail.
- **F022-FR-024**: WHEN the run detail is left, THE SYSTEM SHALL return to that campaign's run
  list with the trail `Inicio › Campañas › <campaign name> › Partida`, per spec 020.
- **F022-FR-025**: IF a run belongs to a campaign missing from the catalog, THEN THE SYSTEM SHALL
  label it `Campaña no disponible` and keep it enterable.
- **F022-FR-026**: WHEN the view renders, THE SYSTEM SHALL move keyboard focus to the start of the
  content and announce the active trail.
- **F022-FR-027**: THE SYSTEM SHALL expose all three filter checkbox groups with visible labels,
  labelled checkboxes and full keyboard operation; at 1024 CSS px width and wider the shared
  filter panel SHALL render as a sticky right-hand sidebar next to the run cards, and below
  1024 CSS px it SHALL sit above the list.
- **F022-FR-028**: THE SYSTEM SHALL expose each run card as an activatable control whose
  accessible name identifies the campaign and the run status.
- **F022-FR-029**: THE SYSTEM SHALL NOT change the document URL or create browser history entries
  when opening or leaving the view.

### Non-functional requirements

- Mobile-first: the view remains usable at 320 CSS px width, with a single-column card list and
  touch targets of at least 44 by 44 CSS px.
- Accessibility: filters have visible labels, cards have accessible names, focus is visible and
  the trail announcement does not interrupt other speech.
- No navigation is delayed by animation.
- No new runtime dependency is introduced.
- All player-facing text is in European Spanish; campaign names come from the catalog as data and
  are never translated.

## 5. Key entities

- **Run list entry**: one stored campaign run together with its campaign display name, used to
  render one card. The run data is owned by the run lifecycle contract.
- **Filters**: the checked values for player count (any of `1`, `2`, `3` and `4`), status (any
  of the four status labels) and aspect (any of the five aspects), managed by the shared run
  filter panel. A group with no checkbox checked is not applied. They are ephemeral and never
  persisted.
- **Card**: the activatable summary of one run, drawn from the same fields and placeholders as the
  per-campaign run list.
- **Empty states**: distinct presentations for no runs at all, no runs matching the filters, and a
  load failure. None of them is persisted.
- **Unknown campaign**: a run whose campaign identifier is absent from the catalog; it is shown
  with the neutral label `Campaña no disponible`.

## 6. Success criteria

- Every functional requirement is covered by an automated test that fails before the
  implementation and passes after it.
- A keyboard-only pass opens the view, changes all three filters, clears them, opens a card and
  leaves the detail without losing focus.
- A screen-reader pass announces the trail and reads the filters and card names.
- A manual check at mobile, tablet and desktop widths shows a usable list with no horizontal
  scrolling.
- Reloading the application still shows the main menu, and no navigation step changes the URL or
  adds a history entry.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang` pass.

## 7. Assumptions

- Run creation, duplication, deletion, abandonment and status changes stay in the per-campaign
  screen; this view only reads and enters runs.
- The list has no sort controls and no pagination; the expected number of runs fits a single
  scrollable page.
- Filters are ephemeral and reset whenever the view is opened from the main menu: every checkbox
  in all three groups starts unchecked, which means none of the filters is applied.
- The shared filter panel renders as a sticky right-hand sidebar next to the cards at 1024 CSS px
  width and wider, and above the run list below 1024 CSS px.
- Runs with no heroes or aspects reuse the placeholders already defined by spec 002.
- `Mis partidas` becomes available with this feature; `Estadísticas` is enabled by spec 023.
- Cross-tab live refresh is not required; the view reads data when it opens and on retry.

## 8. Dependencies

- `specs/021-main-menu/spec.md` for the menu entry this feature enables, amended by this spec.
- `specs/020-navigation-shell/spec.md` for the trail, activatable levels, focus and announcement.
- `specs/002-campaign-run-selection/spec.md` for the card fields, placeholders, status labels and
  the per-campaign return target.
- `specs/004-run-lifecycle-and-backup/spec.md` for the run shape and status contract.
- `specs/012-campaign-run-creation/spec.md` for the runs created by the existing flow.
- `specs/campaigns/data_spec.md` for the common Campaign Run shape.
- `src/features/run-lifecycle/data/run-repository.ts` for reading every stored run.

## 9. Out of scope

- Creating a run from this view.
- Duplicating, deleting, abandoning or reopening a run from this view.
- Sorting controls, grouping by campaign or status, or free-text search.
- Pagination or virtualization.
- Persisting filters or scroll positions.
- Live refresh from other tabs while the view is open.
- The `Estadísticas` view.
- A router, URL segments or history entries.
- New dependencies, campaign rule changes or persisted data changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-99 | `Mis partidas` becomes an available main-menu entry and shows a cross-campaign run list. |
| D-100 | The list is flat and ordered by start date descending, with a deterministic tie-breaker. |
| D-101 | `Jugadores`, `Estado` and `Aspecto` are checkbox groups with no `Todos` option: no checked value means the filter is not applied, checked values within a group match with OR, groups combine with AND, `Limpiar filtros` and reopening the view clear every checkbox, and the panel is a sticky right-hand sidebar at 1024 CSS px and wider, above the list below 1024 CSS px. |
| D-102 | Each card shows the full summary: campaign, status, date, players, heroes, aspects and difficulty. |
| D-103 | Opening a run keeps the spec 020 return path to that campaign's run list. |
| D-110 | The card also shows the completed-scenario count in `completed/total` form, per spec 024. |
