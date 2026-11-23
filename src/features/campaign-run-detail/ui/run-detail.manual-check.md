# Manual verification checklist — Campaign run detail

Scope: features 005, 006 and 007 for `001-the-rise-of-red-skull`. Automated tests cover state
transitions, progression, HP rules, campaign-001 decisions, persistence and tab
synchronization; this checklist covers visual and interaction details that need a human judge.

Open `http://localhost:5173/preview.html` and use the `Run detail — normal` and
`Run detail — Expert` scenarios. The `Run selection — themed` scenario also opens the
detail view through `Entrar`, and `Volver` returns to the same run list. Feature 006 adds
`Run detail — upgrade draft`, `Run detail — obligations`, `Run detail — rescued allies` and
`Run detail — reversion cascade`.

Feature 007 adds an isolated end-user page at `http://localhost:5173/run.html`. It uses real
IndexedDB persistence, so edits and validation messages behave as in production. It offers two
fresh runs that start at `scenario1` so the full campaign flow can be reviewed: a one-player
Expert demo (`001-DEV-ONE-PLAYER`) and a four-player Normal demo (`001-DEV-FOUR-PLAYERS`). The
links switch between them, and `?runId=001-DEV-FOUR-PLAYERS` opens a specific demo directly.

## Automated verification already performed

- [x] `npm run test:ci` — 253 tests passed, including the detail-screen suite, the
      campaign-001 UI, domain and catalog suites, persistence integration tests, the two
      development demos and app-navigation tests.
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
- [ ] In a terminal run, draft, ally, obligation and earlier scenario-data controls stay
      disabled, while `SUCCESSFUL` Scenario 4 fields remain editable with the basic-upgrade
      tier label unchanged.

## Campaign 001 decisions (feature 006)

- [ ] `Run detail — upgrade draft`: resolving the tech draft keeps `No seleccionar` distinct
      from an unresolved turn; assigned upgrades appear only after every player resolves.
- [ ] `Run detail — obligations`: `Aleatorio` opens the four-option popup, assigned options are
      muted, a selected option closes it, and the fourth selection shows
      `Todas las obligaciones han sido añadidas al mazo del jugador`.
- [ ] `Run detail — rescued allies`: ally options owned by another player are disabled and
      show `Este aliado ya está seleccionado por otro jugador`; a count mismatch shows the
      non-blocking warning.
- [ ] `Run detail — reversion cascade`: reverting a completed scenario to `PENDING` reopens it,
      cascades later completed scenarios and keeps obligations.
- [ ] Scenario-data sections appear only for `CURRENT` or `SUCCESSFUL` scenarios; Scenario 5
      shows the Expert engagement notice.
- [ ] New selects, number inputs and buttons keep a visible focus ring and a 44 px touch
      target at 360 px.

## Development run page (feature 007)

Both demos start with `scenario1` as `En curso` and all later scenarios as `Pendientes`, with no
drafts, obligations, upgrades or allies prefilled. Record successes in order to reach every
campaign-001 decision without editing stored data by hand.

- [ ] `1 jugador — experto`: one player, hero `Spiderman (Peter Parker)`, aspect `Protección`,
      `HP impreso: 10`, campaign and scenarios in Expert mode.
- [ ] `4 jugadores — normal`: no HP fields, four players in order `Iron Man` (`Protección`),
      `Hulka` (`Agresividad`), `Pantera Negra (T'chala)` (`Justicia`) and `Capitana Marvel`
      (`Liderazgo`), campaign and scenarios in Normal mode.
- [ ] Recording a success on `scenario1` moves the marker to `scenario2` and opens the tech-draft
      control; later successes expose obligations, rescued allies and the Scenario 4 decisions.
- [ ] The four-player demo allows a different draft resolution for each player and shows ally
      options already taken by another player as disabled.
- [ ] Reverting a completed scenario from either demo cascades later scenarios and keeps
      obligations.
- [ ] Completing `scenario5` freezes decisions while keeping Scenario 4 bookkeeping editable.
- [ ] A failed save writes `No se pudo guardar el cambio. Inténtalo de nuevo.` into the page
      status region instead of a native dialog.
- [ ] Reloading `run.html` after an edit shows the edited run and leaves both demo links intact.

## Accessibility and motion

- [ ] Keyboard focus is visible on every control, including the header area after re-render.
- [ ] All touch targets are at least 44 × 44 px.
- [ ] Skeleton shimmer and hover transitions stop under `prefers-reduced-motion: reduce`.
- [ ] Status and validation messages are readable against the campaign theme with WCAG AA
      contrast.

## Known limitations

- Earlier development seed runs from intermediate feature 007 versions can remain in IndexedDB;
  they are unused by the two demos and can be deleted from the main app if they appear there.
- Cover artwork and identity fonts are not bundled; the preview uses the cover placeholder and
  fallback font stacks from feature 003.
- Run creation remains out of scope, so `Nueva partida` is still a no-op boundary callback.
- The themed delete modal is not wired here; confirmation still uses the native synchronous
  dialog from feature 002.
- Refreshing the page returns to campaign selection because navigation is kept in memory (D-20).
