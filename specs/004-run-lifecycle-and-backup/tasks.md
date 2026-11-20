# Tasks: Campaign Run Lifecycle & Backup/Import

**Input**: `/specs/004-run-lifecycle-and-backup/spec.md`, `plan.md`,
`/specs/campaigns/data_spec.md`, and `.specify/memory/constitution.md`

**Tests**: MANDATORY for this feature. Constitution Principle III and SC-001 require
each failing test to exist before the production logic it covers. SC-009 and SC-010 add
the mandated integration tests for creation, persistence and schema evolution.

**Persistence decision**: native IndexedDB behind the data-access layer, no runtime
dependency. See "Persistence Decision" in `plan.md`.

**Organization**: Tests first inside every user-story phase; all story tasks carry a
`[USn]` label matching the priorities in `spec.md`.

**ID convention**: T038–T045 were appended during the C2/G1/G2 remediation. IDs are
append-only so references from the analysis report remain valid.

## Format: `[ID] [P?] [Story] Description (file path)`

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Define strict `CampaignRun`, `CampaignStatus`, and backup envelope types from the canonical contract in `src/features/run-lifecycle/domain/campaign-run.ts`
- [x] T002 Define the `RunRepository` interface (immediate persistence, explicit failures, transient retry) implemented by the native IndexedDB adapter in `src/features/run-lifecycle/data/run-repository.ts`
- [x] T003 [P] Add shared run fixtures and assertion helpers in `src/features/run-lifecycle/domain/test-fixtures.ts`
- [x] T038 Add `fake-indexeddb` as a development-only dependency with the justification recorded in `plan.md` → "Persistence Decision" (Constitution IV; scope: dev only, no runtime dependency). Installed as `^6.2.8`; verified absent from `dist/` after `npm run build`.

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T004 [P] Write failing unit tests for the creation validation gate and future-date rejection in `src/features/run-lifecycle/domain/campaign-run.test.ts` (FR-001, FR-004)
- [x] T005 [P] Write failing unit tests asserting no success report on persistence failure and automatic transient retry in `src/features/run-lifecycle/data/run-repository.test.ts` (FR-032, FR-033, SC-002)
- [x] T006 [P] Write failing unit tests for backup envelope serialization and exclusion of static definitions in `src/features/run-lifecycle/data/backup-codec.test.ts` (FR-021, FR-022, FR-023)
- [x] T043 Write a failing integration test for create→persist, including the failure path that reports no success, in `src/features/run-lifecycle/data/creation.integration.test.ts` (FR-001, FR-032, FR-033, SC-009)
- [x] T044 Write a failing integration test that a version-1 database upgrades to the current version without losing run data in `src/features/run-lifecycle/data/migrations.integration.test.ts` (SC-010)
- [x] T034 Write a failing integration test that repository-level persistence mutations propagate to other tabs in `src/features/run-lifecycle/data/tab-sync.integration.test.ts` (SC-006)
- [x] T007 Implement minimal creation validation, initial status, and editable start date in `src/features/run-lifecycle/domain/campaign-run.ts` (FR-001, FR-003, FR-004)
- [x] T008 Implement the in-memory `RunRepository` adapter as the test double in `src/features/run-lifecycle/data/run-repository.ts` (FR-032, FR-033)
- [x] T009 Implement backup envelope serialization in `src/features/run-lifecycle/data/backup-codec.ts` (FR-021, FR-022, FR-023)
- [x] T039 Implement the native IndexedDB `RunRepository` adapter (`open/migrate`, `get`, `getAll`, `put`, `delete`; resolve on `transaction.oncomplete`, reject on `onerror`/`onabort`, retry transient failures) in `src/features/run-lifecycle/data/indexeddb-run-repository.ts` (FR-032, FR-033, SC-009)
- [x] T040 Implement versioned schema upgrades (v1 store `runs` with keyPath `runId` and `campaignId` index; ordered `oldVersion` switch inside `onupgradeneeded`, preserving data) in `src/features/run-lifecycle/data/indexeddb-migrations.ts` (SC-010)
- [x] T041 Implement the `BroadcastChannel`-based `TabSync` with `publish`/`subscribe` in `src/features/run-lifecycle/data/tab-sync.ts` (SC-006)
- [x] T042 Implement the `NotifyingRunRepository` decorator that publishes a tab-sync event after every successful mutation in `src/features/run-lifecycle/data/notifying-run-repository.ts` (SC-006)

