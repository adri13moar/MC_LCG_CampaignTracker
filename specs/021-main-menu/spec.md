# Spec 021 — Main Menu

This feature's requirements use the `F021-FR-xxx` namespace. It introduces the application's
root view and extends the in-memory navigation contract of specs 001, 002, 005, 012 and 020
without introducing a router (D-04, D-20).

## 1. Context and objective

The application currently opens on the campaign selection, so the player has no top-level
destination chooser and the campaign list doubles as the root view. This feature adds a main
menu that becomes the new root, preceding the campaign selection. The menu offers three entries
in a fixed order: `Mis partidas` and `Estadísticas`, whose features are not specified yet and
therefore stay disabled with a visible `Próximamente` state, and `Campañas`, which opens the
existing campaign selection. The feature reuses the in-memory navigation model and the existing
navigation shell, and amends the shell contract so the campaign selection gains a return path
to the menu and the trail starts at the new root.

## 2. Needs

### Users / actors

- Campaign Tracker player opening the application with mouse, touch or keyboard.
- Assistive-technology user (screen reader or keyboard-only) who needs to discover every menu
  entry, including the unavailable ones, and know how to leave the campaign list.

### User stories

- US1 (P1): As a player I want a main menu when I open the application so that I can choose
  between my runs, statistics and the campaign list.
- US2 (P1): As a player I want the campaign list to have a way back to the menu so that I can
  switch to another section without reloading the app.
- US3 (P2): As a player I want to see which sections are not available yet so that I do not
  expect them to work.
- US4 (P2): As a keyboard or screen-reader user I want the menu entries to be reachable,
  announced and clearly marked when unavailable.

## 3. User scenarios and testing

### User Story 1 — The menu is the application root (Priority: P1)

The application opens on the main menu instead of the campaign selection.

**Why this priority**: The menu is the entry point for every other section; without it the new
navigation level does not exist.

**Independent Test**: Load the application and verify the main menu is shown, the trail reads
`Inicio`, and no back control is offered.

**Acceptance scenarios**:

1. **Given** the application loads, **When** the main menu renders, **Then** it shows the level-one
   heading and the three entries in the order `Mis partidas`, `Estadísticas`, `Campañas`.
2. **Given** the main menu is shown, **When** the player inspects the navigation shell, **Then**
   the trail shows only `Inicio` and no back control is offered.
3. **Given** the player is on any view, **When** the application is reloaded, **Then** the main
   menu is shown with the trail reset to `Inicio`.

### User Story 2 — Reach the campaign list and return (Priority: P1)

`Campañas` opens the existing campaign selection, which returns to the menu.

**Why this priority**: Without a working destination the menu is decorative, and without a
return path the campaign selection becomes a dead end from the new root.

**Independent Test**: From the main menu activate `Campañas`, verify the campaign selection,
then activate the shell back control and verify the main menu with the trail reset.

**Acceptance scenarios**:

1. **Given** the main menu is shown, **When** the player activates `Campañas`, **Then** the
   campaign selection is shown.
2. **Given** the campaign selection is shown, **When** it renders, **Then** the trail reads
   `Inicio › Campañas` and the back control named `Volver` is available.
3. **Given** the campaign selection is shown, **When** the player activates the shell back
   control, **Then** the main menu is shown with the trail showing only `Inicio`.
4. **Given** the campaign selection was scrolled down, **When** the player returns to the main
   menu, **Then** the menu starts at the top.
5. **Given** the player is on the main menu, **When** the player opens a campaign and its run
   list and then returns, **Then** the trail on the campaign list is `Inicio › Campañas` and the
   menu is reachable in one back step from it.

### User Story 3 — Unavailable sections are visible (Priority: P2)

`Mis partidas` and `Estadísticas` appear as disabled entries until their features exist.

**Why this priority**: The player must not mistake a missing feature for a broken control.

**Independent Test**: Activate each disabled entry by pointer and keyboard and verify nothing
changes; verify the screen reader exposes the label and the unavailable state.

**Acceptance scenarios**:

1. **Given** the main menu is shown, **When** the entries render, **Then** `Mis partidas` and
   `Estadísticas` are shown as disabled cards with the visible text `Próximamente`.
2. **Given** a disabled entry, **When** the player activates it by pointer, keyboard or assistive
   technology, **Then** the view, the trail and the URL do not change.
3. **Given** a disabled entry, **When** a screen reader reaches it, **Then** its accessible name
   includes its label and its unavailable state.
4. **Given** the player returns from the campaign flow, **When** the menu renders again, **Then**
   both entries are still disabled and nothing about their state has been persisted.

