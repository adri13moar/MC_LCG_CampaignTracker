# Manual verification checklist — Scenario success modal (feature 029)

Scope: shared scenario success modal for campaigns 001–008 (`Superado` row action opens native
`<dialog data-role="scenario-success-dialog">`), draft-only option editing, single-write
confirmation, read-only Spanish summaries after success, reversion editing path, blocked-success
semantics, campaign 001 rescued allies/weapons/`heroeSpecificAlly` removed allies, and the campaign
010 exception. Automated suites cover the dialog lifecycle, campaign section editors/summaries,
blocked prerequisites, reversion, legacy runs, backup round-trips and campaign 001 rules; this
checklist covers the browser and visual checks that need a human judge.

## Automated verification performed

- [x] `npm run test:ci` — 141 test files, 1605 tests passed, including the shared dialog,
      run-detail, campaign section, 001 domain/UI, 010 regression and backup tests.
- [x] `npm run build` — TypeScript project references and Vite production build passed.
- [x] `npm run lint` — ESLint passed.
- [x] `npm run verify:docs` — documentation gates passed after the feature 029 amendments.

## Runtime browser pass (2026-12-17)

Automated browser pass against the local Vite dev server with Chrome DevTools, using
`preview.html`:

- Campaign 001 one-player Expert demo: the `CURRENT` `Calavera` row's `Superado` button opened
  `<dialog data-role="scenario-success-dialog">` titled `Superado — Calavera` with the four
  experimental-weapon checkboxes and initial focus on `Fusil láser`.
- Escape closed the dialog and restored focus to the `Superado` trigger; `Cancelar` also closed
  the dialog without persisting and returned focus to the trigger.
- Checking `Fusil láser` and confirming persisted the success with the weapon selected, rendered a
  read-only `Fusil láser` summary on the `Calavera` row, advanced `Hombre Absorbente` to `Actual`
  and opened the tech upgrade draft.
- `Reabrir escenario` returned `Calavera` to `Actual`; reopening the success modal showed
  `Fusil láser` already checked (pre-filled from the stored option).
- At a 360 px emulated viewport the dialog measured 322 px inside a 360 px viewport with no
  horizontal overflow and every modal control had at least a 44 × 44 px target.
- Campaign 010 mid-campaign demo: five scenario cards and five `scenario-completed` checkboxes
  rendered with `Cabeza de Martillo`, no sequential scenario list, no `Superado` actions and no
  `scenario-success-dialog`.

### Additional preview browser pass (2026-12-17)

A second automated Chrome DevTools pass against `preview.html` on the local dev server covered
the remaining seeded campaign previews:

- Across all campaign 001–008 preview runs, scenario rows contained no inline scenario-option
  controls; every available `Superado` row action opened a native
  `<dialog data-role="scenario-success-dialog">` and `Cancelar` closed it.
- Terminal runs showed read-only summaries and no scenario inputs.
- Campaign 002 Scenario 4 confirm without evasion counters showed
  `Registra los Contadores de Evasión antes de superar el escenario.` inside the modal and kept
  it open.
- Campaign 003 mid-campaign summaries listed Spanish flags.
- Campaign 006 and 007 modals had empty option bodies.
- Campaign 001 Scenario 1 summary listed `Fusil láser`, and the Scenario 3 modal showed the
  per-player rescued-ally checkboxes with no rescued-ally controls in the player panel; the
  Scenario 4 modal showed `Spiderman (Peter Parker) - Gata Negra`.
- A draft re-render kept focus on the same weapon checkbox (`LASER_RIFLE`).
- Campaign 010 rendered five `scenario-completed` checkboxes and no success dialog.

## Browser pass checklist

Open the seeded preview demos (`preview.html`) or create runs in campaigns 001–008 and 010. Use
the local development server for any remaining browser-only checks below.

### Modal lifecycle

- [x] A `CURRENT` scenario row's `Superado` button is enabled even when an option prerequisite is
      missing, and opens the native dialog with title `Superado — {scenarioName}`.
