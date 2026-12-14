# TDD Tasks — Spec 022

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Cross-campaign list domain (F022-FR-005, F022-FR-006, F022-FR-010–F022-FR-013, F022-FR-025)

- [x] T001 `[R]` Test in `src/features/my-runs/domain/my-run-list.test.ts` entry building for known campaigns (resolved name), unknown campaigns (`Campaña no disponible`, null campaign key), the start-date-descending order and the run-id-ascending tie-breaker.
- [x] T002 `[R]` Test in the same file the status filter, the campaign filter, the combined AND result, the unknown-campaign option key, `hasActiveFilters`, and that campaign options only include campaigns with runs and do not depend on the active status.
- [x] T003 `[G]` Implement `src/features/my-runs/domain/my-run-list.ts` with the label constants, entry type, sort, filter, option builder and filter detection.
- [x] T004 `[V]` Run the new domain suite and confirm it fails only where the implementation is still missing, then passes.

## Block 2 — Shared labels and My runs screen (F022-FR-001, F022-FR-004, F022-FR-007–F022-FR-009, F022-FR-014–F022-FR-028)

- [x] T005 `[R]` Test in `src/features/run-lifecycle/domain/run-labels.test.ts` the exact player-facing label for every status, difficulty and aspect member.
- [x] T006 `[G]` Extract `STATUS_LABELS`, `DIFFICULTY_LABELS` and `ASPECT_LABELS` into `src/features/run-lifecycle/domain/run-labels.ts` and consume them from `src/features/campaign-run-selection/ui/run-selection-screen.ts` and `src/features/campaign-run-selection/domain/run-list.ts` without changing rendered text.
- [x] T007 `[R]` Test in `src/features/my-runs/ui/my-runs-screen.test.ts` the section root, level-one heading `Mis partidas`, the two labelled selects defaulting to `Todas`, their option lists and the card fields (campaign, status, date, players, heroes, aspects, difficulty) with the `Sin héroes asignados` placeholder.
- [x] T008 `[R]` Test in the same file the card accessible name, the enter callback receiving the run and resolved campaign name, filter changes updating only the list (filters stay mounted), the no-results state with `Limpiar filtros` resetting both selects, and the empty state with the `Campañas` action.
- [x] T009 `[R]` Test in the same file the loading skeleton, the runs failure, the catalog failure without a raw identifier, and `Reintentar` recovering into the list.
- [x] T010 `[G]` Implement `src/features/my-runs/ui/my-runs-screen.ts` and `src/features/my-runs/ui/my-runs.css`.
- [x] T011 `[G]` Import the new stylesheet from `src/main.ts`.
- [x] T012 `[V]` Run the label and screen suites and confirm focus, labels and states behave as tested.

## Block 3 — Trail, shell, menu and App integration (F022-FR-001–F022-FR-003, F022-FR-023, F022-FR-024, F022-FR-029)

- [x] T013 `[R]` Test in `src/features/navigation-shell/domain/trail.test.ts` and `navigation-shell.test.ts` the `my-runs` trail `Inicio › Mis partidas`, its current level, its announcement and its visible back control.
- [x] T014 `[G]` Add `my-runs` to `ShellView`, `buildTrail` and the back-control visibility rule.
- [x] T015 `[R]` Update `src/features/main-menu/ui/main-menu-screen.test.ts` for the handler-based entries: `Mis partidas` enabled and calling `onSelectRuns`, `Campañas` unchanged, only `Estadísticas` still unavailable.
- [x] T016 `[G]` Replace the `available` flag with per-entry handlers in `src/features/main-menu/ui/main-menu-screen.ts` and add `onSelectRuns`.
- [x] T017 `[R]` Test in `src/App.test.ts` the menu entry opening `my-runs` with trail `Inicio › Mis partidas`, back returning to `Inicio`, a single mount on repeated activation, filters reset on reopening, entering a run and returning to that campaign's list, focus/scroll, and no history entries.
- [x] T018 `[G]` Wire `showMyRuns`, the `my-runs` back branch, the menu callback and the explicit campaign name in `showRunDetail` in `src/App.ts`.
- [x] T019 `[R]` Update the existing `App` tests that assert both reserved entries are disabled so they assert `Mis partidas` available and `Estadísticas` still unavailable.
- [x] T020 `[V]` Run the full trail, shell, menu and app suites and confirm every existing campaign flow still passes.

## Block 4 — Validation and documentation (F022-FR-001–F022-FR-029)

- [x] T021 `[V]` Check off this file, confirm `specs/README.md` and `specs/decisions-2026-12-14-my-runs.md` match the implementation, and update the spec or plan if reality diverges.
- [x] T022 `[V]` Run `npm run verify:docs`.
- [x] T023 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router, new runtime dependency or persistence change was introduced.
- [x] T024 `[V]` Reviewer pass on the diff for security, edge cases and unnecessary complexity.
- [x] T025 `[V]` Manual browser pass at 320/tablet/desktop widths: keyboard-only menu → `Mis partidas` → detail → campaign list, filter changes without focus loss, screen-reader card names, PWA banner, reload landing on the menu and unchanged URL/history.