### User Story 4 — Orientation and accessibility (Priority: P2)

Every transition between the menu and the campaign list leaves the player oriented.

**Why this priority**: The new root adds a navigation step, so focus and announcement must not be
lost when crossing it.

**Independent Test**: Navigate menu → campaigns → menu using only the keyboard and verify focus
lands inside the new view and the trail is announced after each change.

**Acceptance scenarios**:

1. **Given** any transition between the main menu and the campaign selection, **When** the new
   view renders, **Then** keyboard focus is at the start of the new view content.
2. **Given** any transition between the main menu and the campaign selection, **When** the new
   view renders, **Then** the active trail is announced to assistive technology.
3. **Given** the main menu, **When** the player reaches `Campañas` by keyboard, **Then** it can be
   activated with Enter or Space and shows a visible focus indicator.
4. **Given** the main menu, **When** it is traversed with a screen reader, **Then** the three
   entries are exposed inside a navigation region named `Menú principal`.

### Edge cases

- The campaign catalog fails or is slow: the main menu still renders and `Campañas` stays
  operable, because the menu does not depend on catalog data.
- The player activates `Campañas` repeatedly before the campaign selection renders: duplicate
  views are not mounted.
- The player uses browser back or forward: no history entry exists and the URL never changes.
- The player reloads while on the campaign selection: the main menu is shown, not the campaign
  selection.
- A disabled entry is activated repeatedly: nothing happens and no feedback beyond its existing
  `Próximamente` state is produced.
- The main menu is shown at 320 CSS px width: all three entries remain fully visible and usable
  without horizontal scrolling.
- The PWA update banner is present: it does not overlap or hide the menu entries.
- The player reaches the menu after visiting a run detail: the campaign selection still returns
  to `Inicio › Campañas` one step at a time.

## 4. Functional requirements

- **F021-FR-001**: THE SYSTEM SHALL show the main menu when the application loads.
- **F021-FR-002**: THE SYSTEM SHALL present the main menu entries in the order `Mis partidas`,
  `Estadísticas` and `Campañas`.
- **F021-FR-003**: WHEN the player activates `Campañas`, THE SYSTEM SHALL show the campaign
  selection.
- **F021-FR-004**: THE SYSTEM SHALL show the main menu as the root level of the navigation trail.
- **F021-FR-005**: WHEN the campaign selection is shown, THE SYSTEM SHALL show the trail
  `Inicio › Campañas`.
- **F021-FR-006**: WHEN the player activates the shell back control on the campaign selection,
  THE SYSTEM SHALL show the main menu.
- **F021-FR-007**: THE SYSTEM SHALL NOT offer a shell back control on the main menu.
- **F021-FR-008**: WHILE `Mis partidas` has no specified destination, THE SYSTEM SHALL render its
  entry as disabled with the visible text `Próximamente`.
- **F021-FR-009**: WHILE `Estadísticas` has no specified destination, THE SYSTEM SHALL render its
  entry as disabled with the visible text `Próximamente`.
- **F021-FR-010**: WHEN the player activates a disabled entry by pointer, keyboard or assistive
  technology, THE SYSTEM SHALL NOT change the view, the trail or the URL.
- **F021-FR-011**: THE SYSTEM SHALL expose each disabled entry with an accessible name that
  includes its label and its unavailable state.
- **F021-FR-012**: THE SYSTEM SHALL expose the three entries inside a navigation region named
  `Menú principal`.
- **F021-FR-013**: THE SYSTEM SHALL render a level-one heading with the application name
  `Rastreador de Campañas de Marvel Champions`.
- **F021-FR-014**: THE SYSTEM SHALL keep `Campañas` operable with Enter and Space.
- **F021-FR-015**: WHEN a view change completes, THE SYSTEM SHALL move keyboard focus to the start
  of the new view content.
- **F021-FR-016**: WHEN a view change completes, THE SYSTEM SHALL announce the active trail to
  assistive technology.
- **F021-FR-017**: THE SYSTEM SHALL NOT change the document URL or create browser history
  entries when navigating between the main menu and the campaign selection.
- **F021-FR-018**: WHEN the player returns to the main menu, THE SYSTEM SHALL show it at the top.
- **F021-FR-019**: IF the player activates `Campañas` again before the campaign selection is
  shown, THEN THE SYSTEM SHALL ignore the repeated activation and SHALL NOT mount duplicate
  views.
- **F021-FR-020**: THE SYSTEM SHALL render the main menu without loading the campaign catalog.
- **F021-FR-021**: THE SYSTEM SHALL NOT enable `Mis partidas` or `Estadísticas` until a
  specification defines their destination.

