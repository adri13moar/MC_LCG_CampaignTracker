# Manual verification checklist — Player cards layout frame (Spec 035)

Scope: spec 035 shared player-card layout frame and run detail adoption
(F035-FR-001–F035-FR-013). Automated tests cover the frame DOM contract (roles, player count,
card order, region order, callback isolation) and the migrated run detail selectors and structure;
this checklist covers the responsive grid, overflow, empty body collapse and preserved control
styling that jsdom cannot evaluate.

## How to run

Start the dev server with `npm run dev` and open `/preview.html`. Use the run detail demos:
`Run detail — 4 players (Normal)` (campaign 001), `Run detail — 1 player (Expert)` (campaign 001)
and `Run detail 003 — Early run` (campaign 003).

## Automated verification already performed

- [x] `src/features/player-cards/ui/player-cards-frame.test.ts` and the affected run detail,
  seeded run detail and campaign suites passed (133 tests).
- [x] `npm run lint` passed.
- [x] `npm run build` passed.
- [x] `npm run lint:tokens` passed.

## Browser verification (2026-12-18)

Checked manually in Chrome against the local dev server.

### Run detail — 4 players (Normal), campaign 001

- [x] The player area had one frame `[data-role="player-cards"]` with `data-players="4"`. Each
  card contained `player-card-header` followed by `player-card-body`, and no `player-panel` or
  `player-entry` element remained.
- [x] At 502 CSS px viewport width (below 640) the grid was a single column with one ~462 px
  track and the cards stacked in player order.
- [x] At 802 CSS px viewport width (640–1023) the grid had two equal ~375 px columns with two
  cards per row.
- [x] At 1282 CSS px viewport width (1024 or wider) `repeat(auto-fit, minmax(280px, 1fr))`
  produced three ~301 px columns and the fourth card wrapped to the next row.
- [x] The document had no horizontal overflow at any of the checked widths.

### Run detail — 3 players

The preview has no three-player demo; a third card was cloned in the page from the campaign 003
fixture to exercise the three-player count. The frame CSS is count-driven, so the same rules apply
to any three-card frame.

- [x] At 502 CSS px width the cards stacked in a single column.
- [x] At 802 CSS px width the grid had two columns and the third card wrapped to the next row.
- [x] At 1282 CSS px width the grid had three ~301 px columns.
- [x] There was no horizontal overflow at any of the checked widths.

### Run detail 003 — Early run (2 players)

- [x] At 1282 CSS px width the two cards occupied two ~458 px columns.
- [x] Both `player-card-body` regions were empty and had computed `display: none`, collapsing
  without a gap because campaign 003 contributes no player controls.

### Run detail — 1 player (Expert), campaign 001

- [x] At 1282 CSS px width the single card filled the width (~928 px).
- [x] The `player-card-header` region contained the `hero-name` field, the `base-hp` and
  `current-hp` controls and the aspect select label.
- [x] The `player-card-body` region contained the campaign 001 Expert controls.

### Long unbroken content

- [x] Injecting a 120-character unbroken string into a card header at 502 CSS px width initially
  made the document overflow (`scrollWidth` 1262 vs `clientWidth` 494).
- [x] After adding `overflow-wrap: anywhere` to the header/body region rule in
  `src/features/player-cards/ui/player-cards.css`, the document, frame and card reported no
  horizontal overflow and the computed `overflow-wrap` value was `anywhere`.

### Preserved control styling

- [x] The campaign 001 themed card kept padding and gap 12 px (`--space-3`) and radius 4 px
  (`--radius-md`).
- [x] The header select kept `min-height: 44px` and the aspect label kept `display: flex`.

## Notes

- The automated suites above verify the DOM contract only; the layout and overflow results are
  manual browser observations from 2026-12-18.
- The preview demos cover one, two and four players. The three-player arrangement was exercised
  by injecting a cloned card in the browser DOM.