**Checkpoint**: Domain types, storage seam (in-memory and IndexedDB), serialization,
schema upgrades and cross-tab sync are green before story work begins.

## Phase 3: US1 - Valid creation persists (Priority: P1) 🎯 MVP

- [x] T010 [US1] Write a failing unit test that `createRun` persists only validated data in `src/features/run-lifecycle/domain/lifecycle.test.ts` (FR-001, FR-003, FR-004)
- [x] T011 [US1] Implement `createRun` in `src/features/run-lifecycle/domain/lifecycle.ts` (FR-001, FR-003, FR-004)

## Phase 4: US2 - Cancel creation (Priority: P1)

- [x] T012 [US2] Write a failing unit test that `cancelCreate` leaves the repository untouched in `src/features/run-lifecycle/domain/lifecycle.test.ts` (FR-002)
- [x] T013 [US2] Implement `cancelCreate` in `src/features/run-lifecycle/domain/lifecycle.ts` (FR-002)

## Phase 5: US3 - Enter without mutation (Priority: P1)

- [x] T014 [US3] Write failing unit tests for pure navigation, read-mode gating, and `IN_PROGRESS` interaction in `src/features/run-lifecycle/domain/lifecycle.test.ts` (FR-005, FR-006, FR-007, FR-008)
- [x] T015 [US3] Implement `enterRun` and the read-mode policy in `src/features/run-lifecycle/domain/lifecycle.ts` (FR-005, FR-006, FR-007, FR-008)

## Phase 6: US4 - Duplicate (Priority: P1)

- [x] T016 [US4] Write failing unit tests for new ID, today's start date, deep copy, and preserved source status in `src/features/run-lifecycle/domain/lifecycle.test.ts` (FR-014, FR-015, FR-016)
- [x] T017 [US4] Write a failing unit test for duplication failure reporting and retry in `src/features/run-lifecycle/ui/run-actions.test.ts` (FR-017)
- [x] T018 [US4] Implement `duplicateRun` in `src/features/run-lifecycle/domain/lifecycle.ts` (FR-014, FR-015, FR-016)
- [x] T019 [US4] Implement duplication error reporting and retry action in `src/features/run-lifecycle/ui/run-actions.ts` (FR-017)

## Phase 7: US5 - Abandon (Priority: P1)

- [x] T020 [US5] Write failing unit tests for abandonment effects in `src/features/run-lifecycle/domain/lifecycle.test.ts` and confirmation/cancel tests in `src/features/run-lifecycle/ui/run-actions.test.ts` (FR-011, FR-012, FR-013)
- [x] T021 [US5] Implement `abandonRun` in `src/features/run-lifecycle/domain/lifecycle.ts` and the confirmation guard in `src/features/run-lifecycle/ui/run-actions.ts` (FR-011, FR-012, FR-013)

## Phase 8: US6 - Status reversion (Priority: P2)

- [x] T022 [US6] Write failing unit tests for transition-table enforcement and reversion rules in `src/features/run-lifecycle/domain/lifecycle.test.ts` (FR-009, FR-010)
- [x] T023 [US6] Implement `changeStatus` in `src/features/run-lifecycle/domain/lifecycle.ts` (FR-009, FR-010)

## Phase 9: US7 - Delete (Priority: P1)

- [x] T024 [US7] Write failing unit tests for backup warning, permanent deletion, and failure retry in `src/features/run-lifecycle/domain/lifecycle.test.ts` and `src/features/run-lifecycle/ui/run-actions.test.ts` (FR-018, FR-019, FR-020)
- [x] T025 [US7] Implement `deleteRun` in `src/features/run-lifecycle/domain/lifecycle.ts` (FR-019)
- [x] T026 [US7] Implement deletion confirmation and error reporting in `src/features/run-lifecycle/ui/run-actions.ts` (FR-018, FR-020)

