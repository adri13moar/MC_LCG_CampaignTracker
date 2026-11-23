# Tasks: Campaign Selection Page

**Input**: `specs/001-campaign-selection/spec.md`, `plan.md`, `specs/decisions-2026-11-20.md`, `specs/campaigns/data_spec.md`, `specs/campaigns/README.md`, `.specify/memory/constitution.md`

**Tests**: MANDATORY for catalog loading/ordering logic (D-05, Principle III). Responsive grid and visual layout are manually verified.

**Organization**: Tasks grouped by user story. Story priorities recorded in `plan.md`.

## Format: `[ID] [P?] [Story] Description (file path)`

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Create feature directory structure `src/features/campaign-selection/{domain,data,ui}/` and public entry in `src/features/campaign-selection/index.ts`
- [x] T002 [P] Define `CampaignCatalogEntry` type and active-scope constants in `src/features/campaign-selection/domain/campaign-catalog.ts` (D-01, D-02, scope)

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Write failing unit tests for catalog ordering by `campaignId` ascending and active-scope filtering (include 001–008,010; exclude 009+102,101) in `src/features/campaign-selection/domain/campaign-catalog.test.ts` (RF-1, RF-2, D-01)
- [x] T004 [P] Write failing unit tests for optional description handling (missing/empty omitted, max 160 chars enforced by type/validation helper) in `src/features/campaign-selection/domain/campaign-catalog.test.ts` (RF-3, D-02)
- [x] T005 [P] Write failing repository tests for successful load, load failure, and retry using the injected loader seam in `src/features/campaign-selection/data/campaign-catalog-repository.test.ts` (RF-6 catalog load failure, D-03)
- [x] T006 [P] Write failing UI state tests for loading skeletons, empty state, and retryable catalog-load error with retry in `src/features/campaign-selection/ui/campaign-selection-screen.test.ts` (RF-5, RF-6, D-03)
- [x] T007 Implement catalog ordering/filter/validation helpers in `src/features/campaign-selection/domain/campaign-catalog.ts` (RF-1, RF-2, RF-3, D-01, D-02)
- [x] T008 Implement static campaign catalog repository with `loadCatalog(): Promise<CampaignCatalogEntry[]>` wrapping imported entries from `src/features/campaign-selection/data/campaign-catalog.ts` in `Promise.resolve`; accept an optional injected loader for failure/retry tests; no fetch or filesystem read in `src/features/campaign-selection/data/campaign-catalog-repository.ts` (RF-1, RF-6 catalog load failure, D-03)
- [x] T009 Implement screen state model for loading/error/empty/ready states in `src/features/campaign-selection/ui/campaign-selection-screen.ts` (RF-5, RF-6, D-03)

**Checkpoint**: Catalog loads deterministically, active scope is enforced, and screen has loading/error/empty/ready states.

## Phase 3: US1 - View campaigns (Priority: P1) 🎯 MVP

**Goal**: Display all active predefined campaigns in order.

**Independent Test**: Catalog renders 9 active campaigns ordered by `campaignId`; empty catalog shows message.

- [x] T010 [US1] Write failing UI test that renders active campaigns in `campaignId` order with name and cover, omitting missing descriptions in `src/features/campaign-selection/ui/campaign-selection-screen.test.ts` (RF-1, RF-2, RF-3, D-01, D-02)
- [x] T011 [US1] Implement campaign grid/card rendering and cover-placeholder fallback hook in `src/features/campaign-selection/ui/campaign-selection-screen.ts` (RF-1, RF-3, edge case)
- [x] T012 [US1] Add static active catalog entries for 001–008,010 with Spanish names, cover paths, and only approved optional descriptions (omit when absent; never invent) in `src/features/campaign-selection/data/campaign-catalog.ts` (RF-1, D-02, scope)

## Phase 4: US2 - Select campaign (Priority: P1)

**Goal**: Selecting a campaign navigates to its run selection screen.

**Independent Test**: Selecting a campaign card invokes navigation callback with selected `campaignId`.

- [x] T013 [US2] Write failing UI test for campaign selection invoking navigation boundary in `src/features/campaign-selection/ui/campaign-selection-screen.test.ts` (RF-4)
- [x] T014 [US2] Implement selection action boundary/callback in `src/features/campaign-selection/ui/campaign-selection-screen.ts` (RF-4, D-04 no router)

## Phase 5: US3 - Identify campaign (Priority: P1)

**Goal**: Cards clearly identify campaigns by name, image, and optional description.

**Independent Test**: Card shows name and cover; description shown only when present.

- [x] T015 [US3] Write failing UI test for optional description rendering and missing-cover placeholder behavior (placeholder preserves grid alignment, exposes campaign name, does not block selection) in `src/features/campaign-selection/ui/campaign-selection-screen.test.ts` (RF-3, edge cases)
- [x] T016 [US3] Implement optional description/placeholder presentation in `src/features/campaign-selection/ui/campaign-selection-screen.ts` (RF-3)

## Phase 6: Polish & Cross-Cutting Concerns

- [x] T017 [P] Document manual responsive grid and visual verification scenarios in `src/features/campaign-selection/ui/campaign-selection.manual-check.md` (D-05, NFR)
- [x] T018 [P] Verify scope exclusions and no campaign-rule invention in `specs/001-campaign-selection/plan.md` and implementation notes (009+102 out of scope, 101 blocked)
- [x] T019 Run `npm run lint:lang`, `npm run build`, `npm run lint`, `npm run test:ci` from `package.json`
- [x] T020 Run `/speckit.analyze` for 001 and resolve findings before closing the feature

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phases 3–5 → Phase 6.
- US1 is MVP. US2 depends on rendered cards from US1. US3 refines card presentation and can be folded after US1 but kept separate for traceability.
- T003–T006 should fail before T007–T009.

## Parallel Opportunities

- T002 can run parallel with T001.
- T004, T005, T006 can run in parallel.
- T017 and T018 can run in parallel.

## Implementation Strategy

1. Establish catalog domain and repository with tests.
2. Deliver MVP grid (US1) with loading/error/empty states.
3. Add selection navigation boundary (US2) and card identity refinements (US3).
4. Run validation and `/speckit.analyze`, commit by logical block.
