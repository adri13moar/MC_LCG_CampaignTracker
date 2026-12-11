# TDD Tasks — Spec 021

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Trail root and shell back control (F021-FR-004–F021-FR-007)

- [x] T001 `[R]` Test in `src/features/navigation-shell/domain/trail.test.ts` that `main-menu` yields the single level `Inicio`, that `campaign-selection` yields `Inicio › Campañas` with `Campañas` current, that the three deeper views prepend `Inicio › Campañas`, and that announcements use the new labels.
- [x] T002 `[G]` Extend `ShellView` and `buildTrail` in `src/features/navigation-shell/domain/trail.ts` with the `main-menu` view and the new root/label levels.
- [x] T003 `[R]` Test in `src/features/navigation-shell/ui/navigation-shell.test.ts` that the back control is absent on `main-menu`, present on `campaign-selection`, still absent during run creation, and that the rendered trail and announcement match the new levels.
- [x] T004 `[G]` Update the back-visibility decision in `src/features/navigation-shell/ui/navigation-shell.ts`.
- [x] T005 `[V]` Run the navigation-shell domain and UI suites and confirm no regression.

## Block 2 — Main menu screen (F021-FR-002–F021-FR-003, F021-FR-008–F021-FR-014, F021-FR-020)

- [x] T006 `[R]` Test in `src/features/main-menu/ui/main-menu-screen.test.ts` the level-one heading with the manifest name, the navigation region named `Menú principal`, the entry order `Mis partidas`, `Estadísticas`, `Campañas`, the `Campañas` activation callback, the disabled entries with `aria-disabled="true"` and accessible names containing label and `Próximamente`, their no-op activation, and construction without a catalog or `load()`.
- [x] T007 `[G]` Implement `src/features/main-menu/ui/main-menu-screen.ts` and `src/features/main-menu/ui/main-menu.css`.
- [x] T008 `[G]` Import the menu stylesheet from `src/main.ts` before the app mounts.
- [x] T009 `[V]` Run the new menu suite and confirm the disabled entries remain keyboard-focusable.

## Block 3 — App integration and navigation (F021-FR-001, F021-FR-003–F021-FR-007, F021-FR-015–F021-FR-019)

- [x] T010 `[R]` Test in `src/App.test.ts` that the app starts on `main-menu` with `data-view="main-menu"`, trail `Inicio` and no back control; that `Campañas` opens `campaign-selection` with trail `Inicio › Campañas` and a back control; that the back control returns to the menu at the top; that repeated `Campañas` activation mounts one view; and that focus, announcement, scroll reset and the absence of history entries hold.
- [x] T011 `[G]` Update `src/App.ts` with the initial `main-menu` view, `showMainMenu`, the campaign-selection back branch and the repeated-activation guard.
- [x] T012 `[R]` Update the existing `App` fixtures and tests that assumed `campaign-selection` was the root, adding a `Campañas` activation before the run flows and asserting the new trail.
- [x] T013 `[G]` Adjust the test helpers/fixtures required by T012; no additional production change is expected.
- [x] T014 `[V]` Run the full `App` suite and confirm every existing run flow still passes.

## Block 4 — Validation and documentation (F021-FR-001–F021-FR-021)

- [x] T015 `[V]` Check off this file, confirm `specs/README.md` and `specs/decisions-2026-12-11-main-menu.md` match the implementation, and update the spec or plan if reality diverges.
- [x] T016 `[V]` Run `npm run verify:docs`.
- [x] T017 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router, new runtime dependency or second persistence mechanism was introduced.
- [x] T018 `[V]` Manual browser pass at 320/tablet/desktop widths: keyboard-only menu → campaigns → menu round trip, screen-reader announcement and disabled-entry names, PWA update banner, reload landing on the menu and unchanged URL/history.