### Non-functional requirements

- Mobile-first: the menu remains fully usable at 320 CSS px width and every entry keeps a touch
  target of at least 44 by 44 CSS px.
- Accessibility: every entry is reachable by keyboard with a visible focus indicator; the
  unavailable state is exposed in text and not by color alone; the navigation region has the
  accessible name `Menú principal`.
- Navigation is not delayed by animation.
- No new runtime dependency is introduced.
- All player-facing menu text is in European Spanish; campaign names come from the catalog as
  data and are never translated.

## 5. Key entities

- **View**: main menu, campaign selection, run selection, run creation or run detail. The main
  menu is the root; the campaign selection returns to it; the deeper views keep the return
  targets defined by spec 020. View state is ephemeral.
- **Menu entry**: one of the three cards. It has a label, an availability state (available or
  not yet implemented) and, only when available, a destination view. `Campañas` is available and
  points to the campaign selection; `Mis partidas` and `Estadísticas` are not yet implemented and
  have no destination.
- **Trail**: ordered, read-only list of levels. Root level `Inicio`; the campaign selection
  appends `Campañas`; deeper levels keep the campaign and leaf levels defined by spec 020. It is
  never persisted and never represented in the URL.
- **Focus target**: the element that receives focus after a view change, derived from the
  rendered view.
- **Unavailable state**: a non-persistent presentation state of an entry with no destination;
  it is defined by the specification of its feature, not by stored user data.

## 6. Success criteria

- Every functional requirement is covered by an automated test that fails before the
  implementation and passes after it.
- A keyboard-only round trip from the main menu to the campaign selection and back completes
  without losing focus.
- A screen-reader pass announces the trail after each transition and reads both disabled entries
  with their label and unavailable state.
- A manual check at mobile, tablet and desktop widths shows a usable menu with no overlap or
  horizontal scrolling.
- Reloading the application shows the main menu, and no navigation step changes the URL or adds
  a history entry.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang` pass.

## 7. Assumptions

- The application name in the menu heading is the PWA manifest name
  `Rastreador de Campañas de Marvel Champions` defined by spec 008.
- The main menu reuses the existing shared design tokens and the existing navigation shell; no
  new visual identity is introduced by this feature.
- The campaign selection reached from the menu is the existing screen without content changes;
  only its navigation shell context changes.
- The disabled entries are rendered as action cards but remain reachable by keyboard so their
  unavailable state is perceivable; they are not removed from the accessibility tree.
- `Próximamente` is the only status text for the unavailable entries.
- The main menu adds no persisted data of its own.
- No animation is required between the menu and the campaign selection.

## 8. Dependencies

- `specs/020-navigation-shell/spec.md` for the shell, the trail and focus behaviour, amended by
  this feature so the root moves from `Campañas` to `Inicio`.
- `specs/001-campaign-selection/spec.md` for the campaign selection destination and the no-router
  rule (D-04).
- `src/App.ts` for the in-memory view state and the existing screen factories.
- `src/features/navigation-shell/domain/trail.ts` for the trail levels extended by the new root.
- `specs/008-pwa-offline-install/spec.md` for the application name used in the heading.
- `src/features/shared-theme/styles/tokens.css` for the menu presentation tokens.

## 9. Out of scope

- The `Mis partidas` view and its cross-campaign run list content.
- The `Estadísticas` view and any statistics or metrics.
- Enabling the two unavailable entries or defining their destinations.
- A persistent bottom navigation bar, sidebar, drawer or hamburger menu.
- A router, URL segments, deep links or hash navigation (D-04, D-20).
- Browser back and forward handling, and any history entry creation.
- Restoring the last open section, campaign or run after a reload.
- Search, filtering or grouping in the menu.
- Persisting menu state, entry availability or scroll positions.
- Navigation animations, transitions or gestures.
- Visual identity changes beyond reusing the existing tokens.
- New dependencies, campaign rule changes or persisted data changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-95 | The main menu becomes the application root and precedes the campaign selection; reload lands on `Inicio` and the campaign selection gains a back control to it. |
| D-96 | The menu presents three action cards in the order `Mis partidas`, `Estadísticas`, `Campañas`; only `Campañas` is navigable in this iteration. |
| D-97 | `Mis partidas` and `Estadísticas` render as disabled cards with a visible and accessible `Próximamente` state and no destination until their features are specified. |
| D-98 | Spec 020 is amended so the shell contract reflects the new root: `Inicio` trail, back control on the campaign selection and reload landing on the main menu. |
