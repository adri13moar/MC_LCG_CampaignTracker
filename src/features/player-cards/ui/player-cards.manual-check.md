# Manual verification checklist — Player cards layout frame (Spec 035)

Scope: spec 035 shared player-card layout frame and run detail adoption
(F035-FR-001–F035-FR-014). Automated tests cover the frame DOM contract (roles, player count,
card order, region order, callback isolation) and the migrated run detail selectors and structure;
this checklist covers the single-column card stack, horizontal header and body content, overflow,
empty body collapse, Expert HP chips and preserved control styling that jsdom cannot evaluate.

## How to run

Start the dev server with `npm run dev` and open `/preview.html`. Use the run detail demos:
`Run detail — 4 players (Normal)` (campaign 001), `Run detail — 1 player (Expert)` (campaign 001)
and `Run detail 003 — Early run` (campaign 003).

## Automated verification already performed

- [x] `src/features/player-cards/ui/player-cards-frame.test.ts` and the affected run detail,
  seeded run detail and campaign suites passed (133 tests); the full `npm run test:ci` suite
  passed (147 files, 1945 tests).
- [x] `npm run lint` passed.
- [x] `npm run build` passed.
- [x] `npm run lint:tokens` passed.
- [x] `npm run verify:docs` passed.

## Browser verification (2026-12-18)

Checked manually in Chrome against the local dev server. The multi-column grid from the initial
implementation was replaced after developer review by a single vertical column of full-width cards
with horizontal header and body content (D-176).

### Run detail — 4 players (Normal), campaign 001

- [x] The player area had one frame `[data-role="player-cards"]` with `data-players="4"`. Each
  card contained `player-card-header` followed by `player-card-body`, and no `player-panel` or
  `player-entry` element remained.
- [x] At 502 CSS px viewport width the chrome-enforced minimum width was 502 CSS px: the frame
  had one ~462 px column, all four cards were ~462 px wide and stacked in player order.
- [x] At 802 CSS px viewport width the frame still had one ~762 px column and the four ~762 px
  cards were stacked vertically, with no two cards sharing a row.
- [x] At 1282 CSS px viewport width the frame had one ~928 px column and the four ~928 px cards
  were stacked vertically.
- [x] The header region reported computed `flex-direction: row`; the `hero-name` field and the
  aspect select label stayed on the same horizontal row at every checked width.
- [x] The document had no horizontal overflow at any of the checked widths.

### Run detail — 3 players

The preview has no three-player demo; two extra cards were cloned in the page from the
one-player fixture to exercise the three-player count.

- [x] At 502 CSS px width the three ~462 px cards stacked in one column.
- [x] At 1282 CSS px width the three ~928 px cards stacked in one column.
- [x] There was no horizontal overflow at either width.

### Run detail 003 — Early run (2 players)

- [x] At 1282 CSS px width the two ~928 px cards stacked in one column.
- [x] Both `player-card-body` regions were empty and had computed `display: none`, collapsing
  without a gap because campaign 003 contributes no player controls.
- [x] An injected 120-character unbroken string in a header region caused no horizontal overflow
  and the region reported computed `overflow-wrap: anywhere`.

### Run detail — 1 player (Expert), campaign 001

- [x] At 1282 CSS px width the single ~928 px card filled the column.
- [x] The `player-card-header` region contained the `hero-name` field, the `base-hp` and
  `current-hp` controls and the aspect select label on a horizontal row.
- [x] The `player-card-body` region contained the campaign 001 Expert controls.

### Long unbroken content

- [x] In the initial implementation, injecting a 120-character unbroken string into a card header
  at 502 CSS px width made the document overflow (`scrollWidth` 1262 vs `clientWidth` 494).
- [x] After adding `overflow-wrap: anywhere` to the header/body region rule in
  `src/features/player-cards/ui/player-cards.css`, the document, frame and card reported no
  horizontal overflow and the computed `overflow-wrap` value was `anywhere`.

### Preserved control styling

- [x] The campaign 001 themed card kept padding and gap 12 px (`--space-3`) and radius 4 px
  (`--radius-md`).
- [x] The header select kept `min-height: 44px` and the aspect label kept `display: flex`.

## Expert HP chips verification (2026-12-18)

Checked manually in Chrome on `/preview.html` (`Run detail — 1 player (Expert)`, campaign 001)
after the Developer decision D-178 chip styling landed in `run-detail.css`.

- [x] The header showed the two read-outs as chips with unchanged text: `HP impreso: 10` and
  `HP actual: 10`. Both computed `border-radius: 9999px`, height 24 px, 8 px inline padding and
  `flex: 0 0 auto`.
- [x] Printed HP computed the neutral bordered chip (`--surface-card` background,
  `--text-primary` text) and current HP computed the info chip (`--color-info` background,
  `--text-on-info` text, transparent border) with the campaign 001 theme overrides applied.
  `--text-on-info` is white in campaign 001, so the rendered color matches the original
  `--color-white` value.
- [x] At 1024 CSS px the two chips sat on the header row between the hero name and the aspect
  select without pushing the header wider than its card.
- [x] At 502 CSS px the header wrapped to multiple lines and the chips kept intrinsic widths
  (103 px and 92 px) instead of stretching to the full header width; the document had no
  horizontal overflow. The `@media (max-width: 480px)` full-width header rule was not reached
  because Chrome enforces a 502 CSS px minimum window width; its specificity `(0,1,0)` stays
  below the chip selectors, so `flex: 0 0 auto` keeps winning there.
- [x] The campaign 010 inline-editing label and number input are untouched: the chip selectors
  only match `[data-field="base-hp"]` and the read-only `span[data-role="current-hp"]`, and the
  `run-detail-screen-010` suite passed with the label and `input[data-role="current-hp"]` intact.
- [x] On 2026-12-21 the current HP chip text moved to `--text-on-info` because white text on
  the light `--color-info` values of campaigns 002 (`#00CED1`), 003 (`#00BFFF`) and 006
  (`#B0B0B0`) failed WCAG AA at 1.95:1, 2.12:1 and 2.17:1. Those themes override the token
  to `var(--color-black)`; computed contrast ratios are 10.75:1, 9.90:1 and 9.68:1. The
  remaining themes keep white text at 12.95:1 (004), 11.57:1 (007), 11.50:1 (005), 10.36:1
  (008 and neutral), 5.87:1 (010) and 5.65:1 (001), all above the 4.5:1 AA threshold.

## Notes

- The automated suites above verify the DOM contract only; the layout and overflow results are
  manual browser observations from 2026-12-18.
- The preview demos cover one, two and four players. The three-player arrangement was exercised
  by injecting cloned cards in the browser DOM.
- The checked width below 640 CSS px is 502 CSS px because Chrome enforces a minimum window
  width above the requested 390 CSS px.
