# TDD Tasks — Spec 028

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Active filter count helper (F028-FR-007)

- [x] T001 `[R]` Test in `src/features/run-lifecycle/domain/run-filters.test.ts` that
  `countActiveRunFilters` returns `0` for `DEFAULT_RUN_FILTERS`, counts the checked values of a
  single group, and sums the checked values across the three groups (for example two player counts,
  one status and two aspects return `5`); confirm the tests fail for the missing export.
- [x] T002 `[G]` Implement `countActiveRunFilters` in
  `src/features/run-lifecycle/domain/run-filters.ts` as the sum of the three group lengths.
- [x] T003 `[V]` Run the `run-filters` domain suite.

## Block 2 — Shared disclosure factory (F028-FR-002–F028-FR-008, F028-FR-016)

- [x] T004 `[R]` Extend `src/features/run-lifecycle/ui/run-filter-panel.test.ts` with
  `createRunFilterDisclosure` tests: the returned `toggle` is a `button` with `type="button"`,
  `data-role="filter-toggle"`, `data-action="toggle-filters"`, visible text `Filtros`,
  `aria-controls` equal to the panel's non-empty `id` and `aria-expanded="false"`, with the panel
  carrying `data-expanded="false"`; the `expanded: true` option starts expanded; activating the
  toggle flips `aria-expanded` and `data-expanded` both ways, calls `onExpandedChange` with the new
  state, never calls `onChange`, leaves checkbox values unchanged and keeps focus on the toggle
  when it was focused; the count badge is absent and `aria-label` is unset when no checkbox is
  checked, appears with `data-role="filter-count"` and the total checked count when filters are
  active with `aria-label` `Filtros (1 activo)` or `Filtros (N activos)`, and updates on checkbox
  change without remounting the toggle, panel or fieldsets; clearing all checkboxes removes the
  badge and `aria-label`; two disclosures expose distinct panel ids and each `aria-controls` points
  to its own panel; the existing panel structure and change tests keep passing. Confirm the new
  tests fail for the missing factory.
- [x] T005 `[G]` Implement `createRunFilterDisclosure` and its option/result types in
  `src/features/run-lifecycle/ui/run-filter-panel.ts` using `countActiveRunFilters`, keeping
  `createRunFilterPanel` and its exported behaviour unchanged.
- [x] T006 `[V]` Run the `run-filter-panel` suite.

## Block 3 — Campaign run selection integration (F028-FR-003–F028-FR-009, F028-FR-005)

- [x] T007 `[R]` Extend
  `src/features/campaign-run-selection/ui/run-selection-screen.test.ts`: the ready state renders
  the `Filtros` toggle inside `[data-role="run-toolbar"]` with `aria-controls` equal to the
  `[data-role="run-filter-panel"]` id inside `[data-role="run-filter-layout"]` and no panel inside
  the toolbar, both controls starting collapsed; clicking the toggle flips `aria-expanded` and
  `data-expanded` without changing checked boxes or filtered results and keeps focus on the toggle;
  checking a checkbox while expanded keeps the panel expanded after the screen re-render and
  updates the count badge and accessible name (single and multiple groups); sorting while expanded
  preserves the state; the no-results state keeps the toggle, count and panel; a freshly created
  screen instance starts collapsed; unchecking every box removes the badge and `aria-label`.
  Confirm the tests fail.
- [x] T008 `[G]` Add `filtersExpanded` to `ScreenState` and wire `createRunFilterDisclosure` in
  `src/features/campaign-run-selection/ui/run-selection-screen.ts`, appending the toggle to the
  run toolbar after the existing controls and the panel to the run filter layout in both ready and
  no-results branches.
- [x] T009 `[V]` Run the `run-selection-screen` suite.

## Block 4 — `Mis partidas` integration (F028-FR-003–F028-FR-009, F028-FR-005, F028-FR-018)

- [x] T010 `[R]` Extend `src/features/my-runs/ui/my-runs-screen.test.ts`: the ready filter bar
  contains the `Filtros` toggle before the panel, with `aria-controls` matching the panel id and
  both controls starting collapsed; clicking the toggle flips the attributes without remounting the
  filter bar, panel, fieldsets or checkboxes and without changing checked values or filtered
  results; a checkbox change keeps the panel expanded, preserves the existing identity invariants
  and updates the count badge and accessible name; the badge is absent and `aria-label` unset when
  nothing is checked; `Limpiar filtros` from the no-results state clears the checkboxes, removes
  the badge and preserves the expanded disclosure state; a fresh screen starts collapsed. Confirm
  the tests fail.
