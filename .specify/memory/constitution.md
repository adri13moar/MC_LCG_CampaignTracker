# Marvel Champions LCG Campaign Tracker Constitution

## Sync Impact Report

- **Version change**: `1.0.1` → `1.1.0` (MINOR — new SOLID design principle and a feature-branch workflow rule)
- **Modified principles**: none. Principles I–V keep their normative text.
- **Added sections**: VI. SOLID Design Discipline.
- **Other changes**: Development Workflow and Quality Gates gains the per-feature branch step requested by the developer on 2026-12-15.
- **Removed sections**: none
- **Templates requiring updates**: none. Dependent templates and commands read this constitution at runtime and are not modified by an amendment.
- **Follow-up TODOs**: none

## Core Principles

### I. Architecture and Pattern Fidelity

All production code MUST respect the existing feature-based architecture and the patterns already established in the repository. Business and domain rules MUST live outside UI modules. Persistence MUST stay behind a dedicated data-access layer. Campaign and scenario definitions are static; campaign-specific behavior MUST NOT be generalized without an explicit requirement.

New structural patterns, cross-layer shortcuts, or direct storage access from UI code are prohibited unless the relevant spec records the failure of the existing pattern and the developer approves the deviation in writing. The UI MUST remain responsive and optimized for mobile use, and offline/PWA behavior MUST be preserved when technically practical.

Rationale: The project is intentionally small and the domain is rule-heavy. A stable, documented shape keeps campaign rules correct, testable, and independent of rendering.

### II. Strict Typing and Proportional Simplicity

