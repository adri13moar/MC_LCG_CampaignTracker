# TDD Tasks — Spec 027

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Trail destinations (F027-FR-002–F027-FR-005, F027-FR-012)

- [x] T001 `[R]` Test in `src/features/navigation-shell/domain/trail.test.ts` that `Inicio` carries the `main-menu` destination, `Campañas` carries `campaign-selection`, the campaign level carries `run-selection`, the current level carries no destination, the main menu exposes a single current level, and a missing campaign name omits the campaign level while keeping the two ancestor destinations; confirm the tests fail for the missing destination field.
- [x] T002 `[G]` Add the destination type and per-level destinations to `src/features/navigation-shell/domain/trail.ts`.
- [x] T003 `[V]` Run the trail suite.

## Block 2 — Shell trail controls (F027-FR-001, F027-FR-006–F027-FR-010, F027-FR-021)

- [x] T004 `[R]` Test in `src/features/navigation-shell/ui/navigation-shell.test.ts` that no `Volver` or back control renders in any view, every non-current level renders a button with its label as accessible name and the expected `data-destination`, the current level is plain text with `aria-current="page"` and no button, the main menu has no activatable level, and activation calls `onNavigate` with the destination; confirm the tests fail against the current read-only trail.
- [x] T005 `[G]` Remove the back button, its visibility set and `onBack`; render activatable levels as buttons with the former shell return control's bordered card-surface button treatment and expose `onNavigate` in `src/features/navigation-shell/ui/navigation-shell.ts`.
- [x] T006 `[G]` Update `src/features/navigation-shell/ui/navigation-shell.css`: remove the back-control rules, style the trail controls with the standard bordered card-surface shell button treatment, hover and focus states, a 44 by 44 CSS px touch target and wrapping at 320 CSS px.
- [x] T007 `[V]` Run the shell suite and confirm no back-control query remains.

## Block 3 — App destination routing (F027-FR-003–F027-FR-005, F027-FR-011, F027-FR-013–F027-FR-018, F027-FR-020)

- [x] T008 `[R]` Replace the `shellBackControl` helper in `src/App.test.ts` with a trail-level helper and rewrite every back assertion as a trail activation: run detail → run selection, campaign selection and main menu; run selection → campaign selection; run creation → run selection; top-level views and campaign selection → main menu. Cover focus, announcement, scroll reset, duplicate activation, no history entries and the unresolved campaign name fallback; confirm the tests fail.
- [x] T009 `[G]` Replace `handleBack` with destination routing in `src/App.ts`, resolving `run-selection` from the active campaign identifier and keeping the same-tick coalescing.
- [x] T010 `[V]` Run the app suite and confirm the campaign → run → detail flow still passes.
- [x] T011 `[R]` Test in `src/features/campaign-004/ui/milestone-dialog.test.ts` that the focus fallback lands on the first trail control when the opener is gone and on the content region when no trail control exists; confirm the tests fail.
- [x] T012 `[G]` Update the fallback in `src/features/campaign-004/ui/milestone-dialog.ts`.
- [x] T013 `[V]` Run the campaign-004 dialog suite and the remaining run detail suites.

## Block 4 — Amended specifications (F027-FR-001–F027-FR-021)

- [x] T014 `[G]` Amend `specs/020-navigation-shell/spec.md`: replace back-control scenarios, edge cases, FRs, non-functional text, out-of-scope items and decision effects with activatable trail behaviour.
- [x] T015 `[G]` Amend `specs/021-main-menu/spec.md`, `specs/022-my-runs/spec.md`, `specs/023-statistics/spec.md` and `specs/025-import-export/spec.md` so their return paths use the `Inicio` trail level instead of a shell back control.
- [x] T016 `[G]` Register feature 027 and update the feature 020 summary in `specs/README.md`.
- [x] T017 `[V]` Run `npm run verify:docs` and fix every reported structure, language or index failure.

## Block 5 — Validation and manual checks (F027-FR-001–F027-FR-021)

- [x] T018 `[V]` Manual browser pass at mobile, tablet and desktop widths: wrapping trail, 44 px touch targets, no horizontal scrolling, no overlap with the PWA update banner, long run detail.
- [x] T019 `[V]` Manual keyboard-only pass: reach the main menu from a run detail in one activation, activate levels with Enter and Space, visible focus, no focus loss; screen-reader pass over the trail announcement and current level.
- [x] T020 `[V]` Confirm reload at any depth returns to the main menu and that the URL never changes.
- [x] T021 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router, history entry or runtime dependency was introduced.

## Verification evidence

- **T018**: Chrome DevTools at 320x800 (mobile), 768x1024, desktop. Trail wraps to 3 lines on run creation (4 levels), 44x44 CSS px per activatable level, `document.scrollWidth === innerWidth` at every width, sticky header stays at top while a 1760px run detail scrolls.
- **T019**: Keyboard Enter and Space on trail buttons changed view and moved focus into `[data-role="view-content"]`; trail button focus shows the primary focus ring (solid 1.6px, `#3B82F6`); a11y snapshot exposes `navigation "Ruta de navegación"`, current level text and a polite status region.
- **T020**: Reload from run creation and direct jumps from a run detail returned to the main menu; `location.href` remained the origin path throughout.
