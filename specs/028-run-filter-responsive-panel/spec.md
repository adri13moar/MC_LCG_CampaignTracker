# Spec 028 — Responsive Run Filter Panel

**Feature Branch**: `028-run-filter-responsive-panel`

**Created**: 2026-12-16

**Status**: Draft

**Input**: User description: "The filter panel moves to the top when the window is stretched. Replace the
viewport breakpoint jump with a collapsible filter control on narrow widths and a sticky sidebar on
wide widths, without layout shift." Follow-up: "I want dropdowns for all options at the side zone
and the top zone; the user must see all parameters but only the selected options." Follow-up 2:
"At `Mis partidas` we shall add a filter for the campaigns, only in `Mis partidas`, not in the
campaign run selection."

This feature's requirements use the `F028-FR-xxx` namespace. It reuses the shared run filter panel
defined by `specs/022-my-runs/spec.md` and `specs/002-campaign-run-selection/spec.md` and amends
their responsive filter wording (D-101, D-113) and the existing 1024 CSS px viewport breakpoint.

## 1. Context and objective

The shared filter panel renders the three checkbox groups `Jugadores`, `Estado` and `Aspecto`. Its
stylesheet, `src/features/run-lifecycle/ui/run-filter-panel.css`, places the panel above the run
list below a `1024px` viewport media query and moves it into a sticky right-hand sidebar (`18rem`,
`top: 5rem`) at 1024 CSS px and wider. Both consumer screens cap their content column at 960 CSS px,
so the layout flips at a viewport width that is wider than the content column itself. Crossing the
threshold removes the three fieldsets from above the list and re-narrows the list column by about
300 CSS px in a single pixel of resize, which visibly reflows the cards and loses the player's
reading position. On narrow widths the always-expanded panel also pushes the run list down.

The objective is to make the filter controls predictable while the window is resized:

- On narrow content widths the filters collapse by default behind a `Filtros` toggle placed in the
  screen's existing toolbar (`Campañas` run selection) or filter bar (`Mis partidas`), so the run
  list starts immediately below the toolbar. Activating the toggle reveals the panel in place above
  the cards as three independent group dropdowns; each trigger shows the parameter name and only
  its checked values, and opening one reveals its options inline as a horizontal wrapping row.
- On wide content widths the panel stays a sticky right-hand sidebar next to the run list, always
  visible, with the toggle hidden. Its three group dropdowns show the same group-name plus
  selected-values triggers, and opening one reveals its options inline with the existing vertical
  option design.
- In `Mis partidas` only, the filter panel starts with a fourth multi-select dropdown group
  labelled `Campaña` listing the campaigns that have stored runs plus `Campaña no disponible` when
  needed. The per-campaign run selection never renders a campaign filter.
- The arrangement is selected from the screen content column's own width (container query) instead
  of the viewport. The content column cap increases from 960 to 1200 CSS px so the two-column
  layout has room for both the list and the sidebar, and the layout stops changing once the cap is
  reached.
- The sticky offset below the navigation shell header derives from a shared header-height token, and
  the document reserves the scrollbar gutter so the content width does not oscillate.

## 2. Needs

### Users / actors

- Campaign Tracker player opening the per-campaign run selection or `Mis partidas` on a phone,
  tablet or desktop window, including while resizing the window.
- Keyboard-only and screen-reader user who needs to know whether the filter controls and each group
  dropdown are expanded, which values are selected in each group and how many filter checkboxes
  are active.

### User stories

- US1 (P1): As a player on a narrow window, I want the run list to start right below the toolbar with
  the filters behind a `Filtros` control, so that the filter panel does not push the list down; when
  I open the filters I want all three parameters visible as dropdowns that list only my selected
  values, and opening one shows its options horizontally so the panel stays compact above the cards.
- US2 (P1): As a player on a wide window, I want the filter panel as a sticky right-hand sidebar
  next to the run list, showing all three parameters as dropdowns that list only their selected
  values, and opening one shows the options inline with the existing vertical design, so that I can
  change filters while scrolling without losing sight of the cards.
- US3 (P2): As a player resizing the window, I want the filter panel and list to settle into one
  arrangement driven by the content column width, so that the panel does not jump above the list or
  reflow the cards at a viewport breakpoint.
- US4 (P2): As a keyboard or screen-reader user, I want the `Filtros` control to report whether the
  panel is expanded and how many checkboxes are active, and I want every group dropdown trigger to
  report whether its option list is expanded and which values are selected, with the wide layout
  exposing the group triggers directly without a redundant toggle.
- US5 (P1): As a player browsing `Mis partidas` across campaigns, I want a `Campaña` dropdown that
  lists only the campaigns I actually have runs in (plus `Campaña no disponible` for missing
  catalog campaigns), so that I can narrow the list to one or more campaigns while the per-campaign
  run selection stays unchanged.

## 3. User scenarios and testing

### User Story 1 — Collapsible filters on narrow content widths (Priority: P1)

Below the wide-layout threshold the filter panel is collapsed by default behind a `Filtros` toggle,
and activating the toggle reveals or hides the panel in place. When the panel is displayed, all
three parameters are present as independent group dropdowns whose triggers list only the checked
options; opening one reveals its checkboxes inline, laid out horizontally above the cards.

**Why this priority**: The pushed-down list and the expanded filter block above the cards are the
immediate cause of the lost reading position on narrow windows.

**Independent Test**: Render both run-list screens in the ready state below the wide threshold,
verify the `Filtros` toggle and the collapsed panel attributes, activate the toggle, check a
checkbox and verify the panel stays expanded and the count badge updates, then collapse it again
and verify no filter value changed.

**Acceptance scenarios**:

