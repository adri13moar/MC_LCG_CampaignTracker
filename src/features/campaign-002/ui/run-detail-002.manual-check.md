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

Still manual: visual legibility with a human judge and screen-reader announcements with an actual
assistive technology. The artifact and collection entry, the revert confirmation dialog, the
Headhunter thresholds, the Expert elimination, a forced persistence failure and multi-tab
synchronization were exercised in the follow-up pass below.

## Follow-up browser pass (2026-12-11)

- Created `002-CAAM-JUSTICE-001` with Expert campaign and scenario difficulty.
- `Añadir Artefacto` opened the draft, adding `Huevo de monarca hujahdariano` stored the artifact
  row; `Añadir Carta` stored a free-text collection card.
- Recording 3 units in scenario 1 and marking it successful raised the totals to 3/0/3. Buying
  `Compartir ideas` (1 unit) moved them to 3/1/2 and listed the card with `Coste: 1 unidades`.
- Selecting an unaffordable card with 0 available units was rejected with
  `No tienes unidades suficientes para esa carta.` and did not persist a purchase.
- `Revertir a pendiente` asked
  `¿Revertir el escenario a pendiente? Se borrarán sus datos y los de los escenarios posteriores.`;
  cancelling kept the scenario `SUCCESSFUL` and accepting returned it to `CURRENT`, reset the later
  scenarios to `PENDING` and recomputed the earned totals.
- A reversion that left `availableUnits` negative kept the purchased card and blocked further
  purchases until the card was removed, matching the documented reversion rule.
- In Expert, marking a player as eliminated in scenario 4 and then completing it kept that
  scenario's `earnedUnits` out of the totals (7/0/7 with 2 units recorded in scenario 4).
- Checking `Cazador de cabeza derrotado` in scenario 4 updated the summary to
  `Cazador de cabeza derrotado: 1` and added the `De cacería` encounter set.
- The Expert final defeat set the run to `Derrotada` with the current end date, kept the stored
  units, Headhunter, evasion and eliminated-player data and rendered the section read-only.
- A forced `QuotaExceededError` on the IndexedDB write switched the detail to the save-error state,
  kept the stored value, and recovered through `Reintentar`; reapplying the change persisted it.
- A second tab with the same run open reflected an `earnedUnits` change without a manual refresh,
  including the recomputed unit summary.

## Mobile viewport (360 px wide)

- [x] The detail and the campaign 002 section stay in one column with no horizontal scrolling.
- [x] Every input, select and action keeps a touch target of at least 44 × 44 px.
- [x] The section headings and the three unit values remain legible at this width.
- [x] The five scenario rows remain readable with the Headhunter and evasion controls.

## Desktop viewport (640 px and 1024 px wide)

- [x] The detail keeps a readable measure with no horizontal scrolling.
- [x] The player unit summary uses the three-column layout.
- [x] The artifacts, collection and Power Gem sections remain visually grouped.

## Economy and campaign rules

- [x] Creating a 002 run opens its detail with the canonical identifier.
- [x] Earning units and buying a market card recompute spent and available units.
- [x] Adding and removing a market card, an artifact and a collection card through the browser.
- [x] The scenario 4 success is blocked while the evasion counters are missing.
- [x] The Power Gem selection is enabled only while scenario 4 is current.
- [x] Expert eliminated players exclude that scenario's units for the marked player.
- [x] The Normal final defeat is retryable in the browser; the Expert final defeat sets `LOST`.
- [x] Reverting a scenario resets its 002 data and the later scenarios behind its confirmation.
- [x] The Headhunter encounter set updates as the cumulative count crosses each threshold.

## Persistence and lifecycle

- [x] Every 002 change is persisted immediately and survives a reload.
- [x] The completed run opens read-only with the allowed `Reabrir` action.
- [x] Duplicating a run preserves its 002 data and allocates the next canonical number.
- [x] A forced persistence failure keeps the previous state and allows a retry.
- [x] Another tab's change reloads the open run and recomputes its derived values.
