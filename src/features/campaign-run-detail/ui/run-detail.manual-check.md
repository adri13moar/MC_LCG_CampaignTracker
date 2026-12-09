# Manual verification checklist — Campaign run detail

Scope: features 005, 006, 007, 009, 010 and 011 for `001-the-rise-of-red-skull` and
`004-sinister-motives`. Automated tests cover state
transitions, progression, HP rules, campaign-001 decisions, persistence and tab
synchronization; this checklist covers visual and interaction details that need a human judge.

Open `http://localhost:5173/preview.html`. The toolbar offers campaign selection, the
four run selection states (`themed`, `neutral fallback`, `empty`, `load error`), two campaign-001
run demos and three campaign-004 run demos. The `themed` run selection also opens a detail view
through `Entrar`, and `Volver` returns to the same run list.

The seeded run demos are the way to review the run flow while run creation is deferred. They start
at `scenario1` with no decisions prefilled and use real IndexedDB persistence, so edits, validation
messages and reloads behave as in production. Use `Run detail — 1 player (Expert)` for
`001-DEV-ONE-PLAYER`, `Run detail — 4 players (Normal)` for `001-DEV-FOUR-PLAYERS`,
`Run detail 004 — 1 player (Expert)` for `004-DEV-ONE-PLAYER` and
`Run detail 004 — 4 players (Normal)` for `004-DEV-FOUR-PLAYERS` and
`Run detail 004 — Reputation` for `004-DEV-REPUTATION`.

## Automated verification already performed

- [x] `npm run test:ci` — 394 tests passed, including the detail-screen suites for campaigns 001
      and 004, the campaign-001 UI, domain and catalog suites, persistence integration tests, the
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
      `Actual`, `Superado` and `Fallido`.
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

- [ ] After the first success, the tech draft keeps `No seleccionar` distinct from an unresolved
      turn; assigned upgrades appear only after every player resolves.
- [ ] `Aleatorio` opens the four-option popup, assigned options are muted, a selected option
      closes it, and the fourth selection shows
      `Todas las obligaciones han sido añadidas al mazo del jugador`.
- [ ] Ally options owned by another player are disabled and show
      `Este aliado ya está seleccionado por otro jugador`; a count mismatch shows the
      non-blocking warning.
- [ ] Reverting a completed scenario to `PENDING` reopens it, cascades later completed scenarios
      and keeps obligations.
- [ ] Scenario-data sections appear only for `CURRENT` or `SUCCESSFUL` scenarios; Scenario 5
      shows the Expert engagement notice.
- [ ] New selects, number inputs and buttons keep a visible focus ring and a 44 px touch
      target at 360 px.

## Development run demos (feature 007)

Both demos start with `scenario1` as `Actual` and all later scenarios as `Pendientes`, with no
drafts, obligations, upgrades or allies prefilled. Record successes in order to reach every
campaign-001 decision without editing stored data by hand.

- [ ] `Run detail — 1 player (Expert)`: one player, hero `Spiderman (Peter Parker)`, aspect
      `Protección`, `HP impreso: 10`, campaign and scenarios in Expert mode.
- [ ] `Run detail — 4 players (Normal)`: no HP fields, four players in order `Iron Man`
      (`Protección`), `Hulka` (`Agresión`), `Pantera Negra (T'chala)` (`Justicia`) and
      `Capitana Marvel` (`Liderazgo`), campaign and scenarios in Normal mode.
- [ ] Recording a success on `scenario1` moves the marker to `scenario2` and opens the tech-draft
      control; later successes expose obligations, rescued allies and the Scenario 4 decisions.
- [ ] The four-player demo allows a different draft resolution for each player and shows ally
      options already taken by another player as disabled.
- [ ] Reverting a completed scenario from either demo cascades later scenarios and keeps
      obligations.
