# Implementation Plan — Spec 032

## 1. Technical approach

### Technical context

TypeScript with strict compiler settings, Vite, native CSS tokens, IndexedDB through the existing
data-access layer and Vitest + jsdom. No runtime dependency is added. The change touches three
layers: a new pure domain policy module, the persisted player/run/backup/IndexedDB contracts, and
the UI screens that select, edit and display aspects. Tests are co-located and use the existing
in-memory repository, fake IndexedDB and screen mounting patterns.

### Constitution check

PASS. The hero aspect policy is domain-only and does not import UI or storage modules. The shared
UI consumes the policy instead of branching on hero identifiers. Persistence changes stay behind
the data layer and a versioned IndexedDB upgrade transaction. No dependency or unsafe type escape
is introduced. Specs and developer decisions are recorded before implementation.

1. Add `hero-aspect-policy` in the run-lifecycle domain with explicit `ADWA`/`SPWO` overrides,
   default single behaviour, validation helpers and `Multiaspect`/`Multiaspecto` names
   (F032-FR-001, 002, 015).
2. Change `PlayerData` to `aspects: HeroAspect[]`, add canonical ordering and update creation,
   validation, backup, run-ID, counter and lifecycle flows (F032-FR-003, 010, 011, 012, 015).
3. Add a pure legacy player converter shared by the IndexedDB v3→v4 upgrade and the backup v1→v2
   decoder, preserving ordinary and Spiderwoman aspects and dropping Adam Warlock's obsolete
   aspect (F032-FR-011, 012).
4. Render hero-specific aspect controls in creation and run detail, including reset-on-hero-change
   and distinct-pair validation (F032-FR-004, 005, 006, 008, 009).
5. Render shared aspect chips in run cards: single, purple multiaspect tag and diagonal split
   chip, with shared tokens and theme visual (F032-FR-007, 014).
6. Flatten aspect lists in filters, run-list projection and statistics (F032-FR-013).

## 2. File layout

- `src/features/run-lifecycle/domain/hero-aspect-policy.ts` — hero policy registry, multiaspect
  names, policy validation and canonical aspect ordering.
- `src/features/run-lifecycle/domain/hero-aspect-policy.test.ts` — policy coverage across the
  hero catalog, validation and ordering tests.
- `src/features/run-lifecycle/domain/legacy-aspect-migration.ts` — pure conversion of legacy
  `aspect` player/run records.
- `src/features/run-lifecycle/domain/legacy-aspect-migration.test.ts` — conversion tests.
- `src/features/run-lifecycle/domain/campaign-run.ts` — `PlayerData.aspects` and validation.
- `src/features/run-lifecycle/domain/run-id.ts` — `MULTIASPECT` run-ID segment.
- `src/features/run-lifecycle/domain/lifecycle.ts` — resolve first-player run-ID aspect.
- `src/features/run-lifecycle/data/run-id-counter.ts` — counter keys accept the run-ID aspect.
- `src/features/run-lifecycle/domain/backup-codec.ts` — schema v2, v1 conversion, player validation.
- `src/features/run-lifecycle/data/indexeddb-migrations.ts` — storage version 4 conversion.
- `src/features/run-lifecycle/data/migrations.integration.test.ts` — v3→v4 migration coverage.
- `src/features/run-lifecycle/domain/run-filters.ts` — match any stored aspect.
- `src/features/campaign-run-selection/domain/run-list.ts` — flatten player aspects.
- `src/features/run-lifecycle/ui/aspect-options.ts` — shared catalog-ordered aspect option population.
- `src/features/run-lifecycle/ui/aspect-chip.ts` — shared chip renderer.
- `src/features/run-lifecycle/ui/aspect-chip.test.ts` — chip variants and labels.
- `src/features/run-lifecycle/ui/run-filter-panel.ts` — five-option label source unchanged,
  multiaspect remains excluded.
- `src/features/campaign-run-creation/domain/creation-form.ts` — draft secondary aspect,
  policy validation and create input.
- `src/features/campaign-run-creation/ui/run-creation-screen.ts` — hero-aware aspect controls.
- `src/features/campaign-run-creation/ui/run-creation.css` — multiaspect tag layout if needed.
- `src/features/campaign-run-detail/domain/scenario-progress.ts` — `setPlayerAspects`.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — hero-aware aspect controls.
- `src/features/campaign-run-selection/ui/run-selection-screen.ts` — shared chip usage and list
  projection.
