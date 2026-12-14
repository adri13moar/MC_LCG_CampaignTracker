# Implementation Plan — Spec 022

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. Views are plain DOM
factories mounted by `src/App.ts` into the single content region of the navigation shell. Tests
use Vitest + jsdom and are co-located with their sources. Navigation state stays in memory
(D-04, D-20): no router, no URL and no history entries. Runs are read through `RunRepository` and
campaign names through `loadCatalog`; both are asynchronous and both can fail. The view has no
campaign theme, so it renders on the neutral tokens. Styling is native CSS that reuses the
existing tokens and the already global run-card hooks defined in `campaign-run-selection.css`
(`data-role="run-card"`, `data-field`, `data-role="hero-entry"`, `data-role="run-actions"`), so a
card looks the same here as in the per-campaign list without duplicating those rules.

### Constitution check

PASS. The work stays inside the feature-based architecture: pure filtering/sorting logic in a new
`my-runs/domain` module, a DOM factory in `my-runs/ui`, and `App` remains the only navigation
controller. No persistence write, no new dependency, no router and no type escape hatch. Tests are
written before production code. Documents and identifiers are English; the only Spanish text is
the player-facing copy fixed by the spec. Decisions are recorded in
`specs/decisions-2026-12-14-my-runs.md` and the spec is `specs/022-my-runs/spec.md`.

1. Add `'my-runs'` to `ShellView` and map it to `Inicio › Mis partidas`, leaving the campaign
   branch of the trail untouched for every other view. Satisfies F022-FR-002.
2. Show the shell back control on `my-runs` and keep the remaining visibility rule unchanged, so
   `Volver` returns to the main menu. Satisfies F022-FR-003.
3. Extract the player-facing status, difficulty and aspect label maps into
   `src/features/run-lifecycle/domain/run-labels.ts` and reuse them from the per-campaign list,
   the run-list sort helper and the new view, so specs 022 and 023 share one source. The
   extraction is covered by the existing label assertions. Satisfies F022-FR-009.
4. Add `src/features/my-runs/domain/my-run-list.ts`: resolve each run's campaign name once
   (unknown campaigns use the neutral label), sort by start date descending with the run
   identifier ascending as the tie-breaker, expose the status/campaign filter combination, and
   build the campaign filter options from the runs actually present. Unknown campaigns collapse
   into one option whose key is a private sentinel. Satisfies F022-FR-005, F022-FR-006,
   F022-FR-010–F022-FR-013 and F022-FR-025.
5. Add `src/features/my-runs/ui/my-runs-screen.ts` with
   `createMyRunsScreen({ repository, loadCatalog, onEnterRun, onOpenCampaigns })`. It renders a
   level-one heading, a filter bar with two labelled native `select` controls, the flat card list
   and the loading, error, empty and no-results presentations. Filter changes re-render only the
   list region so the focused select is never replaced. Satisfies F022-FR-001, F022-FR-004,
   F022-FR-007–F022-FR-009, F022-FR-014–F022-FR-028.
6. Load runs and catalog together with `Promise.all`, so a failure of either source produces the
   single error state with `Reintentar` and never a raw campaign identifier. Satisfies
   F022-FR-017–F022-FR-020.
7. Wire `App`: add `showMyRuns()` with a repeated-activation guard, branch `handleBack` from
   `my-runs` to the menu, extend the menu screen deps with `onSelectRuns` while leaving
   `Estadísticas` unavailable until spec 023, and let `showRunDetail` accept an explicit campaign
   name so entering a run from the cross-campaign list keeps the spec 020 return path. Satisfies
   F022-FR-001, F022-FR-003, F022-FR-023, F022-FR-024 and F022-FR-029.
8. Add `src/features/my-runs/ui/my-runs.css` for the screen container, filter bar, campaign-name
   field and state surfaces, import it from `src/main.ts`, and rely on the existing global
   run-card, skeleton and `Entrar` styles for the card internals. Satisfies the non-functional
   requirements without a new dependency.

## 2. File layout

- `src/features/navigation-shell/domain/trail.ts` — add `'my-runs'` to `ShellView` and map it to
  `Inicio › Mis partidas` before the campaign branch.
- `src/features/navigation-shell/domain/trail.test.ts` — the new level, its `current` flag and the
  announcement, plus the unchanged campaign trails.
- `src/features/navigation-shell/ui/navigation-shell.ts` — include `my-runs` in the visible
  back-control views.
- `src/features/navigation-shell/ui/navigation-shell.test.ts` — back control and trail on
  `my-runs`.
- `src/features/run-lifecycle/domain/run-labels.ts` — single source for the status, difficulty and
  aspect player-facing labels.
- `src/features/run-lifecycle/domain/run-labels.test.ts` — exact label values per enum member.
- `src/features/campaign-run-selection/ui/run-selection-screen.ts` — consume the shared labels and
  remove the local maps without changing rendered text.
- `src/features/campaign-run-selection/domain/run-list.ts` — consume the shared aspect labels for
  the aspect sort value.
- `src/features/my-runs/domain/my-run-list.ts` — entry building, campaign-name resolution, sort,
  filters, campaign filter options and filter detection.
