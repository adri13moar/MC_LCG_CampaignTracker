# Manual verification checklist — Campaign 003 run detail

Scope: feature 014, campaign 003 ("La Sombra del Titán Loco") run detail, narrative checkboxes and
playable creation. Automated tests cover the contract, flag reads/mutations, reversion, result
policy, the checkbox section, detail integration, creation, duplication and backup round trips;
this checklist covers the browser behaviour and the visual details that still need a human judge.

Open `http://localhost:5173/`, choose campaign `003` and use `Nueva partida` or `Entrar`.

## Post-implementation review (2026-12-10)

The independent review found one medium defect: the reopen/revert handlers inside the 003
checkbox section computed their mutation from the run captured at render time instead of the
section's latest saved run. A flag toggle followed by a quick reopen could therefore lose the
toggle. Both handlers now use the queued latest run, covered by a deferred-save regression test.
The review also flagged a vacuous immutability assertion in the flag tests, now corrected.

## Automated verification already performed

- [x] `npm run test:ci` — 78 files and 698 tests passed, including the campaign 003 contract, flag,
  reversion, policy, section, detail, creation and backup suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-10)

Automated browser pass against the dev server with Chrome DevTools:

- From campaign `003`, `Nueva partida` was enabled and the creation screen opened.
- Creating a Normal run produced the canonical identifier `003-CAAM-JUSTICE-001` and opened its
  detail with the five source labels: `Fauces Negras`, `Defender la Torre`, `Thanos`, `Hela` and
  `Loki`.
- The detail rendered four narrative groups (`Registro de campaña`) for scenarios 1–4 with the
  nine checkboxes; `Loki` had no narrative group.
- Toggling `Cosmo añadido a la reserva`, `Shawarma añadido a la reserva` and `Calambrazo añadido a
  la reserva` stored explicit `true` values and survived the save re-render.
- Advancing scenarios 3, 4 and 5 completed the campaign; the final defeat in Normal left the run
  `En curso`, rendered the retry action, and retrying returned scenario 5 to `CURRENT`.
- A direct IndexedDB read confirmed `status: COMPLETED`, `endDate: 2026-12-10`, all five scenarios
  successful, and the three narrative flags stored; the run never became `LOST`.
- In the completed run, the narrative checkbox of scenario 1 remained enabled, `Notas de campaña`
  remained enabled, the result and reversion actions were absent and `Reabrir` was available.
- Toggling the completed scenario's flag stored `false` while the run stayed `COMPLETED` with the
  same `endDate`.
- At 360 px the detail had no horizontal overflow, every checkbox label measured at least 44 px,
  every button was at least 44 px and the notes area was 96 px high.
- At 640 px and 1024 px the detail had no horizontal overflow.
- The 003 theme applied (`data-campaign="003"`, `data-theme="campaign"`) with the purple campaign
  gradient.

Still manual: visual legibility with a human judge, screen-reader announcements with an actual
assistive technology, keyboard order and focus, a forced persistence failure in a real browser and
multi-tab synchronization in a real browser (the last two are covered by automated tests).

Known limitation (shared with the existing detail controls, not introduced by 003): a narrative
toggle and a result action fired within the same save window can race, because the browser pass only
persisted both when the automated actions waited for the save to settle. Toggles and reversions
inside the checkbox section are serialized; concurrency with the screen's result actions is not.
Normal human interaction is well outside that window.

## Mobile viewport (360 px wide)

- [x] The detail and the checkbox groups stay in one column with no horizontal scrolling.
- [x] Every checkbox label, button and the notes area keeps a touch target of at least 44 px.
- [ ] The nine labels and the scenario rows remain legible at this width.

## Desktop viewport (640 px and 1024 px wide)

- [x] The detail keeps a readable measure with no horizontal scrolling.
- [ ] The four checkbox groups remain visually distinct from the scenario headers.

## Campaign rules

- [x] Creating a 003 run opens its detail with the canonical identifier and no stored flags.
- [x] Toggling a flag while its scenario is current stores an explicit boolean.
- [ ] Flags stay editable when their scenario is successful and lock in pending/failed.
- [ ] Retry preserves the failed scenario's flags.
- [x] The final defeat is retryable in Normal; the Expert path is covered by automated tests.
- [x] Completion happens on the fifth success and never produces `LOST`.
- [ ] `Reabrir escenario` and `Revertir a pendiente` reset the later flags after confirmation.

## Persistence and lifecycle

- [x] Every 003 change is persisted immediately and survives the save re-render.
- [x] The completed run keeps flags and notes editable read-only otherwise.
- [x] Duplicating a run preserves its flags and allocates the next canonical number (automated).
- [ ] A forced persistence failure keeps the previous state and allows a retry.
- [ ] Another tab's change reloads the open run and recomputes its state.