- [x] Initial focus moves into the dialog (first option control, or `Cancelar` when the modal has
      no options); Escape and `Cancelar` close it and discard draft edits without writing.
- [x] Closing restores focus to the original `Superado` trigger when it is still connected,
      otherwise to the breadcrumb or view content.
- [x] Editing options in the modal does not change the stored run; confirming writes the options
      and scenario result once, shows no partial state on failure, and removes the dialog.
- [ ] On a failed save the error state and notification appear, the stored run stays unchanged,
      and the dialog is removed.
- [ ] Reopening the dialog after a draft re-render keeps focus best-effort on the re-rendered
      control; disabled confirm shows the blocking message visible and as its `title`.

### Options, summaries and reversion

- [ ] Campaigns 001–008 render their scenario-row options only inside the modal; no inline option
      inputs, selects, textareas or option buttons remain in current, successful or terminal rows.
- [x] Successful rows show a `[data-role="scenario-options-summary"]` read-only block in Spanish
      with no interactive controls; campaigns 006 and 007 show none, and 002 Scenario 5 keeps its
      informational pincer-threat summary in the row.
- [ ] Campaign 002 Scenario 4 without evasion counters shows
      `Registra los Contadores de Evasión antes de superar el escenario.` inside the modal on
      confirm without saving; entering counters then confirming succeeds.
- [ ] Campaign 003 successful scenarios show checked flags in Spanish or
      `Sin registros de campaña.`; flags are editable only from a `CURRENT` modal.
- [ ] Campaign 004 confirms still apply the reputation transition and open the milestone dialog
      once; `Reiniciar escenario` and `Empezar` remain row actions.
- [ ] Campaign 005 Scenario 1 without unique roles keeps the row `Superado` enabled and disables
      the modal confirm with
      `Asigna un rol único a cada jugador antes de superar el escenario 1.`; 006 Scenario 1 shows
      its Marauder/Morlock messages the same way.
- [ ] Campaign 008 missing scenario fields show their existing Spanish messages inside the modal
      on confirm and keep the dialog open; the guessed-mole confirmation prompt still works.
- [x] Reverting a successful scenario to `CURRENT` reopens the modal pre-filled; reverting to
      `PENDING` resets options and removes the summary.
- [ ] Terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) render summaries read-only, offer no
      `Superado`, option editors or reversion controls, and keep terminal notes behavior.

### Campaign 001 specifics

- [ ] Scenario 3 rescued allies are selected per player inside the modal; an ally held by another
      player is disabled with `Este aliado ya está seleccionado por otro jugador`; the player
      panel renders no rescued-ally controls and no allies appear before assignment.
- [ ] Scenario 1 experimental weapons stay hidden until at least one is assigned; the successful
      summary lists their Spanish names only when non-empty.
- [ ] Scenario 4 removed-ally options use each run hero's `heroeSpecificAlly` entries (one option
      per non-empty entry, including heroes with two allies) formatted `heroName - allyName`;
      duplicate options collapse and legacy strings stay visible/removable and unchanged in
      summaries.
- [ ] Checking `Cárcel de Hydra derrotada` clears and disables removals with the existing warning;
      a removed ally matching a player's rescued ally shows the removal warning.

### Campaign 010 and accessibility/responsive layout

- [x] Campaign 010 still shows its own scenario grid and `scenario-completed` checkbox, never
      opens `scenario-success-dialog`, and has no sequential scenario list.
- [x] At 360 px the dialog and its controls fit the viewport with no horizontal scroll, touch
      targets are at least 44 px, and the footer actions stack readably.
- [ ] At desktop widths the dialog is capped and readable; keyboard navigation, visible focus
      and screen-reader labels work for options and actions.
- [ ] All new labels, summaries, messages and warnings are in European Spanish; technical
      identifiers remain in English.

## Native dialog centring and theme scope pass (2026-12-21, Feature 036)