TypeScript strictness is mandatory. The project MUST keep `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, and `noUncheckedSideEffectImports` enabled for application code. Production code MUST NOT introduce `any`, unsafe non-null assertions, or unchecked type assertions unless a spec documents the runtime constraint and the developer approves a narrowly scoped exception.

Implementations MUST be the smallest design that satisfies the accepted spec. Speculative abstractions, unused extension points, generic frameworks, and code written for hypothetical future features are prohibited. Prefer explicit, readable code and platform APIs over clever indirection.

Rationale: Strict types move campaign-rule errors to compile time; YAGNI keeps the codebase reviewable and avoids maintaining machinery the project does not need.

### III. Test-First Development (NON-NEGOTIABLE)

Test-driven development is mandatory for every production logic change. The order MUST be: failing test derived from a spec acceptance criterion, verification that it fails for the intended reason, minimal implementation, green test, then refactor. Production logic written before its test MUST be discarded and rewritten test-first.

Business logic and the data-access layer MUST have unit tests. Campaign run creation, persistence, schema evolution, and JSON import/export MUST have integration tests. Visual components are verified manually and are exempt from snapshot tests. Locate each test next to its source as `foo.test.ts`.

Rationale: Campaign rules and persisted user data are high-cost to get wrong. A red-green-refactor cycle makes behavior explicit before it becomes code and protects data across changes.

### IV. Justified Dependencies Only

Adding an external dependency is prohibited without explicit written justification and developer approval. The runtime dependency set MUST remain empty unless a spec identifies a capability that browser platform APIs cannot deliver. The current toolchain (TypeScript, Vite, Vitest, jsdom, ESLint and its plugins) is the approved development baseline; replacing or extending it MUST follow the same justification rule.

Native IndexedDB is the persistence mechanism and is accessed through the data-access layer; no external persistence library is planned. Any future persistence dependency MUST follow the justification and approval rule above. A dependency added "just in case", duplicated by another package, or unused after implementation MUST be removed.

Rationale: Dependency count is a long-term maintenance and offline-reliability cost. The project already targets modern browsers, so platform APIs are the default choice.

### V. Specification Before Code and Language Discipline

No feature or behavior may be implemented without an accepted specification in `specs/` that defines its acceptance criteria. Campaign rules come from `.sources/` and `specs/campaigns/`; when sources conflict or are ambiguous, ask the developer rather than inventing rules. The developer has final authority over business rules.

All technical documents, code identifiers, comments, test names, and commit messages MUST be written in English. Everything the player reads MUST be written in European Spanish. Transcribed values in `.sources/data/*.json` MUST NOT be translated. `npm run lint:lang` MUST pass before any documentation task is considered complete.

Rationale: Specs make intent reviewable before code exists, and the language split keeps player-facing text correct without contaminating the development artefacts.

### VI. SOLID Design Discipline

Every new or modified module MUST respect SOLID principles proportionally to the current codebase, without speculative abstractions:

- Single Responsibility: modules keep one reason to change; campaign rules stay in `domain/`, rendering in `ui/`, and persistence in `data/`.
- Open/Closed: shared modules MUST NOT branch on campaign identifiers or duplicate campaign lists; campaign behavior is added through the campaign registry or an existing contract.
- Liskov Substitution: implementations of shared contracts MUST preserve return shapes and failure semantics; unknown campaign identifiers MUST fail explicitly and MUST NOT silently inherit another campaign's rules.
- Interface Segregation: shared types and ports expose only what consumers need; campaign-specific options belong to the owning campaign descriptor.
- Dependency Inversion: domain modules MUST NOT import UI modules, persistence implementations, or browser storage APIs; static campaign catalogue modules remain data assets and MAY be imported by domain rules. Browser APIs, storage, clock, randomness, and catalog lookups that vary per test MUST be injected as ports where determinism is required, and campaign domain rules MUST return next state instead of performing persistence.

Violations discovered in existing code MUST be recorded in a specification and corrected incrementally under test-first development. This principle does not authorize generic frameworks or abstractions without current callers.

Rationale: Campaign-specific rules and shared flows grow quickly; explicit extension points keep new campaigns from editing shared engines and make contract drift visible in tests.

## Technology and Quality Constraints

- Stack: TypeScript with Vite, no UI framework. Styling uses native CSS with custom properties; Tailwind, CSS-in-JS, and equivalent styling frameworks are prohibited.
- Persistence: Local IndexedDB behind a dedicated data-access layer, with versioned JSON export/import. No backend calls for core features. User changes persist immediately; failures are explicit and transient failures retry automatically.
- Data ownership: Static campaign and scenario definitions stay immutable in source data. User data lives only in Campaign Runs. Backup import merges by Campaign Run ID and MUST validate before modifying local data.
- Validation commands (all MUST pass before work is considered complete): `npm run build`, `npm run lint`, `npm run test:ci`, and `npm run lint:lang`.
- Configuration: Strict compiler and lint settings are part of the contract. Disabling a rule to make code compile requires the same documented exception as a type escape hatch.

## Development Workflow and Quality Gates

1. Create a dedicated branch for the feature from `main` before writing its spec, plan, or code, named after the feature spec.
2. Read the relevant spec and repository conventions before changing code.
3. Write the failing test for one acceptance criterion; confirm it fails for the expected reason.
4. Implement the minimum production code that turns the test green.
5. Refactor while keeping tests green, then repeat for the next criterion.
6. Run every validation command listed above; report failures explicitly and never claim success when a check failed.
7. Record any approved architecture, type-safety, or dependency exception in the spec or plan before relying on it.

Changes that skip the test-first step, lack a spec, or introduce an unapproved dependency MUST be rejected in review. Manual verification of visual components MUST be reported separately from automated test results.

## Governance

This constitution supersedes conflicting practice in other documents. Amendments MUST be proposed with a documented rationale, derive from existing repository conventions, and be approved by the developer before they take effect. Every amendment MUST update the Sync Impact Report, state the version change, and preserve still-applicable prior rules.

Versioning follows Semantic Versioning: MAJOR for removal or incompatible redefinition of a principle, MINOR for a new principle or materially expanded guidance, and PATCH for clarifications, wording, and non-semantic refinements. The version, ratification date, and last-amended date MUST be kept in sync with the report at the top of this file.

Compliance review is required for every spec, plan, task list, and code review. Reviewers MUST verify architectural fidelity, strict typing, proven test-first evidence, and dependency justification. Deviations require an explicit, recorded exception. Runtime development guidance lives in `AGENTS.md`; dependent templates and commands read this constitution at runtime and are not modified by a constitution amendment.

**Version**: 1.1.0 | **Ratified**: 2026-09-01 | **Last Amended**: 2026-12-15
