# Tasks: Campaign Run Detail (The Rise of Red Skull)

**Input**: Design documents from `specs/005-campaign-run-detail/`

**Prerequisites**: [plan.md](./plan.md), [spec.md](./spec.md)

**Tests**: Required by SC-001. Every test task MUST be written first and confirmed failing for the intended reason before its paired implementation task.

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Create the feature skeleton without changing behavior.

- [x] T001 Create `src/features/campaign-run-detail/data/`, `src/features/campaign-run-detail/domain/`, and `src/features/campaign-run-detail/ui/` directories.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Data contract and pure rules needed by every user story.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T002 [P] RED: add tests for optional `notes` acceptance, 2000-character limit, and rejection of non-string values in `src/features/run-lifecycle/data/backup-codec.test.ts`; run them and confirm failure.
- [x] T003 [P] RED: add tests for hero lookup by `heroeId`, missing ID behavior, and printed HP read-through in `src/features/campaign-run-detail/data/hero-catalog.test.ts`; run them and confirm failure.
- [x] T004 RED: add tests for ordered campaign-001 scenarios, `CURRENT → SUCCESSFUL` advancement, last-scenario completion, `scenario5` Expert defeat, invalid direct success, and unknown-key rejection in `src/features/campaign-run-detail/domain/scenario-progress.test.ts`; run them and confirm failure.
- [x] T005 GREEN: add `notes?: string` to `CampaignRun` in `src/features/run-lifecycle/domain/campaign-run.ts` and accept/validate it in `src/features/run-lifecycle/data/backup-codec.ts` (FR-026, FR-028).
- [x] T006 GREEN: implement the static hero catalog and `getHeroByHeroeId` in `src/features/campaign-run-detail/data/hero-catalog.ts` from `.sources/data/superheroes/superheroesData.json`.
- [x] T007 GREEN: implement ordered scenario definitions in `src/features/campaign-run-detail/domain/campaign-001-scenarios.ts` and pure result/validation rules in `src/features/campaign-run-detail/domain/scenario-progress.ts` (FR-009–FR-015).
- [x] T008 Run foundational unit tests and confirm all pass; commit the foundation as a local commit.

**Checkpoint**: Domain rules and data contracts are green; user story implementation can begin.

---

## Phase 3: User Story 1 - Enter and review a run (Priority: P1) 🎯 MVP

**Goal**: `Entrar` opens a run detail view with themed header, summary, and five ordered scenario rows; `Volver` returns to run selection.

**Independent Test**: Seed one 001 run, activate `Entrar`, verify unchanged stored data and rendered header/rows, then activate `Volver`.

### Tests for User Story 1

- [x] T009 [P] [US1] RED: add jsdom tests for loading skeleton, loaded header/summary, five scenario rows, not-found state, load-error retry, and `Volver` callback in `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`; run them and confirm failure.
- [x] T010 [P] [US1] RED: add jsdom tests for campaign selection → run selection → detail → back transitions with injected dependencies in `src/App.test.ts`; run them and confirm failure.

### Implementation for User Story 1

- [x] T011 [US1] GREEN: implement `createRunDetailScreen` in `src/features/campaign-run-detail/ui/run-detail-screen.ts` with the semantic hooks required by T009 (FR-001–FR-010).
- [x] T012 [US1] GREEN: replace the stub in `src/App.ts` with the injectable in-memory state machine; wire `onSelectCampaign` and `onEnterRun` (FR-001–FR-003).
- [x] T013 [US1] GREEN: add `src/features/campaign-run-detail/ui/run-detail.css` and import it from `src/main.ts` (FR-007, FR-033).
- [x] T014 [US1] GREEN: add `Run detail — normal` and `Run detail — Expert` scenarios to `src/dev/preview.ts` using seeded in-memory runs.
- [ ] T015 [US1] Manual: record 360/640/1024 px, keyboard focus, touch targets, and reduced-motion results in `src/features/campaign-run-detail/ui/run-detail.manual-check.md`.

**Checkpoint**: US1 is independently demonstrable and does not mutate stored runs.

---

## Phase 4: User Story 2 - Record a scenario result (Priority: P1)

**Goal**: The player records success or the specified Expert final defeat; progression follows the common contract and persists immediately.

**Independent Test**: Mark `scenario1` successful and verify `scenario2` becomes `CURRENT` and is persisted; mark `scenario5` failed in Expert and verify `LOST`.

### Tests for User Story 2

- [x] T016 [P] [US2] RED: extend `src/features/campaign-run-detail/domain/scenario-progress.test.ts` with HP-independent result tests, and add UI tests for action visibility, persistence failure, and retry in `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`; confirm failure.

### Implementation for User Story 2

- [x] T017 [US2] GREEN: wire result actions through `scenario-progress.ts` and the existing `RunRepository`, including error state, no-success reporting, and retry (FR-011–FR-016).

**Checkpoint**: US2 progresses and completes a run with immediate persistence.

---

## Phase 5: User Story 3 - Track Expert hit points (Priority: P1)

**Goal**: Expert runs display and validate current HP, cap it to printed HP, capture ending HP, and initialize the next scenario.

**Independent Test**: Open an Expert run with 1–4 players, set out-of-range HP, save success, and verify capped `endingHp` and next-scenario initialization.