1. **Given** the campaign run selection or `Mis partidas` ready state below the wide threshold,
   **When** the screen renders, **Then** a native button labelled `Filtros` is present in the run
   toolbar (campaign run selection) or inside the filter bar (`Mis partidas`), the button carries
   `aria-controls` pointing at the filter panel element id and `aria-expanded="false"`, and the panel
   carries `data-expanded="false"`.
2. **Given** the collapsed panel, **When** the player activates the `Filtros` toggle, **Then**
   `aria-expanded` becomes `"true"`, the panel's `data-expanded` becomes `"true"` and the panel is
   displayed; no checkbox value and no run result changes, and focus remains on the toggle.
3. **Given** the expanded panel with a group dropdown open, **When** the player checks or unchecks
   a checkbox, **Then** the filter results update as before, the panel and the group dropdown stay
   expanded, the group trigger lists the checked values in option order (for example
   `Jugadores: 2, 4`), and the toggle's count badge shows the new number of checked checkboxes
   across the three groups.
4. **Given** the expanded panel, **When** the player activates the toggle again, **Then**
   `aria-expanded` returns to `"false"`, the panel is hidden with `display: none`, and no checkbox
   value changes.
5. **Given** at least one checked checkbox, **When** the screen or panel re-renders, **Then** the
   toggle shows a badge with data-role `filter-count` containing the number of checked checkboxes
   and its accessible name includes the count; **When** no checkbox is checked, **Then** the badge
   is absent and the accessible name is `Filtros`.
6. **Given** a mounted screen with the panel expanded and one or more group dropdowns open,
   **When** a filter changes, the sort changes or the no-results state is entered, **Then** the
   panel and the open group dropdowns stay expanded; **When** the screen is mounted again, **Then**
   the disclosure and every group dropdown start collapsed.
7. **Given** the no-results state on a narrow window, **When** the panel is collapsed, **Then** the
   `Filtros` toggle and its active count remain available; in `Mis partidas` the `Limpiar filtros`
   action clears the checkboxes, removes the badge, restores each group trigger to its group name
   and keeps the disclosure and open-dropdown states.
8. **Given** the expanded panel on a narrow window, **When** it renders, **Then** each of the three
   groups shows a closed dropdown trigger labelled with its group name (`Jugadores`, `Estado`,
   `Aspecto`) with `aria-expanded="false"` and `aria-controls` pointing at its options container;
   the options containers have `data-expanded="false"` and are hidden with `display: none`.
9. **Given** at least one checked checkbox in a group, **When** the panel renders or filters change,
   **Then** that group's trigger shows the group name followed by its checked option labels in
   option order (for example `Jugadores: 2, 4`, `Estado: En curso, Completada`,
   `Aspecto: Justicia, Masacrismo`) and only selected values are listed; a group with nothing
   checked shows only its group name.
10. **Given** a closed group dropdown, **When** the player activates its trigger, **Then** that
    group's options container becomes visible inline below the trigger with `aria-expanded="true"`
    and `data-expanded="true"`, focus stays on the trigger, no checkbox, filter result or other
    group's open state changes, and the narrow horizontal wrapping option row applies; activating
    the trigger again hides the options container again.
11. **Given** several group dropdowns, **When** the player opens them, **Then** each toggles
    independently so more than one can be open at once; **When** the player checks options inside
    an open dropdown, **Then** the dropdown stays open and other open dropdowns stay open.

### User Story 2 — Sticky sidebar on wide content widths (Priority: P1)

At or above the wide-layout threshold the filter panel is always displayed as a sticky right-hand
sidebar and the toggle is hidden. The sidebar shows all three parameters as independent dropdown
triggers listing only their selected values.

**Why this priority**: Keeps the desktop experience the developer expects: filters visible beside
the list while the player scrolls, with the option lists collapsed until needed.

**Independent Test**: In a browser, open both screens with the window wide enough for the content
column to reach its cap, verify the two-column layout, the 18rem sidebar, hidden toggle, the three
closed dropdown triggers, opening one to see vertical options, sticky behavior with a long list and
the offset below the navigation shell header.

**Acceptance scenarios**:

1. **Given** the screen content column is at least 1200 CSS px wide, **When** the ready state
   renders, **Then** the layout is a two-column grid with the run list in the first column and the
   filter panel in a second `18rem` column on the right, the panel is displayed regardless of
   `data-expanded`, and the `Filtros` toggle is hidden with `display: none`.
2. **Given** the wide layout with many run cards, **When** the player scrolls the document down,
   **Then** the filter sidebar sticks below the navigation shell header at
   `calc(var(--shell-header-height) + var(--space-4))` and remains fully visible.
3. **Given** a checkbox is unchecked in the wide layout until none is checked, **Then** the count
   badge is absent and the sidebar stays visible.
4. **Given** a disclosure collapsed on a narrow window, **When** the window widens until the content
   column reaches 1200 CSS px, **Then** the sidebar is shown even though the disclosure state is
   still collapsed; **When** the window narrows again, **Then** the panel returns to collapsed.
5. **Given** the wide layout sidebar, **When** the panel renders, **Then** all three group triggers
   are visible and start closed (`aria-expanded="false"`, options `data-expanded="false"`), each
   showing its group name and, when filters are active, only its checked labels.
6. **Given** a group dropdown opened in the wide sidebar, **Then** its options are visible inline
   beneath the trigger with the existing vertical option design: each option on its own full-width
   line with the `32px` minimum label height, while the other groups stay closed unless opened
   independently.

### User Story 3 — Content-width-driven layout and stable list width (Priority: P2)

The layout switches from the single-column disclosure to the two-column sidebar based on the screen
content column width, not a viewport breakpoint, and stops changing once the column cap is reached.

**Why this priority**: The current viewport media query flips the layout when the viewport itself is
wider than the capped content column, which is why resizing the window makes the filter jump and the
list reflow.

