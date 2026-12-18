# TDD Tasks — Spec 032

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Hero aspect policy and visual tokens (F032-FR-001–F032-FR-002, F032-FR-014)

- [x] T001 `[R]` Test policy resolution, coverage across `HERO_CATALOG`, validation and canonical ordering in `src/features/run-lifecycle/domain/hero-aspect-policy.test.ts`.
- [x] T002 `[G]` Implement `src/features/run-lifecycle/domain/hero-aspect-policy.ts`.
- [x] T003 `[R]` Test the multiaspect visual and theme token expectation in `src/features/shared-theme/theme/campaign-theme.test.ts`.
- [x] T004 `[G]` Add `--aspect-multiaspect` to `src/features/shared-theme/styles/tokens.css` and the visual to `src/features/shared-theme/theme/campaign-theme.ts`.
- [x] T005 `[V]` Run the policy and theme suites.

## Block 2 — Persisted model, run ID, backup and IndexedDB migration (F032-FR-003, F032-FR-010–F032-FR-012, F032-FR-015)

- [x] T006 `[R]` Test `aspects` creation validation and player fixtures in `src/features/run-lifecycle/domain/campaign-run.test.ts` and `src/features/run-lifecycle/domain/test-fixtures.ts`.
- [x] T007 `[G]` Update `PlayerData`, `collectCreateRunErrors` and shared fixtures to `aspects`.
- [x] T008 `[R]` Test `MULTIASPECT` formatting/parsing and counter keys/observation in `src/features/run-lifecycle/domain/run-id.test.ts` and `src/features/run-lifecycle/data/run-id-counter.test.ts`.
- [x] T009 `[G]` Extend `run-id.ts`, `run-id-counter.ts` and `lifecycle.ts` with resolved run-ID aspects.
- [x] T010 `[R]` Test legacy player/run conversion in `src/features/run-lifecycle/domain/legacy-aspect-migration.test.ts`.
- [x] T011 `[G]` Implement the pure legacy converter.
- [x] T012 `[R]` Test backup schema v2 export, v1 conversion, validation and invalid-run discard in `src/features/run-lifecycle/domain/backup-codec.test.ts` and backup integration tests.
- [x] T013 `[G]` Implement backup v2 with v1 conversion in `backup-codec.ts`.
- [x] T014 `[R]` Test IndexedDB v3→v4 migration in `src/features/run-lifecycle/data/migrations.integration.test.ts`.
- [x] T015 `[G]` Implement storage version 4 migration in `indexeddb-migrations.ts`.
- [x] T016 `[V]` Run run-lifecycle, backup and migration suites.

## Block 3 — Creation screen and form (F032-FR-004–F032-FR-006, F032-FR-015)

- [x] T017 `[R]` Test creation draft validation/mapping for normal, Adam Warlock, Spiderwoman, missing and duplicate aspects and canonical order in `src/features/campaign-run-creation/domain/creation-form.test.ts`.
- [x] T018 `[G]` Implement `secondaryAspect`, policy validation and `aspects` mapping in `creation-form.ts`.
- [x] T019 `[R]` Test creation screen hero-specific controls, reset on hero change, errors and submit persistence in `src/features/campaign-run-creation/ui/run-creation-screen.test.ts`.
- [x] T020 `[G]` Implement dynamic aspect controls and validation rendering in `run-creation-screen.ts` and any needed styles.
- [x] T021 `[V]` Run creation suites and update shared creation fixtures.

## Block 4 — Run detail aspect editing (F032-FR-008–F032-FR-009)

- [x] T022 `[R]` Test `setPlayerAspects` for normal, Adam Warlock, Spiderwoman, duplicates and legacy single pair in `src/features/campaign-run-detail/domain/scenario-progress.test.ts`.
- [x] T023 `[G]` Implement `setPlayerAspects` with policy validation in `scenario-progress.ts`.
- [x] T024 `[R]` Test detail player panels for all policies, disabled terminal controls and invalid duplicate edits in run-detail screen tests.
- [x] T025 `[G]` Implement hero-aware player aspect controls and error handling in `run-detail-screen.ts`.
- [x] T026 `[V]` Run run-detail domain/UI suites.

## Block 5 — Chips, lists, filters and statistics (F032-FR-007, F032-FR-013)

- [x] T027 `[R]` Test shared chip rendering for single, multiaspect, dual and legacy single-aspect cases in `src/features/run-lifecycle/ui/aspect-chip.test.ts`.
- [x] T028 `[G]` Implement shared chip helper and chip CSS variants.
- [x] T029 `[R]` Test run-list and `Mis partidas` chip output in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` and `src/features/my-runs/ui/my-runs-screen.test.ts`.
- [x] T030 `[G]` Use the shared chip helper in both list screens and update run-list projection.
- [x] T031 `[R]` Test filter/statistics behavior for Spiderwoman and Adam Warlock in `src/features/run-lifecycle/domain/run-filters.test.ts`, `src/features/statistics/domain/statistics.test.ts` and affected UI tests.
- [x] T032 `[G]` Flatten player aspects in filters, run-list and statistics.
- [x] T033 `[V]` Run list, filter and statistics suites and update fixtures/seed data.

## Block 6 — Documentation and validation (F032-FR-001–F032-FR-015)

- [x] T034 `[V]` Update `specs/campaigns/data_spec.md`, `specs/003-selection-visual/spec.md`, `specs/012-campaign-run-creation/spec.md`, `specs/004-run-lifecycle-and-backup/spec.md`, `specs/README.md` and check off this task list.
- [x] T035 `[V]` Run `npm run verify:docs`.
- [x] T036 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`.
- [x] T037 `[V]` Run manual browser checks for creation, detail editing, purple/split chips and mobile layout.
