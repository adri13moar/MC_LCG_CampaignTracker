# Implementation Plan — Spec 028

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Screens are plain DOM
factories. Tests use Vitest + jsdom and are co-located with their sources. Styling is native CSS
with custom properties; `npm run lint:tokens` requires every referenced token to be declared and
forbids hardcoded colors in component rules. jsdom does not evaluate CSS layout, media queries or
container queries, so automated tests assert the DOM contract (roles, ARIA attributes, disclosure
attributes, count badge, state preservation and panel identity) while the responsive visual
behaviour is verified manually in a browser, per the constitution's rule that visual components are
exempt from snapshot tests. No persistence, no navigation change, no URL or history change.

The shared component lives in `src/features/run-lifecycle/ui/run-filter-panel.ts` and
`src/features/run-lifecycle/ui/run-filter-panel.css`. Its current stylesheet selects the sidebar
with `@media (min-width: 1024px)`. This feature adds a disclosure factory around the existing panel
factory, wires it into the two consumer screens, replaces the viewport media query with an
`@container run-list-screen (min-width: 1200px)` query backed by `container-type: inline-size;
container-name: run-list-screen` on each screen's content-column root, raises that column's cap
from 960 to 1200 CSS px, and replaces the hardcoded `top: 5rem` sticky offset with a shared
`--shell-header-height` token plus `--space-4`.

### Constitution check

PASS. The change stays inside `run-lifecycle` (shared filter component), `campaign-run-selection`,
`my-runs` and small layout additions in `index.css` / `navigation-shell.css`. Domain logic stays
DOM-free (the count helper is a pure function in `domain/run-filters.ts`), no persistence, clock,
randomness or storage is touched, no runtime dependency is added, typing stays strict and every
testable behaviour is delivered test-first. Spec 028 exists and its decisions are recorded in
`specs/decisions-2026-12-16-run-filter-panel.md`; specs 002 and 022 are amended so no normative text
still requires the 1024 CSS px viewport placement.

1. Add a pure `countActiveRunFilters(filters: RunFilters): number` helper to
   `src/features/run-lifecycle/domain/run-filters.ts` returning the sum of the lengths of
   `playerCounts`, `statuses` and `aspects`. Keeps the count rule testable without DOM and out of
   the UI factory. Satisfies F028-FR-007.
2. Add `createRunFilterDisclosure(options)` to `run-filter-panel.ts` returning
   `{ toggle: HTMLButtonElement; panel: HTMLElement }`, leaving `createRunFilterPanel` and its
   exported behaviour intact:
   - Options extend `RunFilterPanelOptions` with `expanded?: boolean` (default `false`) and
     `onExpandedChange?: (expanded: boolean) => void`.
   - Toggle: `<button type="button" data-role="filter-toggle" data-action="toggle-filters">` with
     the visible text `Filtros`, `aria-controls` set to the panel's non-empty unique `id` (module
     counter such as `run-filter-panel-1`) and `aria-expanded` mirroring the disclosure state
     (`"true"`/`"false"`).
   - Panel: the existing panel root with the generated `id` and `data-expanded="true|false"`.
   - Count badge: compute the count from the current filters with `countActiveRunFilters`. When
     count is positive, render `<span data-role="filter-count">` with the number inside the toggle
     and set the toggle's `aria-label` to `Filtros (1 activo)` for one or
     `Filtros (N activos)` otherwise. When count is zero, omit the badge and remove `aria-label`
     so the accessible name is `Filtros`. Sync the badge whenever the panel reports a filter change
     (wrapper around `onChange`), without remounting the panel or toggle. Satisfies F028-FR-002,
     F028-FR-007, F028-FR-008, F028-FR-016.
   - Toggle click flips the internal state, writes `aria-expanded` and `data-expanded`, calls
     `onExpandedChange` and never calls `onChange`, touches checkboxes or moves focus. Satisfies
     F028-FR-003, F028-FR-004.