Automated browser pass against the local Vite dev server (`preview.html`) in Chrome at
360 × 740 and 1280 × 900 CSS px, using seeded preview runs:

- Scenario success dialog, campaign 001 (`Run detail — 1 player (Expert)`): opening `Superado`
  on the `CURRENT` `Calavera` row produced `<dialog data-role="scenario-success-dialog">` with
  `data-campaign="001"`, `data-theme="campaign"`, `parentElement === document.body`, computed
  `position: fixed`, `inset: 0px`, and `margin: auto`. At 360 px the dialog measured 314 × 666
  at x 19 / y 37, centred on both axes inside the 352 px layout width (8 px scrollbar gutter)
  and 740 px viewport, fitting inside the viewport while its 682 px scroll height scrolled
  internally; at 1280 × 900 it measured 720 × 451 at x 276 / y 224.5 and stayed centred. Dialog
  tokens matched the 001 screen behind it: `--surface-elevated #2A2A2A`,
  `--surface-border #333333`, `--text-primary #E8E8E8`, `--color-warning #C5A55A`,
  `--font-display 'Oswald', Impact, sans-serif`, with backdrop `rgb(18, 18, 18)` at opacity
  0.85.
- Scenario success dialog, campaign 008 (`Run detail 008 — Mid campaign`): at 360 px the dialog
  carried `data-campaign="008"`, `data-theme="campaign"`, was centred (314 × 666 at x 19 /
  y 37), scrolled internally (1359 px content in 664 px client height), and resolved the 008
  tokens (`--surface-elevated #1E2E45`, `--surface-border #2A3A55`, `--text-primary #E0E8F0`,
  `--color-warning #FFD700`, `--color-success #2D7A27`,
  `--font-display 'Rajdhani', Arial, sans-serif`, backdrop `rgb(10, 15, 26)` at 0.85).
- Expert heal dialog, campaign 002 (`Run detail 002 — Expert economy`, player 1 at 4 HP):
  enabling `Curar` opened `<dialog data-role="heal-dialog">` with `data-campaign="002"`,
  `data-theme="campaign"`, `parentElement === document.body`, `position: fixed`, `inset: 0px`,
  `margin: auto`. At 360 px it measured 328 × 280 at x 12 / y 230, exactly centred inside the
  352 px layout width; at 1280 × 900 it measured 448 × 207 at x 412 / y 346.5. It resolved the
  002 tokens (`--surface-elevated #1A2A4A`, `--surface-border #2A3A5A`,
  `--text-primary #E0E8F0`, `--color-warning #FFD700`,
  `--font-display 'Orbitron', 'Arial Black', sans-serif`, backdrop `rgb(0, 0, 0)` at 0.65)
  matching the 002 screen, and closing returned focus to `Curar`.
- Campaign 004 milestone dialog (`Run detail 004 — Reputation`, scenario 2 `Reiniciar escenario`):
  the resulting reverse events opened `<dialog data-role="milestone-dialog">` with
  `data-campaign="004"`, `data-theme="campaign"`, `parentElement === document.body`,
  `position: fixed`, `inset: 0px`, `margin: auto`. At 360 px it measured 314 × 629 at x 19 /
  y 55.5 (centred; 1156 px content scrolled inside 627 px client height); at 1280 × 900 it
  measured 680 × 765 at x 296 / y 67.5, centred with internal scroll (1032 px content in 763 px
  client height). It resolved the 004 tokens (`--surface-elevated #1A1A1A`,
  `--surface-border #2A2A2A`, `--text-primary #E8E8E8`, `--color-warning #FFD700`,
  `--font-display 'Creepster', Impact, sans-serif`, backdrop `rgb(5, 5, 5)` at 0.85) matching
  the 004 screen.
- Campaign 010 (`Run detail 010 — Mid campaign`) still rendered five `scenario-completed`
  checkboxes with no `scenario-success-dialog` and no `<dialog>` elements.