**Independent Test**: Inspect the computed layout at 360, 640, 1023, 1199, 1200 and 1440 CSS px
viewport widths and confirm the threshold follows the content column and the list column width is
864 CSS px once the cap is reached.

**Acceptance scenarios**:

1. **Given** any window width, **When** the filter stylesheet is applied, **Then** no viewport media
   query selects the filter layout; the wide arrangement is selected by an `@container` query
   against the screen content column, which is declared as an inline-size container.
2. **Given** a viewport narrower than 1200 CSS px, **When** the screen renders, **Then** the
   single-column layout is used, the content column fills the available width up to its 1200 CSS px
   cap and the filter disclosure of User Story 1 applies.
3. **Given** the content column has reached its 1200 CSS px cap, **When** the window grows further,
   **Then** the wide layout keeps the list column 864 CSS px wide (1200 px cap minus two
   `--space-4` inline paddings, the `--space-4` gap and the 288 px sidebar) and nothing else in the
   filter layout changes.
4. **Given** the document is at a height where a vertical scrollbar appears or disappears, **When**
   the scrollbar state changes, **Then** the root scroll element reserves the gutter
   (`scrollbar-gutter: stable`) so the content column width does not change and the container query
   does not oscillate.

### User Story 4 — Accessibility and parity across both run-list screens (Priority: P2)

The toggle, the sidebar and the existing checkbox groups are keyboard operable and screen-reader
friendly on both screens.

**Why this priority**: Both screens already promise full keyboard and screen-reader operation of
the filters; the new disclosure control must keep that contract.

**Independent Test**: With the keyboard alone, reach and toggle `Filtros`, open each group dropdown
and confirm its expanded state, selected-value summary and checkbox reachability, and check that
the wide layout exposes the three group triggers directly without a toggle; run an accessibility
inspection of the toggle, group triggers and options in both layouts.

**Acceptance scenarios**:

1. **Given** the narrow layout, **When** keyboard focus reaches the `Filtros` toggle, **Then** it
   shows the shared visible focus indicator, is operable with Enter and Space, and has a minimum
   touch target of 44 by 44 CSS px.
2. **Given** the panel is collapsed on a narrow window, **Then** its group triggers and option lists
   are hidden with `display: none` and are absent from the tab order and the accessibility tree;
   **When** the panel is expanded, **Then** the three group dropdown triggers are reachable by
   keyboard and each trigger opens its option list, where the checkboxes are reachable with their
   visible labels.
3. **Given** the wide layout, **When** a keyboard or screen-reader user reaches the filters, **Then**
   the three group dropdown triggers are directly reachable without activating the hidden `Filtros`
   toggle; each trigger exposes `aria-expanded` and a controls relationship to its options container,
   and its accessible name contains the group name and the checked labels only; the hidden toggle
   is not announced or focusable.
4. **Given** a collapsed group dropdown, **Then** its option labels are hidden with `display: none`
   and are not focusable or announced; **When** the trigger is activated with Enter or Space, **Then**
   the options become reachable while the trigger keeps focus, is at least 44 by 44 CSS px and shows
   the shared visible focus indicator.
5. **Given** either screen, **When** the filter behaviour runs, **Then** the group labels and options
   (`Jugadores` with `1`, `2`, `3`, `4`; `Estado` with `En curso`, `Completada`, `Abandonada`,
   `Derrotada`; `Aspecto` with the five aspects), OR within a group, AND across groups, the absence
   of a `Todos` option, the no-results message `No hay partidas que coincidan con los filtros.`, the
   `Limpiar filtros` action in `Mis partidas` and the reset when the view is reopened from the main
   menu are unchanged.

### User Story 5 — Campaign filter in `Mis partidas` only (Priority: P1)

`Mis partidas` adds a `Campaña` multi-select dropdown before the three shared groups. Campaign run
selection never renders it.

**Why this priority**: The cross-campaign list is the only screen mixing campaigns, so it needs a
campaign filter; the per-campaign run list already belongs to a single campaign.

**Independent Test**: Seed runs across several catalog campaigns plus a run with a missing catalog
campaign, open `Mis partidas`, verify the `Campaña` options and filter results; open the campaign
run selection and verify no `Campaña` group exists.

**Acceptance scenarios**:

1. **Given** `Mis partidas` ready with runs from several campaigns and a run whose campaign is
   absent from the catalog, **When** the filter panel renders, **Then** its first fieldset is
   `campaign-filter` with legend/trigger `Campaña` and options consisting of one entry per campaign
   that has at least one run, labelled with the catalog Spanish name, ordered by campaign identifier
   ascending, followed last by one `Campaña no disponible` option; campaigns without runs are not
   listed.
2. **Given** the `Campaña` dropdown with nothing checked, **Then** the trigger shows `Campaña` and
   the campaign filter does not restrict the list; **When** one or more campaign checkboxes are
   checked, **Then** runs whose campaign matches any checked value are shown (OR within the group),
   combined with the player count, status and aspect groups using AND, and the trigger shows
   `Campaña:` followed by the checked labels in option order (for example
   `Campaña: La Tiranía de Cráneo Rojo, La Sombra del Titán Loco`).
3. **Given** runs whose campaign is missing from the catalog, **When** `Campaña no disponible` is
   checked, **Then** every such run matches that option even though it has no catalog campaign
   identifier; **When** other campaigns are also checked, **Then** both sets of runs are included
   (OR).
4. **Given** campaign checkboxes are checked, **Then** those selections count toward the `Filtros`
   count badge and its singular/plural accessible name (for example one campaign plus one status
   shows `2` and `Filtros (2 activos)`); **When** `Limpiar filtros` is activated, **Then** campaign
   checkboxes clear, the `Campaña` trigger returns to its bare group name, the badge updates and
   the disclosure/open-group states stay preserved; reopening `Mis partidas` clears campaign
   selections.
