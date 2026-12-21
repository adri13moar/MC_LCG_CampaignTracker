# Spec 036 — Native Dialog Centring and Campaign Theme Scope

**Feature Branch**: `036-dialog-theme-centering`

**Created**: 2026-12-21

**Status**: Implemented

**Input**: User description: "can we make the complete scenario pop up appear at the middle of the screen and to maintain the campaign scheme colour?" Follow-up: "i want it applied to all situations where this is happening for consistency", accepting the base-layer centring rule and the shared dialog-opening helper.

This feature uses the `F036-FR-xxx` namespace. It centres every native modal dialog in the viewport and scopes each dialog to the campaign theme of the run it was opened from. It covers the three native `<dialog>` factories in the application: the shared scenario success dialog (`src/features/campaign-run-detail/ui/scenario-success-dialog.ts`), the shared Expert heal dialog (`src/features/campaign-run-detail/ui/heal-dialog.ts`) and the campaign 004 milestone dialog (`src/features/campaign-004/ui/milestone-dialog.ts`). It changes only visual positioning and theme scoping; dialog content, labels, focus behaviour, draft editing, persistence, backups and campaign rules stay unchanged.

## 1. Context and objective

All three dialogs are built from the native `<dialog>` element, appended to `document.body` and opened modally with `showModal()`. Two independent gaps exist:

- The universal reset in `src/index.css` sets `margin: 0` on every element. Because author rules override the user agent stylesheet, that reset defeats the user-agent `margin: auto` that centres a top-layer modal dialog inside its `inset: 0` box, so dialogs that do not restate the margin (the scenario success dialog and the milestone dialog) render pinned to the top-left of the viewport. The heal dialog already restates `margin: auto` in `run-detail.css`.
- Campaign palette tokens are declared on `[data-campaign="NNN"]`, and the run detail screen applies that attribute to its own screen element. The dialogs are appended to `document.body`, outside that themed subtree, so their surfaces, borders, text, status colours, display font and `::backdrop` resolve the base `:root` tokens instead of the active campaign palette.

The objective is to fix both gaps consistently for every native dialog, present and future, without duplicating rules or branching on campaign identifiers:

- Restore modal dialog centring once, at the base layer, so every native modal dialog is centred on both axes and tall content still scrolls inside the dialog's own `max-height`.
- Open every themed dialog through one shared helper that applies the existing campaign theme contract to the dialog element itself, appends it to `document.body` and opens it with the existing `showModal()` fallback. The dialogs keep living outside the screen subtree so screen re-renders do not detach an open dialog.
- Keep unknown, retired or empty campaign identifiers on the neutral theme through the existing theme resolution.

## 2. Needs

### Users / actors

- Campaign Tracker player who opens the scenario success dialog, the Expert heal dialog or the campaign 004 milestone dialog, and expects it centred in the screen and coloured with the same campaign palette as the run detail screen behind it.
- Campaign Tracker player finishing a scenario in any active campaign 001–008, whose run detail screen uses the campaign theme and whose success dialog must match it at phone and desktop widths.
- Campaign contributor (internal developer role) adding or changing a native modal dialog, who needs one documented opening helper and one base centring rule so a new dialog gets both behaviours without rediscovering the reset and theme-scope pitfalls.

### User stories

- **US1 (P1)**: As a player, I want every native modal dialog centred in the viewport so that it reads at the middle of the screen instead of the top-left corner, on phone and desktop widths.
- **US2 (P1)**: As a player, I want each dialog's surfaces, text, status colours, display font and backdrop to follow the active campaign palette so that it matches the run detail screen behind it.
- **US3 (P1)**: As a campaign contributor, I want all three dialogs to open through one shared themed-dialog helper so that consistency is enforced by one code path and future dialogs get the same treatment.

## 3. User scenarios and testing

### User Story 1 — Centred native modal dialogs (Priority: P1)

A native `<dialog>` opened with `showModal()` is placed in the top layer and centred by the user agent through `position: fixed`, `inset: 0` and `margin: auto` on the dialog. The base stylesheet restores this after the universal reset with a single `dialog:modal` rule so every modal dialog centres on both axes; each dialog's existing `width`, `max-height` and `overflow` declarations keep constraining and scrolling tall content. jsdom does not evaluate layout, so the centring itself is verified in a browser check at 360 CSS px and desktop widths while the base rule is guarded by `lint:tokens` and the feature's documented contract.

