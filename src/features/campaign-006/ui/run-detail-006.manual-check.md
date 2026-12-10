# Manual verification checklist — Campaign 006 run detail

Scope: feature 016, campaign 006 ("Próxima Evolución") Marauders, Morlocks, Hope Summers and the
six player side schemes. Automated tests cover the domain and screen; this checklist covers the
browser behaviour and the visual details that still need a human judge.

Open `http://localhost:5173/`, choose campaign `006` and use `Nueva partida` or `Entrar`.

## Post-implementation review (2026-12-10)

The focused review found one medium defect: `Reabrir escenario`/`Revertir a pendiente` precomputed
their mutation at click time, so an in-flight Hope or side-scheme edit could be overwritten by a
stale snapshot. Both actions now compute from the queue's latest saved run, with a deferred-save
regression test. A side-scheme row assigned to a non-current scenario now renders its scenario
select disabled instead of offering an action that always errors, and extra tests cover scenario 2
full reversion and the terminal state.

## Automated verification already performed

- [x] `npm run test:ci` — 82 files and 814 tests passed, including the 006 catalog, Marauder, side
  scheme, Morlock, Hope, reversion, section, detail, creation and backup suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-10)

- From campaign `006`, `Nueva partida` was enabled and creating a run produced
  `006-CAAM-JUSTICE-001`, which opened its detail with the five source labels.
- With no Marauders selected, `Superado` on scenario 1 was disabled and the row showed
  `Selecciona tres merodeadores únicos antes de superar el escenario 1.`
- Three unique Marauders were selected (`Arco Voltaico`, `Demoledor`, `Quimera`); the other
  dropdowns filtered the selected ones; setting `Morlocks a salvo: 3` enabled `Superado`.
- Marking scenario 1 successful advanced to `A la Fuga`; the scenario 2 randomizer became enabled
  and drew `Marea`.
- Assigning `Reunir al equipo` to scenario 2 and marking it achieved persisted the assignment and
  the achievement.
- A direct IndexedDB read confirmed `defeatedMarauders`, `marauderScenario2: "RIPTIDE"`,
  `savedMorlocks: 3` and the side-scheme row.
- The preview mid-campaign demo showed a locked `Establecer un refugio seguro` row (`Bloqueado`,
  scenario select disabled), `Daño de Hope Summers (Escenario 3) = 2` and the `Vértigo` draw.
- At 360 px the detail had no horizontal overflow, every visible control was at least 44 px, and
  the side-scheme rows collapsed to one column.
- At 1024 px the detail had no horizontal overflow and the side-scheme row used the wide grid.
- The 006 theme applied (`data-campaign="006"`, `data-theme="campaign"`).

Still manual: the Expert final defeat in a real browser (automated), the complete side-scheme
lock/reset flow through the browser, randomizer determinism is covered by tests, visual legibility,
screen-reader announcements, a forced save failure and multi-tab synchronization.

## Mobile viewport (360 px wide)

- [x] The detail and the side-scheme rows stay in one column with no horizontal scrolling.
- [x] Every visible control keeps a touch target of at least 44 px.
- [ ] The Marauder, Morlock, Hope and side-scheme sections remain legible at this width.

## Desktop viewport (640 px and 1024 px wide)

- [x] The detail keeps a readable measure with no horizontal scrolling.
- [ ] The six side-scheme columns remain aligned and legible.

## Campaign rules

- [x] Creating a 006 run opens its detail with the canonical identifier.
- [x] Scenario 1 is blocked until three unique Marauders and Morlocks 1–4 are set.
- [x] Selected Marauders are filtered from the other slots.
- [x] The scenario 2 randomizer draws once and displays the result.
- [ ] The manual Marauder reset clears the selection and the draw.
- [ ] Hope Summers damage persists and resets on reversion.
- [x] Side schemes can be assigned and achieved while the scenario is current.
- [ ] An unachieved side scheme locks on a full reversion; an achieved one resets.
- [ ] The Expert final defeat sets `LOST` (automated).

## Persistence and lifecycle

- [x] Every 006 change is persisted immediately.
- [ ] A forced persistence failure keeps the previous state and allows a retry.
- [ ] Another tab's change reloads the open run.
