# Manual verification checklist — Campaign 010 run detail

Scope: feature 018, campaign 010 ("No temeré ningún mal") non-linear scenarios, villains, attempts,
the scenario randomizer, Kingpin, Mary and removed cards. Automated tests cover the domain, section
and screen; this checklist covers browser behaviour and the visual details that need a human judge.

Open the app with `npm run dev`, choose campaign `010` and use `Nueva partida` or `Entrar`.

## Automated verification already performed

- [x] `npm run test:ci` — 109 files and 909 tests passed, including the 010 domain, section, detail,
  creation, backup and seed suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-11)

- Creating a run from `Nueva partida` produced `010-SMPP-JUSTICE-001`; the form stored the `RANDOM`
  villain mode.
- The detail rendered the non-linear section with five scenario cards, no sequential scenario list,
  `Modo de villano: Aleatorio`, a locked Kingpin and an empty removed-card list.
- Each card showed `Edición de escenario · Nº 205`–`209`, the scenario name in the display font, the
  wanted-poster `Lista de Villanos`, and the three-box attempt group (`1`, `2`, `Fracasado`).
- `Sortear Villano` assigned `María Tifoidea` to `Robo al Museo de Arte`; the villain list stamped
  the entry `ASIGNADO · ROBO AL MUSEO DE ARTE` and the other scenario dropdowns removed her.
- Manually assigning `Bullseye` removed the empty `Sin villano` option from that scenario and
  disabled its `Sortear Villano` button; the villain list updated to `Bullseye` + `Asignado · Robo
  al Museo de Arte`.
- The attempt group toggled `ATTEMPT_1` on and off, freezing and unfreezing the villain select. A
  completed scenario showed the green `COMPLETADO` seal and locked its villain and attempts.
- The Mary trust checkbox showed `María Tifoidea se une a la campaña como aliada.` independently of
  the defeat checkbox.
- `Generar Escenarios` was disabled with `No quedan escenarios` once every scenario was completed or
  failed.
- Completing all five scenarios unlocked Kingpin; checking `Victoria` set the run to `Completada`.
  Clicking `Reabrir` returned the run to `En curso`, cleared the end date and reset the Kingpin
  victory. Reverting a completion then kept the run `En curso` with Kingpin cleared.
- A forced `QuotaExceededError` on the IndexedDB write switched the detail to the save-error state,
  kept the previous attempt state, and recovered through `Reintentar`. Reapplying the change
  persisted it across a reload.
- A second tab with the same run open reflected the Mary trust change without a manual refresh.
- `Duplicar` created `010-SMPP-JUSTICE-002` with the same `RANDOM` mode, villain, attempts and
  `En curso` status, plus the current start date.
- Keyboard traversal reached the randomizer, scenario attempts, completion checkbox, villain
  selects and draw buttons with visible focus rings. The accessibility tree exposed the scenario
  group, labelled villain selects, attempt buttons, completion checkboxes, draw buttons, Kingpin,
  Mary and removed-card inputs with distinct names.

Still manual: an actual screen-reader announcement pass (the accessibility tree was inspected, not
announced by a screen reader). The app currently has no browser import/export UI; the 010 import
format is covered by `backup-010.test.ts`.

## Mobile viewport (360 px wide)

- [x] The detail has no horizontal scrolling and no element crosses the viewport.
- [x] Scenario cards stack in one column; Kingpin, Mary, the villain list and removed cards remain
  legible at this width.
- [x] Every visible action button keeps a 44 px touch target.

## Campaign rules

- [x] Creation starts every scenario at `Sin intentos`, with no villain and incomplete.
- [x] Villains are unique; the rulebook order suggestion and the random draw work.
- [x] `Sortear Villano` is enabled only for scenarios without a villain; once assigned, the button
  stays disabled for that scenario.
- [x] The villain freezes after the first attempt.
- [x] `Generar Escenarios` advances two available scenarios.
- [x] A scenario cannot be completed without a villain or after failing.
- [x] Kingpin unlocks only when all five scenarios are completed or failed.
- [x] Completing the campaign sets `COMPLETED` and the end date; reverting a completion or reopening
  re-locks it.
- [x] Mary flags are independent and drive the ally message.
- [x] Removed cards are trimmed, deduplicated and removable.
- [x] An Expert failure shows `Registra el progreso de {escenario} en el registro de campaña`.

## Persistence and lifecycle

- [x] Every 010 change is persisted immediately.
- [x] A forced persistence failure keeps the previous state and allows a retry.
- [x] Another tab's change reloads the open run.
- [x] Duplication preserves the 010 fields and assigns a new run ID and start date.
- [x] Import validation rejects missing/unknown scenario keys and untrimmed removed-card names.
- [x] A terminal 010 run opens read-only; `Reabrir` resets the Kingpin victory with the status revert.
