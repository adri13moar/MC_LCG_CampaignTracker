# Manual verification checklist — Expert ending HP chips (feature 037)

Scope: Expert scenario-card ending HP presentation for campaigns 001–008, replacing the
plain `HP al final: J1 10, J2 9` text with one aspect-coloured `[data-role="ending-hp-chip"]`
per player showing `{heroeName}: {hp}`, plus the persisted per-scenario `endingAspects` snapshot
captured with `endingHp` and its reversion, legacy-fallback and backup behavior. Automated
suites cover snapshot capture, reversion/clearing, duplication, backup validation, chip hooks,
fallback resolution and campaign 010 exclusion; this note records the visual browser checks.

## Automated verification performed

- [x] `npm run test:ci` — 180 test files, 2824 tests passed, including the snapshot, reversion,
      lifecycle, backup codec, aspect-chip, ending-hp-chip and run-detail suites.
- [x] `npm run build` — TypeScript project references and Vite production build passed
      (202 modules transformed).
- [x] `npm run lint` — ESLint passed.
- [x] `npm run lint:tokens` — passed; 32 stylesheets use only declared tokens.
- [x] `npm run verify:docs` — documentation gates passed.

## Runtime browser pass (2026-12-21)

Automated browser pass against the local Vite dev server (`preview.html`) with Chrome DevTools
at 360 × 740 and 1280 × 900 CSS px:

- Campaign 001 one-player Expert demo: confirming `Calavera` with `HP al final` value `7`
  rendered the chip `Spiderman (Peter Parker): 7` inside a container with
  `data-role="ending-hp"`, `data-field="ending-hp"` and accessible name `HP al final`, with no
  old `HP al final:` text prefix.
- The chip carried `data-role="ending-hp-chip"`, `data-player="1"`,
  `data-value="PROTECTION"`, computed background `rgb(46, 125, 50)`, white text,
  `border-radius: 9999px` and `white-space: nowrap`.
- No horizontal overflow at 360 px (document scrollWidth 352 below the 360 px viewport;
  scenario row scrollWidth 331 equal to clientWidth 331) or at 1280 px (scenario row
  scrollWidth 923 equal to clientWidth 923).
- Stored-snapshot check on a preview run locally adjusted in IndexedDB to three players
  (dual/multiaspect visual check used this adjusted preview run; automated tests cover
  capture, reversion, backup validation and legacy fallback):
  - Player 1 had current aspect `JUSTICE` while the stored snapshot was `PROTECTION`; the chip
    rendered green `rgb(46, 125, 50)`, confirming the stored snapshot wins over current aspects.
  - Player 2 (`Spiderwoman`) had a stored snapshot `LEADERSHIP,JUSTICE` different from the
    current aspects; the chip carried `data-split="LEADERSHIP,JUSTICE"` and rendered the
    diagonal gradient `linear-gradient(135deg, rgb(21, 101, 192) 50%, rgb(249, 168, 37) 50%)`.
  - Player 3 (`Adam Warlock`) had a stored snapshot `[]`; the chip carried
    `data-value="MULTIASPECT"` and rendered purple `rgb(123, 31, 162)`.
  - At 360 px the three chips wrapped onto two lines inside a 56 px-high container without
    horizontal overflow; at 1280 px they stayed on one line.

## Checklist

- [x] Expert successful scenario rows of campaigns 001–008 render ending HP chips instead of
      the old text, in ascending player-number order, with `{heroeName}: {hp}` labels.
- [x] Single-aspect, two-aspect split and `MULTIASPECT` chips use the existing aspect chip
      tokens and white text with matching contrast.
- [x] Stored `endingAspects` drives the chip colour after later player aspect edits.
- [x] Chips wrap within the scenario row at narrow width and do not cause horizontal overflow.
- [x] Legacy Expert rows without `endingAspects` fall back to current player aspects without
      load writes (automated coverage).
- [x] Normal runs, non-successful scenarios and campaign 010 render no ending HP chips
      (automated coverage).