## Phase 10: US8 - Export and import (Priority: P1)

- [x] T027 [US8] Write failing unit tests for JSON and schema-version validation before mutation in `src/features/run-lifecycle/data/backup-codec.test.ts` (FR-024, FR-025, FR-026, SC-005)
- [x] T028 [US8] Write failing unit tests for merge-by-ID, ignore, unknown-campaign discard, invalid-run discard, and duplicate-ID discard in `src/features/run-lifecycle/data/backup-codec.test.ts` (FR-027, FR-028, FR-029, FR-030, FR-031, SC-005)
- [x] T029 [US8] Write failing integration tests for export→import roundtrip and re-import idempotence in `src/features/run-lifecycle/data/backup.integration.test.ts` (SC-003, SC-004)
- [x] T030 [US8] Implement validation gate in `src/features/run-lifecycle/data/backup-codec.ts` (FR-024, FR-025, FR-026)
- [x] T031 [US8] Implement merge/ignore/discard logic in `src/features/run-lifecycle/domain/backup.ts` (FR-027, FR-028, FR-029, FR-030, FR-031)
- [x] T032 [US8] Implement export and import orchestration in `src/features/run-lifecycle/domain/backup.ts` (FR-021, FR-022, FR-023)
- [x] T033 [US8] Wire export/import actions and result reporting in `src/features/run-lifecycle/ui/backup-actions.ts` (FR-021, FR-031)

## Phase 11: Cross-Cutting, Integration & Polish

- [x] T045 Extend the multi-tab integration test to creation, duplication, abandonment, status change, deletion and import in `src/features/run-lifecycle/data/tab-sync.integration.test.ts` (SC-006)
- [x] T035 [P] Document mobile and manual-demo verification scenarios in `src/features/run-lifecycle/ui/run-lifecycle.manual-check.md` (SC-007, SC-008)
- [x] T036 Run `npm run build`, `npm run lint`, `npm run test:ci`, and `npm run lint:lang` from `package.json`
- [x] T037 Verify architectural fidelity, strict typing, test-first evidence, and dependency justification against `.specify/memory/constitution.md` and `plan.md`

## Dependencies & Execution Order

### Phase Dependencies

- Phase 1 → Phase 2 → Phases 3–10 → Phase 11.
- Phase 2 tests (T004, T005, T006, T043, T044, T034) must be red before T007–T009 and T039–T042.
- T038 must be done before T043, T044 and T034 can run under Vitest.
- US8 (Phase 10) depends on the repository seam from Phase 2 and the status rules from Phases 3–8.
- T045 depends on the lifecycle and backup operations from Phases 3–10.

### User Story Dependencies

- US1, US2, US3, US4, US5, US7, and US8 are P1 and independently testable after Phase 2.
- US6 (P2) reuses the status rules introduced by US1 and US5; US8 also depends on the
  status rules from Phases 3–8 as stated above.

### Within Each User Story

1. Write and run the failing test.
2. Implement the minimum production code that turns it green.
3. Refactor while green, then proceed to the next story.

### Parallel Execution Examples

- Phase 2: T004, T005, T006, T043, T044 and T034 can run in parallel (distinct test files).
- Phase 11: T045 and T035 can run in parallel (distinct files).

## Implementation Strategy

MVP scope: Phase 1 + Phase 2 + US1. Add US2, US3, US5, US7, then US4, US6, and
finally US8. Each story leaves the suite green and independently verifiable. The native
IndexedDB adapter and the cross-tab decorator are foundational because every story
persists through the same repository seam.

## Format Validation

Every task uses `- [ ] TNNN [P?] [USn?] Description with file path`; setup, foundational,
and polish tasks omit the story label as required by the task-generation rules. T038 is a
setup task whose "file path" is the dependency declaration it adds (`package.json`).
