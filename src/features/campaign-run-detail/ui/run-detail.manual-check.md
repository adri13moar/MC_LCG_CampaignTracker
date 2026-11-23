# Manual verification checklist — Campaign run detail

Scope: feature 005 vertical slice for `001-the-rise-of-red-skull`. Automated tests cover
state transitions, progression, HP rules, persistence and tab synchronization; this
checklist covers visual and interaction details that need a human judge.

Open `http://localhost:5173/preview.html` and use the `Run detail — normal` and
`Run detail — Expert` scenarios. The `Run selection — themed` scenario also opens the
detail view through `Entrar`, and `Volver` returns to the same run list.

## Automated verification already performed

- [x] `npm run test:ci` — 189 tests passed, including 12 detail-screen tests, 2 persistence
      integration tests, 3 app-navigation tests, 14 progression tests, 3 catalog tests and
      the extended backup-codec notes cases.
- [x] `npm run build` — TypeScript project references and Vite production build passed.
- [x] `npm run lint` and `npm run lint:lang` passed.

## Mobile viewport (360 px wide)

- [ ] The detail view stays in one column with no horizontal scrolling.
- [ ] The themed header shows the campaign gradient, display font and low-opacity watermark;
      the placeholder cover is legible and does not overlap the title.
- [ ] The run summary fields wrap without clipping.
- [ ] Player panels keep hero name, printed HP, current HP and aspect select readable.
- [ ] Scenario rows show the Spanish name and status with distinct left accents for
      `En curso`, `Superado` and `Derrotado`.
- [ ] `Notas de campaña`, `Volver`, `Abandonar` and `Reabrir` keep separate touch targets of
      at least 44 × 44 px.

## Tablet and desktop viewports (640 px and 1024 px wide)

- [ ] The summary uses the available width without leaving large empty gaps.
- [ ] The content stays centered and does not stretch beyond the 960 px maximum.
- [ ] Scenario action buttons remain aligned on the right edge of each row.

## Expert hit points

- [ ] `HP impreso: 10` and the `HP actual` field appear for a Spider-Man hero in an Expert run.
- [ ] The fields are absent in a Normal run.
- [ ] A value above the printed HP is capped after saving, and the capped value appears in the
      next scenario.
- [ ] A negative value is stored as 0 after saving.
- [ ] An empty or non-integer value shows the validation notification and leaves the stored run
      unchanged.

## Progression and persistence

- [ ] Recording a success moves the current marker to the next scenario and keeps the change
      after leaving and re-entering the run.
- [ ] The last Normal scenario success shows `Completada` and an end date; the last Expert
      scenario failure shows `Derrotada` and an end date.
- [ ] A failed save shows `No se pudo guardar el cambio. Inténtalo de nuevo.`, keeps the stored
      run unchanged, and `Reintentar` reloads the detail view.
- [ ] A deleted run shows `Esta partida ya no existe.` with `Volver`.
- [ ] Editing in one browser tab is reflected in another open tab without a manual refresh.
- [ ] Aspect changes and up to 2000 notes characters survive leaving and re-entering the run.

## Terminal and read-only states

- [ ] `Completada`, `Abandonada` and `Derrotada` runs hide scenario result actions and disable
      HP, aspect and notes controls.
- [ ] `Reabrir` returns the run to `En curso` and restores an editable scenario.
- [ ] `Abandonar` cancels without changes when the confirmation is declined.

## Accessibility and motion

- [ ] Keyboard focus is visible on every control, including the header area after re-render.
- [ ] All touch targets are at least 44 × 44 px.
- [ ] Skeleton shimmer and hover transitions stop under `prefers-reduced-motion: reduce`.
- [ ] Status and validation messages are readable against the campaign theme with WCAG AA
      contrast.

## Known limitations

- Cover artwork and identity fonts are not bundled; the preview uses the cover placeholder and
  fallback font stacks from feature 003.
- Run creation remains out of scope, so `Nueva partida` is still a no-op boundary callback.
- The themed delete modal is not wired here; confirmation still uses the native synchronous
  dialog from feature 002.
- Refreshing the page returns to campaign selection because navigation is kept in memory (D-20).
