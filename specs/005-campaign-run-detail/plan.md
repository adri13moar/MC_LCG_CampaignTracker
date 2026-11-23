# Implementation Plan: Campaign Run Detail (The Rise of Red Skull)

**Branch**: `005-campaign-run-detail` | **Date**: 2026-11-23 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/005-campaign-run-detail/spec.md`

## Summary

Implement the first run detail screen for campaign `001` as a vertical slice. Scenario
progression, Expert HP rules, and stored notes go into a new feature's domain layer;
IndexedDB, lifecycle, retry, and tab synchronization stay in the existing
`run-lifecycle` data layer. A minimal in-memory app shell replaces the `App()` stub so
that `Entrar` opens the detail view and `Volver` returns to the run list without a
router or URL state. The development preview gains a run-detail scenario for manual
verification.

## Technical Context

**Language/Version**: TypeScript 5.8, ES2020 target, ESNext modules (bundler resolution)

**Primary Dependencies**: Vite 7, Vitest 4, jsdom 30, ESLint 9, TypeScript ESLint 8.
No UI framework, no runtime dependencies.

**Storage**: Existing native IndexedDB adapter behind `RunRepository`. This feature
adds one optional field, `CampaignRun.notes`, and updates the backup validator to accept
it. No schema version bump is needed because the field is optional and absent data
remains valid.

**Testing**: Vitest + jsdom. Unit tests for progression/HP/aspect/notes rules and
catalog lookup; data validation tests for notes in backup codec; UI tests for state
rendering and callbacks; integration test for save/reload/tab-sync behavior. Visual
layout is verified manually in the preview, not by snapshots.

**Target Platform**: Modern browsers, offline/PWA capable, mobile-first responsive UI

**Project Type**: Single-page web application (no backend)

**Performance Goals**: No numeric target in the spec; the screen handles at most five
scenarios and four players.

**Constraints**: Spec-before-code and TDD are non-negotiable. Domain rules must not
live in UI modules. No new runtime dependency. All player-facing text in European
Spanish. Reuse Spec 003 theme tokens and Spec 004 persistence, lifecycle, retry, and
tab sync. No router or deep links (D-20).

**Scale/Scope**: One campaign (`001`), five scenarios, 1–4 players, three screens in
ephemeral navigation state.

## Constitution Check

*GATE: passes before and after design; re-check before implementation.*

| Principle | Status | Evidence |
|---|---|---|
| I. Architecture and Pattern Fidelity | PASS | New `src/features/campaign-run-detail/` follows the existing feature layout; rules stay in `domain/`, static hero data in `data/`, rendering in `ui/`; storage remains behind `RunRepository`. |
| II. Strict Typing and Proportional Simplicity | PASS | Existing strict compiler flags remain; no `any`, no speculative abstraction, no new dependency. App shell state is a small discriminated union. |
| III. Test-First Development | PASS | Each implementation task is preceded by a failing test task derived from an acceptance scenario; UI layout is exempt from snapshots and checked manually. |
| IV. Justified Dependencies Only | PASS | Only existing toolchain and platform APIs are used. |
| V. Specification Before Code and Language Discipline | PASS | Spec 005 and D-19–D-23 are accepted; technical documents/code English, player-facing text Spanish. |

No violation requires a Complexity Tracking entry.

## Design Decisions

### Domain boundary

`src/features/campaign-run-detail/domain/scenario-progress.ts` owns all newly specified
observable rules:

- ordered 001 scenario keys and Spanish labels from the transcribed campaign data;
- `CURRENT → SUCCESSFUL` progression, last-scenario completion, and
  `scenario5 + EXPERT → LOST`;
- Expert HP capping, ending-HP capture, and carry-over initialization;
- notes length validation and aspect edits.

Each operation is a pure function returning a cloned `CampaignRun` or a typed error.
UI code calls these functions and passes the result to the existing repository; it does
not decide progression or HP semantics.

### Hero data

The hero catalog is static and already transcribed at
`.sources/data/superheroes/superheroesData.json`. To keep `tsconfig` unchanged, the
implementation exposes an equivalent typed TS module under the new feature's `data/`
directory. `heroeId` stays the lookup key; `heroePrintedHp` is read live and never
persisted in the run.

### App shell

`App()` becomes a small state machine with three views: campaign selection, run
selection, and run detail. State holds only `campaignId` and `runId`; no history entry
or URL is written. `onSelectCampaign`, `onEnterRun`, and `Volver` are the only
transitions. `onCreateRun` remains a no-op callback because run creation is still out
of scope. Dependencies are injectable with production defaults so the state machine is
testable without IndexedDB or confirmation dialogs.

### Preview

`src/dev/preview.ts` gains `Run detail — normal` and `Run detail — Expert` scenarios
seeded from existing fixtures. The page stays development-only and excluded from the
production build.

### Artifact scope

Following the precedent of Spec 004, optional `research.md`, `data-model.md`,
`contracts/`, and `quickstart.md` artifacts are not generated. The canonical data
contract remains `specs/campaigns/data_spec.md`; this plan and `tasks.md` are the
implementation design.

## Project Structure

### Documentation (this feature)

```text
specs/005-campaign-run-detail/
├── spec.md
├── checklists/requirements.md
├── plan.md              # This file
└── tasks.md             # /speckit.tasks output
```

### Source Code (repository root)

```text
src/
├── App.ts                         # In-memory shell: selection → run selection → detail
├── App.test.ts
├── main.ts                        # Imports the new detail CSS
├── dev/preview.ts                 # Two new run-detail preview scenarios
└── features/
    └── campaign-run-detail/
        ├── data/
        │   ├── hero-catalog.ts
        │   └── hero-catalog.test.ts
        ├── domain/
        │   ├── campaign-001-scenarios.ts
        │   ├── scenario-progress.ts
        │   └── *.test.ts
        └── ui/
            ├── run-detail-screen.ts
            ├── run-detail-screen.test.ts
            ├── run-detail.css
            └── run-detail.manual-check.md

src/features/run-lifecycle/
├── domain/campaign-run.ts         # Adds optional `notes`
└── data/backup-codec.ts           # Accepts and validates `notes`
```

**Structure Decision**: Extend the existing single-project Vite layout with one feature
directory and two small edits to the existing run-lifecycle contracts. Tests are
co-located as `foo.test.ts`; integration tests use `*.integration.test.ts`. Manual
visual evidence is recorded beside the UI module.

## Complexity Tracking

No constitution violations. This section remains empty.
