# Implementation Plan — Spec 035

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Screens and components are plain DOM factories. Tests use Vitest + jsdom and are co-located with their sources. Styling is native CSS with custom properties; `npm run lint:tokens` requires every referenced token to be declared and forbids hardcoded colors in component rules. jsdom does not evaluate CSS layout, so automated tests assert the DOM contract of the frame (roles, player count attribute, card order, region order, callback argument isolation) while the single-column card stack, horizontal header and body content, overflow behavior and collapsed empty body region are verified manually in a browser, per the constitution's rule that visual components are exempt from snapshot tests. No persistence, no navigation change, no URL or history change.

The new shared component lives in a dedicated feature folder, `src/features/player-cards/ui/`, with the factory in `player-cards-frame.ts` and its stylesheet in `player-cards.css`. The factory takes a readonly list of `PlayerCardInput` objects. Each input carries a `playerNumber` and two callbacks, `renderHeader(region)` and optional `renderBody(region)`. The factory creates the frame root, then one card per input, then that card's `player-card-header` region and `player-card-body` region, and only then invokes the card's callbacks with those region elements. This ordering lets the run detail screen call the existing `appendPlayerControls` hook inside the body callback with the already-attached body region as its target, without the caller creating wrapper elements and without exposing region accessors or mutable frame state.

The run detail screen's `createPlayerPanel` becomes a frame-based builder. Session-local helper functions already in `run-detail-screen.ts` (`createField`, `createAspectSelect`, `syncPairedAspectOptions`, `createAspectChip`) keep building the same header nodes; they are moved into the header callback. The active section's `appendPlayerControls` call moves into the body callback with the region element as the first argument. The former panel container is replaced by the frame, and the former entry is replaced by the card built by the frame, so the frame owns the panel-level surface styling now carried by `[data-role="player-card"]`, and the entry-level flex row moves onto the two regions.

### Constitution check

PASS. The new component is presentational only, imports no domain, data or browser-storage modules, has no campaign knowledge and introduces no dependency (principles I, II, IV, VI). The spec exists before code and its decisions are recorded in `specs/decisions-2026-12-18-player-cards-layout.md` (principle V). The frame contract and every run detail value, handler and role is delivered test-first (principle III), with the existing campaign suites updated only in their wrapper selectors. The migration changes markup ownership and styling targets without touching persisted shapes, IndexedDB schema versions, backups, campaign rules or Spanish player-facing text.

1. Add `createPlayerCardsFrame` and the `PlayerCardInput` type in `src/features/player-cards/ui/player-cards-frame.ts`, exporting the factory only, so the pure layout contract is testable without any screen, run or campaign (F035-FR-001, F035-FR-002, F035-FR-003, F035-FR-004, F035-FR-005).
2. Create `src/features/player-cards/ui/player-cards.css` with the single-column frame grid, the card surface and the two horizontal wrapping region rows, `min-width: 0` and `overflow-wrap: anywhere` overflow guards and the `:empty` body collapse; import it from `src/main.ts` next to the other screen stylesheets (F035-FR-006, F035-FR-007). CSS is visual and exempt from snapshot tests, so its verification is `lint:tokens` plus the manual browser check.
3. In `run-detail-screen.ts`, replace `createPlayerPanel` with a builder that calls `createPlayerCardsFrame` with one input per run player: header callback renders the existing hero name, Expert base HP, Expert current HP and aspect controls; body callback invokes `activeSection?.appendPlayerControls?.(region, run, player, readOnly)`. Keep event handlers, re-render flow and read-only rules untouched (F035-FR-008, F035-FR-009, F035-FR-010, F035-FR-011).
4. In `run-detail.css`, move the former `player-panel` surface rules to `player-card`, move the former `player-entry` flex row to `player-card-header` and `player-card-body`, and retarget every descendant rule from `[data-role="player-entry"]` to `[data-role="player-card"]`, keeping the mobile full-width child rule applying to both regions and the campaign control flex-basis rules intact (F035-FR-012).
5. Update the affected test fixtures and selectors (`player-panel` to `player-cards` with `data-players`, `player-entry` to `player-card`) and add structure assertions for header and body placement, campaign control placement and read-only behavior, without changing behavioral assertions (F035-FR-013).
6. Record the manual layout check in a manual-check note next to the component and complete the documentation closure.

## 2. File layout

