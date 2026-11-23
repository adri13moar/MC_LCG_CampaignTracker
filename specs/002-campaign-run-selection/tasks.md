# Tasks: Campaign Run Selection Screen

**Input**: `specs/002-campaign-run-selection/spec.md`, `plan.md`, `specs/decisions-2026-11-20.md`, `specs/004-run-lifecycle-and-backup/spec.md`, `specs/campaigns/data_spec.md`, `.specify/memory/constitution.md`

**Tests**: MANDATORY for this feature. Constitution Principle III requires failing tests before production logic. UI layout/responsiveness is manually verified.

**Organization**: Tasks are grouped by user story. Story priorities are recorded in `plan.md` (P7 deferred; spec has no P labels).

## Format: `[ID] [P?] [Story] Description (file path)`

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Create feature directory structure `src/features/campaign-run-selection/{domain,data,ui}/` and document public entry in `src/features/campaign-run-selection/index.ts`
- [x] T002 [P] Add run-list fixtures/helpers for campaign-filtered runs in `src/features/campaign-run-selection/domain/test-fixtures.ts`

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Write failing unit tests for filtering runs by `campaignId`, projecting display fields (`startDate`, `playerCount`, hero names, aspects, `campaignDifficulty`), and excluding runs from other campaigns in `src/features/campaign-run-selection/domain/run-list.test.ts` (RF-1, RF-2, D-06)
- [x] T004 [P] Write failing unit tests for sort by `playerCount`, `startDate`, `aspect`, `hero` using the normative comparison rules in `plan.md`, default descending, ascending toggle, missing values last, and stable tie order in `src/features/campaign-run-selection/domain/run-list.test.ts` (RF-6, RF-7, D-07, D-08)
- [x] T005 [P] Write failing unit tests for loading skeleton state, retryable load error state, and empty state message/button in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-8, D-03, D-09)
- [x] T006 Implement run-list filter/sort/projection model in `src/features/campaign-run-selection/domain/run-list.ts` (RF-1, RF-2, RF-6, RF-7, D-06, D-07, D-08)
- [x] T007 Implement screen state model for loading/error/empty/ready states in `src/features/campaign-run-selection/ui/run-selection-screen.ts` (RF-8, D-03, D-09)
- [x] T008a Write failing test for narrow `listRunsByCampaignId(campaignId)` query through existing repository seam; existing `RunRepository.getAll()` had no campaign filter, so the named query is new data-layer behavior in `src/features/campaign-run-selection/data/campaign-run-list-repository.test.ts` (RF-1, Principle I, III)
- [x] T008b Implement `listRunsByCampaignId` as an in-memory campaign filter over the existing `RunRepository.getAll()` seam in `src/features/campaign-run-selection/data/campaign-run-list-repository.ts`; no 004 or IndexedDB changes (RF-1)

**Checkpoint**: Run list can be loaded, filtered, sorted, and rendered in loading/error/empty/ready states.

## Phase 3: US1 - View runs (Priority: P1) 🎯 MVP

**Goal**: Show all runs for the selected campaign with required fields.

**Independent Test**: Given runs for multiple campaigns, only selected campaign runs render with date, player count, hero names, aspects, and campaign difficulty.

- [x] T009 [US1] Write failing UI test that renders a run list for a selected campaign and shows required fields in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-1, RF-2, D-06)
- [x] T010 [US1] Implement run list rendering/wiring in `src/features/campaign-run-selection/ui/run-selection-screen.ts` (RF-1, RF-2)
- [x] T010a [US1] Write failing UI test for a newly created run with no heroes/aspects yet: card renders key data and an empty/placeholder heroes area without breaking layout in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-2, edge case)
- [x] T011 [US1] Verify empty-campaign edge case keeps screen in run selection with `Aún no hay partidas` and `Nueva partida` in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-8, D-09, D-10)

## Phase 4: US2 - Start a new run (Priority: P1)

**Goal**: Provide a new-run action without implementing creation flow.

**Independent Test**: Clicking `Nueva partida` invokes the screen's new-run boundary callback; no persistence mutation occurs here.