### Tests for User Story 3

- [x] T018 [P] [US3] RED: add tests for numeric field visibility by difficulty, negative and over-max caps, integer/null rejection, ending-HP capture, and carry-over for 1–4 players in `src/features/campaign-run-detail/domain/scenario-progress.test.ts` and `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`; confirm failure.

### Implementation for User Story 3

- [x] T019 [US3] GREEN: implement HP initialization, validation, capping, capture, and display in the domain module and detail UI (FR-017–FR-023).

**Checkpoint**: US3 preserves Expert HP rules across every scenario transition.

---

## Phase 6: User Story 4 - Change aspects and write notes (Priority: P2)

**Goal**: Players can change aspects between scenarios and keep validated campaign notes.

**Independent Test**: Change an aspect, save exactly 2000 notes characters, reopen the run, and verify both values; reject 2001 characters.

### Tests for User Story 4

- [x] T020 [P] [US4] RED: add tests for aspect persistence in both difficulties, fixed hero/player count, notes length boundaries, and backup round-trip in `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` and `src/features/run-lifecycle/data/backup-codec.test.ts`; confirm failure.

### Implementation for User Story 4

- [x] T021 [US4] GREEN: add aspect and notes controls with immediate persistence and validation (FR-024–FR-028).

**Checkpoint**: US4 stores player-editable data without new persistence paths.

---

## Phase 7: User Story 5 - Review and manage a finished run (Priority: P2)

**Goal**: Terminal runs are read-only but can be reopened; active runs can be abandoned using the existing confirmation rules.

**Independent Test**: Open each terminal status, verify disabled editing controls, then reopen and verify Spec 004 reversion.

### Tests for User Story 5

- [x] T022 [P] [US5] RED: add tests for read-only modes, `Abandonar` confirmation/cancel, `Reabrir`, and reload after a cross-tab notification in `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`; confirm failure.

### Implementation for User Story 5

- [x] T023 [US5] GREEN: implement read-only rendering and lifecycle action wiring by calling existing Spec 004 operations; add an integration test in `src/features/campaign-run-detail/ui/run-detail.integration.test.ts` for save/reload/tab sync (FR-029–FR-032).

**Checkpoint**: All five user stories are independently functional.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Validation, documentation, and review.

- [x] T024 [P] Run `npm run build`, `npm run lint`, `npm run test:ci`, and `npm run lint:lang`; fix all findings.
- [ ] T025 [P] Update `src/features/campaign-run-detail/ui/run-detail.manual-check.md` with final manual results and known limitations.
- [x] T026 Request a read-only architecture/security/over-engineering review of the feature diff and apply approved fixes.
- [x] T027 Commit the completed feature locally; keep all commits unpushed.

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies.
- **Foundational (Phase 2)**: Depends on Setup; blocks all user stories.
- **User Stories (Phases 3–7)**: Depend on Foundational; executed in priority order.
- **Polish (Phase 8)**: Depends on all user stories.

### User Story Dependencies

- **US1 (P1)**: No dependency on other stories; MVP.
- **US2 (P1)**: Uses US1 screen shell and foundational progression rules.
- **US3 (P1)**: Extends US2 result handling with HP rules.
- **US4 (P2)**: Uses US1 controls and US2 persistence path.
- **US5 (P2)**: Uses all prior rendering and persistence paths.

### Within Each User Story

1. Write and run failing tests.
2. Implement the minimum production code.
3. Run the story's tests and the full suite.
4. Record manual evidence where required.
5. Commit the logical group.

### Parallel Opportunities

- T002 and T003 can run in parallel.
- T009 and T010 can run in parallel after Foundational.
- T016, T018, T020, and T022 can be prepared as test files in parallel after US1, but their implementation follows the story order above.
- T024 and T025 can run in parallel after T023.

## Parallel Example: User Story 1

```bash
# Run both RED test tasks together after Foundational:
Task: "RED UI tests in src/features/campaign-run-detail/ui/run-detail-screen.test.ts"
Task: "RED app-shell tests in src/App.test.ts"
```

## Implementation Strategy

### MVP First (US1 only)

1. Complete Setup and Foundational.
2. Complete US1, including preview and manual responsive check.
3. Verify no stored run changes on entry or exit.
4. Stop and demonstrate before adding result recording.

### Incremental Delivery

1. Foundation → pure rules and data contracts.
2. US1 → navigable read-only detail view.
3. US2 → scenario progression and persistence.
4. US3 → Expert HP correctness.
5. US4 → aspects and notes.
6. US5 → terminal-state management.
7. Polish → validation, review, local commit.

## Notes

- `[P]` marks different files with no unresolved dependency.
- Constrained fields are defined in `specs/campaigns/data_spec.md`, `specs/campaigns/001-the-rise-of-red-skull/data_spec.md`, and `specs/005-campaign-run-detail/spec.md`; tasks reference requirement IDs instead of duplicating rules.
- No snapshot tests: visual components are verified manually in the development preview.

## Verification status

- T015 and T025 remain open because the browser-based responsive, keyboard, touch and terminal-state checks need human verification. `src/features/campaign-run-detail/ui/run-detail.manual-check.md` records the automated results and the pending checklist.