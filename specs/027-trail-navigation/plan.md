# Implementation Plan — Spec 027

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. Views are plain DOM
factories mounted by `src/App.ts` into the shell content region. Tests use Vitest + jsdom and are
co-located with their sources. Navigation state stays in memory (D-04, D-128): no router, no URL,
no history entries. The shell already renders a read-only trail; this feature adds a destination
to each level, renders non-current levels as buttons and removes the back control.

### Constitution check

PASS. The change stays inside the `navigation-shell` feature, keeps domain logic (`trail.ts`)
free of DOM, adds no persistence access and no dependency, uses strict typing, and is delivered
test-first. Spec 027 exists and its decisions are recorded in
`specs/decisions-2026-12-16-trail-navigation.md`. Amended specs 020, 021, 022, 023 and 025 are
updated so no normative text still requires a back control.

1. Extend the pure trail builder so each level carries an optional destination:
   `main-menu` for `Inicio`, `campaign-selection` for `Campañas`, and `run-selection` for the
   campaign level. The current level has no destination. Satisfies F027-FR-002–F027-FR-005 and
   F027-FR-012.
2. Replace the shell's `onBack` dependency with `onNavigate(destination)` and delete the back
   button, its visibility set and its label. Render non-current levels as `<button type="button">`
   inside the existing `li[data-role="trail-level"]`, keep the current level as plain text with
   `aria-current="page"`, and expose the destination through `data-destination`. Satisfies
   F027-FR-001, F027-FR-006–F027-FR-010.
3. Route destinations in `App` from the active campaign context: `main-menu` calls
   `showMainMenu`, `campaign-selection` calls `showCampaignSelection`, and `run-selection` calls
   `showCampaignRuns` with the active campaign identifier (`detailCampaignId` or `campaignId`).
   Keep the same-tick coalescing that prevents duplicate transitions. Satisfies F027-FR-003–
   F027-FR-005 and F027-FR-017.
4. Preserve the focus, announcement, scroll-reset and default-sort behaviour on every transition;
   they already live in `orientToView` and the screen remounting. Satisfies F027-FR-015,
   F027-FR-016 and F027-FR-018.
5. Replace the campaign-004 milestone dialog focus fallback: it currently focuses
   `[data-action="back"]`, which no longer exists. Fall back to the first activatable trail level,
   then to the view content region. Satisfies F027-FR-020 and keeps dialog focus inside the page.
6. Style the trail controls with the standard bordered card-surface shell button treatment, hover
   and focus states, a minimum 44 by 44 CSS px touch target, and wrapping at 320 CSS px. Satisfies
   F027-FR-022 and the non-functional requirements.
7. Do not persist anything new and do not touch the URL; reload behaviour is already correct.
   Satisfies F027-FR-013 and F027-FR-014.

## 2. File layout

- `src/features/navigation-shell/domain/trail.ts` — add the trail destination type and assign a
  destination to each non-current level; no DOM.
- `src/features/navigation-shell/domain/trail.test.ts` — every view maps to the expected levels,
  destinations, current level and missing-name fallback.
- `src/features/navigation-shell/ui/navigation-shell.ts` — remove the back button; render
  activatable levels as buttons and call `onNavigate(destination)`.
- `src/features/navigation-shell/ui/navigation-shell.test.ts` — no back control, one control per
  non-current level, current level not a control, accessible names, callback destinations,
  keyboard activation, root view with no control.
- `src/features/navigation-shell/ui/navigation-shell.css` — remove the back-control rules; add
  trail control states, focus ring, touch target and wrapping.
- `src/App.ts` — replace `handleBack` with destination routing, keep coalescing and the active
  campaign identifier.
- `src/App.test.ts` — replace the `shellBackControl` helper with a trail-level helper and rewrite
  every back assertion as a trail activation, including depth jumps, focus, announcement, scroll
  reset, duplicate activation and no history entries.
- `src/features/campaign-004/ui/milestone-dialog.ts` — focus fallback to the first trail control or
  the content region.
- `src/features/campaign-004/ui/milestone-dialog.test.ts` — update the two fallback tests.
- `specs/020-navigation-shell/spec.md`, `specs/021-main-menu/spec.md`,
  `specs/022-my-runs/spec.md`, `specs/023-statistics/spec.md` and
  `specs/025-import-export/spec.md` — replace back-control wording with activatable trail levels.