- `src/features/my-runs/domain/my-run-list.test.ts` — pure-logic coverage of every ordering,
  filter and unknown-campaign rule.
- `src/features/my-runs/ui/my-runs-screen.ts` — screen factory, filter bar, card rendering,
  loading/error/empty/no-results states and retry.
- `src/features/my-runs/ui/my-runs-screen.test.ts` — screen structure, card fields and
  placeholders, filters, states, retry, accessible names and enter callback.
- `src/features/my-runs/ui/my-runs.css` — screen container, filter bar, campaign-name field,
  state panels and mobile layout, built on existing tokens.
- `src/features/main-menu/ui/main-menu-screen.ts` — replace the `available` flag with a per-entry
  handler, add `onSelectRuns` and keep `Estadísticas` unavailable while its handler is absent.
- `src/features/main-menu/ui/main-menu-screen.test.ts` — `Mis partidas` enabled and calling
  `onSelectRuns`; only `Estadísticas` still unavailable.
- `src/App.ts` — `showMyRuns`, `my-runs` back branch, menu `onSelectRuns` and the explicit campaign
  name in `showRunDetail`.
- `src/App.test.ts` — menu entry availability, cross-campaign list, trail, back, filters reset,
  run entry returning to the campaign list, focus/scroll and no-history coverage.
- `src/main.ts` — import `my-runs.css`.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Cross-campaign list domain

- Test entry building with known and unknown campaigns, the `Campaña no disponible` label, the
  start-date-descending / run-id-ascending order, the status and campaign filters, the unknown
  option, the independence of campaign options from the status filter and the `hasActiveFilters`
  helper.
- Implement `my-run-list.ts` with no DOM access.

### Block 2 — My runs screen

- Test the factory: heading, filter bar defaults and options, card fields and hero placeholders,
  campaign-name field, enter callback with the resolved name, loading skeleton, run-load failure,
  catalog failure without raw identifier, retry, empty state action and the no-results state with
  `Limpiar filtros`.
- Implement the screen and its stylesheet and import the stylesheet.

### Block 3 — Trail, shell, menu and App integration

- Test `my-runs` in the trail builder and the shell, the menu entry handler and the app flows:
  open from the menu, back to the menu, single mount on repeated activation, filters reset when
  reopening, entering a run and returning to that campaign's list, focus and scroll.
- Implement the trail, shell, menu and `App` changes.

### Block 4 — Verification and documentation

- Check off `tasks.md`, update the spec or this plan if reality diverges, and update
  `specs/README.md` if needed.
- Run the documentation, build, lint and test gates and the reviewer pass.
- Manual browser pass at mobile, tablet and desktop widths, keyboard-only and with a screen
  reader.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04 | Navigation stays in memory: no router, URL change or history entry. |
| D-20 | The shell owns the return path from `my-runs` to the menu and from the detail to the campaign list. |
| D-99 | `Mis partidas` becomes an available menu entry backed by a real view. |
| D-100 | The list is flat and ordered by start date descending with the run identifier as tie-breaker. |
| D-101 | Two single-select filters combine with AND, default to `Todas` and are ephemeral. |
| D-102 | Cards show campaign, status, date, players, heroes, aspects and difficulty. |
| D-103 | Entering a run keeps the spec 020 return path to that campaign's run list. |
| D-110 | Cards also show the completed-scenario count defined by spec 024. |

## 5. Risks and mitigations

- **Duplicated card markup.** The per-campaign card owns creation, duplication and deletion, so it
  cannot be reused as-is. Keep the same `data-role`/`data-field` vocabulary and the global card
  styles, and build only the cross-campaign card body here. If a field is added later, both cards
  must be checked; the field list is fixed by spec 002 and asserted in tests.
- **Focus loss while filtering.** Re-rendering the whole screen on a filter change would replace
  the focused `select`. Render the filter bar once and replace only the list region.
- **Two failure sources.** Loading runs and catalog with `Promise.all` keeps one error state but
  must not leak a campaign identifier when the catalog fails. Assert the rendered text.
- **Unknown campaigns.** The private sentinel must never render. Assert that the option value is
  internal while its label is `Campaña no disponible`, and that entering an unknown-campaign run
  still works.
- **Campaign name in the detail trail.** Entering a run from the menu must not leave a stale name
  from a previously visited campaign. `showRunDetail` receives the name explicitly; the default
  keeps the per-campaign flow unchanged.
- **Menu entry regression.** The current menu test asserts both reserved entries are disabled.
  Rewrite that test around the handler-based availability so spec 023 only has to add its
  handler later.
- **CSS collisions.** `campaign-run-selection.css` is global. Reusing its card hooks is
  intentional; new screen-level rules must be scoped under `[data-role="my-runs"]` so they cannot
  leak into the campaign screen.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new domain and screen suites and the
  updated trail, shell, menu and app suites.
- Reviewer pass on the final diff for security, edge cases and unnecessary complexity.
- Manual browser checks: 320/tablet/desktop widths, keyboard-only menu → `Mis partidas` → detail
  → campaign list, filter changes without focus loss, screen-reader card names, PWA banner,
  reload landing on the menu and unchanged URL/history.
