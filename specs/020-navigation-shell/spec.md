# Spec 020 — Navigation Shell

This feature's requirements use the `F020-FR-xxx` namespace. It extends the in-memory
navigation contract of specs 001, 002, 005 and 012 without introducing a router (D-04, D-20).
Spec 021 amends this spec: the main menu becomes the root and the campaign selection gains a
return path to it. Spec 027 amends it again: the back control is replaced by the activatable
trail, so every non-current level navigates directly to its view.

## 1. Context and objective

The application exposes five views — main menu, campaign selection, run selection, run
creation and run detail — swapped in memory by an application-level controller. The main menu
is the root, and the campaign selection is reached from it. The hierarchy is one-way in
practice: the run selection has no return control at all, the run detail is left through a
button placed below its notes and scenario list, and every swap replaces the whole view, which
drops keyboard focus onto the document body. This feature adds a persistent navigation shell
made of a trail that states the hierarchy and provides the way back in every state, and
restores keyboard and assistive-technology orientation after each view change. Navigation
remains ephemeral: no URL, no history entries, no router. Since spec 027 the trail is the
navigation control and no separate back control is rendered.

## 2. Needs

### Users / actors

- Campaign Tracker player navigating with mouse, touch or keyboard.
- Assistive-technology user (screen reader or keyboard-only) who needs to know which view is
  active and how to leave it.

### User stories

- US1 (P1): As a player I want to return from a campaign's run list to the campaign list and
  from the campaign list to the main menu so that I can switch sections without reloading the
  app.
- US2 (P1): As a player I want a return control at the top of a run so that I do not have to
  scroll to the end of a long run detail to leave it.
- US3 (P2): As a player I want to see where I am in the hierarchy so that I stay oriented while
  moving between campaigns and runs.
- US4 (P2): As a keyboard or screen-reader user I want focus and an announcement after each
  view change so that I know the new view is ready and where I am.

## 3. User scenarios and testing

### User Story 1 — Return from the run list and the campaign list (Priority: P1)

The run list gains a visible return path to the campaign list, and the campaign list gains one
to the main menu.

**Why this priority**: The run list is currently a dead end, and the campaign list has no way
back to the menu; only a page reload escapes either state.

**Independent Test**: Open a campaign, activate the `Campañas` trail level, verify campaign
selection is shown with the trail one level deep, then activate `Inicio` and verify the main
menu.

**Acceptance scenarios**:

1. **Given** the run selection for a campaign is shown, **When** the player activates the
   `Campañas` trail level, **Then** the campaign selection is shown.
2. **Given** the campaign selection is shown, **When** the view renders, **Then** the trail
   reads `Inicio › Campañas`, `Inicio` is activatable and `Campañas` is the current level.
3. **Given** the player returned from a run list that was scrolled down, **When** campaign
   selection is shown, **Then** it starts at the top.
4. **Given** the campaign selection is shown, **When** the player activates the `Inicio` trail
   level, **Then** the main menu is shown with the trail showing only `Inicio`.

### User Story 2 — Leave a run from the top (Priority: P1)

A run detail can be left from the shell without scrolling to its action row.

**Why this priority**: The only existing exit sits after the notes and scenario list, so long
campaigns require a full scroll to navigate away.

**Independent Test**: Scroll a run detail to the end, return to the top, activate the campaign
trail level, verify the run selection for the same campaign is shown.

**Acceptance scenarios**:

1. **Given** a run detail is shown, **When** the player activates the campaign trail level,
   **Then** the run selection for the same campaign is shown.
2. **Given** a run detail is shown, **When** the action row renders, **Then** it contains only
   the status action (`Abandonar` or `Reabrir`) and no return control.
3. **Given** a campaign run is read-only, **When** the player leaves through the shell,
   **Then** the run and its stored data are unchanged.

### User Story 3 — Orientation in the hierarchy (Priority: P2)

The shell states the current position in the hierarchy.

**Why this priority**: Campaign and run views carry campaign-specific headers but no common
location indicator, so a player switching between campaigns can lose context.

**Independent Test**: Visit each view and verify the trail grows by one level per depth and
marks the last level as current.

**Acceptance scenarios**:

1. **Given** the campaign selection is shown, **When** it renders, **Then** the trail reads
   `Inicio › Campañas`.
2. **Given** a campaign is selected, **When** the run selection is shown, **Then** the trail
   reads `Inicio › Campañas › <campaign name>`.
3. **Given** a run is open, **When** the run detail is shown, **Then** the trail reads
   `Inicio › Campañas › <campaign name> › Partida`.
4. **Given** a new run is being created, **When** the run creation is shown, **Then** the trail
   reads `Inicio › Campañas › <campaign name> › Nueva partida` and the only return control is
   `Cancelar`.