3. Add a presentation wrapper inside each filter fieldset: in `createCheckboxField` create a
   `<div data-role="filter-options">` and append the option `<label>` elements to it, then append
   the `legend` and the options container to the `fieldset`. The labels, checkbox values, order,
   change handling and existing descendant queries stay unchanged. The wrapper gives the narrow
   layout a flex row that wraps the options horizontally and gives the wide layout a column that
   restores the existing vertical design. Satisfies F028-FR-020 and F028-FR-021.
4. Turn each filter group into an inline dropdown in `run-filter-panel.ts`:
   - Export `RunFilterGroupRole = 'player-count-filter' | 'status-filter' | 'aspect-filter'`.
     Extend `RunFilterPanelOptions` with `expandedGroups?: readonly RunFilterGroupRole[]` and
     `onGroupExpandedChange?: (role: RunFilterGroupRole, expanded: boolean) => void`; the
     disclosure options inherit them and `createRunFilterDisclosure` forwards them to
     `createRunFilterPanel`.
   - In `createCheckboxField`, generate a unique options id (`run-filter-options-N` via a module
     counter), set it on the `[data-role="filter-options"]` container with
     `data-expanded="true|false"`, and put a native trigger inside the `legend`:
     `<button type="button" data-role="filter-group-toggle" data-action="toggle-filter-group">`
     with `aria-controls` set to that id and `aria-expanded` mirroring the group state.
   - Trigger text: the legend text alone (`Jugadores`, `Estado`, `Aspecto`) when no checkbox in
     the group is checked; otherwise `${legendText}: ${selectedLabels.join(', ')}` using the
     checked option labels in option/DOM order (for example `Jugadores: 2, 4`,
     `Estado: En curso, Completada`, `Aspecto: Justicia, Pool`). Sync every summary on creation
     from `options.filters` and after each checkbox change before calling `options.onChange`,
     without remounting.
   - Trigger click flips only that group's state, updates `aria-expanded` and `data-expanded`,
     calls `onGroupExpandedChange?.(role, expanded)` and never calls `onChange`, changes
     checkboxes or moves focus. Multiple groups open independently; checkbox changes never close
     a group. Satisfies F028-FR-008, F028-FR-022–F028-FR-025.
5. Campaign run selection (`run-selection-screen.ts`): add `filtersExpanded: boolean` (default
   `false`) and `openFilterGroups: RunFilterGroupRole[]` (default `[]`) to `ScreenState`. In
   `renderReady`, build the disclosure with `filters: state.filters`,
   `expanded: state.filtersExpanded`, `expandedGroups: state.openFilterGroups`,
   `onChange: applyFilters`, `onExpandedChange: (expanded) => { state.filtersExpanded = expanded; }`
   and `onGroupExpandedChange` maintaining `state.openFilterGroups` (add when expanded, remove
   when collapsed). Append `toggle` to the `run-toolbar` after the existing controls, and append
   `panel` as the first child of the `run-filter-layout` in both the ready and no-results
   branches. Because `renderReady` rebuilds the screen on filter and sort changes, the screen
   state preserves the disclosure and open-group states across those re-renders. Satisfies
   F028-FR-003–F028-FR-009, F028-FR-025.
6. `Mis partidas` (`my-runs-screen.ts`): add the same `filtersExpanded: boolean` and
   `openFilterGroups: RunFilterGroupRole[]` to `ScreenState`. In `renderReady`, build the
   disclosure with the same options, keep the `onChange` that updates `state.filters` and calls
   `applyFilters()`, and call `filterBar.append(toggle, panel)` before the list. `applyFilters`
   does not remount the filter bar, so checkbox changes keep the filter bar, panel, fieldset,
   group trigger and checkbox identities and only update attributes, summaries and count; the
   existing `Limpiar filtros` handler goes through `renderReady` with the preserved states and
   empty `DEFAULT_MY_RUN_FILTERS`. Satisfies F028-FR-003–F028-FR-009, F028-FR-018, F028-FR-025.
