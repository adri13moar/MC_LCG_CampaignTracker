# Manual verification checklist — Campaign 005 run detail

Scope: feature 015, campaign 005 ("Génesis Mutante") roles, upgrades, Future Past, Jubilee and
captured allies. Automated tests cover the domain and screen; this checklist covers the browser
behaviour and the visual details that still need a human judge.

Open `http://localhost:5173/`, choose campaign `005` and use `Nueva partida` or `Entrar`.

## Post-implementation review (2026-12-10)

The focused review found no 005 rule defect. Two low-severity hardening items were applied: the
upgrade unlock predicate no longer treats scenario 0 as unconditional, and extra tests cover the
role requirement after scenario 1, the Jubilee in-play lock and the side-scheme state.

## Automated verification already performed

- [x] `npm run test:ci` — 82 files and 814 tests passed, including the 005 role, upgrade, Future
  Past, Jubilee, ally, section, detail, creation and backup suites.
- [x] `npx tsc -b` — TypeScript project references passed.
- [x] `npm run lint`, `npm run lint:tokens` and `npm run verify:docs` passed.
- [x] `npm run build` passed.

## Runtime browser verification (2026-12-10)

- From campaign `005`, `Nueva partida` was enabled and creating a run produced
  `005-CAAM-JUSTICE-001`, which opened its detail with the five source labels.
- With no role selected, `Superado` on scenario 1 was disabled and the row showed
  `Asigna un rol único a cada jugador antes de superar el escenario 1.`
- Selecting `Luchador` copied the aspects and showed `Agresión + Protección`; `Superado` became
  enabled. Marking scenario 1 successful locked the role selector.
- The scenario 1 upgrade checkbox for card 176 persisted, and the role upgrade group rendered five
  cards.
- Assigning `Nimrod` to scenario 1 recorded the Future Past card; the completeness summary moved
  to `Cartas asignadas: 1/5`; the victory flag `Nimrod en la zona de victoria` persisted.
- A direct IndexedDB read confirmed `role: "BRAWLER"`, `roleAspects: ["Aggression","Protection"]`,
  `roleUpgradesUsed: {1: [176]}`, `futurePastEncounterDeck: {1: "NIMROD"}` and the victory flag.
- In the preview mid-campaign demo, removing Jubilee in scenario 3 disabled scenario 4's in-play
  checkbox, forced its effective value to unchecked and locked the scenario 4 removal checkbox.
- At 360 px the detail had no horizontal overflow, every checkbox label and control measured at
  least 44 px, and the 005 theme and gradient applied.

Still manual: the Expert final defeat in a real browser (automated), random upgrade selection and
full upgrade gating visually, visual legibility, screen-reader announcements, a forced save failure
and multi-tab synchronization.

## Mobile viewport (360 px wide)

- [x] The detail and the control groups stay in one column with no horizontal scrolling.
- [x] Every checkbox label and control keeps a touch target of at least 44 px.
- [ ] The scenario rows and the Future Past section remain legible at this width.

## Desktop viewport (640 px and 1024 px wide)

- [ ] The detail keeps a readable measure with no horizontal scrolling.
- [ ] The role, upgrade and Future Past groups remain visually distinct.

## Campaign rules

- [x] Creating a 005 run opens its detail with the canonical identifier.
- [x] Scenario 1 is blocked until every player has a unique role.
- [x] A role copies its aspects and locks after scenario 1.
- [ ] Role uniqueness filters the other players' options and a duplicate is rejected.
- [ ] Upgrade gating unlocks scenario N after the previous defeat.
- [ ] The random upgrade action picks an unused card.
- [ ] Future Past cards are unique and completeness warns without blocking.
- [ ] Jubilee scenarios 3/4 cascade, lock and restore stored values.
- [ ] Captured allies and the scenario 3 note persist.
- [x] The Expert final defeat sets `LOST` (automated).

## Persistence and lifecycle

- [x] Every 005 change is persisted immediately.
- [ ] A forced persistence failure keeps the previous state and allows a retry.
- [ ] Another tab's change reloads the open run.