- [x] T011 `[G]` Add `filtersExpanded` to `ScreenState` and wire `createRunFilterDisclosure` in
  `src/features/my-runs/ui/my-runs-screen.ts`, appending the toggle and panel to the filter bar in
  that order and keeping `applyFilters` free of filter-bar remounts.
- [x] T012 `[V]` Run the `my-runs-screen` suite and the filter-dependent tests in `src/App.test.ts`.

## Block 5 — Horizontal option container and responsive styles (F028-FR-006, F028-FR-010–F028-FR-017, F028-FR-020–F028-FR-021)

- [x] T013 `[R]` Extend `src/features/run-lifecycle/ui/run-filter-panel.test.ts`: each of the
  three fieldsets (`player-count-filter`, `status-filter`, `aspect-filter`) has exactly one direct
  child `[data-role="filter-options"]` containing all of that group's `<label>` option elements in
  their existing order with their checkboxes and text; the `legend` stays a direct child of the
  fieldset; the checkbox change tests and disclosure tests keep passing. Confirm the new tests
  fail for the missing options container.
- [x] T014 `[G]` Update `createCheckboxField` in
  `src/features/run-lifecycle/ui/run-filter-panel.ts` to create a
  `<div data-role="filter-options">`, append the option labels to it, and append the legend and the
  options container to the fieldset without changing labels, checkbox values, order or change
  handling.
- [x] T015 `[G]` Update `src/features/run-lifecycle/ui/run-filter-panel.css`: token-only toggle and
  count badge styles with a 44 px minimum target; collapsed-panel visibility via
  `[data-role="run-filter-panel"][data-expanded="false"] { display: none; }`; replace the
  `@media (min-width: 1024px)` block with `@container run-list-screen (min-width: 1200px)`. Narrow
  default: each fieldset keeps column flow and its `[data-role="filter-options"]` container is a
  wrapping flex row (`display: flex; flex-wrap: wrap; align-items: center; gap: var(--space-1)
  var(--space-3)`) with labels `width: auto; min-width: 44px; min-height: 44px; padding-inline:
  var(--space-1)`. Inside the container query: two-column layout (`minmax(0, 1fr) 18rem`),
  padding-inline `--space-4`, sticky sidebar in column 2 row 1 with
  `top: calc(var(--shell-header-height) + var(--space-4))`, restore the panel as flex and hide the
  toggle, and restore the existing vertical option design (`flex-direction: column;
  align-items: stretch; gap: var(--space-1)` on `[data-role="filter-options"]`; labels
  `width: 100%; min-height: 32px; padding-inline: 0`).
- [x] T016 `[G]` Update `src/features/campaign-run-selection/ui/campaign-run-selection.css`
  (`max-width: 1200px` and inline-size container properties on `[data-role="run-selection"]`),
  `src/features/my-runs/ui/my-runs.css` (same container properties and cap on `.my-runs`, filter bar
  column stacking for toggle and panel, container-query replacement for its 1024 px filter-bar
  rule), `src/index.css` (`--shell-header-height` token and `scrollbar-gutter: stable` on `html`)
  and `src/features/navigation-shell/ui/navigation-shell.css` (header `min-height` tied to the
  token).
- [x] T017 `[V]` Run `npm run lint:tokens`, `npm run build` and `npm run lint`.

## Block 6 — Per-group filter dropdowns (F028-FR-008, F028-FR-017, F028-FR-022–F028-FR-025)

