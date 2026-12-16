# Spec 026 — SOLID Architecture Readaptation

This feature's requirements use the `F026-FR-xxx` namespace. It declares SOLID as a project rule
and refactors the existing campaign coupling so shared modules depend on explicit campaign
registration points, domain rules stay free of persistence details, and campaign-specific
behavior has one owner. It changes no campaign rule, persisted schema, player-facing text, or
dependency (D-118–D-126).

## 1. Context and objective

The codebase review found several SOLID violations concentrated around campaign wiring:

- the run detail screen branches on campaign identifiers and mixes rendering, persistence
  orchestration, message catalogues, and campaign rules;
- active campaign identifiers, scenario definitions, policies, backup validators, and run
  initializers are duplicated or hard-coded across shared modules;
- scenario policy lookup silently falls back to the strict policy for unregistered campaigns;
- campaign-010 domain code writes to the run repository, and `run-lifecycle/domain/backup.ts`
  imports a `data/` module;
- campaign-001 owns scenario definitions inside another feature, forcing cross-feature imports.

The objective is to declare SOLID principles and the per-feature branch rule in the project
guidance, then readapt the codebase in TDD blocks so adding or changing a campaign goes through a
single registry entry and shared contracts do not silently substitute other campaign behavior.

## 2. Needs

### Actors

- Developer adding a new campaign or changing existing campaign behavior.
- Reviewer checking that a change respects module boundaries and the shared contracts.
- Player whose campaign rules and persisted data must behave exactly as before.

### User stories

- **US1 (P1)**: As a developer I want SOLID principles and the feature-branch workflow written in
  `AGENTS.md` and the constitution so new code has explicit rules to follow (F026-FR-001,
  F026-FR-002).
- **US2 (P1)**: As a developer I want one campaign registry for identity, scenarios, policies,
  validators, and initializers so adding a campaign does not require editing shared branch
  chains (F026-FR-003–F026-FR-006).
- **US3 (P1)**: As a developer I want the run detail screen to delegate campaign-specific
  sections and hooks through a detail registry so the shared screen is a thin orchestrator
  (F026-FR-010–F026-FR-012).
- **US4 (P2)**: As a developer I want campaign domain code to return pure state and domain
  modules not to depend on data modules so rules remain deterministic and testable
  (F026-FR-007–F026-FR-009).

## 3. User scenarios and testing

### User Story 1 — SOLID and branching rules are declared (Priority: P1)

`AGENTS.md` and `.specify/memory/constitution.md` contain SOLID principles and a per-feature
branch rule; the documentation checks pass.

**Independent Test**: Read the architecture and branching sections and run `npm run verify:docs`.

**Acceptance scenarios**:

1. **Given** `AGENTS.md`, **When** the architecture section is read, **Then** it defines Single
   Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency
   Inversion with concrete project rules (F026-FR-001).
2. **Given** `AGENTS.md` and the constitution, **When** the workflow sections are read, **Then**
   they require one branch per feature created from `main` before the feature spec, plan, or
   code (F026-FR-002).
3. **Given** the constitution, **When** the sync impact report and version line are read,
   **Then** a MINOR version bump records the added SOLID principle and workflow change
   (F026-FR-001).

### User Story 2 — Campaign registration is centralized (Priority: P1)

Active campaign identity, scenario definitions, scenario policies, backup validators, and run
initializers are registered once and looked up by campaign identifier.

**Independent Test**: Contract tests iterate every active campaign and an unknown identifier
across the registry lookups and assert explicit results.

**Acceptance scenarios**:

1. **Given** the active campaign registry, **When** catalog selection, playable campaign
   creation, and theme lookup ask for active IDs, **Then** they derive from the same single list
   (F026-FR-003).
2. **Given** every active campaign, **When** scenario definitions are requested, **Then** the
   registry returns that campaign's ordered definitions; an unknown campaign returns `undefined`
   (F026-FR-004).
3. **Given** every active campaign, **When** its scenario policy is requested, **Then** an
   explicit policy is returned and no active campaign relies on an implicit strict fallback; an
   unknown campaign returns `undefined` or fails explicitly (F026-FR-005).
4. **Given** a run of a campaign, **When** backup validation runs, **Then** only that
   campaign's field validator is invoked; malformed fields of another campaign do not reject it
   (F026-FR-006).
