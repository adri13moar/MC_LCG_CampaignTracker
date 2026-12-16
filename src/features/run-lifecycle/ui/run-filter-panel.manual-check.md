# Manual verification checklist — Run filter panel (Spec 028)

Scope: spec 028 responsive, dropdown and campaign-filter requirements (F028-FR-006 to F028-FR-028)
and the manual visual/interaction checks that automated tests cannot judge. Automated suites cover
the DOM contract, state preservation, summaries, counts and filtering semantics.

## Environment

- Fresh local Vite dev server at `http://localhost:5174`, driven through Chrome DevTools MCP with
  viewport emulation (the other dev server on `http://localhost:5181` served stale module
  transforms and was not used).
- `Mis partidas`: 12 runs seeded into IndexedDB across catalog campaigns `001`, `002`, `005` and
  two runs whose campaigns (`999`, `998`) are missing from the catalog.
- Campaign run selection: the themed run selection preview scenario in `/preview.html`.

## Responsive layout and sticky behaviour

- [x] Narrow default: `Filtros` toggle is present in the toolbar/filter bar, `aria-expanded="false"`,
  the panel is hidden with `display: none` and no filter block appears above the run list.
- [x] At 320 and 360 CSS px width the toggle is 74 × 44 CSS px and all three (run selection) or
  four (`Mis partidas`) group triggers are 44 px high; `document.documentElement.scrollWidth`
  equals the viewport width (no horizontal scrolling). Player options (`1`, `2`, `3`, `4`) stay on
  one horizontal row; status and aspect options wrap onto second rows at 44 px label height.
- [x] At 640, 1023 and 1199 CSS px content width (640, 1023, 1199 px inner width minus the 8 px
  reserved gutter) the layout is single-column, the toggle is visible and the panel starts
  collapsed.
- [x] At 1200 CSS px content width (1208 px inner width with the 8 px stable scrollbar gutter) the
  layout switches to two columns `864px 288px` with `16px` inline padding; the `Filtros` toggle is
  hidden (`display: none`), the panel is visible even though `data-expanded="false"`, and it is
  `position: sticky; top: 77px` (61 px navigation header + 16 px `--space-4`).
- [x] At 1440 px inner width the content column stays at 1200 px with the same `864px 288px`
  columns (no further layout change past the cap).
- [x] Sticky scroll check at scrollY 600 in `Mis partidas`: the navigation shell header stays at
  top 0–61 px, the filter sidebar sticks at top 77 px, and run cards scroll behind it.
- [x] `html` computed `scrollbar-gutter` is `stable` and `scrollWidth` equals `clientWidth` at every
  checked width.
- [x] Opened narrow group options use `flex-direction: row; flex-wrap: wrap` with 44 px labels and
  no horizontal overflow. Opened sidebar options use `flex-direction: column` with full-width
  (256 px inside the sidebar) 32 px label rows and the trigger row at 44 px height.

## Group dropdowns and state

- [x] All group triggers remain visible while the panel is displayed and start closed
  (`aria-expanded="false"`, options `data-expanded="false"`, `display: none`).
- [x] A trigger lists only checked option labels in option order (`Jugadores: 2, 4`,
  `Estado: Completada`, `Campaña: La Tiranía de Cráneo Rojo`) and shows the bare group name when
  nothing is checked.
- [x] Group triggers toggle independently (several open at once) without changing filters, results,
  checkbox state or focus; toggling `Filtros` or rendering filters never closes an open group.
- [x] Campaign run selection: after opening `Estado`, checking `Completada` re-renders the screen
  and the group stays open (`aria-expanded="true"`, options `display: flex`), summary updates to
  `Estado: Completada`, and the `Filtros` toggle shows badge `1` / `Filtros (1 activo)`.
- [x] `Mis partidas`: open groups and selections survive collapsing and reopening the `Filtros`
  panel; the filter bar, panel, fieldset and checkbox elements are not remounted.
- [x] `Limpiar filtros` from the no-results state (campaign `002` + status `Abandonada`): the list
  returns to 12 cards, all checkboxes are unchecked, trigger texts are the bare group names, the
  count badge and `aria-label` are removed, and the campaign and status dropdowns remain open while
  the other groups stay closed.

## `Mis partidas` campaign filter

- [x] `Campaña` is the first group in the filter panel; its options are `La Tiranía de Cráneo
  Rojo` (`001`), `Los Más Buscados de la Galaxia` (`002`), `Génesis Mutante` (`005`) and the last
  option `Campaña no disponible` (`unknown`); catalog campaign `003` with no runs is not listed.
- [x] Checking campaign `001` filters to `manual-01`, `manual-04`, `manual-07`, `manual-10`;
  adding status `Completada` narrows to `manual-10` (AND across groups); the campaign options still
  list all four values while filtered (options come from all loaded runs).
- [x] Checking `Campaña no disponible` matches both unresolved-campaign runs (`manual-11`,
  `manual-12`), with summary `Campaña: Campaña no disponible`, badge `1` and `Filtros (1 activo)`.
- [x] Campaign selections count in the `Filtros` badge (campaign `001` + status `Completada`
  shows badge `2` / `Filtros (2 activos)`) and update without remounting controls.
- [x] Campaign run selection preview renders only the three shared groups (`Jugadores`, `Estado`,
  `Aspecto`) and no `[data-role="campaign-filter"]` element.

## Keyboard and screen reader

- [x] Focusing the `Mis partidas` campaign trigger and pressing Enter expands it
  (`aria-expanded="true"`, options visible) while focus stays on the trigger and
  `:focus-visible` matches; computed focus ring is `solid 1.6px rgb(59, 130, 246)`. Pressing Space
  collapses it again with focus retained.
- [x] Accessibility tree snapshot of the `Mis partidas` filter bar exposes
  `button "Filtros (2 activos)"` (expanded), `button "Campaña: La Tiranía de Cráneo Rojo"`,
  `button "Jugadores"`, `button "Estado: Completada"` and `button "Aspecto"`; closed group option
  checkboxes are absent from the accessibility tree.