7. Styles (`run-filter-panel.css`): style the toggle and count badge with declared tokens only
   (inline-flex, 44 px minimum target, `--color-primary` border/text, `--radius-md`, `--text-sm`,
   hover background mix), add
   `[data-role="run-filter-panel"][data-expanded="false"] { display: none; }` as the narrow
   default, and replace `@media (min-width: 1024px)` with
   `@container run-list-screen (min-width: 1200px)`. Style each group trigger
   `[data-role="filter-group-toggle"]` as a token-only full-width row button (`width: 100%`,
   `min-height: 44px`, `padding: var(--space-2) var(--space-3)`, `--surface-border` border,
   `--radius-md`, `--text-sm`, weight 600, left-aligned text, `--surface-hover` on hover and a
   decorative `::after` chevron with empty alt text), make the `legend` full width, and hide
   closed group options with
   `[data-role="run-filter-panel"] [data-role="filter-options"][data-expanded="false"] { display: none; }`.
   In the narrow default, keep each fieldset in column flow (trigger above the options container)
   and style `[data-role="run-filter-panel"] [data-role="filter-options"]` as a wrapping flex row
   (`display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1) var(--space-3)`) with
   option labels sized to their content (`width: auto; min-width: 44px; min-height: 44px;
   padding-inline: var(--space-1);`). Inside the container query: keep the two-column layout
   (`minmax(0, 1fr) 18rem`), padding-inline `--space-4`, sidebar placement in column 2 row 1 with
   `position: sticky` and `top: calc(var(--shell-header-height) + var(--space-4))`, restore
   `display: flex` for the collapsed panel regardless of `data-expanded`, hide the toggle with
   `display: none`, and restore the existing vertical option design inside open group dropdowns:
   `[data-role="filter-options"]` back to `flex-direction: column; flex-wrap: nowrap;
   align-items: stretch; gap: var(--space-1)` and labels back to `width: 100%; min-width: 0;
   min-height: 32px; padding-inline: 0`. Satisfies F028-FR-006, F028-FR-010–F028-FR-016,
   F028-FR-020–F028-FR-024.
8. Screen layout roots and tokens: add `max-width: 1200px; container-type: inline-size;
   container-name: run-list-screen;` to `[data-role="run-selection"]` in
   `campaign-run-selection.css` and to `.my-runs` in `my-runs.css` (replacing `960px`). In
   `my-runs.css`, stack the toggle and panel inside the filter bar (column flex, panel stretched,
   `--space-3` gap) and replace the old `@media (min-width: 1024px)` filter-bar margin rule with
   the same `@container run-list-screen (min-width: 1200px)` query. In `src/index.css`, declare
   `--shell-header-height: calc(var(--space-10) + var(--space-1) + var(--space-2) * 2 + 1px)` (61 CSS
   px) and add `scrollbar-gutter: stable` to the `html` rule; set
   `min-height: var(--shell-header-height)` on `.navigation-shell__header` in
   `navigation-shell.css` so the token tracks the rendered header on the wide layout. Satisfies
   F028-FR-012–F028-FR-015.
9. No resize listener, ResizeObserver, persisted state or router is introduced; the transition is
   pure CSS. Satisfies F028-FR-019 and the non-functional requirements.
10. Add the my-runs campaign filter domain in `src/features/my-runs/domain/my-run-list.ts`:
    `UNKNOWN_CAMPAIGN_FILTER = 'unknown'`, `MyRunFilters extends RunFilters` with
    `campaigns: readonly string[]`, `DEFAULT_MY_RUN_FILTERS` including `campaigns: []`,
    `matchesMyRunFilters(entry, filters)` matching the base filters AND the campaign group (empty
    means unrestricted; checked keys match `entry.campaignKey`, or the unknown sentinel when
    `campaignKey === null`), `filterMyRunEntries` using it, `hasActiveFilters` including campaigns,
    `countActiveMyRunFilters(filters)` as base count plus campaigns length, and
    `buildMyRunCampaignOptions(entries)` returning unique options from entries: known campaigns
    sorted by campaign key code-unit ascending with catalog labels, then one
    `Campaña no disponible` option last when unresolved entries exist. Satisfies F028-FR-026 and
    F028-FR-027.
