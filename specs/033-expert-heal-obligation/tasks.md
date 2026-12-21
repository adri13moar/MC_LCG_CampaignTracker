# TDD Tasks — Spec 033

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Campaign 001 heal domain helpers (F033-FR-002, FR-005, FR-008–FR-011)

- [x] T001 `[R]` Extend `src/features/campaign-001/domain/obligations.test.ts` with failing
  tests for heal eligibility and random obligation selection: enabled condition,
  selection only among unassigned types, injected random boundary/clamp, printed-HP
  restoration, refusal at or above printed HP, unknown hero/player, Normal difficulty,
  inactive scenario, four-obligation limit with no random call, and non-mutation of the
  source run.
- [x] T002 `[G]` Implement `canHeal` and `addRandomObligation` in
  `src/features/campaign-001/domain/obligations.ts` using the existing obligation
  mutation/restoration flow and injected lookup/random ports.
- [x] T003 `[V]` Run the obligation domain suite.

## Block 2 — Native heal confirmation and result dialog (F033-FR-003, FR-004, FR-006, FR-007, FR-012)

- [x] T004 `[R]` Add failing tests for the native heal dialog covering confirmation
  open/cancel/Escape without calling confirm, confirm result label, error message and
  close/focus restoration.
- [x] T005 `[G]` Implement `src/features/campaign-run-detail/ui/heal-dialog.ts` (moved there
  by feature 034) and responsive token-based dialog styles in
  `src/features/campaign-run-detail/ui/run-detail.css`, removing the obsolete
  obligation-popup style.
- [x] T006 `[V]` Run the heal dialog tests.

## Block 3 — Campaign 001 player card integration (F033-FR-001–F033-FR-012)

- [x] T007 `[R]` Update and extend `src/features/campaign-001/ui/campaign-001-ui.test.ts`
  with failing tests for always-visible `Curar`, enabled/disabled states, absent
  `Aleatorio`/popup, confirmation cancel with no write/random draw, confirmation random
  add and result label, persistence, HP restore and scenario success prefill, four
  obligation limit message, terminal disabled state and Normal suppression.
- [x] T008 `[G]` Update `decision-controls.ts` to render the Expert obligation panel with
  `Curar` and list/limit states, wire `openHealDialog`, await save and map error messages.
- [x] T009 `[G]` Update `CAMPAIGN_001_EXTENSION` in
  `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` to pass
  `context.random` and return the save promise through `apply`, updating related registry
  tests if needed.
- [x] T010 `[V]` Run `campaign-001-ui`, decision-controls and registry suites; fix
  regressions.

## Block 4 — Documentation and closure (F033-FR-012)

- [x] T011 `[V]` Amend `specs/campaigns/001-the-rise-of-red-skull/spec.md`,
  `data_spec.md`, `visual_spec.md`, `specs/006-campaign-001-decisions/spec.md` and
  `specs/README.md` for the `Curar` flow; record decisions in
  `specs/decisions-2026-12-18-expert-heal-obligation.md`; check off this task list.
- [x] T012 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint` and
  `npm run verify:docs`.
- [x] T013 `[V]` Run `@reviewer` over the final diff and resolve blocking findings; record
  manual verification notes for the `Curar` button, dialogs and mobile layout.

## Manual verification (2026-12-18)

- Preview 1-player Expert run at Scenario 1 with HP 10: `Curar` visible and disabled.
- Scenario 1 success with `HP al final` 4: Scenario 2 `CURRENT`, `HP actual: 4`, `Curar`
  enabled.
- Opening `Curar` shows native dialog heading `Curar`, explanation text, `Cancelar` and
  `Curar`; Escape closes and restores focus to `Curar` with no change.
- Confirming adds `Emergencia médica` shown as `Obligación añadida: Emergencia médica`
  with `Cerrar`; closing shows the obligation in the list, `HP actual: 10`, `Curar`
  disabled, and the Scenario 2 success modal prefilled at 10.
- 360px mobile emulation: dialog width 328px within viewport, 16px side margins, action
  buttons 44px tall full-width stacked, no horizontal overflow.
