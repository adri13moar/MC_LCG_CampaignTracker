# Manual verification checklist — Campaign 002 run detail

Scope: feature 013, campaign 002 ("Los Más Buscados de la Galaxia") run detail, campaign rules and
playable creation. Automated tests cover the contract, derived units, mutations, reversion, result
policy, the section UI, detail integration, creation, duplication and backup round trips; this
checklist covers the browser behaviour and the visual details that still need a human judge.

Open `http://localhost:5173/`, choose campaign `002` and use `Nueva partida` or `Entrar`.

## Post-implementation review (2026-12-10)

The independent review found two persistence defects, both fixed with tests:

- The D-60 Power Gem normalization was applied on read but never persisted. Every campaign 002
  save now normalizes the value before writing.
- Two rapid edits on the pre-render DOM could persist the second mutation from a stale run and lose
  the first. Campaign 002 mutations are now serialized and each one starts from the latest saved
  run.

The same review asked for the terminal run to keep its stored scenario data visible: the earned
units, Headhunter, evasion and eliminated-player controls are now rendered disabled instead of
removed, and `Reabrir escenario` now asks for confirmation like the destructive reset. A failed save
also drops any queued edits so they cannot persist from the pre-failure run.

## Automated verification already performed

- [x] `npm run test:ci` — 71 files and 637 tests passed, including the campaign 002 contract,
  derived, mutation, reversion, section, detail, creation and backup suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build`, `npm run lint` and the full documentation gates passed.

## Runtime browser verification (2026-12-10)

Automated browser pass against the dev server with Chrome DevTools:

- From campaign `002`, `Nueva partida` was enabled and the creation screen opened.
- Creating a Normal run produced the canonical identifier `002-CAAM-JUSTICE-001` and opened its
  detail with the five source labels: `Hermandad de los Badoon`, `Infiltrados en el museo`,
  `Huida del museo`, `Nébula` and `Ronan el Acusador`.
- The player summary showed `Unidades totales conseguidas: 0`, `Unidades consumidas: 0` and
  `Unidades disponibles: 0`; `Añadir Carta` was enabled, while the Power Gem dropdown was disabled
  and the Pincer Maneuver threat showed `—`.
- Recording 3 units in scenario 1 and marking it successful raised the totals to 3/0/3.
- Buying market card 1 moved the summary to 3/1/2 and listed `Compartir ideas` with
  `Coste: 1 unidades`.
- Advancing scenarios 2 and 3 made scenario 4 current, enabling the evasion input and the Power Gem
  dropdown.
- Submitting scenario 4 without evasion counters left it `CURRENT` and surfaced
  `Registra los Contadores de Evasión antes de superar el escenario.` through the app alert.
- Recording 2 evasion counters and selecting `Capitán América` as the Power Gem controller then
  marking scenario 4 successful made scenario 5 current and showed
  `Amenaza en Pincer Maneuver: 1`.
- The Normal final defeat left the run `IN_PROGRESS`, rendered the retry action, retrying returned
  scenario 5 to `CURRENT`, and marking it successful completed the run.
- A direct IndexedDB read confirmed `status: COMPLETED`, `endDate: 2026-12-10`, all five scenarios
  successful, the purchased card, `evasionCounters: 2`, `hasPowerGemControl: "Capitán América"` and
  `run-id-counters` at `002-CAAM-JUSTICE = 1`.
- Reloading returned to campaign selection; re-entering `002` listed the run as `Completada`.
- Entering the completed run rendered it read-only: the result and reversion actions were not
  offered, the add-market, add-artifact and add-collection actions were disabled, the Power Gem
  dropdown was disabled and `Reabrir` was available. After the post-implementation review, the
  stored unit, Headhunter and evasion values remain visible but disabled (automated screen test).
- `Duplicar` created `002-CAAM-JUSTICE-002` with the source data and status, and advanced the
  counter to 2.
- At 360 px the detail had no horizontal overflow (`scrollWidth` 360), every visible control was at
  least 44 px high, and the unit summary collapsed to one column.
- At 640 px and 1024 px the detail had no horizontal overflow and the unit summary used three
  columns.
- The 002 theme applied (`data-campaign="002"`, `data-theme="campaign"`) with the cosmic header
  gradient (`rgb(10,22,40)` to `rgb(74,26,107)`).

Still manual: visual legibility with a human judge, screen-reader announcements with an actual
assistive technology, artifact and collection entry through the browser, the reopen/revert
confirmation dialogs, a forced persistence failure and multi-tab synchronization in a real browser
(the last four are covered by automated tests).

## Mobile viewport (360 px wide)

- [x] The detail and the campaign 002 section stay in one column with no horizontal scrolling.
- [x] Every input, select and action keeps a touch target of at least 44 × 44 px.
- [ ] The section headings and the three unit values remain legible at this width.
- [ ] The five scenario rows remain readable with the Headhunter and evasion controls.

## Desktop viewport (640 px and 1024 px wide)

- [x] The detail keeps a readable measure with no horizontal scrolling.
- [x] The player unit summary uses the three-column layout.
- [ ] The artifacts, collection and Power Gem sections remain visually grouped.

## Economy and campaign rules

- [x] Creating a 002 run opens its detail with the canonical identifier.
- [x] Earning units and buying a market card recompute spent and available units.
- [ ] Adding and removing a market card, an artifact and a collection card through the browser.
- [x] The scenario 4 success is blocked while the evasion counters are missing.
- [x] The Power Gem selection is enabled only while scenario 4 is current.
- [ ] Expert eliminated players exclude that scenario's units for the marked player (automated only).
- [x] The Normal final defeat is retryable in the browser; the Expert final defeat is covered by automated tests.
- [ ] Reverting a scenario resets its 002 data and the later scenarios (automated only; the confirmation dialog is not exercised in the browser).
- [ ] The Headhunter encounter set updates as the cumulative count crosses each threshold.

## Persistence and lifecycle

- [x] Every 002 change is persisted immediately and survives a reload.
- [x] The completed run opens read-only with the allowed `Reabrir` action.
- [x] Duplicating a run preserves its 002 data and allocates the next canonical number.
- [ ] A forced persistence failure keeps the previous state and allows a retry.
- [ ] Another tab's change reloads the open run and recomputes its derived values.