11. Add an optional campaign group to the shared panel/disclosure in `run-filter-panel.ts`:
    extend `RunFilterGroupRole` with `'campaign-filter'`; add
    `campaignGroup?: { readonly options: readonly { readonly value: string; readonly label: string }[]; readonly selectedValues: readonly string[] }`
    to `RunFilterPanelOptions`; widen `onChange` to
    `(filters: RunFilters, campaigns?: readonly string[]) => void`. When `campaignGroup` is
    present, render its fieldset first via `createCheckboxField('campaign-filter', 'Campaña', ...)`
    using the same dropdown contract and check values, and on every change call
    `onChange(next, checkedCampaigns)` with the campaign checkbox values in option order; when
    absent, keep rendering only the three base groups and call `onChange(next)` with one argument
    and an object without a campaigns key (existing tests unchanged). In
    `createRunFilterDisclosure`, forward `campaignGroup` to the panel, include
    `campaignGroup.selectedValues.length` in the initial `Filtros` count, and include the second
    callback argument in every count update; keep accessible count singular/plural rules. Satisfies
    F028-FR-028 and D-138.
12. Wire the campaign filter in `my-runs-screen.ts`: type `state.filters` as `MyRunFilters` with
    `DEFAULT_MY_RUN_FILTERS`; in `renderReady`, build `campaignOptions =
    buildMyRunCampaignOptions(state.entries)` (all loaded entries, not the filtered list) and pass
    `campaignGroup: { options: campaignOptions, selectedValues: state.filters.campaigns }` plus
    `onChange: (filters, campaigns) => { state.filters = { ...filters, campaigns: campaigns ??
    state.filters.campaigns }; applyFilters(); }`; keep `Limpiar filtros` assigning
    `DEFAULT_MY_RUN_FILTERS`, open-group state including `'campaign-filter'`, and the shared
    disclosure wiring. `applyFilters` and `hasActiveFilters` use the updated domain functions.
    `run-selection-screen.ts` passes no `campaignGroup`, so no campaign group renders there.
    Satisfies F028-FR-026–F028-FR-028.

## 2. File layout

- `src/features/run-lifecycle/domain/run-filters.ts` — add the pure `countActiveRunFilters` helper.
- `src/features/run-lifecycle/domain/run-filters.test.ts` — cover the count for empty, single-group
  and multi-group filters.
- `src/features/run-lifecycle/ui/run-filter-panel.ts` — add `createRunFilterDisclosure`, its option
  and result types, unique panel ids, toggle wiring, count badge sync and `aria-expanded` /
  `aria-controls` / accessible-name rules; wrap each fieldset's labels in a
  `[data-role="filter-options"]` container; add the per-group dropdown trigger in each legend,
  unique options ids, selected-value summary text, independent group toggles and the
  `expandedGroups` / `onGroupExpandedChange` pass-through; keep `createRunFilterPanel` behaviour
  otherwise unchanged.
- `src/features/run-lifecycle/ui/run-filter-panel.test.ts` — cover the disclosure contract, toggle
  state flips, count badge and accessible names, badge updates without remount and distinct ids,
  the fieldset options wrapper and existing labels/order, the group dropdown triggers, summaries,
  independent toggling and `expandedGroups` option, and the optional first `campaign-filter` group
  with its change/callback/count behaviour, while keeping the existing panel structure and change
  tests.
- `src/features/my-runs/domain/my-run-list.ts` — add `MyRunFilters` with `campaigns`,
  `UNKNOWN_CAMPAIGN_FILTER`, campaign matching/option-building/counting helpers and updated
  defaults.
- `src/features/my-runs/domain/my-run-list.test.ts` — cover campaign option construction, campaign
  matching (OR within, AND with base groups, unavailable option), active checks, counting and
  default filters.
- `src/features/run-lifecycle/ui/run-filter-panel.css` — toggle and badge styles, collapsed-panel
  visibility, container-query layout replacing the 1024 px media query, sticky offset token and
  wide-layout toggle hiding; narrow horizontal option rows inside each fieldset's options container
  and the wide container query restoring the existing vertical sidebar option design; group trigger
  row styling and hiding closed group options containers.