**Why this priority**: Without it the scenario success dialog and the milestone dialog render pinned at the top-left, which is the original reported defect.

**Independent Test**: Run `npm run lint:tokens`, then open the scenario success dialog, the Expert heal dialog and the milestone dialog in a browser at 360 CSS px and at desktop width and confirm each dialog is centred horizontally and vertically, remains fully readable, and scrolls internally when taller than its `max-height`.

**Acceptance scenarios**:

1. **Given** the base stylesheet in `src/index.css` includes the universal margin reset, **When** any native `<dialog>` is opened with `showModal()`, **Then** the base `dialog:modal` rule supplies `position: fixed`, `inset: 0` and `margin: auto`, so the modal dialog is centred horizontally and vertically in the viewport.
2. **Given** the scenario success dialog opens at 360 CSS px, **When** it is rendered, **Then** it is centred in the viewport and its width still fits inside the viewport without horizontal scroll.
3. **Given** any of the three dialogs has content taller than its `max-height` (`85vh`, `90vh` at narrow widths, or the existing dialog maximum), **When** it opens centred, **Then** its top and bottom edges stay inside the viewport and its content scrolls inside the dialog.
4. **Given** the base stylesheet and the dialog stylesheets, **When** `npm run lint:tokens` runs, **Then** the new base rule introduces no hardcoded colour, no undefined token and no retired token.

### User Story 2 — Campaign theme scope on each dialog (Priority: P1)

Each dialog element itself carries the campaign theme attributes applied through the shared `applyCampaignTheme` contract, using the campaign identifier of the run it was opened from. Because the campaign stylesheets declare their token overrides on `[data-campaign="NNN"]` for any element, the dialog receives the campaign's surface, border, text, status and display-font tokens, and its `::backdrop` inherits them from the dialog element. Active campaigns receive their own identifier; unknown, retired or empty identifiers resolve to the neutral theme without any campaign-specific branch. The scenario success dialog uses the run's `campaignId`; the heal dialog receives it from the player card's run; the campaign 004 milestone dialog receives it from the rendered run.

**Why this priority**: A centred dialog in the wrong palette still breaks the campaign identity; both gaps are part of the same reported defect.

**Independent Test**: Unit tests open each dialog factory for active campaign identifiers and for an unknown identifier, asserting the dialog element's `data-campaign` and `data-theme`; the browser check confirms the dialog's background, border, text, warning/success colours and backdrop match the run detail screen behind it in campaigns 001, 004 and 008.

**Acceptance scenarios**:

1. **Given** the scenario success dialog opens for a run in any active campaign 001–008, **When** the dialog element is inspected, **Then** it has `data-campaign` equal to that run's campaign identifier and `data-theme` `campaign`.
2. **Given** the heal dialog opens for an Expert run in any active campaign, **When** the dialog element is inspected, **Then** it has `data-campaign` equal to that run's campaign identifier and `data-theme` `campaign`.
3. **Given** the campaign 004 milestone dialog opens for a rendered campaign 004 run, **When** the dialog element is inspected, **Then** it has `data-campaign` `004` and `data-theme` `campaign`.
4. **Given** a dialog factory is given an unknown, retired or empty campaign identifier, **When** the dialog element is inspected, **Then** it has no `data-campaign` attribute, `data-theme` is `neutral`, and no other campaign's palette is applied.
5. **Given** a themed dialog is rendered in a browser in campaign 001, 004 and 008, **When** the dialog is compared with the run detail screen behind it, **Then** the dialog background, border, text, warning/success colours, display font and backdrop use the same campaign palette tokens instead of the base `:root` defaults.

### User Story 3 — Shared themed-dialog opening helper and uniform application (Priority: P1)

The three factories replace their duplicated append-plus-`showModal()` tail with one shared `openThemedDialog(dialog, campaignId)` helper in `src/features/shared-theme/ui/themed-dialog.ts`. The helper applies the campaign theme to the dialog element, appends it to `document.body`, opens it with `dialog.showModal()` when available and falls back to the `open` attribute when `showModal` is missing or throws, and sets the `open` attribute when the dialog did not open. Window guards against non-active campaigns live in the shared theme resolution, not in the helper.

**Why this priority**: Consistency across all situations is required; one shared helper makes the behaviour uniform and keeps future dialogs from missing either step.

**Independent Test**: Unit tests target the helper with a fresh dialog and active and unknown campaign identifiers, asserting the theme attributes, `document.body` parentage and open state; the three dialog suites assert the helper path is applied to their dialog, including a test that the dialog remains a direct child of `document.body`.

