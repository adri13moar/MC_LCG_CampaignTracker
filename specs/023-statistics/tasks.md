# TDD Tasks — Spec 023

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Statistics domain (F023-FR-005–F023-FR-020)

- [x] T001 `[R]` Test in `src/features/statistics/domain/statistics.test.ts` the summary counts (total, in progress, completed, abandoned, lost), campaigns started/completed with unknown campaigns counted once, and the completion rate over closed runs including the `—` case and a rounding case.
- [x] T002 `[R]` Test in the same file the campaign rows (per-status counts, total, unknown bucket, order by total descending then name ascending), the player-count/hero/aspect/difficulty distributions and their orders, and the five recent runs with the start-date/run-id order.
- [x] T003 `[R]` Test in the same file that a player with an empty hero name or an invalid aspect still counts in the totals but is skipped by the affected distribution.
- [x] T004 `[G]` Implement `src/features/statistics/domain/statistics.ts`.
- [x] T005 `[V]` Run the domain suite and confirm every case passes with no DOM dependency.

## Block 2 — Statistics screen (F023-FR-001, F023-FR-004, F023-FR-021–F023-FR-029)

- [x] T006 `[R]` Test in `src/features/statistics/ui/statistics-screen.test.ts` the section root, level-one heading `Estadísticas`, the seven level-two section headings, the summary values, the table headers and one rendered row per derived row.
- [x] T007 `[R]` Test in the same file the labelled keyboard-focusable scroll container around each wide table, the absence of filters/sort controls/date ranges, the empty state with the `Campañas` action, the loading skeleton, both failure sources without a raw identifier, and `Reintentar` recovering into the dashboard.
- [x] T008 `[G]` Implement `src/features/statistics/ui/statistics-screen.ts` and `src/features/statistics/ui/statistics.css`.
- [x] T009 `[G]` Import the new stylesheet from `src/main.ts`.
- [x] T010 `[V]` Run the screen suite and confirm the states, labels and headers behave as tested.

## Block 3 — Trail, shell, menu and App integration (F023-FR-001–F023-FR-003, F023-FR-030)

- [x] T011 `[R]` Test in `src/features/navigation-shell/domain/trail.test.ts` and `navigation-shell.test.ts` the `statistics` trail `Inicio › Estadísticas`, its current level, its announcement and its visible back control.
- [x] T012 `[G]` Add `statistics` to `ShellView`, `buildTrail` and the back-control visibility rule.
- [x] T013 `[R]` Update `src/features/main-menu/ui/main-menu-screen.test.ts` so all three entries are enabled, call their callbacks and expose no `Próximamente` status.
- [x] T014 `[G]` Make `onSelectStatistics` a menu dependency and remove the unavailable branch from `src/features/main-menu/ui/main-menu-screen.ts`.
- [x] T015 `[R]` Test in `src/App.test.ts` the menu entry opening `statistics` with trail `Inicio › Estadísticas`, back returning to `Inicio`, a single mount on repeated activation, focus/scroll and no history entries.
- [x] T016 `[G]` Wire `showStatistics`, the `statistics` back branch and the menu callback in `src/App.ts`.
- [x] T017 `[R]` Update the existing `App` test that expects the statistics entry to be disabled.
- [x] T018 `[V]` Run the trail, shell, menu and app suites and confirm every existing flow still passes.

## Block 4 — Validation and documentation (F023-FR-001–F023-FR-031)

- [x] T019 `[V]` Check off this file, confirm `specs/README.md` and `specs/decisions-2026-12-14-statistics.md` match the implementation, and update the spec or plan if reality diverges.
- [x] T020 `[V]` Run `npm run verify:docs`.
- [x] T021 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router, new runtime dependency or persistence change was introduced.
- [x] T022 `[V]` Reviewer pass on the diff for security, edge cases and unnecessary complexity.
- [x] T023 `[V]` Manual browser pass at 320/tablet/desktop widths: keyboard-only menu → statistics → menu, table scroll regions, screen-reader headings and headers, reload landing on the menu and unchanged URL/history.