5. **Given** the campaign filter is applied together with other filters and nothing matches,
   **Then** the no-results message and `Limpiar filtros` action appear as before.
6. **Given** the per-campaign run selection screen (`Campañas`), **When** it renders, **Then** no
   campaign filter group or campaign filter trigger exists and only `Jugadores`, `Estado` and
   `Aspecto` are rendered.
7. **Given** the campaign options are computed while other filters narrow the visible cards,
   **Then** the options still list every campaign that has runs in the loaded data so that hidden
   campaigns remain selectable.

### Edge cases

- Several runs from the same campaign produce exactly one campaign option; runs with a missing
  catalog campaign collapse into one `Campaña no disponible` option.
- Campaign option order is deterministic by campaign identifier ascending, with
  `Campaña no disponible` always last.
- Checking the last active checkbox off in an expanded group dropdown removes the count badge and
  returns that group's trigger text to its group name while the panel and dropdown stay expanded.
- Several group dropdowns can be open at once; opening or closing one never changes another.
- The summary lists checked labels in option order regardless of the order in which they were
  checked; a group with nothing checked shows only its group name with no colon or trailing
  separator.
- A long summary (for example `Estado: En curso, Completada, Abandonada, Derrotada`) wraps inside
  the sidebar trigger and inside the narrow trigger without horizontal scrolling at 320 CSS px.
- Collapsing and reopening the `Filtros` panel on a narrow window keeps each group's open state;
  a freshly mounted screen starts with the panel collapsed and every group dropdown closed.
- `Mis partidas` keeps the filter bar, panel, fieldsets, group triggers and checkboxes mounted
  across filter changes; the disclosure and group toggles only change attributes, text and count,
  never remount the controls.
- A screen mounted with a preloaded expanded disclosure and open-group state (re-render path)
  shows those states with toggle and group-trigger attributes agreeing.
- Two filter disclosures mounted in the same document get distinct panel ids, and every group
  options container has a distinct id matched by its trigger's `aria-controls`.
- The wide layout is shown while the disclosure state is collapsed; narrowing the window again
  restores the collapsed presentation without losing active filters.
- At 320 CSS px width the toolbar toggle, the expanded panel, the three group triggers and any
  opened horizontal option rows wrap without horizontal scrolling.
- A run list with dozens of cards scrolls under the sticky sidebar without the sidebar covering the
  navigation header or being clipped by the list, including while a group dropdown is open.
- The navigation shell trail wraps on a narrow window; the sidebar offset token still positions
  the sidebar below the header in the wide layout where the trail fits on one line.
- The wide sidebar keeps the vertical option design inside opened group dropdowns; only the
  narrow single-column presentation uses horizontal option rows.
- Browser without container query support: the `@container` rules are ignored and the
  single-column disclosure and group dropdowns remain usable.

## 4. Functional requirements

- **F028-FR-001**: THE SYSTEM SHALL use one shared run filter disclosure and panel contract on both
  run-list screens, the per-campaign run selection and `Mis partidas`.
- **F028-FR-002**: THE SYSTEM SHALL render the disclosure toggle as a native `button` with
  `type="button"`, visible label `Filtros`, `aria-controls` set to the filter panel element id and
  `aria-expanded` mirroring the disclosure state (`"true"` or `"false"`).
- **F028-FR-003**: THE SYSTEM SHALL start the disclosure collapsed every time a run-list screen is
  mounted, with `aria-expanded="false"` on the toggle and `data-expanded="false"` on the panel.
- **F028-FR-004**: WHEN the player activates the toggle, THE SYSTEM SHALL flip the disclosure state,
  update `aria-expanded` and the panel's `data-expanded`, keep keyboard focus on the toggle and NOT
  change any checkbox, active filter or run result.
- **F028-FR-005**: THE SYSTEM SHALL render the toggle inside the existing run toolbar in campaign
  run selection and inside the existing filter bar in `Mis partidas`, preceding the panel in DOM
  order, while the panel SHALL remain inside the run filter layout in both screens.
- **F028-FR-006**: WHILE the content column is narrower than the wide-layout threshold, THE SYSTEM
  SHALL display the filter panel only when the disclosure is expanded; when collapsed the panel
  SHALL be hidden with `display: none` so it takes no space above the run list and its controls are
  absent from the tab order and accessibility tree.
- **F028-FR-007**: WHEN one or more checkboxes are checked, THE SYSTEM SHALL show a count badge with
  data-role `filter-count` inside the toggle containing the number of checked checkboxes across the
  three groups and SHALL include that count in the toggle's accessible name as `Filtros (1 activo)`
  for one checked checkbox or `Filtros (N activos)` otherwise; WHEN no checkbox is checked, THE
  SYSTEM SHALL omit the badge and use `Filtros` as the toggle's accessible name.
- **F028-FR-008**: WHEN a checkbox changes, THE SYSTEM SHALL update the count badge and every group
  dropdown summary from the resulting filters, keep the disclosure state and every group dropdown's
  open state unchanged, and NOT close an open dropdown; in `Mis partidas` the filter bar, panel,
  fieldsets, group triggers and checkboxes SHALL NOT be remounted by a filter change.
- **F028-FR-009**: THE SYSTEM SHALL preserve the disclosure state (collapsed or expanded) and each
  group dropdown's open state across filter changes, sort changes, no-results transitions and
  collapsing or reopening the filter panel within the same mounted screen; only mounting a new
  screen instance SHALL reset the disclosure and every group dropdown to collapsed.
- **F028-FR-010**: WHEN the screen content column is at least 1200 CSS px wide, THE SYSTEM SHALL
  render the wide layout: a two-column grid with the run list in the first column and the filter
  panel in a sticky `18rem` second column on the right, the panel displayed regardless of the
  disclosure state, and the toggle hidden with `display: none`.