- [ ] Completing `scenario5` freezes decisions while keeping Scenario 4 bookkeeping editable.
- [ ] A failed save writes `No se pudo guardar el cambio. Inténtalo de nuevo.` into the page
      status region instead of a native dialog.
- [ ] Switching toolbar options and returning to a demo after an edit shows the edited run, with
      no stale tab-sync listener from the previous option.

## Campaign 004 run detail (feature 010)

Verified in Chromium through the local development preview on 2026-12-09:

- [x] Both 004 demos show `Hombre de Arena`, `Veneno`, `Mysterio`, `Los Seis Siniestros` and
      `Duende Veneno` in source order, with `Actual` and `Fallido` status labels.
- [x] The one-player Expert demo and the four-player Normal demo have no horizontal overflow at
      360, 640 or 1024 px; their controls have touch targets of at least 44 px.
- [x] Keyboard focus is visible, and Normal hides every current-HP control.
- [x] An Expert success stores `HP al final`, carries current HP to the next scenario and restores
      HP, notes and scenario statuses after a full page reload.
- [x] A notes edit in a second browser tab appears in the first open detail without a refresh.
- [x] A Normal final defeat stays `En curso`, offers `Reintentar`, returns to `Actual` and can then
      complete the campaign.
- [x] `Completada`, `Abandonada` and `Derrotada` disable notes and player controls, hide result
      actions and retain `Reabrir`.
- [x] `preview.html` is absent from the production build; no service-worker file changed.

## Campaign 004 reputation and S.H.I.E.L.D. Tech (features 009 and 011)

Verified in Chromium through `Run detail 004 — Reputation` on 2026-12-09:

- [x] The demo opens with track 17, scenario 3 as `Actual`, stored advantage and planning text,
      one upgraded S.H.I.E.L.D. card, three offers for player 2 and an Osborn level-13 pending cue.
- [x] At 360, 640 and 1024 px the 58 visible controls have no horizontal overflow and all touch
      targets are at least 44 px high.
- [x] Scenario 3 edits do not change the track while it is current; its success raises the track to
      22, advances scenario 4, shows the stored `Light at the End` threat and opens one level-21
      dialog with initial focus on `Cerrar`. Escape closes it and restores focus to `Volver`.
- [x] Osborn recording proceeds through levels 13 and 21 in order, and a second S.H.I.E.L.D. choice
      is stored as `MEJORADO` without duplicating player 1's card.
- [x] Community Service random selection, villain inheritance, the proposed final score of 22 and
      terminal read-only controls work through the real persisted repository.
- [x] A full reload restores `Completada`, track 22, final score 22, three Osborn attachments and
      both upgraded cards. Reopening re-enables the final score without clearing campaign data.
- [x] Resetting scenarios 4 and 3 in one tab updates the other tab to track 17 and two Osborn
      attachments without opening a dialog there. `Empezar` resumes scenario 3.
- [x] At 360 px the milestone dialog remains within the viewport, its close target is 44 px high,
      and multi-level reversal content remains readable.
- [x] `preview.html` remains outside the production build; no service-worker or runtime dependency
      changed.

## Accessibility and motion

- [ ] Keyboard focus is visible on every control, including the header area after re-render.
- [ ] All touch targets are at least 44 × 44 px.
- [ ] Skeleton shimmer and hover transitions stop under `prefers-reduced-motion: reduce`.
- [ ] Status and validation messages are readable against the campaign theme with WCAG AA
      contrast.

## Known limitations

- Earlier development seed runs from intermediate feature 007 versions can remain in IndexedDB;
  they are unused by the seeded demos and can be deleted from the main app if they appear there.
- Cover artwork and identity fonts are not bundled; the preview uses the cover placeholder and
  fallback font stacks from feature 003.
- Run creation remains out of scope, so `Nueva partida` is still a no-op boundary callback.
- The themed delete modal is not wired here; confirmation still uses the native synchronous
  dialog from feature 002.
- Refreshing the page returns to campaign selection because navigation is kept in memory (D-20).
