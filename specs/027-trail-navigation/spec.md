# Spec 027 — Trail Navigation

This feature's requirements use the `F027-FR-xxx` namespace. It amends the navigation shell
contract of spec 020 and the back-control references of specs 021, 022, 023 and 025, keeping the
in-memory navigation model of D-04 and D-20.

## 1. Context and objective

The navigation shell introduced by spec 020 renders a `Volver` control plus a read-only trail.
A player inside a run therefore leaves one level per activation: from a run detail, reaching the
campaign selection or the main menu requires one press for the run list, another for the campaign
list and, since spec 021, another for the menu. This feature removes the back control and turns
the trail into the navigation control. Every resolvable level except the current one navigates
directly to its view, so the player reaches the campaign list or the main menu in one activation
from any depth. The current level stays plain text marked as the current location, and the
in-memory navigation model is unchanged: no URL, no history entries and no router.

## 2. Needs

### Users / actors

- Campaign Tracker player navigating with mouse, touch or keyboard.
- Assistive-technology user (screen reader or keyboard-only) who needs to know which view is
  active and how to move to an ancestor view.

### User stories

- US1 (P1): As a player inside a run, I want to activate the campaign level or `Campañas` so that
  I reach the run list, the campaign list or the main menu without pressing `Volver` repeatedly.
- US2 (P1): As a player on a run list, in run creation or in a top-level section, I want the same
  direct ancestor navigation so that every view has a consistent way back.
- US3 (P2): As a player I want the current level to be clearly the current location and not a
  control, so that I do not try to navigate to the page I am already on.
- US4 (P2): As a keyboard or screen-reader user I want every trail control to be reachable,
  announced and activated with Enter or Space, and the new view to be announced after the change.

## 3. User scenarios and testing

### User Story 1 — Leave a run in one activation (Priority: P1)

From a run detail, the trail reaches every ancestor view directly.

**Why this priority**: The run detail is the deepest view, and reaching the campaign list or the
menu there is the repeated-`Volver` problem this feature exists to remove.

**Independent Test**: Open a run detail for a campaign with a resolvable display name, activate
the campaign level, verify the run selection for that campaign, open the run again, activate
`Campañas`, verify the campaign selection, then activate `Inicio` and verify the main menu.

**Acceptance scenarios**:

1. **Given** a run detail is shown, **When** the player activates the campaign level, **Then** the
   run selection for the same campaign is shown.
2. **Given** a run detail is shown, **When** the player activates `Campañas`, **Then** the campaign
   selection is shown.
3. **Given** a run detail is shown, **When** the player activates `Inicio`, **Then** the main menu
   is shown with the trail `Inicio`.
4. **Given** a run detail is shown, **When** the action row renders, **Then** it contains only the
   status action (`Abandonar` or `Reabrir`) and no return control.
5. **Given** a campaign run is read-only, **When** the player leaves through a trail level,
   **Then** the run and its stored data are unchanged.

### User Story 2 — Direct ancestor navigation from every view (Priority: P1)

The remaining views expose the same trail behavior.

**Why this priority**: A navigation control that works only on the run detail would leave the
other levels inconsistent and keep one-step-at-a-time exits elsewhere.

**Independent Test**: From the run selection, the campaign creation view, `Mis partidas`,
`Estadísticas` and `Copia de seguridad`, activate each available ancestor level and verify its
target view.

**Acceptance scenarios**:

1. **Given** the run selection is shown, **When** the player activates `Campañas`, **Then** the
   campaign selection is shown.
2. **Given** the campaign selection is shown, **When** the player activates `Inicio`, **Then** the
   main menu is shown.
3. **Given** run creation is shown, **When** the player activates the campaign level, **Then** the
   run selection for the same campaign is shown and the unsubmitted form is discarded.
4. **Given** `Mis partidas`, `Estadísticas` or `Copia de seguridad` is shown, **When** the player
   activates `Inicio`, **Then** the main menu is shown.