- **F028-FR-011**: IF the content column is narrower than 1200 CSS px, THEN THE SYSTEM SHALL render
  the single-column layout with the collapsible filters of F028-FR-002–F028-FR-008.
- **F028-FR-012**: THE SYSTEM SHALL select the wide layout from the screen content column's own
  inline size (an inline-size container queried with `@container`), SHALL NOT use a viewport media
  query for the filter layout, and SHALL cap the content column at 1200 CSS px so widening the
  window past the cap changes nothing in the filter layout.
- **F028-FR-013**: WHEN the content column reaches its 1200 CSS px cap in the wide layout, THE
  SYSTEM SHALL keep the list column 864 CSS px wide: the 1200 px content cap minus the `--space-4`
  inline padding on both sides, the `--space-4` grid gap and the 288 px `18rem` sidebar.
- **F028-FR-014**: WHILE the wide layout is active and the list scrolls, THE SYSTEM SHALL stick the
  sidebar below the navigation shell header at `top: calc(var(--shell-header-height) + var(--space-4))`;
  a shared `--shell-header-height` token of 61 CSS px SHALL define the header's minimum height and
  the sticky offset base, and no hardcoded `5rem` sticky offset SHALL remain in the filter
  stylesheet.
- **F028-FR-015**: THE SYSTEM SHALL reserve the document scrollbar gutter with
  `scrollbar-gutter: stable` on the root scroll element so the appearance or disappearance of a
  vertical scrollbar does not change the content column width that drives the container query.
- **F028-FR-016**: THE SYSTEM SHALL make the toggle operable with the keyboard alone using Enter and
  Space, show the shared visible focus indicator and meet a minimum 44 by 44 CSS px touch target;
  the count badge SHALL use design tokens only and SHALL NOT rely on color alone to be understood.
- **F028-FR-017**: THE SYSTEM SHALL keep the visible group names, option order and keyboard
  operation of the three filter groups in both layouts; a collapsed panel's triggers and controls
  SHALL NOT be keyboard reachable or announced, a collapsed group dropdown's options SHALL NOT be
  keyboard reachable or announced, and the wide layout SHALL expose the three group dropdown
  triggers directly without activating the `Filtros` toggle.
- **F028-FR-018**: THE SYSTEM SHALL preserve all existing filter behaviour and labels: the
  `Jugadores`, `Estado` and `Aspecto` checkbox groups, no `Todos` option, OR within a group and AND
  across groups, the no-results message `No hay partidas que coincidan con los filtros.`, the
  `Limpiar filtros` action in `Mis partidas`, the reset when the view is reopened from the main
  menu, and the no-results state keeping the filter controls available; `Limpiar filtros` SHALL
  also remove the count badge, restore every group trigger summary to its group name and preserve
  the disclosure and open-dropdown states.
- **F028-FR-019**: THE SYSTEM SHALL NOT add a runtime dependency, persist the filters, disclosure
  state or group open state, change navigation, or alter the visual theme contract beyond the
  filter toggle, group trigger and count styles and the `--shell-header-height` layout token.
- **F028-FR-020**: WHILE the content column is narrower than the wide-layout threshold and a group
  dropdown is expanded, THE SYSTEM SHALL lay out that group's options horizontally: the group
  trigger on its own line followed by the option labels flowing in a wrapping row sized to their
  content instead of one full-width option per line; each option SHALL keep its checkbox, text
  label and DOM order.
- **F028-FR-021**: WHILE the wide layout is active and a group dropdown is expanded, THE SYSTEM
  SHALL keep the existing sidebar option design: the option labels stacked vertically one per line
  with full-width labels.
- **F028-FR-022**: THE SYSTEM SHALL render each filter group as an expandable group dropdown in
  both layouts: the fieldset's `legend` SHALL contain a native button trigger (`type="button"`,
  data-role `filter-group-toggle`, data-action `toggle-filter-group`) with `aria-expanded` and
  `aria-controls` pointing at the group's options container id. All three group triggers SHALL
  remain visible while their option lists are closed. The trigger text SHALL be the group name
  alone (`Jugadores`, `Estado` or `Aspecto`) when no checkbox in that group is checked, and the
  group name, a colon and the selected option labels joined with `, ` in option order (for example
  `Jugadores: 2, 4`, `Estado: En curso, Completada`, `Aspecto: Justicia, Masacrismo`) when at least
  one checkbox in that group is checked; only the checked values SHALL be listed.
- **F028-FR-023**: WHEN the player activates a group dropdown trigger, THE SYSTEM SHALL toggle only
  that group's expanded state inline beneath its trigger, update the trigger's `aria-expanded` and
  its options container's `data-expanded`, keep keyboard focus on the trigger, and SHALL NOT call
  the filter change handler or change any checkbox, filter result or other group's open state.
  Multiple group dropdowns MAY be open at once, and checking or unchecking an option SHALL NOT
  collapse its dropdown.
- **F028-FR-024**: Each group options container SHALL have a unique non-empty id referenced by its
  trigger's `aria-controls` and SHALL keep holding the group's native checkbox inputs and labels;
  while the group dropdown is closed the options container SHALL be hidden with `display: none`
  and its controls SHALL be unreachable and unannounced. Every `filter-group-toggle` trigger
  SHALL be at least 44 by 44 CSS px, operable with Enter and Space, and show the shared visible
  focus indicator.
- **F028-FR-025**: Every group dropdown SHALL start closed when a run-list screen is mounted, with
  `aria-expanded="false"` on all three triggers and `data-expanded="false"` on all three options
  containers; the option to preserve open groups through re-renders SHALL restore exactly the
  groups requested as expanded and keep the others closed.