- [x] T018 `[R]` Extend `src/features/run-lifecycle/ui/run-filter-panel.test.ts` with group
  dropdown tests: each fieldset's `legend` contains a single native
  `button[data-role="filter-group-toggle"]` (`type="button"`,
  `data-action="toggle-filter-group"`) whose trimmed text is the group name alone with empty
  filters (`Jugadores`, `Estado`, `Aspecto`), `aria-expanded="false"`, and `aria-controls` equal to
  its options container's non-empty unique `id`; each options container has `data-expanded="false"`,
  keeps all its option labels and checkboxes in order, and ids are distinct per group and per
  panel; with preloaded filters `{ playerCounts: [2, 4], statuses: ['COMPLETED', 'LOST'],
  aspects: ['JUSTICE', 'POOL'] }` the triggers read `Jugadores: 2, 4`,
  `Estado: Completada, Derrotada` and `Aspecto: Justicia, Pool`, while unchecked groups stay at
  their group name (update the T013 legend expectations for active filters to these D-136
  summaries); activating a trigger flips only that group's `aria-expanded` and `data-expanded`,
  calls `onGroupExpandedChange` with the role and state, does not call `onChange`, leaves
  checkboxes and other groups untouched and keeps focus on the trigger; multiple groups open
  independently; `expandedGroups: ['status-filter']` restores only that group; checking/unchecking
  options updates the trigger summary in option order (including out-of-order checks and clearing
  back to the bare group name) without remounting the trigger or options container and without
  closing the group; `createRunFilterDisclosure` forwards `expandedGroups` /
  `onGroupExpandedChange` and keeps group summaries and `Filtros` count in sync. Confirm the tests
  fail for the missing trigger and summary behaviour.
- [x] T019 `[G]` Implement the group dropdowns in `src/features/run-lifecycle/ui/run-filter-panel.ts`:
  export `RunFilterGroupRole`, add `expandedGroups` and `onGroupExpandedChange` to
  `RunFilterPanelOptions`, forward them through `createRunFilterDisclosure`, place the native
  trigger in each `legend` with `aria-controls`/`aria-expanded`, give each options container a
  unique non-empty id and `data-expanded`, sync trigger summaries from option labels in order, and
  toggle groups independently without calling `onChange` or moving focus.
- [x] T020 `[R]` Extend `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` with
  group dropdown state tests: the panel starts with all three group triggers closed; clicking a
  group trigger opens only that group without changing filters, results or the `Filtros` toggle
  state; checking a checkbox in an open group keeps it open and shows the updated summary after the
  screen re-render; several groups stay open independently across filter changes, sort changes and
  the no-results state; a freshly mounted screen starts with all groups closed. Confirm the tests
  fail.
- [x] T021 `[G]` Add `openFilterGroups` to `ScreenState` in
  `src/features/campaign-run-selection/ui/run-selection-screen.ts`, pass it as `expandedGroups` and
  maintain it from `onGroupExpandedChange`.
- [x] T022 `[R]` Extend `src/features/my-runs/ui/my-runs-screen.test.ts` with group dropdown tests:
  the panel starts with three closed triggers inside the mounted panel; toggling a trigger changes
  only its attributes without remounting the filter bar, panel, triggers, fieldsets or checkboxes;
  several groups open independently; checking options in an open group keeps it open and updates
  the summary and `Filtros` count without remounting; `Limpiar filtros` clears checkboxes, restores
  summaries to group names and preserves the disclosure and open-group states; a fresh screen
  starts closed. Confirm the tests fail.
- [x] T023 `[G]` Add `openFilterGroups` to `ScreenState` in
  `src/features/my-runs/ui/my-runs-screen.ts`, pass `expandedGroups` and maintain it from
  `onGroupExpandedChange`.
- [x] T024 `[G]` Update `src/features/run-lifecycle/ui/run-filter-panel.css` for the group
  dropdowns: full-width token-only `filter-group-toggle` row styling (minimum 44 px height, border,
  radius, hover, focus, decorative chevron with empty alt text, wrapped summary text), full-width
  `legend`, and `[data-role="run-filter-panel"] [data-role="filter-options"][data-expanded="false"] {
  display: none; }` so closed group options stay hidden in both zones; keep the narrow horizontal
  wrapping and wide vertical option layouts inside opened dropdowns.
- [x] T025 `[V]` Run `npm run lint:tokens`, `npm run build`, `npm run lint` and the filter panel,
  run selection, my-runs and app test suites.

## Block 7 — Campaign filter in `Mis partidas` only (F028-FR-026–F028-FR-028)