- `src/features/player-cards/ui/player-cards-frame.ts` — frame factory, `PlayerCardInput` interface and region creation; the only production logic added by the feature.
- `src/features/player-cards/ui/player-cards-frame.test.ts` — frame root role and count, card order and player markers, region order and emptiness, callback call counts and argument isolation, independent frames, empty input list.
- `src/features/player-cards/ui/player-cards.css` — count-aware grid ranges, card surface, header and body region rows, overflow guards, empty body collapse, token-only declarations.
- `src/features/player-cards/ui/player-cards.manual-check.md` — manual layout verification record for the frame.
- `src/main.ts` — import the new component stylesheet.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — frame-based player area, header callback with shared fields, body callback targeting `appendPlayerControls`.
- `src/features/campaign-run-detail/ui/run-detail.css` — retargeted panel/entry styles to card, header region and body region.
- `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` — migrated selectors plus frame, region and campaign control placement assertions.
- `src/features/campaign-run-detail/ui/run-detail-screen-003.test.ts` — migrated selector only.
- `src/features/campaign-run-detail/ui/run-detail-screen-004.test.ts` — migrated selector only.
- `src/features/campaign-001/ui/campaign-001-ui.test.ts` — migrated player wrapper selectors for the rendered screen.
- `src/dev/seeded-run-detail.test.ts` — migrated frame selector and player count attribute assertion.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Frame factory and region contract

- Test in `player-cards-frame.test.ts`: root role and `data-players`, card order and `data-player` markers, header and body region order, callback call counts and argument isolation, omitted body callback, empty input list and independent frames.
- Implement `createPlayerCardsFrame` and `PlayerCardInput` in `player-cards-frame.ts`.

### Block 2 — Frame stylesheet and single-column card layout

- Add `player-cards.css` with token-only single-column grid, card, horizontal region rows and overflow rules and the empty body collapse; import it from `src/main.ts`.
- Verify `npm run lint:tokens`; record the manual browser check in `player-cards.manual-check.md`.

### Block 3 — Run detail migration

- Update the affected run detail, seeded run detail and campaign UI test selectors, and add frame, card, header region, body region and campaign control placement assertions; confirm they fail against the current screen.
- Replace the panel building in `run-detail-screen.ts` with the frame, header callback and body callback.
- Retarget `run-detail.css` selectors from panel/entry to card, header region and body region.
- Refactor the player-area builder while keeping all suites green.

### Block 4 — Validation and documentation

- Record the manual layout and visual verification for the run detail screen.
- Check off `tasks.md`, update the decision log entry and run validation commands.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-165 | Build a dumb composition frame with header and body slots; do not render common player cells in the frame and do not introduce base/override inheritance. |
| D-166 | Every card renders both a header region and a body region; run detail fills the header with existing common fields, campaigns target the body via the unchanged `appendPlayerControls` hook, and empty body regions stay in the DOM and collapse via CSS. |
| D-167 | Keep every card in one vertical column at every viewport width with horizontal wrapping rows inside the header and body regions, and migrate run detail in the same feature, retargeting the former panel/entry roles, styles and test selectors. |
| D-168 | Keep the frame free of domain and data imports and leave persisted shapes, schemas, backups and the merged `PlayerData` type unchanged. |

## 5. Risks and mitigations

- **Campaign player controls depend on the entry selector for styling and placement.** Every `[data-role="player-entry"]` in `run-detail.css` must be retargeted, and every test that finds player controls through the rendered screen must move to `player-card`. A repository-wide search for both old roles before closure, plus the full campaign UI suites, catches leftovers; the hook contract stays unchanged so campaign section tests that pass an arbitrary container continue to pass.
- **The body callback argument order could silently misplace controls.** The body region is created before callbacks run and passed as the hook's first argument, and a structure assertion verifies campaign controls are descendants of the right player's body region and not of the header region.
- **The frame drifts into knowing about campaigns or player rules.** The factory takes only player numbers and callbacks and is reviewed against F035-FR-005; no domain, hero, aspect or HP import is added.
- **Empty body regions add visible gaps in campaigns without player controls.** The stylesheet collapses an empty body region and the manual check covers a campaign without player controls; tests keep the region element present for a uniform DOM contract.
- **Mobile layout regressions when moving the flex row from the entry to the two regions.** The former entry child rules are reapplied to header and body children, the manual check covers narrow widths with campaign controls and the run detail/layout suites keep existing control assertions unchanged.
- **Stale regions or listeners after re-renders.** The screen rebuilds the frame on every render as before, and the re-render scenario is covered by the existing update tests plus a structural check that the latest render owns the frame and its regions.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new frame suite and the affected run detail, seeded run detail and campaign UI suites.
- Manual browser checks at narrow (below 640 CSS px) and wide (1024 CSS px or more) viewport widths for one to four players, confirming the single-column card stack and horizontal header and body content, recorded in `src/features/player-cards/ui/player-cards.manual-check.md`.