- **F028-FR-026**: `Mis partidas` SHALL render an optional fourth multi-select dropdown group
  labelled `Campaña` as the first fieldset (`data-role="campaign-filter"`) of its filter panel;
  the per-campaign run selection SHALL NOT render a campaign filter group. The `Campaña` options
  SHALL be one entry per campaign that has at least one stored run, labelled with its catalog
  Spanish name, sorted by campaign identifier ascending, with one final `Campaña no disponible`
  option when at least one stored run belongs to a campaign missing from the catalog; campaigns
  without runs SHALL NOT be listed, and the options SHALL be derived from all loaded runs
  regardless of active filters.
- **F028-FR-027**: The campaign filter SHALL start with no checkbox checked, where an unchecked
  campaign group does not restrict the list. WHEN one or more campaign checkboxes are checked, THE
  SYSTEM SHALL match entries whose campaign matches any checked value (OR) and combine that match
  with the player count, status and aspect groups using AND; `Campaña no disponible` SHALL match
  every run without a resolved catalog campaign. Campaign selections SHALL count toward the
  `Filtros` badge and its singular/plural accessible name, `Limpiar filtros` SHALL clear campaign
  checkboxes and restore the `Campaña` trigger summary while preserving disclosure/open-group
  states, and reopening `Mis partidas` from the main menu SHALL clear campaign selections.
- **F028-FR-028**: The campaign dropdown SHALL reuse the group dropdown contract of
  F028-FR-022–F028-FR-025: a native trigger in the first fieldset's `legend` with `aria-expanded`
  and `aria-controls` targeting its unique options container id; summary `Campaña` alone when
  nothing is checked or `Campaña: followed by the checked campaign labels in option order`; closed
  by default with `data-expanded="false"` hidden via `display: none`; independently toggleable
  inline; the same narrow horizontal and wide vertical option layouts; and the same preserved open
  state across re-renders through the expanded-groups mechanism.

### Non-functional requirements

- Mobile-first: both screens remain usable at 320 CSS px width with no horizontal scrolling; the
  `Filtros` toggle, each group dropdown trigger (including `Campaña` in `Mis partidas`) and each
  horizontal option label in the narrow expanded dropdown keep a touch target of at least 44 by
  44 CSS px, while the wide sidebar keeps the existing vertical option design.
- Accessibility: the `Filtros` toggle exposes `aria-expanded` and `aria-controls`, its accessible
  name conveys the active count, each group trigger exposes `aria-expanded`, `aria-controls` and
  its accessible name includes the group name plus only the selected labels; focus is visible, the
  collapsed panel and closed group options are removed from the tab order and accessibility tree,
  and the sidebar's group triggers are directly reachable in the wide layout.
- Performance: the layout transition is pure CSS (container query) with no resize listeners, no
  JavaScript measurement and no layout thrash on window resize.
- No new runtime dependency is introduced; styling uses native CSS custom properties and the design
  tokens already declared by the project (`npm run lint:tokens` passes).
- All player-facing text is in European Spanish: `Filtros`, `Filtros (1 activo)`,
  `Filtros (N activos)`, the group names `Jugadores`, `Estado`, `Aspecto`, `Campaña`, the option
  labels (including `Campaña no disponible` and catalog campaign names as data) and their
  `, `-joined summaries, and the existing filter messages; campaign names come from the catalog
  as data and are never translated.

## 5. Key entities

- **Run filter disclosure**: ephemeral UI state of a run-list screen, either collapsed or expanded,
  defaulting to collapsed on mount. Owned by the screen and rendered by the shared filter component
  as a `Filtros` toggle plus the filter panel; never persisted.
- **Filter group dropdown**: ephemeral open/closed state of one of the filter groups (`Campaña`,
  `Jugadores`, `Estado`, `Aspecto`), defaulting to closed on mount and toggled independently. Its
  trigger is a native button in the fieldset `legend` whose text is the group name plus only the
  checked option labels; its options container holds the native checkboxes and has an id
  referenced by the trigger. Owned by the screen so open groups survive re-renders; never
  persisted.
- **Campaign filter**: the `Mis partidas`-only campaign group options and selection. Each option
  pairs a campaign key (catalog `campaignId`, or a sentinel for the single `Campaña no disponible`
  option) with a Spanish label. Its selection lives in the my-runs filter state and is ephemeral.
  The per-campaign run selection has no campaign filter.
- **Run filters**: the checked values for player count, status and aspect across the three checkbox
  groups, unchanged from spec 022. Ephemeral, never persisted.
- **Active filter count**: derived value equal to the total number of checked checkboxes across the
  three groups. Zero removes the count badge; positive values render the badge and appear in the
  toggle's accessible name.
- **Layout container**: the screen content column of the campaign run selection or `Mis partidas`,
  capped at 1200 CSS px and declared as an inline-size container; its width selects the
  single-column or two-column arrangement.
- **Shell header height token**: the `--shell-header-height` layout token (61 CSS px: navigation
  header vertical padding, trail control minimum height and bottom border) used as the header
  minimum height and as the base of the sidebar sticky offset.
- **Filter toggle**: native button in the run toolbar (campaign run selection) or filter bar
  (`Mis partidas`) with label `Filtros`, `aria-controls`, `aria-expanded` and an optional
  `filter-count` badge; hidden in the wide layout.

## 6. Success criteria

- Automated tests cover the disclosure factory: toggle element type and attributes, `aria-controls`
  and `aria-expanded`, collapsed default, state toggling without filter changes, keyboard
  activation, count badge presence and number across groups, singular and plural accessible names,
  badge removal when cleared, distinct panel ids for two disclosures and preservation of existing
  panel structure and change events; each filter fieldset wraps its option labels in one
  `[data-role="filter-options"]` container while keeping label text, option order and checkboxes.
