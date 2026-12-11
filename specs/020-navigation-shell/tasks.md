# TDD Tasks — Spec 020

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Trail and shell component (F020-FR-002, F020-FR-013, F020-FR-017, F020-FR-018)

- [x] T001 `[R]` Test the trail builder for campaign selection, run selection, run creation and run detail, including the missing campaign-name case, the leaf labels and the flat announcement text, in `src/features/navigation-shell/domain/trail.test.ts`.
- [x] T002 `[G]` Implement `src/features/navigation-shell/domain/trail.ts`.
- [x] T003 `[R]` Test the shell rendering: header, readonly trail, current level, `Volver` accessible name, back callback, root view without back control and live-region text, in `src/features/navigation-shell/ui/navigation-shell.test.ts`.
- [x] T004 `[G]` Implement `src/features/navigation-shell/ui/navigation-shell.ts` and `navigation-shell.css` using existing design tokens; import the stylesheet from `src/main.ts`.
- [x] T005 `[V]` Run the shell and trail suites.

## Block 2 — App return paths (F020-FR-001, F020-FR-003–F020-FR-006, F020-FR-014–F020-FR-016)

- [x] T006 `[R]` Test in `src/App.test.ts` that campaign selection renders no back control, that the run selection returns to campaign selection, that the run detail returns to the same campaign's run selection, that no history entry is created, and that repeated activation does not mount duplicate views.
- [x] T007 `[G]` Mount the navigation shell once in `src/App.ts`, render each screen inside its content region, and route the back control by active view.
- [x] T008 `[V]` Run the app navigation suite and confirm the existing campaign → run → detail flow still passes.

## Block 3 — Focus, announcement and reset (F020-FR-009–F020-FR-012, F020-FR-019)

- [x] T009 `[R]` Test that after each navigation focus lands in the content region, scroll returns to the top, the live region contains the active trail, and the run selection uses its default sort on return, in `src/App.test.ts`.
- [x] T010 `[G]` Implement scroll reset, content focus with `preventScroll`, trail announcement and default-sort remounting in `src/App.ts`.
- [x] T011 `[R]` Test that an unresolvable campaign name omits that trail level while keeping the back control, and that the return control is present in loading, empty, error, not-found, unsupported and inconsistent states, in `src/App.test.ts` and the detail suites.
- [x] T012 `[G]` Reuse the existing catalog lookup for the trail name and render the shell for every view state.
- [x] T013 `[V]` Run the app and detail suites.

## Block 4 — Single return control on run detail (F020-FR-006–F020-FR-008)

- [x] T014 `[R]` Test that the detail action row contains only the status action and that error, not-found, unsupported and inconsistent states render no screen-owned return control, in `run-detail-screen.test.ts` and the per-campaign detail suites.
- [x] T015 `[G]` Remove the internal return controls and the `onBack` dependency from `run-detail-screen.ts`; update `src/dev/preview.ts` and `src/dev/seeded-run-detail.ts` to the new contract.
- [x] T016 `[G]` Update the affected detail test fixtures that pass `onBack`.
- [x] T017 `[V]` Run the run detail suites 001–010 and the integration suite.

## Block 5 — Validation and documentation (F020-FR-001–F020-FR-019)

- [x] T018 `[V]` Manual browser pass at mobile, tablet and desktop widths: sticky shell, no overlap with the PWA update banner, no horizontal scrolling, long run detail.
- [x] T019 `[V]` Manual keyboard-only round trip through all four views and a screen-reader pass over the trail announcement; record the result in `specs/020-navigation-shell/`.
- [x] T020 `[V]` Confirm reload at any depth returns to campaign selection and that the URL never changes.
- [x] T021 `[V]` Update `specs/README.md`, the decision log if a decision changed, and run `npm run verify:docs`.
- [x] T022 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router, history entry or runtime dependency was introduced.