**Acceptance scenarios**:

1. **Given** a fresh `<dialog>` and an active campaign identifier, **When** `openThemedDialog(dialog, campaignId)` runs, **Then** the dialog has `data-campaign` equal to the identifier and `data-theme` `campaign`, its parent is `document.body`, and it is open.
2. **Given** a fresh `<dialog>` and an unknown campaign identifier, **When** `openThemedDialog(dialog, campaignId)` runs, **Then** the dialog has no `data-campaign` attribute, its `data-theme` is `neutral`, it is appended to `document.body`, and it is open.
3. **Given** an environment where `showModal` is missing or throws, **When** `openThemedDialog(dialog, campaignId)` runs, **Then** the dialog is still appended to `document.body` and the helper opens it by setting the `open` attribute instead of leaving it closed.
4. **Given** a dialog opened by any of the three factories while the run detail screen re-renders, **When** the screen replaces its own content, **Then** the dialog remains attached to `document.body` and open.
5. **Given** the three dialog factories, **When** their sources are inspected, **Then** none of them appends its dialog directly to `document.body` or calls `showModal()` itself; all open through `openThemedDialog`.

## 4. Functional requirements

- **F036-FR-001**: `src/index.css` MUST include a base modal-dialog rule (`dialog:modal`) after the universal reset that restores `position: fixed; inset: 0; margin: auto;`, so every native `<dialog>` opened with `showModal()` is centred on both axes in the viewport.
- **F036-FR-002**: The centring rule MUST use only keyword values and MUST NOT introduce any colour, token, or retired-token reference; existing dialog width, maximum-height and overflow declarations MUST keep applying so tall content scrolls inside a centred viewport-bounded dialog.
- **F036-FR-003**: A shared helper `openThemedDialog(dialog, campaignId)` MUST exist in `src/features/shared-theme/ui/themed-dialog.ts`. It MUST apply `applyCampaignTheme(dialog, { kind: 'run-selection', campaignId })` to the dialog element, append the dialog to `document.body`, open it with `dialog.showModal()` when available, fall back to setting the `open` attribute when `showModal` is missing or throws, and set the `open` attribute if the dialog is still not open.
- **F036-FR-004**: For active campaign identifiers 001–008, the dialog opened through the helper MUST carry `data-campaign` equal to the supplied identifier and `data-theme` `campaign`; for unknown, retired, or empty campaign identifiers it MUST carry no `data-campaign` attribute and `data-theme` `neutral`, using the existing shared theme resolution without branching on campaign identifiers.
- **F036-FR-005**: Every dialog MUST carry its theme on the dialog element itself, so its declared token references (surfaces, borders, text, `--color-warning`, `--color-success`, `--color-danger`, `--font-display`) and its `::backdrop` inherit the active campaign palette instead of the base `:root` defaults.
- **F036-FR-006**: The scenario success dialog MUST open through `openThemedDialog` using its run's `campaignId`.
- **F036-FR-007**: The heal dialog MUST accept a required `campaignId` in its dependencies and open through `openThemedDialog`; `appendExpertHealControl` MUST supply the run's `campaignId` when opening it.
- **F036-FR-008**: The campaign 004 milestone dialog MUST accept a `campaignId` parameter and open through `openThemedDialog`; the campaign 004 reputation section MUST supply the rendered run's `campaignId` when opening it.
- **F036-FR-009**: Every dialog MUST remain a direct child of `document.body` after opening, outside the themed screen subtree, so screen re-renders do not detach the open dialog.
- **F036-FR-010**: This feature MUST NOT change dialog content, labels, title text, focus movement or restoration, close/Escape/cancel handling, draft editing, save semantics, persisted run shapes, IndexedDB schema versions, backup format, campaign rules, or campaign 010's scenario grid and `scenario-completed` checkbox (010 keeps no scenario success dialog).
- **F036-FR-011**: Automated tests MUST cover the helper contract (active and neutral theme scoping, `document.body` parentage, open state and the `showModal` fallback), the theme attributes on all three dialog factories across active campaigns and an unknown identifier, and MUST update existing direct factory calls for the added `campaignId` arguments without weakening behavioural assertions.
- **F036-FR-012**: The shared visual contract and affected campaign visual specifications MUST document the native modal centring rule and that body-appended dialogs carry their own campaign theme scope; the manual browser check MUST record centring and palette verification for the scenario success, heal and milestone dialogs.

