# Implementation Plan: Campaign Run Selection Screen

**Branch**: `002-campaign-run-selection` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-campaign-run-selection/spec.md`

## Summary

Implement the campaign run selection screen as a feature that lists existing runs for a selected campaign and exposes new-run, duplicate, delete, and sort actions. Domain and persistence behavior is reused from `specs/004-run-lifecycle-and-backup/` and `src/features/run-lifecycle/`; this feature adds listing, sorting, loading/empty/error presentation, and UI wiring without duplicating lifecycle or backup rules.

## Technical Context

**Language/Version**: TypeScript 5.8, ES2020 target, ESNext modules (bundler resolution)

**Primary Dependencies**: Vite 7, Vitest 4, jsdom 30, ESLint 9, TypeScript ESLint 8. No UI framework and no runtime dependencies.

**Storage**: Native IndexedDB behind the existing `RunRepository`/`NotifyingRunRepository` seam from feature 004. This feature reads runs by `campaignId` and delegates mutations to existing lifecycle/backup contracts; no new persistence library.

**Testing**: Vitest + jsdom. Unit tests for run-list filtering/sorting and UI action state. Integration coverage reuses feature 004 repository behavior where needed; add only focused integration tests if new repository query behavior is introduced. Visual layout is manually verified.

**Target Platform**: Modern browsers, offline/PWA capable, mobile-first responsive UI.

**Project Type**: Single-page web application (no backend).

**Performance Goals**: No numeric performance target in spec; simple in-memory sort over runs for one campaign.

**Constraints**: Offline-first; no backend calls for core features; immediate persistence with explicit failures and retry for transient failures; European Spanish for all player-facing text. No backup-existence detection (D-11). No deep links/router (D-04 applies globally).

**Scale/Scope**: Runs for one selected campaign; expected small list, simple vertical rendering (D-17 informs 003, list remains simple here).

## Constitution Check

*GATE: Pass before implementation and re-check after design.*

| Principle | Status | Evidence |
|-----------|--------|----------|
| I. Architecture and Pattern Fidelity | PASS | Feature-based `src/features/campaign-run-selection/`; domain/sort logic separate from UI; persistence only through existing data-access layer; no campaign-rule invention. |
| II. Strict Typing and Proportional Simplicity | PASS | Reuse existing strict TS config and `CampaignRun` types; no `any`, no speculative abstractions. |
| III. Test-First Development | PASS | Every production logic task preceded by failing test; duplication/deletion error reporting covered by unit/UI tests; manual demo for responsive layout. |
| IV. Justified Dependencies Only | PASS | No new runtime or dev dependencies. |
| V. Specification Before Code and Language Discipline | PASS | Accepted spec `002-campaign-run-selection/spec.md`, decisions D-03/D-06-D-11, campaign contracts in `specs/campaigns/`; technical docs/code English, UI Spanish. |

No violation requires a Complexity Tracking entry.

## Specification Precedence

This feature follows `specs/README.md` and `specs/campaigns/README.md`:

- `specs/002-campaign-run-selection/spec.md` defines observable screen behavior (RF-001–RF-010, edge cases, scope).
- `specs/campaigns/data_spec.md` defines run/campaign data shape and field meaning (`campaignDifficulty`, `startDate`, players, aspects, status).
- `specs/004-run-lifecycle-and-backup/spec.md` defines duplicate/delete lifecycle, confirmation, persistence failures, and retry contracts; 002 must not redefine them.
- `specs/003-selection-visual/spec.md` will define appearance; this plan only covers behavior and testable UI state hooks needed by 002.

**Requirement ID mapping**: Historical feature specs use `RF-*` (001/002) and `RV-*` (003); `/speckit.analyze` examples use `FR-*`/`SC-*`. In this plan, the spec prefixes are authoritative and map 1:1 to analyzer requirement keys for traceability only. P7 (unifying the `FR-###`/`SHALL` convention) remains deferred; spec IDs are not renamed.

## Story Priority Map

The 002 spec does not label priorities explicitly; priorities are recorded here for task grouping (P7 deferred):

| Story | Spec refs | Priority | Rationale |
|---|---|---|---|
| H1 - View runs | RF-1, RF-2, RF-8 | P1 | Core screen purpose. |
| H2 - Start new run | RF-3 | P1 | Primary entry to gameplay; creation flow itself out of scope. |
| H3 - Duplicate run | RF-4, RF-10 | P1 | Existing 004 contract, high user value. |
| H4 - Delete run | RF-5, RF-9 | P1 | Destructive but required management action. |
| H5 - Sort runs | RF-6, RF-7 | P2 | Useful after list exists; independent of mutations. |

## Design Decisions

### Reuse 004 contracts

- **Duplicate**: call existing `duplicateRun` domain/service path; UI reports failure and allows retry (RF-10, FR-017 in 004). Copy semantics are owned by 004.
- **Delete**: confirmation warns action cannot be undone unless a backup exists; no runtime backup detection (RF-5, D-11). Actual deletion uses existing `deleteRun`; failure reports and retry (RF-9, FR-020 in 004).
- **Creation**: RF-3 provides a button to start a new run. The creation flow is out of scope; the action emits/navigates through a defined UI boundary without implementing creation. Boundary contract: `onCreateRun(campaignId: string): void`; no route/router is introduced (D-04).