- `src/features/run-lifecycle/ui/run-filter-panel.manual-check.md` — responsive, keyboard and
  screen-reader manual checklist for this feature.
- `src/features/campaign-run-selection/ui/run-selection-screen.ts` — disclosure and open-group
  states, toggle in the toolbar, panel in the layout for ready and no-results states.
- `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` — toggle placement and ARIA
  wiring, count, disclosure and open-group state preservation across filter and sort re-renders and
  no-results, trigger summaries, reset on fresh mount.
- `src/features/campaign-run-selection/ui/campaign-run-selection.css` — 1200 px content cap and
  inline-size container properties on `[data-role="run-selection"]`.
- `src/features/my-runs/ui/my-runs-screen.ts` — disclosure and open-group states, toggle before
  panel in the filter bar, optional first campaign group with campaign options from all loaded
  entries, campaign-aware filter state, preserved panel/trigger identity and `Limpiar filtros`
  behaviour.
- `src/features/my-runs/ui/my-runs-screen.test.ts` — toggle placement and ARIA wiring, count and
  badge updates without remount, group dropdown toggles and summaries without remount, campaign
  filter options/filtering/multi-select/summary/badge/clear/reset, disclosure and open-group state
  preserved across filter change and `Limpiar filtros`, fresh mount collapsed/closed.
- `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` — additionally assert no
  campaign filter group or trigger is rendered there (only the three shared groups).
- `src/features/my-runs/ui/my-runs.css` — 1200 px content cap and inline-size container properties,
  filter bar stacking for toggle and panel, container-query replacement for the old 1024 px
  filter-bar rule.
- `src/index.css` — `--shell-header-height` layout token and `scrollbar-gutter: stable` on `html`.
- `src/features/navigation-shell/ui/navigation-shell.css` — header `min-height` tied to the token.
- `specs/002-campaign-run-selection/spec.md` and `specs/022-my-runs/spec.md` — replace the 1024 px
  viewport placement wording with the feature 028 disclosure and sidebar contract.
- `specs/README.md` — register feature 028, note the amendments on the 002 and 022 rows and link
  `specs/decisions-2026-12-16-run-filter-panel.md`.
- `specs/028-run-filter-responsive-panel/spec.md`, `specs/028-run-filter-responsive-panel/plan.md`,
  `specs/028-run-filter-responsive-panel/tasks.md` and
  `specs/decisions-2026-12-16-run-filter-panel.md` — this feature's specification artifacts.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Active filter count helper

- Test `countActiveRunFilters` for empty, single-group and multi-group filters.
- Implement the helper in `domain/run-filters.ts`.

### Block 2 — Shared disclosure factory

- Test `createRunFilterDisclosure` for the toggle element and attributes, `aria-controls` target,
  collapsed default, expanded option, click state flip without filter changes or focus moves, count
  badge presence and text, singular/plural accessible names, badge removal when cleared, updates
  without remounting, distinct panel ids and unchanged panel structure.
- Implement the disclosure in `run-filter-panel.ts`.

### Block 3 — Campaign run selection integration

- Test the toggle in the run toolbar, `aria-controls` matching the layout panel id, initial
  collapsed attributes, attribute flips without changing checkboxes or results, focus retention,
  expanded state preserved across filter and sort re-renders and no-results, count updates,
  collapsed reset on a fresh mount and badge absence with no active filters.
- Implement the screen state, disclosure wiring, toggle placement and panel mounting.

### Block 4 — `Mis partidas` integration

- Test the toggle inside the filter bar before the panel, ARIA wiring and initial collapsed state,
  click flips without remounting the filter bar, panel, fieldsets or checkboxes, count updates in
  the expanded panel without remounting, badge absence when cleared, `Limpiar filtros` clearing the
  checkboxes and badge while preserving the disclosure state, and fresh mount reset.
