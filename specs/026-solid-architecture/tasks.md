# TDD Tasks — Spec 026

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — SOLID declaration, branching rule and spec artifacts (F026-FR-001, F026-FR-002)

- [x] T001 `[G]` Declare SOLID principles in `AGENTS.md` and add Principle VI to `.specify/memory/constitution.md` with the MINOR version bump and sync impact report.
- [x] T002 `[G]` Document the per-feature branch rule in `AGENTS.md` and the constitution workflow, and create branch `026-solid-architecture` from `main`.
- [x] T003 `[G]` Create `specs/026-solid-architecture/spec.md`, `plan.md`, `tasks.md`, and `specs/decisions-2026-12-15-solid.md`.
- [x] T004 `[V]` Register feature 026 in `specs/README.md`, then run `npm run verify:docs`.

## Block 2 — Campaign registry (F026-FR-003–F026-FR-006)

- [x] T005 `[R]` Create `src/features/campaign-registry/domain/campaign-registry.test.ts` asserting the single active campaign ID list, scenario definitions for every active campaign and unknown lookup `undefined`, explicit scenario policy for every active campaign and unknown lookup, per-campaign backup validator dispatch, and per-campaign run initializer dispatch with unknown campaign failure; confirm tests fail before implementation.
- [x] T006 `[G]` Implement `campaign-ids.ts`, `campaign-scenarios.ts`, and `campaign-policies.ts` under `src/features/campaign-registry/domain/`, with explicit policy entries for every active campaign and no silent strict fallback.
- [x] T007 `[G]` Implement `campaign-validators.ts` and `campaign-initializers.ts` under `src/features/campaign-registry/domain/`, dispatching only the registered campaign validator or initializer.
- [x] T008 `[G]` Update campaign selection, playable campaigns, and shared theme to derive active identifiers from the registry; refactor `scenario-definitions.ts` and `scenario-policies.ts` to delegate to the registry and update unknown-campaign callers.
- [x] T009 `[G]` Refactor `run-lifecycle/data/backup-codec.ts` validation to use the validator registry and `run-lifecycle/domain/lifecycle.ts` to use the initializer registry.
- [x] T010 `[V]` Run the registry, campaign selection, creation, theme, backup and lifecycle suites and confirm they pass.

## Block 3 — Domain purity and ownership (F026-FR-007–F026-FR-009)

- [x] T011 `[R]` Add a failing campaign-010 domain test asserting reopen returns the next run state without a repository; update the run detail test to assert persistence through the screen save path before implementing.
- [x] T012 `[G]` Make `reopenCampaign010Run` return the next run and update `run-detail-screen.ts` to persist it through the existing save path.
- [x] T013 `[G]` Move campaign-001 scenario definitions to `src/features/campaign-001/domain/scenarios.ts`, update campaign-001 imports, and update registry scenario imports.
- [x] T014 `[G]` Remove the campaign-001-specific `recordScenarioResult` wrapper from `scenario-progress.ts`, move its callers/tests to the generic API, and update imports.
- [x] T015 `[G]` Move `backup-codec.ts` from `run-lifecycle/data/` to `run-lifecycle/domain/`, update `backup.ts` and every import, and confirm no domain module imports a persistence implementation or UI module (static campaign catalogues remain data assets).
- [x] T016 `[V]` Run the campaign-010, campaign-001, scenario-progress, backup and data integration suites and confirm they pass.

## Block 4 — Run detail extension registry (F026-FR-010–F026-FR-012)

- [x] T017 `[R]` Create `src/features/campaign-run-detail/ui/campaign-detail-registry.test.ts` asserting an extension entry for every active campaign and `undefined` for an unknown identifier, campaign-004 error message lookup, and extension save/result hook contracts; confirm tests fail before implementation.
- [x] T018 `[G]` Move campaign-004 error messages to `src/features/campaign-004/ui/campaign-004-messages.ts` and expose them through the registry.
- [x] T019 `[G]` Implement `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` with section factories, player/scenario controls, result/retry/status hooks, save transform, persistence hook, error reporting, and dispose; add campaign-001 extension wiring.
- [x] T020 `[G]` Refactor `run-detail-screen.ts` to remove campaign-id branches and delegate to the detail registry, keeping unknown campaign behavior explicit.
- [x] T021 `[V]` Run every campaign run detail test suite and the App integration suite; update only moved imports and confirm behavior parity.

## Block 5 — Campaign-specific creation options (F026-FR-013)

- [x] T022 `[R]` Add failing contract tests in `src/features/campaign-registry/domain/campaign-creation.test.ts` for creation field descriptors on every active campaign and an unknown identifier; extend `src/features/campaign-run-creation/domain/creation-form.test.ts` and `src/features/run-lifecycle/data/creation.integration.test.ts` for the campaign-options bag and campaign-010 villain mode.
- [x] T023 `[G]` Implement `src/features/campaign-registry/domain/campaign-creation.ts` with explicit descriptors per active campaign; remove the campaign-010 fields from shared drafts/inputs and pass `campaignOptions` to initializers.
- [x] T024 `[G]` Refactor `creation-form.ts` and `run-creation-screen.ts` to render and map creation fields from registry descriptors with no campaign-id branches.
- [x] T025 `[V]` Run the campaign run creation, campaign registry, lifecycle creation, App and campaign-010 suites and confirm they pass.

## Block 6 — Validation and documentation (F026-FR-001–F026-FR-013)

- [x] T026 `[V]` Update `specs/README.md` and any affected spec/plan references to moved module paths.
- [x] T027 `[V]` Run `npm run verify:docs`.
- [x] T028 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`.
- [x] T029 `[V]` Reviewer pass on the final diff; record findings and fixes in this task file.

## Verification status

- Blocks 1–5 (T001–T025) are complete: SOLID and branch rules are declared; the campaign registry owns active IDs, scenarios, policies, validators, initializers and creation field descriptors; the backup codec and campaign-001 scenarios moved to their correct layers; run detail and run creation delegate campaign behavior through registries with explicit unknown-campaign handling.
- Block 6 (T026–T029) is complete: `specs/README.md`, the decision log and affected references are updated; `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci` (137 files / 1,400 tests) pass.
- Reviewer pass inspected the diff and reported no blocking behavior regression. Actionable cleanup fixes applied: backup codec relative import corrected inside `domain/`, import-merge known IDs now derive from `ACTIVE_CAMPAIGN_IDS`, and the run detail screen disposes its active section on definition/extension error states.
- Deeper review round covered the run detail lifecycle and the campaign section factories. Fixes applied: a `disposed` guard stops pending loads and saves from re-rendering after screen disposal; message and definition states dispose the active section centrally; the save `try` wraps only the repository call; a not-found load clears the cached run; `disposeActiveSection` clears its references before calling `dispose`, and the campaign-004 messages restore the specific texts for `FAILED_NOT_ALLOWED`, `INVALID_HP` and `UNKNOWN_HERO` with regression tests.
- Accepted low-severity review findings, left out of scope: duplicated campaign-004 scenario key literals in `scenario-controls.ts` and `frontier.ts`, a redundant catalogue lookup in campaign-001 `decision-controls.ts`, and an unreachable defensive reopen message in campaign-010 `kingpin.ts`.