5. **Given** any trail is shown, **When** the player activates a non-current level, **Then** the
   corresponding ancestor view is shown; the current level is not activatable.

### User Story 4 — Focus and announcement after navigation (Priority: P2)

Each view change leaves the player oriented for keyboard and screen-reader use.

**Why this priority**: Replacing the view currently discards focus to the document body, so the
next Tab starts from the beginning of the document and the view change is silent.

**Independent Test**: Navigate using only the keyboard through all five views and verify focus
lands inside the new view and the trail announcement is exposed.

**Acceptance scenarios**:

1. **Given** any view change, **When** the new view has rendered, **Then** keyboard focus is at
   the start of the new view content.
2. **Given** any view change, **When** the new view has rendered, **Then** the active trail is
   announced to assistive technology.
3. **Given** a view is in a loading, empty, error, not-found, unsupported or inconsistent
   state, **When** it renders, **Then** its return control is still available.
4. **Given** an activatable trail level, **When** it is reached by keyboard, **Then** it can be
   activated with Enter or Space and exposes its visible label as its accessible name.

### Edge cases

- The campaign catalog fails while the shell must show the campaign name: only the resolvable
  trail levels are shown, and the activatable levels stay available.
- The run detail reports a not-found, unsupported or inconsistent state: the trail remains
  available with the levels it can resolve.
- The run selection is empty or still loading: the trail remains available.
- The player activates the return control repeatedly before the target view renders: duplicate
  views are not mounted.
- The player reloads the application at any depth: the main menu is shown and the trail is
  reset to `Inicio`.
- The player is on the campaign selection: `Inicio` returns to the main menu.
- The campaign catalog fails while the campaign selection is shown: the trail still reads
  `Inicio › Campañas` and `Inicio` stays activatable.
- The player uses run creation: `Cancelar` remains available, the trail levels are activatable
  and leaving through them lands on their target view.
- The run detail is long: the shell stays available while the content scrolls.
- A campaign has no display name: the trail omits that level and never exposes a raw internal
  identifier to the player.

## 4. Functional requirements

- **F020-FR-001**: THE SYSTEM SHALL render a navigation shell above the content of every
  product view.
- **F020-FR-002**: THE SYSTEM SHALL show the current position as a trail that starts at the
  root level `Inicio` and appends one level for each deeper view, starting with `Campañas` for
  the campaign selection.
- **F020-FR-003**: WHEN the player activates the `Campañas` trail level on the run selection, THE
  SYSTEM SHALL show the campaign selection.
- **F020-FR-004**: WHEN the player activates the campaign trail level on a run detail, THE SYSTEM
  SHALL show the run selection for the same campaign.
- **F020-FR-005**: THE SYSTEM SHALL NOT offer an activatable trail level on the main menu.
- **F020-FR-006**: THE SYSTEM SHALL NOT render a back control in any view; the trail levels are
  the shell's navigation controls.
- **F020-FR-007**: THE SYSTEM SHALL NOT place a return control in the run detail action row.
- **F020-FR-008**: WHILE a view is loading, empty, in error, not found, unsupported or
  inconsistent, THE SYSTEM SHALL keep that view's resolvable trail levels available.
- **F020-FR-009**: WHEN a view change completes, THE SYSTEM SHALL move keyboard focus to the
  start of the new view content.
- **F020-FR-010**: WHEN a view change completes, THE SYSTEM SHALL announce the active trail to
  assistive technology.
- **F020-FR-011**: WHEN the player returns to a previously visited view, THE SYSTEM SHALL show
  it at the top with its default sort order.
- **F020-FR-012**: IF a campaign display name cannot be resolved, THEN THE SYSTEM SHALL show
  only the trail levels it can resolve and SHALL keep the activatable levels available.
- **F020-FR-013**: THE SYSTEM SHALL make every resolvable trail level except the current one
  activatable; the current level SHALL NOT be activatable.
- **F020-FR-014**: THE SYSTEM SHALL NOT change the document URL or create browser history
  entries during navigation.
- **F020-FR-015**: WHEN the application is reloaded, THE SYSTEM SHALL show the main menu.
- **F020-FR-016**: IF a trail level is activated again before the target view is shown, THEN THE
  SYSTEM SHALL ignore the repeated activation and SHALL NOT mount duplicate views.
- **F020-FR-017**: THE SYSTEM SHALL expose the trail as a navigation region and mark its last
  level as the current location.
- **F020-FR-018**: THE SYSTEM SHALL give each activatable trail level an accessible name equal to
  its visible label.
- **F020-FR-019**: THE SYSTEM SHALL keep the shell available while the view content scrolls.
- **F020-FR-020**: WHEN the player activates the `Inicio` trail level on the campaign selection,
  THE SYSTEM SHALL show the main menu.

### Non-functional requirements