- [x] T012 [US2] Write failing UI test for `Nueva partida` button visibility in ready and empty states and callback invocation in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-3, RF-8)
- [x] T013 [US2] Implement new-run action boundary `onCreateRun(campaignId: string): void` in `src/features/campaign-run-selection/ui/run-selection-screen.ts` (RF-3; creation flow out of scope; D-04 no router)

## Phase 5: US3 - Duplicate run (Priority: P1)

**Goal**: Duplicate a run through 004 contract and report/retry failures.

**Independent Test**: Duplicate action calls lifecycle duplicate path; success refreshes list; failure shows Spanish error and retry re-invokes action.

- [x] T014 [US3] Write failing test that duplicate action delegates to existing `duplicateRun` contract and refreshes list on success in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-4, Spec 004 FR-014-FR-016)
- [x] T015 [US3] Write failing test for duplication failure reporting and retry in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-10, Spec 004 FR-017)
- [x] T016 [US3] Implement duplicate action wiring and retryable error state in `src/features/campaign-run-selection/ui/run-selection-screen.ts` (RF-4, RF-10)

## Phase 6: US4 - Delete run (Priority: P1)

**Goal**: Confirm and delete runs with backup warning and retryable failures.

**Independent Test**: Delete asks for confirmation with generic backup warning; confirm deletes and refreshes; failure shows error and retry; deleting last run shows empty state.

- [x] T017 [US4] Write failing tests for delete confirmation, generic backup warning, cancel no-op, and no backup-existence detection in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-5, D-11)
- [x] T018 [US4] Write failing tests for deletion failure reporting/retry and last-run deletion remaining on empty state in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-9, D-10, Spec 004 FR-018-FR-020)
- [x] T019 [US4] Implement delete confirmation/warning and retryable deletion flow in `src/features/campaign-run-selection/ui/run-selection-screen.ts` (RF-5, RF-9, D-10, D-11)
- [x] T019a [US4] Write failing UI test that only `Entrar` triggers navigation callback; duplicate/delete and card body do not navigate in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RV-14 behavior, D-13, Spec 003 boundary)

## Phase 7: US5 - Sort runs (Priority: P2)

**Goal**: Let players sort runs by supported fields and direction.

**Independent Test**: Changing sort field or direction reorders visible runs; default is descending.

- [ ] T020 [US5] Write failing UI tests for sort field dropdown, direction toggle, and default descending in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RF-6, RF-7, D-07, D-08)
- [ ] T021 [US5] Implement sort controls wiring to domain sort model in `src/features/campaign-run-selection/ui/run-selection-screen.ts` (RF-6, RF-7)

## Phase 8: Polish & Cross-Cutting Concerns

- [ ] T022 [P] Document manual responsive/loading/empty/error verification scenarios in `src/features/campaign-run-selection/ui/run-selection.manual-check.md` (NFR, D-03)
- [ ] T023 [P] Verify no campaign rules are invented and scope exclusions remain (009+102 out of scope, 101 blocked; no creation/detail/edit flows) in `specs/002-campaign-run-selection/plan.md` and implementation notes
- [ ] T024 Run `npm run lint:lang`, `npm run build`, `npm run lint`, `npm run test:ci` from `package.json`
- [ ] T025 Run `/speckit.analyze` for 002 and resolve findings before closing the feature

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phases 3–7 → Phase 8.
- US1 is MVP and blocks confidence in US2–US5 UI wiring.
- US3 and US4 depend on 004 lifecycle contracts and Phase 2 screen state; they can proceed in parallel after US1 if file conflicts are avoided.
- US5 depends on Phase 2 sort model; can proceed after US1.

## Parallel Opportunities

- T002, T004, T005 can run in parallel (different files).
- After US1, T014/T015 (US3 tests) and T017/T018 (US4 tests) can be authored in parallel if split by test sections carefully; implementation T016/T019 touch same UI file so sequence them.
- T022 and T023 can run in parallel.

## Implementation Strategy

1. Deliver MVP as US1 + Phase 2 foundations.
2. Add US2 action boundary, then US3/US4 mutation flows with retryable errors.
3. Add US5 sorting.
4. Run full validation and `/speckit.analyze`, commit by logical block.