## 5. Key entities

- **Themed dialog helper**: `openThemedDialog(dialog, campaignId)`, the single opening path for body-appended native dialogs; applies the theme scope to the dialog element, mounts it on `document.body` and opens it modally with the existing fallback.
- **Native modal dialog**: A `<dialog>` element shown through `showModal()`; when open it sits in the top layer, is centred by the base `dialog:modal` rule and inherits its theme tokens from the attributes placed on itself.
- **Campaign theme scope**: The `data-campaign` / `data-theme` attributes resolved by the existing campaign theme contract (`applyCampaignTheme`/`resolveCampaignTheme`) for the run's campaign identifier; active campaigns resolve to their own palette and unknown identifiers resolve to neutral.
- **Dialog campaign identifier**: The run's `campaignId` passed to the helper by the scenario success dialog, the heal control and the campaign 004 reputation section; it is read, never persisted or modified by this feature.

## 6. Success criteria

- SC-001: In a browser at 360 CSS px and at desktop width, the scenario success dialog, the Expert heal dialog and the campaign 004 milestone dialog each open centred horizontally and vertically in the viewport and stay within the viewport when their content scrolls.
- SC-002: For active campaigns 001–008, each dialog element carries its run's `data-campaign` value and `data-theme` `campaign`; for an unknown identifier the dialog carries no `data-campaign` and `data-theme` `neutral`.
- SC-003: In the browser check, the dialog surfaces, border, text, status colours, display font and backdrop match the run detail screen palette behind them in campaigns 001, 004 and 008.
- SC-004: `src/features/shared-theme/ui/themed-dialog.test.ts` and the three dialog test suites pass, and no dialog factory directly appends to `document.body` or calls `showModal()` itself.
- SC-005: `npm run test:ci`, `npm run lint`, `npm run build` and `npm run verify:docs` pass with no new runtime dependency, no new persisted field and no campaign-010 behaviour change.

## 7. Assumptions

- Modern browsers evaluate `dialog:modal`, `showModal()` and the top-layer positioning used by the existing dialogs; the existing `showModal` feature detection and fallback remain the compatibility path.
- All active campaigns 001–008 and campaign 010 are already declared in the campaign theme registry; the helper reuses that resolution and does not need its own list.
- Campaign 010 has no scenario success dialog and its other UI paths are unchanged by this feature.
- The dialog elements are the correct scope for the theme: the campaign stylesheets already support `[data-campaign="NNN"]` on any element, not only `:root`.

## 8. Dependencies

- Existing campaign theme contract in `src/features/shared-theme/theme/campaign-theme.ts` (`applyCampaignTheme`, `resolveCampaignTheme`) and the campaign token stylesheets in `src/features/shared-theme/styles/campaigns/`.
- Existing base reset in `src/index.css` and the dialog stylesheets `src/features/campaign-run-detail/ui/scenario-success-dialog.css`, `src/features/campaign-run-detail/ui/run-detail.css` and `src/features/campaign-004/ui/campaign-004.css`.
- Existing dialog factories and their callers: `scenario-success-dialog.ts`, `heal-dialog.ts` with `expert-heal-control.ts`, and `milestone-dialog.ts` with `campaign-004-reputation.ts`.
- Existing Vitest + jsdom suites for the dialogs and the campaign theme contract.

## 9. Out of scope

- Changing dialog content, labels, option editors, validation messages, focus restoration, close/Escape/cancel behaviour, draft editing or save semantics.
- Reworking the campaign theme contract, adding campaign identifiers or changing any campaign palette token values.
- Removing the universal reset or refactoring unrelated base styles; the existing `margin: auto` on the heal dialog stays as a harmless redundancy.
- Persisted data, IndexedDB schema versions, backup formats, campaign rules or campaign 010 behaviour.
- Visual snapshot tests (the project verifies visual appearance manually in a browser).

## 10. Developer decisions applied

| ID | Decision |
|---|---|
| D-179 | Restore modal dialog centring at the base layer in `src/index.css` with a `dialog:modal` rule (`position: fixed; inset: 0; margin: auto`) instead of repeating `margin: auto` per dialog, so all existing and future native modal dialogs are centred. |
| D-180 | Open all body-appended native modal dialogs through a shared `openThemedDialog(dialog, campaignId)` helper that applies the existing campaign theme contract to the dialog element itself before appending and opening it; active campaigns use their own palette and unknown or retired identifiers resolve neutral. |