5. **Given** creation input for a campaign, **When** the run is created, **Then** the registered
   initializer for that campaign runs; an unknown campaign fails explicitly (F026-FR-006).
6. **Given** a campaign with campaign-specific creation options, **When** the run creation
   screen renders and submits, **Then** the fields come from the registry descriptor, the draft
   stores them in a generic campaign-options bag, and shared creation code has no campaign-id
   branch (F026-FR-013).

### User Story 3 — Run detail delegates campaign behavior (Priority: P1)

The run detail screen uses a campaign detail extension registry for section factories, player
and scenario controls, result/retry/status hooks, save transforms, and campaign-specific error
messages.

**Independent Test**: The existing campaign run detail test suites pass unchanged in behavior,
and registry contract tests cover every active campaign plus an unknown identifier.

**Acceptance scenarios**:

1. **Given** every active campaign, **When** the detail registry is queried, **Then** it returns
   an extension entry that composes that campaign's section factory or controls (F026-FR-010).
2. **Given** an unknown campaign identifier, **When** the detail registry is queried, **Then**
   the lookup returns `undefined` and the screen fails explicitly instead of applying
   campaign-001 behavior (F026-FR-011).
3. **Given** campaign-004 mutation errors, **When** an error is reported, **Then** the message
   catalogue lives in the campaign-004 feature and the shared screen does not embed it
   (F026-FR-012).
4. **Given** the existing campaign run detail suites, **When** they run after the refactor,
   **Then** all previously asserted DOM, persistence, and message behaviors pass
   (F026-FR-010–F026-FR-012).

### User Story 4 — Domain purity and dependency direction (Priority: P2)

Campaign rules return next state; domain modules do not import data modules; campaign-001 owns
its scenario definitions.

**Independent Test**: Domain unit tests call reopen and scenario helpers without a repository,
and static import checks confirm the domain does not import `data/` or campaign-run-detail.

**Acceptance scenarios**:

1. **Given** a completed campaign-010 run, **When** the reopen rule runs, **Then** it returns the
   next run state without persisting; the screen persists it through the existing save path
   (F026-FR-007).
2. **Given** `run-lifecycle/domain/backup.ts`, **When** its imports are inspected, **Then** the
   backup codec is in the domain layer and no `data/` module is imported (F026-FR-008).
3. **Given** campaign-001 domain and UI modules, **When** their imports are inspected, **Then**
   scenario definitions come from campaign-001 and no campaign-run-detail module is imported
   (F026-FR-009).
4. **Given** the generic scenario progression module, **When** campaign-001 scenario helpers are
   searched, **Then** no campaign-001-specific wrapper remains in the shared module
   (F026-FR-009).

## 4. Functional requirements

- **F026-FR-001**: `AGENTS.md` and `.specify/memory/constitution.md` MUST declare the five SOLID
  principles with concrete project rules; the constitution version MUST be bumped as a MINOR
  amendment and its sync impact report updated.
- **F026-FR-002**: `AGENTS.md` and the constitution MUST require a feature branch created from
  `main` before the feature spec, plan, or code, named after the feature spec.
- **F026-FR-003**: `ACTIVE_CAMPAIGN_IDS` MUST have one source in the campaign registry; campaign
  selection, playable campaign creation, and campaign theme lookup MUST derive from it.
- **F026-FR-004**: Scenario definitions MUST be registered per campaign in the campaign registry;
  lookup functions MUST NOT use an if-chain and MUST return `undefined` for unknown campaigns.
- **F026-FR-005**: Scenario policies MUST be registered explicitly for every active campaign;
  lookup MUST NOT fall back silently to another campaign's policy, and callers MUST handle an
  unknown campaign explicitly.
- **F026-FR-006**: Backup field validators and run creation initializers MUST be registered per
  campaign and dispatched by `campaignId`; validators for one campaign MUST NOT run for another
  campaign's run, and creation with an unknown campaign MUST fail explicitly.
- **F026-FR-007**: Campaign-010 reopen MUST be a pure domain function returning the next run;
  persistence MUST occur through the orchestrating save path.
