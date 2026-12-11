# Implementation Plan — Spec 021

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. Views are plain DOM
factories mounted by `src/App.ts` into the single content region of the navigation shell. Tests
use Vitest + jsdom and are co-located with their sources. Navigation state stays in memory
(D-04, D-20): no router, no URL, no history entries. The main menu is static and does not read
the campaign catalog, so it can render synchronously and stay available when the catalog fails.
Styling uses native CSS with the existing design tokens and global button/card conventions.

### Constitution check

PASS. The work stays inside the feature-based architecture: the trail stays a pure domain module,
the menu is a DOM factory in a new `main-menu` feature, and `App` remains the only navigation
controller. No persistence access, no new dependency and no type escape hatch are required.
Tests are written before production code. All documents and identifiers are English; the only
Spanish text is the player-facing copy defined by the spec. The spec and its decisions are
recorded in `specs/021-main-menu/spec.md` and `specs/decisions-2026-12-11-main-menu.md`.

1. Extend `ShellView` with `'main-menu'` and rebuild the trail so the root is `Inicio`; the
   campaign selection appends a `Campañas` level and the deeper views keep the existing campaign
   and leaf levels after it. Satisfies F021-FR-004, F021-FR-005 and the amended F020-FR-002.
2. Render the shell back control on the campaign selection, the run selection and the run
   detail, and keep it hidden on the main menu and during run creation. Satisfies F021-FR-006,
   F021-FR-007 and the amended F020-FR-005/F020-FR-020.
3. Add a `main-menu` feature with a `createMainMenuScreen({ onSelectCampaigns })` factory that
   renders one `section` with a level-one heading, a navigation region named `Menú principal`
   and three action cards in the order `Mis partidas`, `Estadísticas`, `Campañas`. The first two
   carry `aria-disabled="true"` and a visible `Próximamente` status, stay keyboard-focusable and
   activate nothing. Satisfies F021-FR-002, F021-FR-008–F021-FR-014 and F021-FR-020.
4. Start `App` in the `main-menu` view, add `showMainMenu`, branch the shell back control from
   the campaign selection to the menu and reuse `orientToView()` for scroll and focus. Guard the
   transition by returning early when the target view is already active, so repeated activation
   never remounts a view, and coalesce same-tick back activations so one press moves one level.
   Satisfies F021-FR-001, F021-FR-003, F021-FR-015–F021-FR-019.
5. Style the menu in `src/features/main-menu/ui/main-menu.css` using the existing tokens and the
   global `.btn`/`.card` conventions, import it from `src/main.ts`, and keep the 44 px touch
   target and 320 px layout from the shared shell rules. Satisfies the non-functional
   requirements without a new dependency.
6. Update the trail, shell and `App` suites before the implementation. Because campaign selection
   is no longer the root, the `App` fixtures gain a `Campañas` activation before the existing run
   flows; the trail assertions change from `Campañas` to `Inicio › Campañas`. Visual appearance
   is verified manually, not with snapshot tests.

## 2. File layout

- `src/features/navigation-shell/domain/trail.ts` — add `'main-menu'` to `ShellView`, rename the
  root label to `Inicio`, and append the `Campañas` level for the campaign selection and deeper
  views.
- `src/features/navigation-shell/domain/trail.test.ts` — every view maps to the new trail,
  `main-menu` renders a single root, and announcement text matches.
- `src/features/navigation-shell/ui/navigation-shell.ts` — add the campaign selection to the
  visible back-control views and keep the menu root without one.
- `src/features/navigation-shell/ui/navigation-shell.test.ts` — back-control visibility for
  `main-menu` and `campaign-selection`, plus trail and announcement assertions.
- `src/features/main-menu/ui/main-menu-screen.ts` — new menu screen factory, label constants,
  heading, navigation region and the three action cards.
- `src/features/main-menu/ui/main-menu-screen.test.ts` — heading, landmark, entry order,
  available activation callback, disabled state and accessible names.
- `src/features/main-menu/ui/main-menu.css` — menu layout, cards, disabled presentation and
  focus styling built on shared tokens.
