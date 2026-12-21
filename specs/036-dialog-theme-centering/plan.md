# Implementation Plan — Spec 036

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Dialogs are plain native `<dialog>` elements built by DOM factories, appended to `document.body` and opened modally with `showModal()`. Tests use Vitest + jsdom and live next to their source. CSS is native with custom properties; `npm run lint:tokens` validates token references and forbids hardcoded colours in component rules. jsdom does not evaluate layout or custom-property cascade, so centring and palette appearance are verified in a browser check, while the automated suites cover the helper contract, theme attributes and parentage/open state.

Two changes are combined:

1. **Base modal centring.** `src/index.css` contains `* { margin: 0; padding: 0; box-sizing: border-box; }`. Author rules beat the user-agent stylesheet, so this reset removes the `margin: auto` the user agent gives modal dialogs and leaves dialogs pinned at the top-left unless they restate it. A single base rule `dialog:modal { position: fixed; inset: 0; margin: auto; }` restores centring for every native modal dialog without touching the reset itself or requiring per-dialog margins.
2. **Theme scope on the dialog element.** The run detail screen applies `applyCampaignTheme(element, …)`, which sets `data-campaign="NNN"` on the screen element. The campaign stylesheets declare token overrides on both `:root[data-campaign="NNN"]` and `[data-campaign="NNN"]`, so the cleanest fix is to apply the same theme contract directly to the `<dialog>` element (which remains outside the screen subtree). Its own token references and the `::backdrop` pseudo-element then resolve the campaign palette.

A small shared UI helper, `openThemedDialog(dialog, campaignId)` in `src/features/shared-theme/ui/themed-dialog.ts`, owns the common opening sequence currently duplicated in the three factories: apply the theme via `applyCampaignTheme(dialog, { kind: 'run-selection', campaignId })`, append to `document.body`, invoke `dialog.showModal()` with the existing try/catch and `open` attribute fallback, and ensure the dialog is open. The dialog factories keep their own content construction, listeners, focus handling and close logic; they replace only their append/show tail with the helper.

The campaign identifier is already available at each caller: `deps.run.campaignId` in `openScenarioSuccessDialog`, `run.campaignId` in `appendExpertHealControl` (passed into `openHealDialog` as a new required dependency), and the rendered `currentRun.campaignId` in the campaign 004 reputation section (passed into `openMilestoneDialog` as a new parameter). No new campaign list is introduced; unknown, retired or empty identifiers fall through the existing neutral theme resolution.

### Constitution check

PASS. The change is presentational and localized: it imports only the existing theme module, adds no runtime dependency, changes no domain rule, persisted shape, IndexedDB schema or backup format, and does not branch on campaign identifiers (the shared theme resolution keeps that logic in one place). The feature spec and decision log are written before code, tests are written and observed failing before implementation, and the affected campaign suites are updated only where the factory signatures change. Spanish player-facing text is untouched; all documentation is English.

Steps:

1. Add `src/features/shared-theme/ui/themed-dialog.ts` exporting `openThemedDialog(dialog: HTMLDialogElement, campaignId: string): void`; apply the theme, append to `document.body`, open with `showModal()` and fall back to the `open` attribute (F036-FR-003, F036-FR-004).
2. Add the `dialog:modal` centring rule to `src/index.css` after the universal reset (F036-FR-001, F036-FR-002).
3. Replace the append/show tail in `scenario-success-dialog.ts` with the helper using `deps.run.campaignId` (F036-FR-006).
4. Add required `campaignId: string` to `HealDialogDeps` in `heal-dialog.ts`, open through the helper, and pass `run.campaignId` from `expert-heal-control.ts` (F036-FR-007).
5. Add a `campaignId: string` parameter to `openMilestoneDialog` in `milestone-dialog.ts`, open through the helper, and pass the rendered run's campaign identifier from `campaign-004-reputation.ts` (F036-FR-008).
6. Extend the automated suites (helper contract and the three factories), run the full validation suite, then record the browser check and documentation closure (F036-FR-011, F036-FR-012).

## 2. File layout

