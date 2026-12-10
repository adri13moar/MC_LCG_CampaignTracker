# Manual verification checklist — Run creation

Scope: feature 012, the campaign run creation flow for the playable campaigns `001` and
`004`. Automated tests cover identifier allocation, the form domain, validation, persistence,
navigation and availability; this checklist covers visual and interaction details that need a
human judge.

Open `http://localhost:5173/`, choose campaign `001` or `004`, and activate `Nueva partida`.
Campaigns without a run detail keep the action disabled and show the unavailable message.

## Automated verification already performed

- [x] `npm run test:ci` — 57 files and 523 tests passed, including the identifier, counter,
  migration, creation, duplication, form, screen, App and backup suites.
- [x] `npm run build` — TypeScript project references and the Vite production build passed.
- [x] `npm run lint` and `npm run verify:docs` passed, including the design-token and
  documentation checks.

## Runtime browser verification (2026-12-10)

Automated browser pass against the dev server with Chrome DevTools:

- Campaign `001`: `Nueva partida` opened the creation screen, the heading received focus and the
  default start date was today (`2026-12-10`).
- An empty submission showed the name, hero and aspect errors with `aria-invalid` and
  `aria-describedby`, and focused the name; filling the fields cleared the errors live.
- A future start date showed `La fecha de inicio no puede ser futura.` and focused the date.
- Creating Normal run `001-CAAM-JUSTICE-001` opened its detail with `Actual` on the first scenario
  and `Pendiente` on the other four.
- Reloading returned to campaign selection (in-memory navigation); re-entering campaign `001`
  listed the persisted run, and the runs store kept the canonical identifier.
- `Duplicar` created `001-CAAM-JUSTICE-002` with the source data, while the `run-id-counters`
  store held `001-CAAM-JUSTICE = 2`.
- Campaign `002` showed the disabled empty-state action and
  `La creación de partidas para esta campaña aún no está disponible.`
- At 360 px the four-player form stayed single-column with no horizontal scrolling and every
  visible control measured at least 44 px high; at 640 and 1024 px the form capped at 640 px and
  each player section switched to the three-column grid.
- The tab order from the heading followed the visual order: start date, player count, campaign
  difficulty, scenario difficulty, then each player's name, hero and aspect.
- `Cancelar` returned to the run list with the two runs and no new run persisted.
- The 001 campaign gradient (`#0D0D0D` to `#5C1010`) and primary action colour applied to the
  creation screen.

Still manual: visual legibility, screen-reader announcement with an actual assistive technology,
cross-player hero selection, resizing the player count, Expert HP display and a forced persistence
failure in a real browser (several of these are covered by automated tests).

Developer decision (2026-12-10): the current visual presentation is accepted for functional testing;
visual refinement continues after the functional work is finalized.

## Mobile viewport (360 px wide)

- [x] The creation screen stays in one column with no horizontal scrolling.
- [ ] The campaign name and `Nueva partida` heading are legible over the themed header.
- [x] Every input, select and action keeps a touch target of at least 44 × 44 px.
- [ ] Player sections stay readable with four players.

## Desktop viewport (640 px and 1024 px wide)

- [x] The form keeps a readable measure and the player sections use the wider layout.
- [x] The themed campaign colours apply to the header and primary action.

## Validation and interaction

- [x] Submitting an empty form shows the name, hero and aspect errors and focuses the name.
- [x] A future start date shows `La fecha de inicio no puede ser futura.` and focuses the date.
- [ ] Selecting a hero removes it from the other players' options and changing it restores it.
- [ ] Reducing `Número de jugadores` keeps the remaining values and discards the removed ones.
- [ ] Tab order follows the visual order and every error is announced by the screen reader.
- [x] `Cancelar` returns to the run list with no persisted run.

## Persistence and identifiers

- [x] Creating a Normal run persists it and opens its detail with the canonical identifier.
- [ ] Creating an Expert run stores each hero's printed HP as the current HP.
- [ ] A forced persistence failure keeps the form, shows the error and retries successfully.
- [x] Reloading the detail restores the created run.
- [x] Duplicating a run produces the next canonical number for its first player's combination.
