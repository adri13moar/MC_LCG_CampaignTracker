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

## Developer acceptance (2026-12-10)

The developer accepted the campaign 003 detail after the automated browser pass. The actual
assistive-technology screen-reader check was not separately performed; the accessibility tree and
Lighthouse audit were used as the automated evidence. The automated browser pass covered keyboard
order and focus, responsive layout, the reopen/revert dialogs, flag reset, multi-tab synchronization
and a forced persistence failure.

## Automated browser verification — second pass (2026-12-10)

- Lighthouse accessibility: 100 after setting the run-detail background and raising
  `--text-secondary` to `#9585A5` (WCAG AA on `#202030`).
- 360 px: no horizontal overflow, 16 px flag labels, 44–48 px label/button targets, 96 px notes area.
- 640 px and 1024 px: no horizontal overflow, four visually distinct checkbox groups, 44 px buttons;
  the detail is 960 px wide at 1024 px.
- Keyboard: Tab moved from `HP actual` to `Aspecto`; the focused control used the 003 gold focus ring
  and a 44 px target.
- Reopen/revert: both confirmation dialogs appeared; `Reabrir escenario` preserved the target flags
  and reset later flags, and `Revertir a pendiente` reset the target and later flags to `false`.
- Flags: successful and current scenarios were editable; pending scenarios were disabled. The 003
  flags have no reachable `FAILED` state because only scenario 5 can be defeated and it has no flags.
- Multi-tab: toggling a flag in a second preview tab updated the first tab through tab sync.
- Forced persistence failure: the save error state appeared, the stored run stayed unchanged, and
  `Reintentar` restored the detail with the previous flag value.
- Accessibility tree: the snapshot exposes the flag labels as checkboxes, the notes textarea and the
  action buttons with names and roles.

Known limitation (shared with the existing detail controls, not introduced by 003): a narrative
toggle and a result action fired within the same save window can race, because the browser pass only
persisted both when the automated actions waited for the save to settle. Toggles and reversions
inside the checkbox section are serialized; concurrency with the screen's result actions is not.
Normal human interaction is well outside that window.

## Mobile viewport (360 px wide)

- [x] The detail and the checkbox groups stay in one column with no horizontal scrolling.
- [x] Every checkbox label, button and the notes area keeps a touch target of at least 44 px.
- [x] The nine labels and the scenario rows remain legible at this width.

## Desktop viewport (640 px and 1024 px wide)

- [x] The detail keeps a readable measure with no horizontal scrolling.
- [x] The four checkbox groups remain visually distinct from the scenario headers.

## Campaign rules

- [x] Creating a 003 run opens its detail with the canonical identifier and no stored flags.
- [x] Toggling a flag while its scenario is current stores an explicit boolean.
- [x] Flags stay editable when their scenario is successful or current; pending flags are disabled.
- [x] N/A — scenario 5 is the only defeatable scenario and has no narrative flags.
- [x] The final defeat is retryable in Normal; the Expert path is covered by automated tests.
- [x] Completion happens on the fifth success and never produces `LOST`.
- [x] `Reabrir escenario` and `Revertir a pendiente` reset the later flags after confirmation.

## Persistence and lifecycle

- [x] Every 003 change is persisted immediately and survives the save re-render.
- [x] The completed run keeps flags and notes editable read-only otherwise.
- [x] Duplicating a run preserves its flags and allocates the next canonical number (automated).
- [x] A forced persistence failure keeps the previous state and allows a retry.
- [x] Another tab's change reloads the open run and recomputes its state.