- `src/features/shared-theme/ui/themed-dialog.ts` — new shared `openThemedDialog` helper; the only new production module.
- `src/features/shared-theme/ui/themed-dialog.test.ts` — new helper suite: active and neutral theme attributes, body parentage, open state and `showModal` fallback.
- `src/index.css` — base `dialog:modal` centring rule after the universal reset.
- `src/features/campaign-run-detail/ui/scenario-success-dialog.ts` — open through the helper with `deps.run.campaignId`.
- `src/features/campaign-run-detail/ui/scenario-success-dialog.test.ts` — theme-scope assertions across active campaigns and an unknown identifier; helper path.
- `src/features/campaign-run-detail/ui/heal-dialog.ts` — required `campaignId` dependency; open through the helper.
- `src/features/campaign-run-detail/ui/heal-dialog.test.ts` — theme assertions and updated direct factory calls.
- `src/features/campaign-run-detail/ui/expert-heal-control.ts` — pass `run.campaignId` to `openHealDialog`.
- `src/features/campaign-004/ui/milestone-dialog.ts` — `campaignId` parameter; open through the helper.
- `src/features/campaign-004/ui/milestone-dialog.test.ts` — theme assertions and updated direct factory calls.
- `src/features/campaign-004/ui/campaign-004-reputation.ts` — pass the rendered run's `campaignId` to `openMilestoneDialog`.
- `specs/036-dialog-theme-centering/spec.md`, `plan.md`, `tasks.md` — feature specification, plan and TDD tasks.
- `specs/decisions-2026-12-21-dialog-theme-centering.md` — D-179 and D-180 decision record; `specs/README.md` index entry.
- `specs/campaigns/visual_spec.md` — native modal centring and theme-scope note in the modal/theme section.
- `specs/campaigns/001-the-rise-of-red-skull/visual_spec.md` — success and heal dialog notes updated for centring and campaign theme scope.
- `src/features/campaign-run-detail/ui/scenario-success-modal.manual-check.md` — browser verification record for centring and palette.

## 3. Sequencing (TDD)

Each block follows RED → GREEN → refactor, with tests written and observed failing before the implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Shared themed-dialog helper and base modal centring

- Test in `themed-dialog.test.ts`: active campaign identifier sets `data-campaign` and `data-theme` `campaign`; unknown or empty identifier leaves no `data-campaign` and sets `neutral`; dialog is appended to `document.body` and open; a missing or throwing `showModal` still appends and opens through the `open` attribute.
- Implement `openThemedDialog` in `themed-dialog.ts` and add `dialog:modal { position: fixed; inset: 0; margin: auto; }` after the universal reset in `src/index.css`.
- Verify the helper suite and `npm run lint:tokens`.

### Block 2 — Apply themed opening to the three native dialogs

- Extend the dialog suites (success, heal, milestone) with theme-scope assertions for active campaigns and an unknown identifier, update existing factory calls for the new `campaignId` arguments, and confirm the new assertions fail against the current factories.
- Wire `openThemedDialog` into the three factories, add `campaignId` to `HealDialogDeps` and `openMilestoneDialog`, and pass the run's identifier from `expert-heal-control.ts` and `campaign-004-reputation.ts`.
- Refactor the duplicated append/show tail out of the factories while keeping all suites green.

### Block 3 — Validation, browser check and documentation closure

- Run the full validation set (`npm run test:ci`, `npm run lint`, `npm run lint:lang`, `npm run lint:tokens`, `npm run build`, `npm run verify:docs`).
- Verify centring and palette in a browser against the local dev server at 360 CSS px and desktop width for the scenario success dialog, the Expert heal dialog and the campaign 004 milestone dialog, and record the checks in the manual-check note.
- Update the visual specification notes, decision log entry and `specs/README.md`; check off `tasks.md`.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-179 | Restore modal dialog centring once in `src/index.css` with a base `dialog:modal` rule (`position: fixed; inset: 0; margin: auto`) instead of repeating `margin: auto` in each dialog stylesheet. |
| D-180 | Add `openThemedDialog(dialog, campaignId)` applying the existing campaign theme contract to the dialog element before mounting it on `document.body` and opening it; the three factories pass their run's campaign identifier and unknown identifiers resolve neutral. |

## 5. Risks and mitigations

- **Selectors or tests depending on dialog position or attributes.** No existing test asserts `data-campaign` on dialogs; adding the attributes on the dialog element itself only affects that element and its backdrop. The full suites are run after wiring.
- **Missing `campaignId` at a factory call site.** Making `campaignId` required in `HealDialogDeps` and the milestone parameter forces TypeScript to flag every direct call in production and tests; the helper still treats empty or unknown identifiers as neutral.
- **Theme tokens not inherited into the top layer.** The latest HTML/CSS specifications place a modal `<dialog>` in the top layer while preserving its DOM inheritance (its parent is `document.body`); the theme attributes are applied on the dialog itself, so its tokens do not depend on ancestors. The browser check confirms the rendered palette.
- **Reset override regression.** The base rule uses `dialog:modal` (specificity higher than `*`) and keywords only, leaving the universal reset unchanged for everything else; `lint:tokens` and the browser check guard it.
- **Duplicate `margin: auto` on the heal dialog.** It remains harmless; removing it is not required to satisfy the base rule and keeps the diff smaller.