5. **Given** any view is shown, **When** the shell renders, **Then** no `Volver` control is
   rendered.

### User Story 3 — Orientation in the hierarchy (Priority: P2)

The trail keeps stating the current position while becoming navigable.

**Why this priority**: The trail now carries both orientation and navigation; the current level
must remain unmistakably non-interactive.

**Independent Test**: Visit each view and verify every non-current level is a control, the last
level is plain text marked as current, and the campaign level is omitted when its name cannot be
resolved.

**Acceptance scenarios**:

1. **Given** a run detail is shown, **When** the trail renders, **Then** it reads
   `Inicio › Campañas › <campaign name> › Partida`, only `Partida` is current, and only the first
   three levels are activatable.
2. **Given** the campaign display name cannot be resolved, **When** a deeper view renders,
   **Then** the campaign level is omitted and every remaining non-current level stays activatable.
3. **Given** the main menu is shown, **When** the trail renders, **Then** it shows only `Inicio`
   marked as current and with no activatable level.
4. **Given** the campaign selection is shown, **When** the trail renders, **Then** `Inicio` is
   activatable and `Campañas` is the current level.
5. **Given** any trail is shown, **When** the player inspects it, **Then** no level exposes a raw
   internal campaign identifier.

### User Story 4 — Keyboard and assistive-technology navigation (Priority: P2)

The new controls remain usable without a pointer.

**Why this priority**: Converting static text into controls must not regress the focus and
announcement contract of spec 020.

**Independent Test**: Navigate through all views using only the keyboard, activate trail levels
with Enter and Space, and verify focus lands inside each new view and the trail is announced.

**Acceptance scenarios**:

1. **Given** a view change, **When** the new view has rendered, **Then** keyboard focus is at the
   start of the new view content.
2. **Given** a view change, **When** the new view has rendered, **Then** the active trail is
   announced to assistive technology.
3. **Given** an activatable trail level, **When** it is reached by keyboard, **Then** it exposes
   its visible label as its accessible name, is operable with Enter and Space, and shows a visible
   focus indicator.
4. **Given** the trail, **When** it is traversed with a screen reader, **Then** it is exposed as a
   navigation region named `Ruta de navegación` and only the current level is marked as the
   current location.
5. **Given** an activatable trail level at 320 CSS px width, **When** it renders, **Then** its
   touch target is at least 44 by 44 CSS px.

### Edge cases

- The campaign catalog fails while the shell must show the campaign name: only the resolvable
  levels are shown, and the activatable levels stay available.
- The run detail reports a loading, empty, not-found, unsupported or inconsistent state: the
  trail remains available with the levels it can resolve.
- The run selection is empty or still loading: the trail remains available.
- The player activates a trail level repeatedly before the target view renders: duplicate views
  are not mounted and only one transition happens.
- The player reloads the application at any depth: the main menu is shown and the trail is reset
  to `Inicio`.
- The player is on the campaign selection: `Inicio` returns to the main menu.
- The campaign catalog fails while the campaign selection is shown: the trail still reads
  `Inicio › Campañas` and `Inicio` stays activatable.
- The player leaves run creation through a trail level with a partially filled form: the form is
  discarded exactly as with `Cancelar`.
- The run detail is long: the shell stays available while the content scrolls.
- A campaign has no display name: the trail omits that level and never exposes a raw internal
  identifier to the player.
- A campaign name is long: the trail wraps at narrow widths and the page does not scroll
  horizontally.
- The player uses browser back or forward: no history entry exists and the URL never changes.

## 4. Functional requirements

- **F027-FR-001**: THE SYSTEM SHALL NOT render a `Volver` or other back control in the navigation
  shell in any view.
- **F027-FR-002**: THE SYSTEM SHALL render every resolvable trail level except the current one as
  an activatable navigation control.
- **F027-FR-003**: WHEN the player activates the `Inicio` level, THE SYSTEM SHALL show the main
  menu.
- **F027-FR-004**: WHEN the player activates the `Campañas` level, THE SYSTEM SHALL show the
  campaign selection.