- Mobile-first: the shell remains fully usable at 320 CSS px width, and every activatable trail
  level keeps a touch target of at least 44 by 44 CSS px.
- Accessibility: every activatable trail level is reachable and operable with the keyboard alone,
  focus is visible, and the announcement does not interrupt other speech.
- Navigation is not delayed by animation or by the loading of the target view.
- No new runtime dependency is introduced.
- All player-facing shell text is in European Spanish; campaign names come from the catalog as
  data and are never translated.

## 5. Key entities

- **View**: one of main menu, campaign selection, run selection, run creation or run detail.
  The main menu is the root; the other four have ancestor trail levels. View state is ephemeral.
- **Trail**: ordered list of levels; every level except the current one is an activatable
  navigation control. Root level `Inicio`; campaign-selection level named `Campañas`; campaign
  level carrying the campaign identifier and its display name; leaf level named after the active
  view (`Partida` for a run detail, `Nueva partida` for run creation). It is never persisted and
  never represented in the URL.
- **Trail destination**: the view a non-current level opens. `Inicio` targets the main menu,
  `Campañas` targets the campaign selection, and the campaign level targets the run selection for
  the same campaign. The run selection keeps the campaign identifier so the path stays within the
  same campaign.
- **Focus target**: the element that receives focus after a view change. It is derived from the
  rendered view and does not outlive it.
- **Active sort**: the default ordering used by the run selection. It is reset on re-entry
  rather than stored.

## 6. Success criteria

- Every functional requirement is covered by an automated test that fails before the
  implementation and passes after it.
- A keyboard-only pass through main menu, campaign selection, run selection, run detail and run
  creation completes in both directions without losing focus.
- A screen-reader pass announces the new view and its location after each change.
- A manual check at mobile, tablet and desktop widths shows a usable shell with no overlap or
  horizontal scrolling.
- Reloading at any depth shows the main menu, and no navigation step changes the URL or adds a
  history entry.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run lint:lang` pass.

## 7. Assumptions

- Campaign names shown in the trail come from the existing catalog entry for the selected
  campaign.
- The run level uses the static label `Partida` because campaign runs have no player-defined
  name.
- The main menu has no activatable trail level because it is the hierarchy root, and the campaign
  selection returns to it through `Inicio`.
- Run creation already exposes `Cancelar`; its trail levels are activatable and leaving through
  them discards the unsubmitted form with the same effect (D-129).
- The shell is plain DOM rendered by the application controller; no framework or router is
  introduced.
- No animation is required between views.

## 8. Dependencies

- `src/App.ts` for the in-memory view state and the existing screen factories.
- `specs/021-main-menu/spec.md` for the main menu that becomes the root and amends this spec.
- `specs/027-trail-navigation/spec.md` for the amendment that replaces the back control with the
  activatable trail.
- `specs/001-campaign-selection/spec.md` for the campaign selection view and the no-router rule
  (D-04).
- `specs/002-campaign-run-selection/spec.md` for the run list this feature gives a return path.
- `specs/005-campaign-run-detail/spec.md` for the run detail back behavior (D-20) that moves to
  the shell.
- `specs/012-campaign-run-creation/spec.md` for the creation cancel path.
- The campaign catalog for campaign display names.
- The shared design tokens for the shell presentation, defined by the visual pass.

## 9. Out of scope

- A router, URL segments, deep links or hash navigation (D-04, D-20).
- Browser back and forward handling, and any history entry creation.
- Restoring the last open campaign or run after a reload.
- A separate back control, a navigation stack, dropdown menus or a sidebar.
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
| D-20 | The run detail keeps an explicit return path, now provided by the shell instead of a second bottom button. |
| D-90 | The shell renders a trail (`Inicio › Campañas › <campaign name> › Partida`) and never touches the URL. The trail was read-only when introduced; D-127 supersedes that part. |
| D-91 | Every view change moves focus into the new view and announces the active trail. |
| D-92 | The way back is available in every non-root state through the activatable trail. Run creation keeps `Cancelar`; D-129 supersedes the single-return-control part. |
| D-93 | Returning to a previously visited view resets it to the top with the default sort. |
| D-94 | The run detail has no return control in its action row; the action row keeps only `Abandonar` or `Reabrir`. |
| D-95 | The main menu becomes the root and the campaign selection gains an `Inicio` trail level that returns to it; D-127 replaces the back control with the activatable trail. |
| D-98 | The trail root is `Inicio` (then `Campañas` for the campaign selection) and a reload lands on the main menu. |
| D-127 | The trail replaces the back control: every non-current resolvable level is activatable, and the current level is not. |
| D-128 | Navigation stays in memory: no URL or history entry is introduced by trail activation. |
| D-129 | Run creation keeps `Cancelar`; trail activation discards the unsubmitted form with the same effect, and the single-return-control rule is superseded. |
