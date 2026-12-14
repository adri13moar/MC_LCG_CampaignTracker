# Implementation Plan — Spec 023

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. Views are plain DOM
factories mounted by `src/App.ts` into the content region of the navigation shell. Tests use
Vitest + jsdom and are co-located with their sources. Navigation stays in memory (D-04, D-20).
The dashboard reads every run through `RunRepository.getAll()` and the campaign names through
`loadCatalog`, derives every figure in memory and writes nothing. It has no filter state, no
sorting controls and no charts: each section is a table or a definition list with a fixed order.
The view is unthemed and uses the neutral tokens. Every player-facing label reuses the shared run
label module introduced by feature 022.

### Constitution check

PASS. Pure derivation lives in a new `statistics/domain` module, presentation in
`statistics/ui`, and `App` keeps being the only navigation controller. No persistence, no new
dependency, no router and no type escape hatch. Tests precede production code. Documents and
identifiers are English; the only Spanish text is player-facing copy fixed by the spec. Decisions
are recorded in `specs/decisions-2026-12-14-statistics.md`.

1. Add `'statistics'` to `ShellView` and map it to `Inicio › Estadísticas`, then show the shell
   back control on that view. Satisfies F023-FR-002, F023-FR-003 and F023-FR-030.
2. Add `src/features/statistics/domain/statistics.ts` with
   `buildStatistics(runs, catalog)`: global counts, campaign buckets (unknown campaigns collapse
   into `Campaña no disponible` and count as one campaign), completion rate over closed runs,
   player-count/hero/aspect/difficulty distributions and the five latest runs. Satisfies
   F023-FR-005–F023-FR-020.
3. Add `src/features/statistics/ui/statistics-screen.ts` with
   `createStatisticsScreen({ repository, loadCatalog, onOpenCampaigns })`. It renders the
   level-one heading, one section per block with a level-two heading, tables with header cells,
   the loading skeleton, the error state with `Reintentar` and the empty state with the
   `Campañas` action. Satisfies F023-FR-001, F023-FR-004, F023-FR-021–F023-FR-029.
4. Load runs and catalog with `Promise.all` so either failure produces one error state without
   exposing a raw campaign identifier; `Reintentar` reruns the same load. Satisfies F023-FR-022,
   F023-FR-023 and F023-FR-024.
5. Wire `App`: add `showStatistics()` with a repeated-activation guard, branch `handleBack` from
   `statistics` to the menu, and pass `onSelectStatistics` to the menu so the last reserved entry
   becomes available and the `Próximamente` presentation disappears. Satisfies F023-FR-001,
   F023-FR-003 and the amended menu contract.
6. Add `src/features/statistics/ui/statistics.css` for the section layout, KPI list, table
   surfaces and horizontally scrollable table containers, import it from `src/main.ts`, and keep
   the 320 px layout without page-level horizontal scrolling.

## 2. File layout

- `src/features/navigation-shell/domain/trail.ts` — add `'statistics'` and its level.
- `src/features/navigation-shell/domain/trail.test.ts` — trail and announcement for `statistics`.
- `src/features/navigation-shell/ui/navigation-shell.ts` — back control visible on `statistics`.
- `src/features/navigation-shell/ui/navigation-shell.test.ts` — back control and trail.
- `src/features/run-lifecycle/domain/run-labels.ts` — shared `STATUS_LABELS`,
  `DIFFICULTY_LABELS` and `ASPECT_LABELS` extracted in feature 022.
- `src/features/statistics/domain/statistics.ts` — all derived figures, rows and orders.
- `src/features/statistics/domain/statistics.test.ts` — counts, buckets, completion rate,
  distributions, recent runs and invalid-data tolerance.
- `src/features/statistics/ui/statistics-screen.ts` — dashboard factory and states.
- `src/features/statistics/ui/statistics-screen.test.ts` — heading, section headings, table
  headers and rows, empty/error/retry, no controls and accessible scroll containers.
- `src/features/statistics/ui/statistics.css` — layout, KPI list, tables and scroll containers.
- `src/features/main-menu/ui/main-menu-screen.ts` — `onSelectStatistics` becomes required and no
  entry can be unavailable.
- `src/features/main-menu/ui/main-menu-screen.test.ts` — all entries enabled.
- `src/App.ts` — `showStatistics`, `statistics` back branch and the menu callback.
- `src/App.test.ts` — menu → statistics → menu, focus/scroll, repeated activation, no history.
- `src/main.ts` — import `statistics.css`.

## 3. Sequencing (TDD)

### Block 1 — Statistics domain

- Test the summary counts, campaign buckets and ordering, completion rate (including `—`), the
  four distributions and their orders, the five recent runs with tie-break, unknown campaigns and
  invalid player data.
- Implement `statistics.ts` with no DOM access.

### Block 2 — Statistics screen

- Test the factory: heading, seven labelled sections, table headers, rendered rows, empty state
  action, both failure sources, retry and the absence of filters or sort controls.
- Implement the screen and its stylesheet and import the stylesheet.

### Block 3 — Trail, shell, menu and App integration

- Test `statistics` in the trail builder and the shell, the menu entry, and the app flows:
  open, back, single mount, focus, scroll and no history entries.
- Update the menu deps and `App` wiring; assert that no entry is unavailable any more.

### Block 4 — Verification and documentation

- Check off `tasks.md`, update the spec or this plan if reality diverges, and update
  `specs/README.md` if needed.
- Run the documentation, build, lint and test gates and the reviewer pass.
- Manual browser pass at mobile, tablet and desktop widths, keyboard-only and with a screen
  reader, including the wide-table container.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04 | Navigation stays in memory: no router, URL change or history entry. |
| D-20 | The shell owns the return path from `statistics` to the menu. |
| D-104 | `Estadísticas` becomes available and no menu entry stays unavailable. |
| D-105 | The dashboard covers the whole stored history with no filters. |
| D-106 | The sections are summary, campaigns, players, heroes, aspects, difficulty and recent runs. |
| D-107 | Completion rate uses closed runs only and shows `—` when none is closed. |
| D-108 | Sections are tables and lists with fixed orders; no charts or sorting controls. |
| D-109 | Recent activity is the five runs with the latest start dates. |

## 5. Risks and mitigations

- **Derivation drifting from the stored model.** Aspect is mutable per player and may change
  between scenarios; the dashboard must count the currently stored value only. Test that no
  historical reconstruction is attempted.
- **Unknown campaigns.** They must collapse into one campaign row and one recent-activity label
  while counting as one started campaign. Assert both the row and the summary count.
- **Percentage rounding.** Use `Math.round` and test a non-integer case (for example 2 of 3) and
  the zero-denominator case.
- **Wide tables at 320 px.** Six numeric columns do not fit; wrap each table in a labelled,
  keyboard-focusable scroll region and test the page itself does not scroll horizontally.
- **Menu availability flip.** The menu currently derives availability from the handler; adding
  the last handler must remove every `Próximamente` status, and existing tests that assert the
  disabled state must be rewritten rather than deleted.
- **Repeated activation.** The statistics view mounts synchronously while it loads; guard the
  transition by the active view as `my-runs` does.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite.
- Reviewer pass on the final diff for security, edge cases and unnecessary complexity.
- Manual browser checks: 320/tablet/desktop widths, keyboard-only menu → statistics → menu,
  table scroll regions, screen-reader headings and headers, reload landing on the menu and
  unchanged URL/history.