### UI contract boundary with 003

- Feature 002 owns semantic markup, state hooks, and stable data attributes in `run-selection-screen.ts` (loading/error/empty/ready states; run cards; new-run, duplicate, delete, sort controls; modal shell hooks).
- Feature 003 owns CSS classes, theme tokens, visual states, focus affordances, and hit-target separation in campaign CSS/manual checks.
- 003 consumes 002's stable hooks/data attributes; it must not introduce independent navigation behavior. If a new state hook is needed, add it in 002 first and reference it from 003.

### Run list behavior

- Filter runs by selected `campaignId`.
- Display `startDate`, `playerCount`, hero names, aspects, `campaignDifficulty` (RF-2, D-06) and the completed-scenario count defined by `specs/024-run-progress-summary/spec.md`.
- Sort by `playerCount`, `startDate`, `aspect`, or `hero` (RF-6, D-07). Default direction descending (RF-7, D-08).
  - `playerCount`: numeric compare.
  - `startDate`: ISO `YYYY-MM-DD` string compare (lexicographic equals chronological).
  - `hero`: `players[0]?.heroeName ?? ""`, compared with `localeCompare` using `'es'`, `{ sensitivity: 'base', numeric: true }`; missing value sorts last.
  - `aspect`: `players[0]?.aspect ?? ""`, mapped to ES display label for comparison, same locale options; missing value sorts last.
  - Ascending toggle inverts the comparator result; ties preserve original repository order.
- Loading state shows skeleton placeholders (D-03). Load failure keeps retry error state.
- Empty state shows `Aún no hay partidas` and prominent `Nueva partida` (RF-8, D-09). After deleting last run, stay on screen and show empty state (D-10).

### Data access

Add a narrow read query for runs by campaign if not present, implemented in data layer and covered by tests. Avoid loading unrelated campaign data into UI components.

## Project Structure

### Documentation (this feature)

```text
specs/002-campaign-run-selection/
├── spec.md
├── clarification.md
├── plan.md
└── tasks.md
```

### Source Code (repository root)

```text
src/features/
├── run-lifecycle/                     # Existing 004 contracts (reuse)
│   ├── domain/
│   ├── data/
│   └── ui/
└── campaign-run-selection/
    ├── domain/
    │   ├── run-list.ts                # Filter/sort/presentation model
    │   └── run-list.test.ts
    ├── data/
    │   ├── campaign-run-list-repository.ts      # Narrow read query by campaignId
    │   └── campaign-run-list-repository.test.ts # Only if new behavior added
    ├── ui/
    │   ├── run-selection-screen.ts    # Screen state/render/actions wiring
    │   ├── run-selection-screen.test.ts
    │   └── run-selection.manual-check.md
    └── index.ts                       # Public feature entry, if needed
```

**Structure Decision**: Add one feature folder that depends on `run-lifecycle` domain/data contracts through explicit imports. No UI framework components are assumed; UI modules expose state/render helpers testable under jsdom. Exact file names may be adjusted during implementation to match existing conventions, but domain/data/ui separation is mandatory.

## Complexity Tracking

No constitution violations. This section remains empty.

## Implementation Verification

This section records scope verification after implementation. It does not reinterpret the
historical requirements above.

- **No campaign rules invented**: the feature imports only `duplicateRun` and `deleteRun`
  from `src/features/run-lifecycle/domain/lifecycle.ts` for mutations. It adds no scenario,
  status, progress, or campaign-specific rule logic. Sorting, filtering and presentation are
  generic to the campaign run common data contract.
- **004 contracts reused**: duplication copy semantics, deletion, confirmation warning and
  persistence failure reporting remain owned by feature 004. This screen adds observable
  retry states and refresh behavior only.
- **Scope exclusions preserved**: `009-civil-war` and `102-synthezoid-smackdown` remain out of
  scope; `101-mojomania` remains blocked. Run creation, run detail/gameplay and run editing
  are not implemented here. `onCreateRun(campaignId)` and `onEnterRun(run)` are callbacks for
  other features, not flows inside this one.
- **Deferred analyzer priorities unchanged**: P7 (`FR-###`/`SHALL` convention) and P8 (local
  ignored feature pointer) remain documented priorities; no historical spec identifier was
  renamed to close them.
- **Evidence**: 31 feature tests pass; the full suite, build, ESLint and document-language
  check pass. Visual layout and touch targets are recorded in
  `src/features/campaign-run-selection/ui/run-selection.manual-check.md` for manual review.
- **Post-implementation analysis**: `/speckit.analyze` for 002 found no CRITICAL, HIGH,
  MEDIUM or LOW findings across `spec.md`, `plan.md` and `tasks.md`. Constrained-field checks
  were not applicable because this feature has no `data-model.md`. A compliance cross-check
  removed unnecessary type assertions from the screen state before closing.
