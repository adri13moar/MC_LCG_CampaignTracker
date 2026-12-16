# Implementation Plan — Spec 026

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite with Vitest + jsdom and `fake-indexeddb`. Existing feature folders
keep their ownership: campaign features keep its scenarios, validators, initializers, sections,
and player/scenario rules; a new `campaign-registry` feature owns the cross-campaign registration
and lookups for active IDs, scenario definitions, policies, validators, and initializers; the run
detail feature owns a campaign detail extension registry that composes campaign sections and
hooks for the shared screen. The backup codec moves from the run-lifecycle data layer to its
domain layer because it encodes, decodes, and validates a backup contract, not browser storage.
Every production behavior change starts with a failing test; pure refactors are covered by the
existing feature suites plus new registry contract tests written first.

### Constitution check

PASS. The change is an approved architecture/type-safe refactor spec (F026-FR-001–F026-FR-012)
recorded in `spec.md` and the decision log. It stays feature-based, introduces no runtime
dependency, preserves strict typing with no `any` or unchecked assertion, keeps persistence
behind the data-access layer, and adds tests before production changes. No visual layout change
is planned; documents and code stay English and player-facing strings stay European Spanish.

1. Declare SOLID principles in `AGENTS.md` and as Principle VI in the constitution, and add the
   per-feature branch rule to both. Satisfies F026-FR-001, F026-FR-002.
2. Create `src/features/campaign-registry/` with domain modules for active IDs, scenario
   definitions, scenario policies, field validators, and creation initializers. Existing consumers
   import the registry instead of local duplicate lists or if-chains. Satisfies
   F026-FR-003–F026-FR-006.
3. Move `campaign-001` scenario definitions into `campaign-001/domain/scenarios.ts`, remove the
   cross-feature import and the shared campaign-001 wrapper, and update scenario-progress imports
   to the generic API. Satisfies F026-FR-009.
4. Move `backup-codec.ts` from `run-lifecycle/data/` to `run-lifecycle/domain/` and update
   imports in screens, actions, tests, and the new validator registry. Confirm no domain module
   imports a persistence implementation or UI module (static campaign catalogues remain data
   assets). Satisfies F026-FR-008.
5. Make campaign-010 reopen return the next run state and persist from the run detail save path.
   Satisfies F026-FR-007.
6. Introduce `campaign-detail-registry.ts` in the run detail feature with one entry per active
   campaign that composes section creation/dispose, player and scenario controls, result/retry/
   status hooks, save transform, persistence hook, and error reporting. Move campaign-004 error
   messages into its feature and remove the campaign-id branches from `run-detail-screen.ts`.
   Satisfies F026-FR-010–F026-FR-012.
7. Add a campaign creation option registry: per-campaign creation field descriptors, generic
   `campaignOptions` bags in `CreationDraft` and `CreateRunInput`, a descriptor-driven run
   creation screen, and initializer dispatch that reads the options bag. Satisfies
   F026-FR-013.
8. Add registry contract tests that iterate every active campaign and an unknown identifier, run
   the full existing suites, update affected tests, and update `specs/README.md`, plan/tasks
   checkboxes, and implementation notes.

### Constitution exception

None required. No `any`, no unchecked assertion and no new dependency.

## 2. File layout

- `AGENTS.md` — SOLID principles and per-feature branching rule.
- `.specify/memory/constitution.md` — Principle VI and workflow branch step with MINOR bump.
- `specs/decisions-2026-12-15-solid.md` — feature 026 decisions.
- `specs/026-solid-architecture/spec.md`, `plan.md`, `tasks.md` — feature specification.
- `specs/README.md` — register feature 026.
- `src/features/campaign-registry/domain/campaign-ids.ts` — single active campaign identifier source.
- `src/features/campaign-registry/domain/campaign-scenarios.ts` — scenario definition registry and lookup.
- `src/features/campaign-registry/domain/campaign-policies.ts` — explicit scenario policies per active campaign.
- `src/features/campaign-registry/domain/campaign-validators.ts` — per-campaign backup field validators.
- `src/features/campaign-registry/domain/campaign-initializers.ts` — per-campaign run creation initializers.
- `src/features/campaign-registry/domain/campaign-creation.ts` — per-campaign creation field descriptors.
- `src/features/campaign-registry/domain/campaign-registry.test.ts` — contract tests for all lookups.
- `src/features/campaign-registry/domain/campaign-creation.test.ts` — creation descriptor contract tests.
- `src/features/campaign-selection/domain/campaign-catalog.ts` — derive active IDs from registry.
- `src/features/campaign-run-creation/domain/playable-campaigns.ts` — derive playable IDs from registry.
- `src/features/shared-theme/theme/campaign-theme.ts` — derive themed IDs from registry.
- `src/features/campaign-001/domain/scenarios.ts` — campaign-001 scenario definitions and helpers.
- `src/features/run-lifecycle/domain/backup-codec.ts` — backup encoding, decoding and validation.
- `src/features/run-lifecycle/domain/backup.ts` — use domain codec and registry validation.
- `src/features/run-lifecycle/domain/lifecycle.ts` — dispatch creation through registry initializers.
- `src/features/campaign-010/domain/kingpin.ts` — pure reopen rule.
- `src/features/campaign-run-detail/domain/scenario-progress.ts` — generic engine without campaign-001 wrapper.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` — per-campaign detail extensions.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — thin registry-driven orchestrator.
- `src/features/campaign-004/ui/campaign-004-messages.ts` — campaign-004 error message catalogue.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.test.ts` — registry contract tests.
- Existing campaign section, domain, and run detail tests — updated imports and contracts as needed.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — SOLID declaration, branching rule and spec artifacts

