# TDD Tasks — Spec 024

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Progress helper (F024-FR-002–F024-FR-005, F024-FR-009, F024-FR-011)

- [x] T001 `[R]` Test in `src/features/run-lifecycle/domain/run-progress.test.ts` the `completed/total` value for five successful scenarios, three successful among current/pending entries, four successful plus one failed, an empty map and a shortened map, and confirm the tests fail for the missing module.
- [x] T002 `[G]` Implement `formatScenarioProgress` in `src/features/run-lifecycle/domain/run-progress.ts` with no DOM, repository or campaign-specific denominator.
- [x] T003 `[V]` Run the helper suite and confirm it passes.

## Block 2 — List cards (F024-FR-001, F024-FR-006–F024-FR-008, F024-FR-010)

- [x] T004 `[R]` Extend `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` so the card-field contract asserts `data-field="scenarios-completed"` and the expected `x/5` value for a five-scenario run.
- [x] T005 `[R]` Extend `src/features/my-runs/ui/my-runs-screen.test.ts` with the same field and value assertion for its card.
- [x] T006 `[G]` Render the field in `run-selection-screen.ts` and `my-runs-screen.ts` using the shared card field helper.
- [x] T007 `[G]` Add the `Escenarios superados` label rule for `[data-field="scenarios-completed"]` to `campaign-run-selection.css` using existing tokens.

## Block 3 — Run detail summary (F024-FR-001, F024-FR-006–F024-FR-008, F024-FR-010)

- [x] T008 `[R]` Extend `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` to assert the progress field and value inside `data-role="run-summary"`.
- [x] T009 `[G]` Render the field in the `run-summary` block of `run-detail-screen.ts`.
- [x] T010 `[G]` Add the `Escenarios superados` label rule for the summary field to `run-detail.css` using existing tokens.

## Block 4 — Validation and documentation (F024-FR-001–F024-FR-011)

- [x] T011 `[V]` Check off this file and confirm the amended specs 002, 005 and 022 and the decision log match the implementation.
- [x] T012 `[V]` Run `npm run verify:docs`.
- [x] T013 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`.
- [x] T014 `[V]` Reviewer pass on the diff for security, edge cases and unnecessary complexity.
- [ ] T015 `[V]` Manual check at 320 CSS px: a five-scenario run shows the field on all three surfaces without horizontal scrolling.

## Verification status

- T015 remains open because the browser-based 320 CSS px layout check needs human verification.
