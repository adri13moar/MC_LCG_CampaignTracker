# Implementation Plan: Campaign Run Lifecycle & Backup/Import

**Branch**: `004-run-lifecycle-and-backup` | **Date**: 2026-11-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/004-run-lifecycle-and-backup/spec.md`

## Summary

Implement the run lifecycle and backup/import contracts defined in `spec.md` as
test-first domain logic behind a dedicated data-access layer. UI actions delegate to
domain functions and never decide persistence rules. Persistence uses the native
IndexedDB API behind a dedicated data-access layer; no runtime dependency is added.

## Technical Context

**Language/Version**: TypeScript 5.8, ES2020 target, ESNext modules (bundler resolution)

**Primary Dependencies**: Vite 7, Vitest 4, jsdom 30, ESLint 9, TypeScript ESLint 8.
No UI framework and no runtime dependencies.

**Storage**: Native IndexedDB (platform API) behind a dedicated data-access layer. The
adapter exposes only `open/migrate`, `get`, `getAll`, `put`, and `delete`; an in-memory
adapter remains the test double. Schema upgrades run inside `onupgradeneeded` so data
is preserved. See "Persistence Decision" below.

**Testing**: Vitest + jsdom. Unit tests for domain and data-access logic; integration
tests for creation→persistence, schema evolution, export/import roundtrip, and
multi-tab synchronization. jsdom has no IndexedDB, so the integration tests use
`fake-indexeddb` as a development-only dependency; its justification is recorded in
"Persistence Decision" and its addition is task T038.

**Target Platform**: Modern browsers, offline/PWA capable, mobile-first responsive UI

**Project Type**: Single-page web application (no backend)

**Performance Goals**: No numeric target is defined in the spec; no buildable performance
work is in scope for this feature.

**Constraints**: Offline-first; no backend calls for core features; immediate persistence
with explicit failures and automatic retry of transient failures; versioned JSON backup
independent from internal storage schema; import validates before mutating local data;
multi-tab consistency; European Spanish for all player-facing text.

**Scale/Scope**: All campaign runs of all defined campaigns; 12 campaign definitions;
one versioned backup format shared by every campaign.

## Constitution Check

*GATE: passes before and after design; re-check before implementation.*

| Principle | Status | Evidence |
|-----------|--------|----------|
| I. Architecture and Pattern Fidelity | PASS | Feature-based `src/features/run-lifecycle/` layout; domain rules separate from UI; storage accessible only through the data-access layer. |
| II. Strict Typing and Proportional Simplicity | PASS | Existing `strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax`, and `noUncheckedSideEffectImports` flags stay enabled; no speculative abstraction or new dependency. |
| III. Test-First Development | PASS | Every implementation task is preceded by a failing test task; SC-001 requires tests before production logic, and SC-009/SC-010 add the mandated creation, persistence and schema-evolution integration tests. |
| IV. Justified Dependencies Only | PASS | Native platform IndexedDB selected; no runtime dependency added. The only new package is the development-only `fake-indexeddb`, justified in "Persistence Decision" and tracked by T038. |
| V. Specification Before Code and Language Discipline | PASS | This feature has an accepted spec with FR-001–FR-033 and SC-001–SC-010; technical documents in English, player-facing text in European Spanish. |

No violation requires a Complexity Tracking entry.

## Persistence Decision

The storage mechanism is the native IndexedDB API, not an external persistence library.
Browser platform APIs already provide every capability the feature needs (CRUD by key,
transactions, versioned upgrades, structured-clone storage), and the operating scale is
small: one object per campaign run, with no relationships or complex queries. A library
would add a runtime dependency and bundle weight without adding required capability.
This follows Constitution IV, which makes platform APIs the default and requires an
empty runtime dependency set unless the browser cannot deliver the capability.

Consequences accepted for this choice:

- The adapter wrapper is hand-written and limited to five operations; each resolves on
  `transaction.oncomplete` and rejects on `onerror`/`onabort`. No `await` is placed
  between IndexedDB requests inside one transaction.
- Schema evolution is an ordered `oldVersion` switch inside `onupgradeneeded`, executed
  in the same upgrade transaction, and covered by SC-010.
- Cross-tab propagation is not solved by IndexedDB itself. A `BroadcastChannel`-based
  `TabSync` in the data layer publishes after every successful mutation and is covered
  by SC-006. Neither Dexie nor IndexedDB provides this without an explicit mechanism.

`fake-indexeddb` is a **development-only** dependency (installed as `^6.2.8` under
`devDependencies`) because jsdom does not implement IndexedDB; without it the mandated
persistence and migration integration tests cannot run in CI. The developer approved it
on 2026-11-20 with the condition that it stays out of published output. `npm run build`
was run and `dist/` contains no reference to it; the runtime dependency set remains empty.
Its addition is task T038.

Constitution IV was amended to v1.0.1 on 2026-11-20 to remove the stale sentence naming
Dexie as the planned library and to state that native IndexedDB is the persistence
mechanism. The normative dependency rule is unchanged and fully honored here.

## Status Transition Decision

The common transition table is trigger-aware: users may request `ABANDONED` and
reversion to `IN_PROGRESS`; `COMPLETED` and `LOST` are produced only by
campaign-specific rules (`AGENTS.md`, "Campaign Run"). Direct transitions
between terminal states are invalid, and `changeStatus` rejects them. This
decision (developer, 2026-11-20) resolves the former conflict between
`specs/campaigns/data_spec.md` and this feature's contract.

## Project Structure

### Documentation (this feature)

```text
specs/004-run-lifecycle-and-backup/
├── spec.md              # Accepted functional specification (FR-/SC- identifiers)
├── plan.md              # This file (/speckit.plan output)
└── tasks.md             # /speckit.tasks output
```

Optional design artifacts (`research.md`, `data-model.md`, `quickstart.md`, `contracts/`)
are not generated for this pilot: `/speckit.analyze` does not require them, and the
canonical data contract remains `specs/campaigns/data_spec.md`.

### Source Code (repository root)

```text
src/
├── main.ts
├── App.ts
├── index.css
└── features/
    └── run-lifecycle/
        ├── domain/
        │   ├── campaign-run.ts
        │   ├── lifecycle.ts
        │   ├── backup.ts
        │   └── *.test.ts
        ├── data/
        │   ├── run-repository.ts
        │   ├── indexeddb-run-repository.ts
        │   ├── indexeddb-migrations.ts
        │   ├── notifying-run-repository.ts
        │   ├── tab-sync.ts
        │   ├── backup-codec.ts
        │   ├── *.test.ts
        │   └── *.integration.test.ts
        └── ui/
            ├── run-actions.ts
            ├── backup-actions.ts
            └── *.manual-check.md
```

**Structure Decision**: Extend the existing single-project Vite layout with one
feature directory. Domain modules own lifecycle and backup rules; data modules own
storage, schema upgrades, tab notifications and JSON serialization; UI modules only
dispatch actions and render state. Tests are co-located as `foo.test.ts` per the project
convention, with integration tests named `*.integration.test.ts` beside the adapter they
exercise. Manual visual verification is recorded in the feature's UI directory rather
than as snapshot tests.

## Complexity Tracking

No constitution violations. This section remains empty.