- Add SOLID principles and branch rule to `AGENTS.md` and the constitution; update the sync
  impact report and version; write spec, decisions, plan, tasks and README registration.
- Run `npm run verify:docs`.

### Block 2 — Campaign registry for identity, scenarios, policies, validators, initializers

- Test active IDs, scenario lookup for every active campaign plus unknown, explicit policy for
  every active campaign plus unknown, per-campaign validator dispatch, and initializer dispatch.
- Implement `campaign-registry` modules and update consumers; remove duplicated lists and
  if-chains.

### Block 3 — Domain purity and ownership

- Test campaign-010 reopen returns state without a repository and the screen still persists it.
- Test campaign-001 scenario helpers no longer require campaign-run-detail and the shared
  wrapper is gone; move scenario definitions into campaign-001.
- Move the backup codec to domain and confirm no domain-to-data import remains.
- Run affected suites.

### Block 4 — Run detail extension registry

- Test registry coverage for every active campaign, unknown `undefined`, extension behavior
  contracts, and campaign-004 message location.
- Implement the detail registry; rewire section creation, controls, rendering, result/retry/status
  hooks, save transforms, error reporting and dispose through it; move campaign-004 messages to
  its feature.
- Run the full campaign run detail suites and update tests only for moved imports.

### Block 5 — Campaign-specific creation options

- Test the creation descriptor registry for every active campaign and an unknown identifier.
- Test creation drafts and input mapping use a generic campaign-options bag; test the creation
  screen renders the registered field and persists the chosen option.
- Implement the registry descriptor, refactor the creation form/screen/lifecycle, and confirm
  existing run creation and App suites pass.

### Block 6 — Validation and documentation

- Update `specs/README.md`, `tasks.md`, and any manual or plan notes that name moved files.
- Run `npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci`.
- Run a reviewer pass on the final diff and record results in `tasks.md`.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-118 | SOLID principles declared in `AGENTS.md` and constitution with proportional scope. |
| D-119 | Feature branch `026-solid-architecture` created from `main` before spec and code. |
| D-120 | `campaign-registry` owns active IDs, scenarios, policies, validators and initializers. |
| D-121 | Explicit policy for every active campaign; unknown lookup returns `undefined` or fails. |
| D-122 | Validator dispatch by `campaignId`; unknown campaign relies on merge known-list filter. |
| D-123 | Backup codec moves to `run-lifecycle/domain/`. |
| D-124 | Campaign-010 reopen becomes pure; screen persists. |
| D-125 | Run detail uses `campaign-detail-registry.ts` extension entries. |
| D-126 | Campaign-001 owns its scenarios; shared scenario-progress drops its campaign-001 wrapper. |
| D-127 | Campaign creation fields come from registry descriptors; drafts/input use a campaign-options bag. |

## 5. Risks and mitigations

- **Import churn from moving the backup codec and campaign-001 scenarios.** Update every import
  in the same block and run the full data and campaign suites; keep exports stable where a
  thin re-export avoids unrelated test churn, then remove the re-export once all imports migrate.
- **Registry cycle risk.** `campaign-registry` may import campaign feature modules, so campaign
  features must not import the registry. Keep shared contract types in neutral modules or in the
  consuming shared feature; verify TypeScript build and tests.
- **Campaign detail behavior drift.** The existing campaign run detail suites assert DOM roles,
  disabled states, messages, and persisted runs. Refactor hook by hook, running the matching
  campaign suite after each slice; keep generic fallback explicit rather than campaign-001
  implicit.
- **Unknown campaign regressions.** Add contract tests for unknown identifiers before replacing
  fallbacks; preserve the existing import merge discard behavior for unknown campaigns.
- **Scenario policy behavior drift.** Explicitly register strict policy values for 001, 005, 006
  and 010 (the campaigns that previously relied on the fallback), then remove the silent
  fallback and verify every scenario-progress suite.
- **Snapshot-like UI fixtures hidden in tests.** Section factories and existing test helpers
  expect specific deps objects; the registry adapters preserve those argument shapes so existing
  tests remain valid.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including new registry contract tests and all affected
  campaign, run detail, backup and lifecycle suites.
- Reviewer pass on the final diff for SOLID compliance, regressions and unnecessary complexity.