- **F027-FR-005**: WHEN the player activates the campaign level, THE SYSTEM SHALL show the run
  selection for that same campaign.
- **F027-FR-006**: THE SYSTEM SHALL NOT make the current trail level activatable, and SHALL mark
  it with `aria-current="page"`.
- **F027-FR-007**: THE SYSTEM SHALL expose the trail as a navigation region named
  `Ruta de navegación`.
- **F027-FR-008**: THE SYSTEM SHALL give each activatable level an accessible name equal to its
  visible label.
- **F027-FR-009**: THE SYSTEM SHALL make each activatable level operable with Enter and Space and
  SHALL show a visible focus indicator.
- **F027-FR-010**: WHEN the main menu is shown, THE SYSTEM SHALL render only `Inicio` as the
  current level and SHALL NOT render an activatable level.
- **F027-FR-011**: WHEN `Mis partidas`, `Estadísticas` or `Copia de seguridad` is shown, THE SYSTEM
  SHALL render `Inicio` as an activatable level.
- **F027-FR-012**: IF a campaign display name cannot be resolved, THEN THE SYSTEM SHALL omit the
  campaign level, SHALL keep every remaining non-current level activatable, and SHALL NOT expose
  a raw internal identifier.
- **F027-FR-013**: THE SYSTEM SHALL NOT change the document URL or create browser history entries
  during navigation.
- **F027-FR-014**: WHEN the application is reloaded, THE SYSTEM SHALL show the main menu.
- **F027-FR-015**: WHEN a view change completes, THE SYSTEM SHALL move keyboard focus to the start
  of the new view content.
- **F027-FR-016**: WHEN a view change completes, THE SYSTEM SHALL announce the active trail to
  assistive technology.
- **F027-FR-017**: IF an activatable level is activated again before the target view is shown,
  THEN THE SYSTEM SHALL ignore the repeated activation and SHALL NOT mount duplicate views.
- **F027-FR-018**: WHEN the player returns to a previously visited view, THE SYSTEM SHALL show it
  at the top with its default sort order.
- **F027-FR-019**: THE SYSTEM SHALL keep `Cancelar` in run creation, and activating a trail level
  there SHALL discard the unsubmitted form with the same effect as `Cancelar`.
- **F027-FR-020**: THE SYSTEM SHALL keep the trail available while the view content scrolls and in
  loading, empty, error, not-found, unsupported and inconsistent states.
- **F027-FR-021**: THE SYSTEM SHALL NOT place a return control in the run detail action row.
- **F027-FR-022**: THE SYSTEM SHALL render every activatable trail level with the same bordered
  card-surface button treatment as the former shell return control, not as a plain text link.

### Non-functional requirements

- Mobile-first: the trail remains fully usable at 320 CSS px width, wraps without horizontal
  page scrolling, and every activatable level keeps the bordered card-surface button surface and
  a touch target of at least 44 by 44 CSS px.
- Accessibility: every activatable level is reachable and operable with the keyboard alone, has a
  visible focus indicator, and the trail announcement does not interrupt other speech.
- Navigation is not delayed by animation or by the loading of the target view.
- No new runtime dependency is introduced.
- All player-facing trail text is in European Spanish; campaign names come from the catalog as
  data and are never translated.

## 5. Key entities

- **View**: one of main menu, cross-campaign run list, statistics dashboard, backup view,
  campaign selection, run selection, run creation or run detail. View state is ephemeral.
- **Trail**: ordered list of levels rendered by the shell. Root level `Inicio`; campaign-selection
  level named `Campañas`; campaign level carrying its display name and the `run-selection`
  destination, without storing the campaign identifier; leaf level named after the active view
  (`Partida` for a run detail, `Nueva partida` for run creation). It is never persisted and never
  represented in the URL.
- **Trail destination**: the view a non-current level opens. `Inicio` targets the main menu,
  `Campañas` targets the campaign selection, and the campaign level carries the `run-selection`
  destination; `src/App.ts` resolves the active campaign identifier (`detailCampaignId ??
  campaignId`) to show that campaign's run selection. The current level has no destination.