- Automated tests cover the three group dropdowns: a native trigger button in each fieldset legend
  with `aria-controls` matching its options container's unique id and `aria-expanded` defaulting to
  `"false"`; options containers defaulting to `data-expanded="false"`; trigger summaries showing
  only the group name when nothing is checked and the group name plus checked labels in option
  order (singular/plural values, Spanish labels) otherwise; independent open/close toggles that do
  not change filters, results, focus or other groups; multiple groups open at once; option changes
  updating summaries and count without closing or remounting the dropdown; preloaded
  `expandedGroups` restored; and `onGroupExpandedChange` notifications only on trigger activation.
- Automated tests cover the campaign filter: `Mis partidas` domain builds campaign options from
  loaded entries (one per campaign with runs, catalog labels, id-ascending order, single trailing
  `Campaña no disponible` option, empty campaigns omitted), matches campaigns with OR within the
  group and AND with the other groups, includes unknown-campaign entries for the unavailable
  option, counts campaign selections in `hasActiveFilters`/active-count helpers and resets to the
  default filters; panel tests cover the optional campaign group rendered first with the same
  dropdown contract and the count including campaigns; `Mis partidas` screen tests cover the
  campaign filter DOM, option list, filtering, summary, badge, `Limpiar filtros`, state
  preservation and fresh reset; campaign run selection tests confirm no campaign filter is
  rendered there.
- Automated tests on both screens cover: toggle placement and top-level role, `aria-controls`
  target, collapsed initial attributes, toggle activation flipping attributes without remounting
  (`Mis partidas`) or with preserved state (`Campañas` run selection), disclosure state and open
  group dropdowns preserved across filter, sort and no-results transitions, count and summary
  updates in the expanded panel, `Limpiar filtros` restoring summaries while preserving open state,
  and reset to collapsed/closed on a fresh mount; the existing run-selection, my-runs, app and
  filter suites keep passing in behaviour.
- Manual browser checks pass at 320, 640, 1023, 1199, 1200 and 1440 CSS px widths on both screens:
  narrow layouts show the `Filtros` toggle with the panel collapsed by default and no filter block
  above the list; expanding works in place and shows the group dropdown triggers with only
  selected values; `Mis partidas` additionally shows the `Campaña` dropdown first with only
  campaigns that have runs (plus `Campaña no disponible` when applicable) and filters correctly;
  campaign run selection has no `Campaña` group; opening a group shows a horizontal wrapping row
  of its options (wrapping without horizontal scrolling at 320 px); at 1200 and above the sticky
  sidebar is visible with the toggle hidden, its group triggers start closed, and opening one
  shows the existing vertical option columns; triggers show updated summaries in both zones; the
  list column is 864 CSS px wide, nothing changes further when the window grows, the sidebar
  sticks below the navigation header while scrolling, and no horizontal scrolling appears at 320 px.
- Manual keyboard and screen-reader pass: the toggle and each group trigger are reached and
  activated with Enter and Space, show a visible focus ring and a 44 by 44 px target, announce
  their expanded state (and the toggle its active count), collapsed panels and closed group options
  are skipped, summaries are included in the group trigger names, and the wide layout exposes the
  group triggers directly.
- `npm run build`, `npm run lint`, `npm run test:ci`, `npm run lint:tokens` and
  `npm run verify:docs` pass.

## 7. Assumptions

- Selecting the wide layout only once the content column reaches its 1200 CSS px cap is acceptable:
  on viewports between 1024 and 1199 CSS px the single-column list with the `Filtros` toggle is
  preferred over a narrower list beside a sidebar.
- The filter panel stays an inline disclosure, and each group dropdown expands inline in the
  filter flow (no modal, drawer, bottom sheet, overlay or floating popover); focus is not trapped
  and both the panel toggle and group triggers use native button activation semantics.
- Target browsers support CSS container queries and `scrollbar-gutter`; where container queries are
  unsupported, the `@container` rules are ignored and the single-column disclosure and group
  dropdowns remain usable, and `scrollbar-gutter` is a progressive enhancement.
- The disclosure state, group dropdown open states and active filters are ephemeral UI state: they
  are not persisted, not synchronized across tabs and reset when a view is mounted or reopened from
  the main menu.
- The navigation shell header fits on one line when the wide layout is active, so the
  `--shell-header-height` token matches the header's rendered height there.
- The filter panel stays in the DOM while collapsed (visibility governed by CSS through the panel's
  `data-expanded` attribute and the container query), and each group's options container stays in
  the DOM while its dropdown is closed (`data-expanded="false"` hidden with `display: none`),
  preserving existing DOM contracts and the `Mis partidas` requirement that filter changes do not
  remount the panel.
- Each group's `legend` remains a direct child of its `fieldset` and contains the native dropdown
  trigger button; the option labels stay inside the group's `[data-role="filter-options"]`
  container with their native checkboxes and option order unchanged.
- On narrow widths the horizontal option layout is a presentation change only: the three checkbox
  groups keep their option labels, order and native checkboxes, and opened group dropdowns use the
  wrapping horizontal row. The existing vertical sidebar option design applies inside opened group
  dropdowns in the wide placement.
- All three group dropdown triggers are always visible while the filter panel itself is displayed,
  showing only selected values per group; a group with no selection shows only its name.
- In `Mis partidas` the campaign filter options are derived at render time from all loaded entries,
  not from the static catalog: campaigns with no runs are not offered, and all runs without a
  resolved catalog campaign share one `Campaña no disponible` option. Campaign run selection keeps
  its fixed `Jugadores`/`Estado`/`Aspecto` groups only.

## 8. Dependencies

- `specs/022-my-runs/spec.md` — shared filter panel, filter bar, `Limpiar filtros`, reset on view
  reopen and responsive filter requirement F022-FR-027 (amended by this spec).
- `specs/002-campaign-run-selection/spec.md` — shared filter panel, run toolbar, no-results state
  and filter requirements F002-FR-11 and F002-FR-12 (amended by this spec).
