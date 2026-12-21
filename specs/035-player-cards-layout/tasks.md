# TDD Tasks — Spec 035

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Frame factory and region contract (F035-FR-001–F035-FR-005)

- [x] T001 `[R]` Add `src/features/player-cards/ui/player-cards-frame.test.ts` covering the frame root `data-role` `player-cards` and `data-players` count, card order and `data-player` markers for input lists of one to four players, and the empty input list producing `data-players` `0` with no cards; confirm the suite fails because the factory module does not exist.
- [x] T002 `[R]` Extend the same suite with region assertions: each card's first child is `player-card-header` and second child is `player-card-body`; header callback output lands only in the header region and body callback output only in the body region; each callback runs exactly once per card and receives only its own region element; an omitted body callback still yields an empty `player-card-body` region; two frames created from identical inputs share no element instances; confirm the suite fails for the missing factory behavior.
- [x] T003 `[G]` Implement `createPlayerCardsFrame` and the `PlayerCardInput` interface in `src/features/player-cards/ui/player-cards-frame.ts` as the strict, presentational-only factory with no domain, data or campaign imports.
- [x] T004 `[V]` Run the `player-cards-frame` suite and confirm it passes.

## Block 2 — Frame stylesheet and single-column card layout (F035-FR-006, F035-FR-007)

- [x] T005 `[G]` Add `src/features/player-cards/ui/player-cards.css` with token-only single-column frame grid, card surface and horizontal wrapping header/body region rows, `min-width: 0` and `overflow-wrap: anywhere` overflow guards, full-width cards stacked in one column at every viewport width with no count-dependent column rules, and the empty body region collapse; import the stylesheet from `src/main.ts`.
- [x] T006 `[V]` Run `npm run lint:tokens` and confirm the new stylesheet passes with no undefined token and no hardcoded color.

## Block 3 — Run detail migration (F035-FR-008–F035-FR-013)

- [x] T007 `[R]` Update `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`, `run-detail-screen-003.test.ts`, `run-detail-screen-004.test.ts`, `src/features/campaign-001/ui/campaign-001-ui.test.ts` and `src/dev/seeded-run-detail.test.ts` so player wrapper selectors target `player-cards` (with `data-players`) and `player-card`, and add structure assertions that each card has a header region holding the shared fields (hero name, Expert base HP and current HP, aspect controls), campaign controls appear inside that player's body region and never in the header region, campaigns without player controls leave the body region empty, read-only runs keep controls disabled or hidden, and a re-render rebuilds the frame with the latest player count; confirm the new assertions fail against the current screen.
- [x] T008 `[G]` Replace `createPlayerPanel` in `src/features/campaign-run-detail/ui/run-detail-screen.ts` with a frame-based builder that passes one input per run player, renders the existing shared fields into the header region and calls `activeSection?.appendPlayerControls?.(region, run, player, readOnly)` with the body region as target, preserving handlers, order, labels and read-only behavior.
- [x] T009 `[G]` Retarget `src/features/campaign-run-detail/ui/run-detail.css` from `player-panel` and `player-entry` to the card, header region and body region roles, moving the card surface rules to the card and the entry flex row to both regions while keeping descendant field, control, warning, mobile full-width and campaign control flex-basis rules effective.
- [x] T010 `[V]` Run the run detail, seeded run detail and campaign UI suites and confirm they pass with no remaining `player-panel` or `player-entry` reference in production code or stylesheets under `src/` (negative test assertions that the roles are absent are allowed).

## Block 4 — Validation and documentation (F035-FR-006–F035-FR-013)

- [x] T011 `[V]` Verify the layout manually in a browser for one to four players at narrow (below 640 CSS px) and wide (1024 CSS px or more) widths, confirming the single-column full-width card stack, horizontal header and body content, including a campaign without player controls, long content overflow and preserved control styling; record the checks in `src/features/player-cards/ui/player-cards.manual-check.md`.
- [x] T012 `[V]` Check off completed tasks in `specs/035-player-cards-layout/tasks.md` and confirm the decision log entry covers D-165 to D-168.
- [x] T013 `[V]` Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no runtime dependency, second persistence mechanism or campaign identifier inside the shared frame was introduced.

## Block 5 — Expert HP chips (F035-FR-014, D-169)

- [x] T014 `[G]` Style the Expert header HP read-outs as inline chips in `src/features/campaign-run-detail/ui/run-detail.css` through the existing `data-field="base-hp"` and read-only `span[data-role="current-hp"]` hooks using declared design tokens, keeping intrinsic width in the wrapping header row (including the narrow-screen full-width header rule) and leaving the campaign 010 inline-editing label and input untouched.
- [x] T015 `[V]` Run `npm run test:ci`, `npm run lint`, `npm run lint:lang`, `npm run lint:tokens`, `npm run build` and `npm run verify:docs`, and verify the header chips render in the browser at narrow and wide widths with the text `HP impreso: {printed}` and `HP actual: {current}`.