- [x] T026 `[R]` Extend `src/features/my-runs/domain/my-run-list.test.ts`: export and test
  `UNKNOWN_CAMPAIGN_FILTER`, `MyRunFilters` (with `campaigns`), updated `DEFAULT_MY_RUN_FILTERS`
  including `campaigns: []` (update existing equality expectations), `hasActiveFilters` returning
  true for campaign-only selection, `countActiveMyRunFilters` summing base checked values plus
  campaign selections, campaign matching in `filterMyRunEntries` (no campaign selected leaves the
  list unrestricted; one/multiple campaigns match with OR; combined with status/player/aspect as
  AND; `UNKNOWN_CAMPAIGN_FILTER` matches all unresolved-campaign entries; known plus unknown
  campaigns match both), and `buildMyRunCampaignOptions(entries)` returning only campaigns that
  have runs, with catalog Spanish labels, sorted by campaign id ascending, unknown option
  `Campaña no disponible` last when unresolved entries exist, and deduplicated per campaign. Confirm
  the new tests fail for missing exports/behaviour.
- [x] T027 `[G]` Implement the my-runs campaign filter domain in
  `src/features/my-runs/domain/my-run-list.ts` (`UNKNOWN_CAMPAIGN_FILTER = 'unknown'`,
  `MyRunFilters`, defaults, `matchesMyRunFilters`, `filterMyRunEntries`, `hasActiveFilters`,
  `countActiveMyRunFilters`, `buildMyRunCampaignOptions`) with pure typed functions.
- [x] T028 `[R]` Extend `src/features/run-lifecycle/ui/run-filter-panel.test.ts` for the optional
  campaign group: without `campaignGroup` the panel still renders only the three fieldsets/triggers
  and the existing single-argument `onChange` expectations keep passing; with
  `campaignGroup: { options, selectedValues }` the panel renders a first fieldset
  `[data-role="campaign-filter"]` whose legend trigger reads `Campaña` or `Campaña: <checked labels
  in option order>`, has `aria-expanded`/`aria-controls` wired to its options container id, and
  lists the provided option labels/checkboxes with the selected values checked; toggling its
  trigger behaves like other group toggles and reports `('campaign-filter', expanded)`; checkbox
  changes in any group call `onChange(baseFilters, checkedCampaigns)` with campaign values in
  option order while base fields reflect the three shared groups; `expandedGroups:
  ['campaign-filter']` restores it; `createRunFilterDisclosure` with `campaignGroup` includes
  campaign selections in the initial and updated `Filtros` count/badge and singular/plural
  accessible name, forwards the options/change through, and keeps the badge in sync without
  remounting. Confirm the tests fail.
- [x] T029 `[G]` Implement the optional campaign group in
  `src/features/run-lifecycle/ui/run-filter-panel.ts`: add `'campaign-filter'` to
  `RunFilterGroupRole`, add the optional `campaignGroup` option and widened
  `(filters, campaigns?) => void` change callback, render the campaign fieldset first with legend
  `Campaña` when configured, pass the campaign checkbox values as the second argument only when
  the campaign group exists, count campaign selections in the disclosure badge, and leave the
  no-campaign path single-argument and shape-identical for campaign run selection.
- [x] T030 `[V]` Add an assertion to
  `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` that the campaign run
  selection ready state renders no `[data-role="campaign-filter"]`, exactly three fieldsets and
  exactly three group triggers with `Jugadores`, `Estado`, `Aspecto`, and run the suite to confirm
  it stays green.
- [x] T031 `[R]` Extend `src/features/my-runs/ui/my-runs-screen.test.ts`: update the ready-state
  structure expectations to four fieldsets with the first `campaign-filter` group (and replace the
  old "no campaign filter" assertion); add campaign filter tests covering options from stored runs
  with catalog labels in id order and `Campaña no disponible` last for unresolved-campaign runs
  (empty catalog campaigns absent), closed default trigger `Campaña` with `aria-controls`, campaign
  filtering with OR and AND with the other groups, summary text updates without remounting, badge
  counts including campaign selections (`Filtros (1 activo)`/`Filtros (2 activos)`), options
  staying available from all loaded runs while other filters narrow the list, no-results when a
  combined filter matches nothing, `Limpiar filtros` clearing campaigns/summaries/badge while
  preserving open groups, open-group persistence across `load()`/re-render, and fresh-mount reset.
  Confirm the new tests fail.