- Implement the screen state and disclosure wiring, keeping `applyFilters` and `Limpiar filtros`
  behaviour.

### Block 5 — Horizontal narrow options, responsive styles and manual verification

- Test that every fieldset wraps its option labels in a single `[data-role="filter-options"]`
  container while the legend stays a direct child, labels keep their text and order, and
  checkboxes/change events are unchanged; implement the wrapper in `createCheckboxField`.
- Update the filter stylesheet: the narrow default lays each group's legend above a horizontal
  wrapping row of content-sized options with 44 px targets; the wide container query restores the
  existing vertical sidebar option design; plus toggle/badge, collapsed visibility, container-query
  layout, sticky offset token and wide toggle hiding.
- Update both screen stylesheets, `src/index.css` and `navigation-shell.css` as described in
  section 1.
- Run the token check, build, lint and affected suites.
- Perform the manual browser checks and record them in
  `src/features/run-lifecycle/ui/run-filter-panel.manual-check.md`.

### Block 6 — Per-group filter dropdowns

- Test the group triggers, summaries, default closed state, unique `aria-controls` ids, independent
  toggles, focus retention, callback and `expandedGroups` option in `run-filter-panel.test.ts`;
  implement them in `run-filter-panel.ts` and forward the options through the disclosure.
- Test open-group state preservation, summaries and independent triggers on both screens; implement
  the `openFilterGroups` state and wiring in both screen modules.
- Update the filter stylesheet for group trigger rows, chevrons and hidden closed options
  containers, keeping the narrow horizontal and wide vertical option layouts inside opened
  dropdowns.
- Run the token check, build, lint, affected suites and manual browser checks (including
  dropdowns); record the checks in
  `src/features/run-lifecycle/ui/run-filter-panel.manual-check.md`.

### Block 7 — Campaign filter in `Mis partidas` only

- Test the my-runs domain campaign helpers: option building from entries, OR/AND matching,
  unavailable campaign matching, active checks, counting and defaults.
- Test and implement the optional first `campaign-filter` group, campaign-aware change callback
  and badge count in the shared panel/disclosure without changing panels that pass no campaign
  group.
- Test and implement the `Mis partidas` campaign dropdown wiring; assert campaign run selection
  renders no campaign group.
- Run token/build/lint checks and affected suites; include the campaign dropdown in the manual
  browser checklist.

### Block 8 — Amended specifications and closure

- Update specs 002 and 022 (including the `Mis partidas` campaign filter amendment), register
  feature 028 in `specs/README.md` and check the decision log links.
- Run every documentation and project validation command and record verification evidence.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-101 | The shared filter semantics and `Mis partidas` filter bar stay intact; its responsive placement is replaced by this feature's disclosure + sidebar contract. |
| D-113 | The campaign run selection filter semantics stay intact; the 1024 CSS px viewport placement is replaced by the container-query layout and disclosure toggle. |
| D-131 | `createRunFilterDisclosure` and the two screens implement the collapsed-by-default disclosure, `Filtros` toggle placement, `aria-expanded`/`aria-controls` wiring, count badge, focus retention and state preservation; wide layout forces the panel visible and hides the toggle. |
| D-132 | `run-filter-panel.css` replaces the `1024px` media query with `@container run-list-screen (min-width: 1200px)`; both screen roots declare `container-type: inline-size`, `container-name: run-list-screen` and `max-width: 1200px`. |
| D-133 | `src/index.css` declares `--shell-header-height` and `scrollbar-gutter: stable`; `navigation-shell.css` sets the header `min-height`; the filter sidebar sticky offset uses `calc(var(--shell-header-height) + var(--space-4))`. |
| D-134 | Both screens share the disclosure factory and container threshold; `Mis partidas` keeps the filter bar, panel identity across filter changes and `Limpiar filtros` behaviour. |
| D-135 | `createCheckboxField` wraps each fieldset's options in `[data-role="filter-options"]`; the narrow default makes it a wrapping horizontal row with content-sized 44 px labels, and the wide container query restores the existing vertical option design with full-width labels. |
| D-136 | Each `legend` holds a native `filter-group-toggle` button with `aria-expanded` and `aria-controls` targeting the unique options container id; summaries list only the checked option labels in option order (`Jugadores: 2, 4`); toggles are independent, inline beneath the trigger, keep focus and never change filters; `expandedGroups`/`onGroupExpandedChange` pass through the disclosure and both screens store `openFilterGroups`; CSS hides closed options with `display: none` and styles full-width trigger rows. |
| D-137 | `Mis partidas` adds a first `Campaña` multi-select dropdown built from the campaigns present in loaded entries (catalog labels, id order, trailing `Campaña no disponible` when needed); filtering matches campaigns with OR and combines with the other groups with AND; selections count in the badge, clear with `Limpiar filtros` and reset on reopen; campaign run selection renders no campaign group. |
| D-138 | The shared panel/disclosure gain an optional campaign group option: rendered first, checked campaigns delivered as the second `onChange` argument only when configured, campaign selections included in the badge count; my-runs domain owns `MyRunFilters.campaigns` and campaign option/matching/counting logic; shared `RunFilters` stays unchanged. |

