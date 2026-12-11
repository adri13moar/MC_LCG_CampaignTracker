# Manual verification checklist — Campaign 010 run detail

Scope: feature 018, campaign 010 ("No temeré ningún mal") non-linear scenarios, villains, attempts,
the scenario randomizer, Kingpin, Mary and removed cards. Automated tests cover the domain, section
and screen; this checklist covers browser behaviour and the visual details that still need a human
judge.

Open `http://localhost:5173/`, choose campaign `010` and use `Nueva partida` or `Entrar`.

## Automated verification already performed

- [x] `npm run test:ci` — 109 files and 898 tests passed, including the 010 domain, section, detail,
  creation, backup and seed suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-11)

- Creating a run from `Nueva partida` produced `010-CAAM-JUSTICE-001`; the form stored the
  `RANDOM` villain mode.
- The detail rendered the non-linear section with five scenario rows, no sequential scenario list,
  `Modo de villano: Aleatorio`, a locked Kingpin and an empty removed-card list.
- `Sortear Villano` assigned `Bullseye`; the three-box attempt group (1, 2, Fracasado) toggled
  `ATTEMPT_1` on and off, freezing and unfreezing the villain select accordingly.
- Adding `  Rictor  ` stored `Aliado: Rictor` trimmed; enabling trust showed
  `María Tifoidea se une a la campaña como aliada.`
- Completing all five scenarios unlocked Kingpin; checking it set the run to `Completada` and showed
  `Reabrir`. Reopening and clearing a completion returned the run to `En curso` and cleared the
  Kingpin victory.
- At 360 px the detail had no horizontal overflow, no element crossed the viewport and every action
  button kept a 44 px target; the 010 theme applied (`data-campaign="010"`, `data-theme="campaign"`).

Still manual: the full visual legibility pass, keyboard focus order, screen reader labels, a forced
save failure, multi-tab synchronization, and duplication/import through the browser.

## Mobile viewport (360 px wide)

- [x] The detail has no horizontal scrolling.
- [ ] Scenario rows, Kingpin, Mary and removed cards remain legible at this width.

## Campaign rules

- [x] Creation starts every scenario at `Sin intentos`, with no villain and incomplete.
- [x] Villains are unique; the rulebook order suggestion and the random draw work.
- [x] The villain freezes after the first attempt.
- [x] `Generar Escenarios` advances two available scenarios.
- [x] A scenario cannot be completed without a villain or after failing.
- [x] Kingpin unlocks only when all five scenarios are completed or failed.
- [x] Completing the campaign sets `COMPLETED` and the end date; reverting a completion re-locks it.
- [x] Mary flags are independent and drive the ally message.
- [x] Removed cards are trimmed, deduplicated and removable.
- [x] An Expert failure shows `Registra el progreso de {escenario} en el registro de campaña`.

## Persistence and lifecycle

- [x] Every 010 change is persisted immediately.
- [ ] A forced persistence failure keeps the previous state and allows a retry.
- [ ] Another tab's change reloads the open run.