- `src/features/my-runs/ui/my-runs-screen.ts` — shared chip usage.
- `src/features/campaign-run-selection/ui/campaign-run-selection.css` — chip variants.
- `src/features/statistics/domain/statistics.ts` — flattened aspect counts.
- `src/features/shared-theme/styles/tokens.css` — `--aspect-multiaspect` token.
- `src/features/shared-theme/theme/campaign-theme.ts` — multiaspect visual.
- `src/dev/seed-run.ts` — seeded run shape if affected.
- `specs/032-hero-aspect-exceptions/spec.md`, `specs/032-hero-aspect-exceptions/plan.md`,
  `specs/032-hero-aspect-exceptions/tasks.md` — specification artifacts.
- `specs/decisions-2026-12-18-hero-aspect-exceptions.md` — decision log.
- Existing affected tests and fixtures — updated from `aspect` to `aspects` and extended for the
  new acceptance scenarios.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Hero aspect policy and visual tokens

- Test policy resolution, exception coverage across the hero catalog, multiaspect names,
  validation and canonical ordering.
- Implement the policy module and add the purple token/theme visual.

### Block 2 — Persisted model, run ID, backup and IndexedDB migration

- Test `aspects` validation, run-ID formatting/parsing with `MULTIASPECT`, counter observation,
  legacy conversion, backup v1→v2 import/export and IndexedDB v3→v4 migration.
- Implement the data model changes, shared converter, backup schema v2 and migration v4.

### Block 3 — Creation screen and form

- Test standard, Adam Warlock and Spiderwoman creation flows, reset on hero change, missing and
  duplicate pair errors, and stored aspects.
- Implement creation draft validation, input mapping, dynamic controls and tag rendering.

### Block 4 — Run detail aspect editing

- Test single, Adam Warlock, Spiderwoman and read-only terminal panels, including invalid
  duplicate edits.
- Implement hero-policy player controls and `setPlayerAspects`.

### Block 5 — Chips, lists, filters and statistics

- Test shared chips for single, multiaspect and dual players, run-card rendering in both list
  screens, filtering by either Spiderwoman aspect and statistics counting both.
- Implement shared chip rendering, theme visual wiring, filter and statistics flattening.

### Block 6 — Documentation and full verification

- Update normative specs, feature index and tasks checkboxes.
- Run `npm run verify:docs`, `npm run build`, `npm run lint`, `npm run test:ci` and manual visual
  checks.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-155 | Use `aspects: HeroAspect[]`, the hero policy registry, IndexedDB v4 and backup v2. |
| D-156 | Keep multiaspect out of filter/stat options and flatten Spiderwoman aspects into both. |
| D-157 | Hero-aware creation/detail controls; retain aspect editing in run detail. |
| D-158 | Add `Multiaspect`/`Multiaspecto` names, purple token and diagonal split chip. |
| D-159 | Reset aspects on hero change and store pairs in catalog order. |
| D-160 | Share legacy conversion between IndexedDB and backup v1 import. |

## 5. Risks and mitigations

- **Migration data loss.** The pure legacy converter is unit-tested for normal, Adam Warlock,
  Spiderwoman and malformed records; an integration test opens a real v3 database and verifies
  the v4 records keep every unrelated field.
- **Run-ID or counter collisions.** Extend parser/formatter tests and counter observation tests;
  existing five-aspect IDs stay accepted and single-aspect runs keep their segment.
- **Invalid dual-aspect UI state.** Domain validation rejects non-distinct pairs before writes;
  UI tests assert no repository write occurs and the error message is shown.
- **Token linting and contrast.** The purple token is declared in the shared tokens stylesheet
  and all chip backgrounds reference declared tokens only; manual visual checks confirm readable
  labels on both chip types.
- **Wide test-fixture churn.** Update fixtures centrally first, then compile-driven fixes; run
  the full Vitest suite before closure.
- **Legacy Spiderwoman pair.** One-aspect legacy runs remain readable and importable while
  creation and edits require two distinct aspects; this is covered by explicit tests and D-160.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new suites and affected existing tests.
- Manual browser checks for the creation screen (Adam Warlock and Spiderwoman), run detail edit
  controls, and purple/split chips at mobile and desktop widths.