- `src/App.ts` — initial `main-menu` view, `showMainMenu`, campaign-selection back branch and
  repeated-activation guard.
- `src/App.test.ts` — root view, menu-to-campaign round trip, focus, scroll, announcement,
  duplicate-activation and no-history coverage; existing fixtures gain the `Campañas` step.
- `src/main.ts` — import the new menu stylesheet before `App()` mounts.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Trail root and shell back control

- Test the trail builder for `main-menu`, `campaign-selection` and the three deeper views, plus
  the announcement text.
- Implement the new `ShellView` member and trail levels.
- Test the shell back control on the menu and the campaign selection and the rendered trail.
- Update the back-visibility decision.

### Block 2 — Main menu screen

- Test the menu factory: heading, navigation region, entry order, available activation, disabled
  entries and accessible names.
- Implement the menu screen and its stylesheet, and import the stylesheet.

### Block 3 — App integration and navigation

- Test the app root, the menu → campaign round trip, focus, scroll reset, announcement, repeated
  activation and absence of history entries.
- Wire the new view and back branch into `App`.
- Update the existing app fixtures that assumed the campaign selection was the root.

### Block 4 — Verification and documentation

- Update `tasks.md` and, if reality diverges, the spec or this plan.
- Run the documentation, build, lint and test gates.
- Perform the manual browser pass at mobile, tablet and desktop widths, keyboard-only and with a
  screen reader, including the PWA update banner.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04 | Navigation stays in memory: no router, URL change or history entry in the new transition. |
| D-20 | The shell owns every return path, including the new campaign-selection return to the menu. |
| D-90 | The trail remains a read-only back control plus breadcrumb, now rooted at `Inicio`. |
| D-91 | Every menu and campaign transition moves focus into the new content and announces the trail. |
| D-92 | The way back exists in every non-root state; run creation keeps only `Cancelar`. |
| D-93 | Returning to the menu remounts it at the top with its default presentation. |
| D-95 | The main menu is the root and the campaign selection returns to it. |
| D-96 | The menu order is `Mis partidas`, `Estadísticas`, `Campañas`; only the last is navigable. |
| D-97 | The two future entries are disabled, keyboard-discoverable and labelled `Próximamente`. |
| D-98 | This plan implements the amended navigation shell contract from spec 020. |

## 5. Risks and mitigations

- **Wide fixture churn.** Campaign selection is no longer the root, so every existing `App` test
  that clicks a campaign card must first open `Campañas`. Add one helper and apply it
  mechanically; the `tsc -b` build and the full suite are the checklist.
- **Trail expectations embedded everywhere.** `trail.test.ts`, `navigation-shell.test.ts` and
  `App.test.ts` assert exact label arrays. Keep one builder as the single source and update the
  expectations before the implementation so the RED state is explicit.
- **Disabled entries becoming unreachable.** Native `disabled` would remove them from the
  keyboard order and hide the `Próximamente` state from screen readers. Use `aria-disabled` plus
  a no-op activation handler, and assert the computed accessible name.
- **Duplicate view mounting.** The campaign transition is synchronous, so a second activation
  can re-enter the factory. Return early when the target view is already active and test double
  activation.
- **Focus and scroll on the new root.** `showMainMenu(false)` must skip orientation on first
  mount, while later returns must reset scroll and focus. Reuse `orientToView()` exactly as the
  existing root does and assert both paths.
- **Manifest coupling.** Importing `manifestData.name` keeps the heading aligned with the PWA
  name but couples the menu to the `pwa` module. It is a static constant with no side effects;
  the alternative duplicated literal would silently drift. Keep the import and test the visible
  heading.
- **Sticky shell and PWA banner at 320 px.** Verify the menu inside the existing shell with the
  update banner present; adjust spacing with tokens rather than hard-coded values.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new menu suite and the updated shell and
  app suites.
- Manual browser checks: 320/tablet/desktop widths, keyboard-only menu → campaigns → menu round
  trip, screen-reader announcement and disabled-entry names, PWA banner overlap, reload landing
  on the menu and unchanged URL/history.