## 5. Risks and mitigations

- **Existing tests mount and manipulate checkboxes in the panel while it is visually collapsed.**
  The panel stays in the DOM and visibility is controlled only by CSS (`display: none` through
  `data-expanded` and the container query), so existing DOM queries and change events keep working
  and no test needs to open the disclosure first.
- **Collapsed panel becomes unreachable in the wide layout.** The container query restores
  `display: flex` for `[data-role="run-filter-panel"][data-expanded="false"]` and hides the toggle,
  so the sidebar is always shown regardless of the stored disclosure state. Manual check covers
  widening from a collapsed narrow window.
- **Screen re-renders losing the disclosure state.** Campaign run selection rebuilds the DOM on
  filter and sort changes; the screen owns `filtersExpanded` state and passes it to the factory.
  Tests assert the state survives filter, sort and no-results transitions and resets on a fresh
  mount.
- **`Mis partidas` panel identity regression.** The filter bar now contains toggle and panel;
  `applyFilters` continues to update only the list and no-results panel, and tests assert the
  filter bar, panel and fieldset identities are preserved across checkbox changes and the count
  updates update attributes rather than remount.
- **Threshold near a classic scrollbar.** Container width shrinks by the scrollbar gutter while a
  vertical scrollbar is present; `scrollbar-gutter: stable` reserves the gutter so the content
  column width is constant and the container query cannot oscillate. Manual check verifies the
  layout with a scrollable list.
- **Sticky offset drift or header overlap.** The `--shell-header-height` token is derived from the
  shell's padding, trail control target height and border, and the header uses it as `min-height`.
  The sidebar offset adds `--space-4`; manual check scrolls a long list and verifies the sidebar
  stays below the header.
- **Container-query unsupported browser.** `@container` rules are ignored and the single-column
  disclosure remains usable; `scrollbar-gutter` is a progressive enhancement. No JavaScript
  fallback is added.
- **List column width at the cap.** With `18rem` sidebar, `--space-4` gap and both inline paddings,
  the list column is 864 CSS px at the 1200 px content cap; the manual check measures the rendered
  width and the absence of horizontal scrolling at 320 px.
- **Spanish count label grammar.** The accessible name uses `Filtros (1 activo)` for a single
  checked checkbox and `Filtros (N activos)` otherwise; tests cover both forms.
- **`<fieldset>` and `<legend>` layout quirks.** Flex/grid rules directly on a `fieldset` can treat
  the `legend` inconsistently across browsers. Keep the fieldset in column flow and wrap the
  option labels in a dedicated `[data-role="filter-options"]` container; the structure test covers
  the wrapper and the manual check covers the horizontal wrapping at 320 and 640 px.
- **Wide sidebar visual drift from the narrow option rules.** The narrow default makes option
  labels content-sized with 44 px targets; the wide container query explicitly restores
  `width: 100%`, `min-height: 32px`, zero inline padding and a column options container so the
  sidebar keeps the existing design. The manual check compares the wide sidebar against the
  prior vertical design at 1440 px.