- `specs/README.md` — register feature 027 and update the feature 020 summary.
- `specs/decisions-2026-12-16-trail-navigation.md` — decisions D-127–D-130.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Trail destinations

- Test `buildTrail` for every view: `Inicio` targets the main menu, `Campañas` targets the
  campaign selection, the campaign level targets the run selection, and the current level has no
  destination. Cover the missing-name fallback and the main-menu single level.
- Implement the destination field in `trail.ts`.

### Block 2 — Shell trail controls

- Test the shell DOM: no back control in any view, one button per non-current level, current level
  plain text with `aria-current="page"`, accessible names, `data-destination` values, callback
  firing and keyboard activation.
- Implement the button rendering, remove the back control and update the stylesheet.

### Block 3 — App destination routing

- Test in `src/App.test.ts` the direct jumps from run detail to run selection, campaign selection
  and main menu; from run selection to campaign selection; from run creation to run selection;
  from top-level views to the main menu; and from the campaign selection to the main menu. Cover
  focus, announcement, scroll reset, duplicate activation and no history entries.
- Replace `handleBack` with destination routing and keep the campaign identifier available.

### Block 4 — Focus fallback and affected suites

- Test the milestone dialog fallback against the new trail controls.
- Update the fallback, then rewrite the remaining back-control fixtures in the app and shell
  suites. The TypeScript build is the checklist for stale `onBack` references.

### Block 5 — Verification and documentation

- Update specs 020, 021, 022, 023, 025 and `specs/README.md`; run `npm run verify:docs`.
- Manual browser pass at mobile, tablet and desktop widths, keyboard-only pass and screen-reader
  pass.
- Run `npm run build`, `npm run lint` and `npm run test:ci`.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04 | No router, URL segment or history entry; destinations resolve to the existing in-memory show functions. |
| D-20 | The run detail return path moves from the back control to the campaign and `Campañas` trail levels. |
| D-91 | Focus moves into the content region and the trail is announced after each view change. |
| D-93 | Each navigation remounts the target view, so scroll and sort reset by construction. |
| D-127 | The trail replaces the back control; non-current levels are buttons with destinations. |
| D-128 | Navigation stays in memory; no URL or history behaviour changes. |
| D-129 | Run creation keeps `Cancelar`; its trail levels navigate away and discard the unsubmitted form. |
| D-130 | Activatable trail levels use the standard bordered card-surface shell button treatment rather than text links. |

## 5. Risks and mitigations

- **Large fixture churn in `src/App.test.ts`.** The suite references the back control about fifty
  times. Replace the helper once with a trail-level helper (`trailLevel(app, label)` or
  `activateTrail(app, label)`), then rewrite assertions mechanically; the build catches stale
  `onBack` references.
- **Lost return path with an unresolved campaign name.** The campaign level disappears from the
  trail, so the run selection cannot be reached from a run detail. Keep `Inicio` and `Campañas`
  activatable and assert that fallback explicitly.
- **Duplicate transitions.** Trail buttons can be activated repeatedly like the old back control.
  Keep the same-tick guard in the destination handler and assert that only one view is mounted.
- **Touch target versus breadcrumb density.** Four bordered shell buttons at 320 CSS px can wrap.
  Give the controls the standard bordered card-surface button treatment and a 44 px minimum
  target, and let the trail wrap; verify no horizontal scrolling and no overlap with the PWA
  update banner.
- **Dialog focus fallback.** The campaign-004 milestone dialog focuses the removed back control
  when its opener disappears. Point the fallback at the first trail control and cover it with the
  existing dialog tests, or focus escapes to the document body.
- **Run creation form loss.** Trail activation on a partially filled creation form discards input
  with no confirmation. This matches `Cancelar` (D-129); document it in the spec and verify the
  player is not trapped by an unclickable level.
- **Current level styling.** Turning ancestors into buttons must not make the current level look
  activatable. Keep it as plain text with the existing bold primary style and assert that it is not
  a button.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the shell, app and dialog suites.
- Manual browser checks in `tasks.md`: responsive widths, keyboard-only depth jumps, screen-reader
  announcement, sticky behaviour with a long run detail, and reload at depth.
