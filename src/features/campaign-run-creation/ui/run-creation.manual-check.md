# Manual verification checklist — Run creation

Scope: feature 012, the campaign run creation flow for the playable campaigns `001` and
`004`. Automated tests cover identifier allocation, the form domain, validation, persistence,
navigation and availability; this checklist covers visual and interaction details that need a
human judge.

Open `http://localhost:5173/`, choose campaign `001` or `004`, and activate `Nueva partida`.
Campaigns without a run detail keep the action disabled and show the unavailable message.

## Automated verification already performed

- [x] `npm run test:ci` — 57 files and 521 tests passed, including the identifier, counter,
  migration, creation, duplication, form, screen, App and backup suites.
- [x] `npm run build` — TypeScript project references and the Vite production build passed.
- [x] `npm run lint` and `npm run verify:docs` passed, including the design-token and
  documentation checks.

## Mobile viewport (360 px wide)

- [ ] The creation screen stays in one column with no horizontal scrolling.
- [ ] The campaign name and `Nueva partida` heading are legible over the themed header.
- [ ] Every input, select and action keeps a touch target of at least 44 × 44 px.
- [ ] Player sections stay readable with four players.

## Desktop viewport (640 px and 1024 px wide)

- [ ] The form keeps a readable measure and the player sections use the wider layout.
- [ ] The themed campaign colours apply to the header and primary action.

## Validation and interaction

- [ ] Submitting an empty form shows the name, hero and aspect errors and focuses the name.
- [ ] A future start date shows `La fecha de inicio no puede ser futura.` and focuses the date.
- [ ] Selecting a hero removes it from the other players' options and changing it restores it.
- [ ] Reducing `Número de jugadores` keeps the remaining values and discards the removed ones.
- [ ] Tab order follows the visual order and every error is announced by the screen reader.
- [ ] `Cancelar` returns to the run list with no persisted run.

## Persistence and identifiers

- [ ] Creating a Normal run persists it and opens its detail with the canonical identifier.
- [ ] Creating an Expert run stores each hero's printed HP as the current HP.
- [ ] A forced persistence failure keeps the form, shows the error and retries successfully.
- [ ] Reloading the detail restores the created run.
- [ ] Duplicating a run produces the next canonical number for its first player's combination.