- `specs/020-navigation-shell/spec.md` — sticky navigation shell header whose height the sidebar
  sticky offset tracks.
- `specs/003-selection-visual/spec.md` and `src/features/shared-theme/styles/tokens.css` — shared
  design tokens, focus affordances and touch-target rules reused by the toggle and badge.
- `.specify/memory/constitution.md` — architecture fidelity, strict typing, test-first, justified
  dependencies, language discipline and visual verification constraints.
- `src/features/run-lifecycle/ui/run-filter-panel.ts` and
  `src/features/run-lifecycle/ui/run-filter-panel.css` — existing shared filter panel component and
  responsive stylesheet this feature extends.

## 9. Out of scope

- Modal, drawer, bottom-sheet, overlay or floating-popover presentation of the filters or of a
  group's options, focus traps, backdrop handling or Escape-to-close shortcuts.
- Changing filter semantics, groups, options, OR/AND matching, or adding a `Todos` option or a
  `Limpiar filtros` action to the campaign run selection screen.
- Rendering the `Campaña` campaign filter in the per-campaign run selection screen or offering
  catalog campaigns that have no stored runs as campaign filter options.
- Grouping runs by campaign, changing the my-runs flat ordering, or adding campaign sorting.
- Single selection per group, auto-closing other group dropdowns, or closing a group dropdown when
  an option is checked, cleared or when the `Filtros` panel is collapsed and reopened.
- Persisting or synchronizing filters, the disclosure state or group open states across reloads,
  tabs or sessions.
- Changing the filter layout or max-width of other screens (statistics, backup, campaign or
  campaign-run selection catalog screens).
- Replacing the checkboxes inside a group dropdown with chips, segmented controls, toggle buttons or
  native single-select controls, or changing the option labels, the group order or the three
  groups themselves.
- Sorting, pagination, virtualization or card layout changes.
- Visual theme redesign beyond the filter toggle, group dropdown trigger and count badge styles and
  the `--shell-header-height` layout token.
- Adding a framework, CSS library, runtime dependency or a resize observer/JavaScript measurement
  layer for the layout switch.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-101 | The shared `Jugadores`/`Estado`/`Aspecto` checkbox-group filter contract is preserved; its responsive placement is superseded by D-131–D-134: a `Filtros` disclosure toggle on narrow content widths and a sticky sidebar on wide content widths. |
| D-113 | The campaign run selection filter contract is preserved, including OR/AND matching, no `Todos` option and the `Estado` sort order; its 1024 CSS px viewport placement is superseded by the container-driven layout of D-131–D-134. |
| D-131 | Add a collapsed-by-default disclosure on narrow content widths: a native `Filtros` toggle with `aria-expanded`, `aria-controls` and an active checkbox count badge in the run toolbar (campaign run selection) or filter bar (`Mis partidas`); the panel is revealed in place without changing filters or moving focus; state survives re-renders within the mounted screen; at wide widths the panel is always a sticky sidebar and the toggle is hidden. |
| D-132 | Replace the `1024px` viewport media query with an `@container` query on the screen content column (`container-type: inline-size`); raise the content column cap from 960 to 1200 CSS px so the wide layout only appears when the column can hold the `18rem` sidebar beside an 864 CSS px list column, and nothing changes once the cap is reached. |
| D-133 | Declare a shared `--shell-header-height` token (61 CSS px) as the navigation header minimum height and use it as the base of the sidebar sticky offset (`calc(var(--shell-header-height) + var(--space-4))`), replacing the hardcoded `top: 5rem`; reserve the scrollbar gutter on the root scroll element (`scrollbar-gutter: stable`). |
| D-134 | Apply one shared disclosure and sidebar contract to both run-list screens: the same toggle roles, labels, aria wiring and container threshold in campaign run selection and `Mis partidas`, keeping the `Mis partidas` filter-bar layout, panel identity across filter changes and `Limpiar filtros` behaviour. |
| D-135 | The narrow expanded filter panel arranges each group's legend above a horizontal wrapping row of its option labels (`1`, `2`, `3`, `4` side by side on the first group), while the wide sticky sidebar keeps the existing vertical option design; the top placement stays hidden by default behind the `Filtros` toggle. |
| D-136 | In both zones each filter group is an inline dropdown: the group's legend contains a native trigger button showing the group name plus only the checked option labels in option order (`Jugadores: 2, 4`; just `Jugadores` when none), with `aria-expanded` and `aria-controls` targeting its options container id. Triggers toggle independently and several may be open; the options expand inline beneath the trigger (horizontal wrapping in the top zone, vertical in the sidebar), keep the native checkboxes, stay open while checking options, and are hidden with `display: none` while closed. Dropdowns start closed on mount and their open state survives filter, sort, no-results and panel-disclosure toggles within the mounted screen, resetting on a fresh mount. |
| D-137 | `Mis partidas` only adds a first `Campaña` group dropdown: a multi-select checkbox dropdown whose options are the campaigns with at least one stored run, labelled with the catalog Spanish name and sorted by campaign id ascending, followed by one `Campaña no disponible` option when runs have a missing catalog campaign. No checkbox means no campaign restriction; checked campaigns match with OR and combine with the other groups with AND; `Campaña no disponible` matches every unresolved-campaign run. Campaign selections count toward the `Filtros` badge and follow the same summary, open-state, `Limpiar filtros` and reset rules. The per-campaign run selection does not render the group. |
| D-138 | Implement the optional campaign group as a panel option supplied by `Mis partidas`: the shared filter panel/disclosure accept an optional campaign group (options plus selected values), render it first, include its selected count in the badge, and deliver campaigns as a second argument of the filter change callback. The my-runs domain owns campaign option construction, `Campaña no disponible` matching, active-filter checks and counting; campaign run selection passes no campaign group and its callback signature remains single-argument in effect. |
