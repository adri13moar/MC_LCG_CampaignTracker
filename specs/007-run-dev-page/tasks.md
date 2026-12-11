# TDD Tasks — Spec 007

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Seed runs (FR-003, FR-004)

- [x] T001 `[R]` Test each seed builder produces a valid campaign-001 run with its intended state.
- [x] T002 `[R]` Test `ensureSeedRun` writes only when the run ID is absent.
- [x] T003 `[G]` Implement `src/dev/seed-run.ts`.

## Block 2 — Development page (FR-001, FR-002, FR-005–FR-007)

- [x] T004 `[R]` Test page mounting loads the requested seed and renders seed links.
- [x] T005 `[R]` Test validation notices reach the `aria-live` status region.
- [x] T006 `[R]` Test switching seeds loads a different run and disposal unsubscribes tab sync.
- [x] T007 `[G]` Implement `src/dev/run-page.ts`.

## Block 3 — Browser entry and verification (FR-001, FR-008, FR-009)

- [x] T008 `[G]` Add `run.html` and `src/dev/run-page-entry.ts` with real IndexedDB deps.
- [x] T009 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint`, `npm run lint:lang`.
- [x] T010 `[V]` Complete the browser checklist for the two full-flow demos.

## Block 4 — Two full-flow demos (FR-002, FR-004)

- [x] T011 `[R]` Replace the seed tests with cases for the one-player Expert and four-player
      Normal demos, including exact rosters, aspects, difficulties and fresh scenario state.
- [x] T012 `[R]` Update page tests for two links, full-flow progression and preserved edits.
- [x] T013 `[G]` Replace the four intermediate seeds with the two requested demo runs.
- [x] T014 `[V]` Re-run the full validation suite and refresh the manual checklist.

## Block 5 — Single consolidated preview (FR-001, FR-002, FR-005–FR-007)

- [x] T015 `[R]` Test the seeded detail helper: loads a demo, preserves stored edits, reports
      save failures in the status region and disposes its tab-sync subscription.
- [x] T016 `[G]` Add `src/dev/seeded-run-detail.ts` and remove `src/dev/run-page.ts` with its
      tests, entry modules and stylesheet.
- [x] T017 `[G]` Trim `preview.ts` to the requested options and mount both demos with real
      IndexedDB persistence, tab sync and the shared status region.
- [x] T018 `[V]` Re-run validation and refresh the manual checklist for `preview.html`.

## Verification status

All implementation tasks are complete. Automated validation passes: 30 test files, 253 tests,
plus `build`, `lint` and `lint:lang`. The browser checklist for the two demos (T010) was completed
on 2026-12-11.