- [x] T032 `[G]` Wire the campaign filter in `src/features/my-runs/ui/my-runs-screen.ts`: type
  `state.filters` as `MyRunFilters` with `DEFAULT_MY_RUN_FILTERS`, build campaign options from
  `state.entries` in `renderReady`, pass `campaignGroup` and campaign-aware `onChange` storing
  `{ ...filters, campaigns }`, keep `Limpiar filtros` resetting to `DEFAULT_MY_RUN_FILTERS`, and
  preserve open-group state including `campaign-filter`.
- [x] T033 `[V]` Run `npm run lint:tokens`, `npm run build`, `npm run lint` and the filter panel,
  run selection, my-runs domain/screen and app test suites.
- [x] T034 `[V]` Manual browser checks recorded in
  `src/features/run-lifecycle/ui/run-filter-panel.manual-check.md`: widths 320, 640, 1023, 1199,
  1200+ (content column at least 1200 CSS px) and 1440 on both screens; `Filtros` collapsed by
  default with no filter block above the list; closed group triggers showing all parameter names
  and only selected values; independent inline opening with horizontal wrapping options at narrow
  widths (no horizontal scrolling at 320 px) and vertical options in the sidebar; summary and count
  updates while open; state preservation; the `Mis partidas` `Campaña` dropdown (option list,
  OR/AND filtering, badge, clear/reset) and its absence on campaign run selection; toggle hidden,
  sticky sidebar below the navigation header, 864 CSS px list column at the cap with no further
  change when widening, scrollbar gutter stability; keyboard and screen-reader passes.

## Block 8 — Amended specifications and closure (F028-FR-001–F028-FR-028)

- [x] T035 `[G]` Amend `specs/002-campaign-run-selection/spec.md` and
  `specs/022-my-runs/spec.md`: replace the always-visible checkbox groups and 1024 CSS px
  viewport placement wording in F002-FR-11, F002-FR-12, D-113, F022-FR-010–F022-FR-014,
  F022-FR-027, the responsive assumption and D-101 with the feature 028 disclosure, per-group
  dropdown summaries and container-query sidebar contract, and add the `Mis partidas`-only
  `Campaña` filter requirement and decisions to spec 022.
- [x] T036 `[G]` Register feature 028 in `specs/README.md`, note the amendments on the 002 and 022
  rows and link `specs/decisions-2026-12-16-run-filter-panel.md` in the cross-cutting decisions
  list.
- [x] T037 `[V]` Run `npm run verify:docs`, `npm run build`, `npm run lint` and
  `npm run test:ci`; confirm no runtime dependency, resize listener, persisted state or navigation
  change was introduced.
- [x] T038 `[V]` Check off the completed tasks in this file and record the verification evidence.

## Verification evidence

- Blocks 1–5: run-filters 19, run-filter-panel 15→32, run-selection 46→51, my-runs 30→35 (before campaign filter), App 60.
- T025: `lint:tokens`, `build`, `lint` clean; suites filter panel 32, my-runs 35, run-selection 51, App 60 = 178 passed.
- Block 7: my-runs domain 28, filter panel 42, my-runs screen 41, run selection 52, App 60; T033 totals 223 passed across 5 suites; `lint:tokens`, `build`, `lint` clean.
- T034 manual browser checks recorded in `src/features/run-lifecycle/ui/run-filter-panel.manual-check.md`, verified on a fresh local dev server at `http://localhost:5174` with Chrome DevTools viewport emulation: 320/360/640/1023/1199 single-column (1200 px content-column threshold flips to 864 px list + 288 px sticky sidebar at `top: 77px`), 1440 stable, sticky verified at scrollY 600, group open-state persistence across re-render, campaign options/filtering/unavailable option/`Limpiar filtros`, 44 px targets, keyboard Enter/Space with visible focus ring, accessibility-tree accessible names.
- T037 final validation: `npm run verify:docs` passed (`lint:lang` 190 documents, `lint:specs`
  12 campaigns, `lint:tokens` 30 stylesheets, `lint:data` 12 campaigns, `spec:index --check` up to
  date); `npm run build` passed; `npm run lint` passed; `npm run test:ci` passed (137 test files,
  1485 tests).
- T038: all tasks checked. Final `@reviewer` pass found no blockers; the only fix applied was
  removing the extra rationale cell from the D-136–D-138 rows of spec 028's two-column decisions
  table. No runtime dependency, resize listener, persisted filter/disclosure state or navigation
  change was introduced.