- **F026-FR-008**: Backup encoding, decoding, and run validation MUST live in the domain layer so
  `run-lifecycle/domain/backup.ts` does not import a data-access module; domain modules MUST NOT
  import UI or persistence implementation modules, while static campaign catalogue data assets
  remain importable by domain rules.
- **F026-FR-009**: Campaign-001 scenario definitions MUST live under the campaign-001 feature;
  campaign-001 MUST NOT import campaign-run-detail modules; the shared scenario progress module
  MUST NOT keep a campaign-001-specific wrapper.
- **F026-FR-010**: The run detail screen MUST obtain campaign sections, controls, result, retry,
  status, save, and error hooks from a campaign detail extension registry keyed by `campaignId`.
- **F026-FR-011**: The run detail screen MUST NOT apply campaign-001 behavior to an unknown
  campaign identifier; missing extension handling MUST fail explicitly.
- **F026-FR-012**: Campaign-004 error messages MUST live in the campaign-004 feature and be
  reached through the extension registry.
- **F026-FR-013**: Campaign-specific creation fields MUST be described by a per-campaign registry
  descriptor; `CreationDraft` and `CreateRunInput` MUST carry a generic campaign-options bag
  instead of campaign-named fields, and the creation screen and input mapping MUST render and map
  fields from the registry without campaign-id branches; the campaign initializer receives that
  options bag.

## 5. Key entities

- **Campaign registry**: shared lookups for active IDs, scenario definitions, scenario policies,
  backup field validators, and run creation initializers.
- **Campaign detail extension**: per-campaign composition of section factory, player/scenario
  controls, result/retry/status hooks, save transform, persistence hook, and error reporting.
- **Campaign scenario definition**: ordered scenario key and player-facing name owned by a
  campaign feature.
- **Campaign creation option descriptor**: per-campaign label, field key, default value and
  choices consumed by the shared creation screen.
- **Mutation result**: shared outcome shape returned by campaign mutation hooks.

## 6. Success criteria

- All existing automated tests pass, plus new contract tests for the campaign registry and run
  detail extension registry covering every active campaign and an unknown identifier.
- `npm run verify:docs`, `npm run build`, `npm run lint`, and `npm run test:ci` pass.
- Shared modules contain no campaign-id branch chains or duplicated active campaign lists,
  including run creation and run detail.
- No production dependency is added and no persisted schema or campaign rule changes; the
  persisted CampaignRun shape stays additive.

## 7. Assumptions

- Existing player-facing Spanish messages and campaign rules remain byte-for-byte equivalent
  in behavior.
- Existing public exports used by tests may move; tests are updated with the code.
- Feature-specific visual layout changes are not part of this refactor.

## 8. Dependencies

- Existing Vitest, jsdom, and fake-indexeddb toolchain.
- Existing campaign feature modules, run detail screen, backup codec, and run lifecycle modules.
- Decision log `specs/decisions-2026-12-15-solid.md`.

## 9. Out of scope

- Splitting every oversized campaign section module into smaller files.
- Extracting the shared serialized commit queue or unifying every legacy mutation result key.
- Reworking `App.ts` routing composition or injecting static catalogs through application deps.
- Replacing the additive persisted `CampaignRun` intersection with per-campaign discriminated
  unions; the additive storage shape stays an accepted proportional trade-off.
- Adding new campaigns, changing campaign rules, changing backup wire format or storage schema,
  or changing visual styling.

## 10. Developer decisions applied

- D-118: SOLID principles declared in `AGENTS.md` and the constitution with proportional
  application.
- D-119: One feature branch per implementation, created from `main` before spec, plan, or code.
- D-120: Campaign registry centralizes identity, scenarios, policies, validators, and
  initializers.
- D-121: Explicit policies for every active campaign; unknown campaigns do not silently fall
  back.
- D-122: Backup validation dispatches only the validator for the run's campaign; unknown
  campaigns remain governed by the known-campaign filter.
- D-123: Backup codec lives in domain; domain does not import data.
- D-124: Campaign domain rules return next state; persistence stays in the orchestrator.
- D-125: Run detail uses a campaign detail extension registry.
- D-126: Campaign-001 scenario definitions live in campaign-001; shared progress has no
  campaign-001 wrapper.
- D-127: Campaign-specific creation fields are registry descriptors; drafts and creation input
  carry a generic campaign-options bag and initializers receive it.
