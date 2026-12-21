# TDD Tasks — Spec 036

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Shared themed-dialog helper and base modal centring (F036-FR-001–F036-FR-005)

- [x] T001 `[R]` Add `src/features/shared-theme/ui/themed-dialog.test.ts` covering `openThemedDialog(dialog, campaignId)`: active campaign identifiers set `data-campaign` and `data-theme` `campaign`; an unknown or empty identifier leaves no `data-campaign` and sets `data-theme` `neutral`; the dialog is appended to `document.body` and opened; when `showModal` is missing or throws, the dialog is still appended and opened through the `open` attribute; confirm the suite fails because the helper module does not exist.
- [x] T002 `[G]` Implement `openThemedDialog` in `src/features/shared-theme/ui/themed-dialog.ts` using the existing `applyCampaignTheme` contract, `document.body.append`, `showModal()` with the existing try/catch and `open` attribute fallback, and add the base rule `dialog:modal { position: fixed; inset: 0; margin: auto; }` after the universal reset in `src/index.css`.
- [x] T003 `[V]` Run the `themed-dialog` suite and `npm run lint:tokens`, confirming the helper contract passes and the base rule introduces no undefined token, retired token or hardcoded colour.

## Block 2 — Apply themed opening to the three native dialogs (F036-FR-006–F036-FR-011)

- [x] T004 `[R]` Extend `src/features/campaign-run-detail/ui/scenario-success-dialog.test.ts`, `src/features/campaign-run-detail/ui/heal-dialog.test.ts` and `src/features/campaign-004/ui/milestone-dialog.test.ts` with `data-campaign`/`data-theme` assertions for active campaign identifiers and an unknown identifier, and update existing direct factory calls for the new `campaignId` arguments; confirm the new assertions fail against the current factories.
- [x] T005 `[G]` Replace the append/show tail in `scenario-success-dialog.ts`, `heal-dialog.ts` and `milestone-dialog.ts` with `openThemedDialog`; add the required `campaignId` to `HealDialogDeps` and the `campaignId` parameter to `openMilestoneDialog`; pass `run.campaignId` from `expert-heal-control.ts` and the rendered run's `campaignId` from `campaign-004-reputation.ts`.
- [x] T006 `[V]` Run the dialog suites, the campaign theme suite and the affected heal/run detail suites, confirming they pass and that no dialog factory calls `document.body.append` or `showModal` directly.
- [x] T007 `[R]` Add a cross-campaign contract test asserting every active campaign identifier 001–008 yields its own `data-campaign` on the scenario success dialog and an unknown identifier yields neutral; confirm the test fails against the current factory.
- [x] T008 `[G]` Confirm the shared helper and factory wiring satisfy the cross-campaign contract test without campaign-specific branches.
- [x] T009 `[V]` Run `npm run test:ci`, `npm run lint` and `npm run build`.

## Block 3 — Browser verification and documentation closure (F036-FR-012)

- [x] T010 `[V]` Verify in a browser against the local dev server at 360 CSS px and desktop width that the scenario success dialog, the Expert heal dialog and the campaign 004 milestone dialog open centred in the viewport, stay bounded when content scrolls, and use the campaign palette of the run detail screen behind them; record the checks in `src/features/campaign-run-detail/ui/scenario-success-modal.manual-check.md`.
- [x] T011 `[V]` Update the shared visual contract (`specs/campaigns/visual_spec.md`) and the campaign 001 visual spec dialog notes for the modal centring rule and the dialog theme scope; keep the decision log (`specs/decisions-2026-12-21-dialog-theme-centering.md`) and `specs/README.md` in sync.
- [x] T012 `[V]` Check off completed tasks in `specs/036-dialog-theme-centering/tasks.md`, run `npm run lint:lang` and `npm run verify:docs`, and confirm the final diff contains no unrelated changes.