- **Trail control**: the DOM control rendering an activatable level. It is a button, because no
  URL navigation happens, and exposes its visible label as its accessible name.
- **Focus target**: the element that receives focus after a view change. It is derived from the
  rendered view and does not outlive it.
- **Active sort**: the default ordering used by the run selection. It is reset on re-entry rather
  than stored.

## 6. Success criteria

- Every functional requirement is covered by an automated test that fails before the
  implementation and passes after it.
- A keyboard-only pass reaches the main menu from a run detail in one activation and from every
  other view in one activation, without losing focus.
- A screen-reader pass announces the new view and its location after each trail activation, and
  reads only the current level as the current location.
- A manual check at mobile, tablet and desktop widths shows a usable, wrapping trail with no
  overlap or horizontal scrolling.
- Reloading at any depth shows the main menu, and no navigation step changes the URL or adds a
  history entry.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang` pass.

## 7. Assumptions

- Campaign names shown in the trail come from the existing catalog entry for the selected
  campaign.
- The run level uses the static label `Partida` because campaign runs have no player-defined
  name.
- The trail is rendered with buttons instead of links because navigation is in memory and no URL
  is involved.
- Run creation already exposes `Cancelar` without a discard confirmation; the trail reuses the
  same semantics.
- The shell is plain DOM rendered by the application controller; no framework or router is
  introduced.
- No animation is required between views.

## 8. Dependencies

- `specs/020-navigation-shell/spec.md` for the shell, trail, focus and announcement contract this
  feature amends.
- `specs/021-main-menu/spec.md` for the `Inicio` root and the campaign selection return path.
- `specs/022-my-runs/spec.md`, `specs/023-statistics/spec.md` and
  `specs/025-import-export/spec.md` for the top-level views that return to the main menu through
  `Inicio`.
- `specs/001-campaign-selection/spec.md`, `specs/002-campaign-run-selection/spec.md`,
  `specs/005-campaign-run-detail/spec.md` and `specs/012-campaign-run-creation/spec.md` for the
  destination views and the no-router rule (D-04).
- `src/features/navigation-shell/domain/trail.ts` for the trail levels and destinations.
- `src/features/navigation-shell/ui/navigation-shell.ts` for the trail rendering and callback.
- `src/App.ts` for the in-memory view state and the screen factories.
- The campaign catalog for campaign display names.
- The shared design tokens for the trail presentation.

## 9. Out of scope

- A router, URL segments, deep links or hash navigation (D-04, D-20).
- Browser back and forward handling, and any history entry creation.
- Restoring the last open campaign or run after a reload.
- A separate back control, a navigation stack or breadcrumb dropdown menus.
- Preserving unsubmitted form data when leaving run creation.
- In-page navigation inside a run detail (section jump bars, tabs or scroll-spy).
- Switching between runs of a campaign from inside a run.
- Search, filtering or grouping in the campaign list.
- Persisting navigation state, scroll positions or sort preferences.
- Navigation animations, transitions or gestures.
- New dependencies, campaign rule changes or persisted data changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-04 | Navigation stays ephemeral: no router and no URL deep links; a reload returns to the main menu. |
| D-20 | The run detail keeps an explicit return path, now provided by the activatable trail. |
| D-91 | Every view change moves focus into the new view and announces the active trail. |
| D-93 | Returning to a previously visited view resets it to the top with the default sort. |
| D-127 | The trail replaces the `Volver` control: every non-current resolvable level is activatable, the current level is not. |
| D-128 | The navigation model stays in memory; no URL or history entry is introduced. |
| D-129 | Run creation keeps `Cancelar`; trail activation discards the unsubmitted form with the same effect and supersedes the single-return-control rule. |
| D-130 | Activatable trail levels keep the bordered card-surface button treatment of the former shell return control instead of rendering as plain text links. |