- **Existing tests assert plain group legends with active filters.** The option-container test in
  `run-filter-panel.test.ts` expects `Jugadores`, `Estado` and `Aspecto` for preloaded filters;
  D-136 changes that text to `Jugadores: 2`, `Estado: Completada, Derrotada` and
  `Aspecto: Justicia, Pool`. Update those assertions with the RED dropdown tests and keep the
  group-name assertions for empty filters.
- **Group dropdown open state lost on re-render.** Campaign run selection rebuilds the screen on
  filter and sort changes; screens must own `openFilterGroups` and pass it as `expandedGroups`,
  updating it from `onGroupExpandedChange`. Tests cover open groups surviving filter, sort,
  no-results and panel-disclosure changes and resetting on a fresh mount.
- **Summaries drifting from option order or labels.** Compute trigger text from the checked
  checkboxes' option labels in DOM order, never click order or raw values; tests cover out-of-order
  checks, Spanish status/aspect labels, clearing back to the group name and singular/plural cases.
- **Closed group options still reachable.** The options container stays in the DOM for existing
  selectors; CSS hides it with `display: none` whenever `data-expanded="false"` in both zones, so
  its controls are not focusable or announced. The wide container query restores layout direction
  only, never `display`, so closed groups stay hidden in the sidebar too.
- **Trigger inside `legend` rendering quirks.** The legend gets `width: 100%` and a block-like
  native button trigger; keep the fieldset in column flow and validate in the browser at 320 px
  and 1440 px that trigger rows render above their options and chevrons do not intercept clicks.
- **Campaign options derived from the filtered list.** Building options from the currently visible
  entries would make unselected campaigns disappear while filtering. Derive options from all
  loaded entries in `state.entries` before filtering and verify with tests that filtered-out
  campaigns remain listed.
- **Campaign filter leaking into campaign run selection.** The shared panel must render the
  campaign group only when the consumer supplies it. Run-selection tests assert no
  `[data-role="campaign-filter"]` and exactly three group triggers, and the shared panel keeps the
  single-argument `onChange` path when no campaign group is configured.
- **Unknown-campaign runs dropped by the campaign filter.** Legacy runs have no resolved catalog
  campaign; map every unresolved entry to one `Campaña no disponible` option value and test OR
  matching with known campaigns and combined base filters.
- **Campaign count missing from the `Filtros` badge.** The disclosure count adds the campaign
  group selection length to the base count on creation and every change; tests cover one campaign
  plus one base filter showing `2`/`Filtros (2 activos)` and clearing restoring the bare label.
- **Domain default-shape churn.** `MyRunFilters` adds a required `campaigns` array, so existing
  my-runs domain tests for `DEFAULT_MY_RUN_FILTERS`/`hasActiveFilters` need their expectations
  updated; shared `RunFilters`, run-filter panel and run-selection tests must remain unchanged in
  shape.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run lint:tokens` — filter toggle, group trigger, count badge and layout rules use declared
  tokens only.
- `npm run test:ci` — full Vitest suite, including the filter panel, run selection, my-runs domain
  and screen, and app suites.
- Manual browser checks recorded in `src/features/run-lifecycle/ui/run-filter-panel.manual-check.md`:
  widths 320, 640, 1023, 1199, 1200+ (content column at least 1200 CSS px) and 1440, narrow
  collapse and in-place expansion, group dropdown defaults/summaries/independent toggles in both
  zones, the `Mis partidas` `Campaña` dropdown (only campaigns with runs, id order, trailing
  `Campaña no disponible`, OR/AND filtering, badge/count, clear/reset) and its absence on campaign
  run selection, horizontal wrapping option rows inside opened narrow dropdowns with wrapping at
  320 px, wide sticky sidebar keeping the existing vertical option design inside opened dropdowns
  with hidden toggle, 864 px list column at the cap, sticky offset below the navigation header,
  scrollbar gutter behaviour, keyboard-only and screen-reader passes.
