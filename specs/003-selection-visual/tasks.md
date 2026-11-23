# Tasks: Selection Screens Visual Specification

**Input**: `specs/003-selection-visual/spec.md`, `plan.md`, `specs/001-campaign-selection/spec.md`, `specs/002-campaign-run-selection/spec.md`, `specs/campaigns/visual_spec.md`, `specs/campaigns/README.md`, `.specify/memory/constitution.md`

**Tests**: MANDATORY for theme-resolution/state logic (Principle III). Visual layout, contrast, focus, motion, and responsive behavior are manually verified (no snapshot tests).

**Organization**: Tasks grouped by user story. Priorities recorded in `plan.md`.

## Format: `[ID] [P?] [Story] Description (file path)`

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Create shared theme/style directories `src/features/shared-theme/{theme,styles/campaigns}/` and feature UI style placeholders in `src/features/campaign-selection/ui/` and `src/features/campaign-run-selection/ui/`
- [x] T002 [P] Add active campaign visual-scope manifest/constants (001–008,010; exclude 009+102,101) in `src/features/shared-theme/theme/campaign-theme.ts`

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T003 Write failing unit tests for theme resolution: neutral for campaign selection, `data-campaign="NNN"` for run selection, neutral fallback when campaign visual spec missing in `src/features/shared-theme/theme/campaign-theme.test.ts` (RV-1, RV-2, RV-3, D-16)
- [x] T004 [P] Write failing unit tests for aspect chip mapping/visibility (official colors, Spanish labels, no chip when aspect absent) in `src/features/shared-theme/theme/campaign-theme.test.ts` (RV-11, D-12)
- [x] T005 Implement theme-resolution helpers and root attribute application in `src/features/shared-theme/theme/campaign-theme.ts` (RV-1, RV-2, RV-3, D-16)
- [x] T006 [P] Implement base shared token/component stylesheet imports/mapping in `src/features/shared-theme/styles/tokens.css` (RV-1, RV-15, RV-18)
- [x] T007 [P] Add/align active per-campaign override CSS files under `src/features/shared-theme/styles/campaigns/` for 001–008,010 using existing campaign visual specs (RV-2, RV-8)

**Checkpoint**: Theme root can be neutral or campaign-scoped; active campaign overrides load; aspect chip mapping is deterministic.

## Phase 3: US1 - Recognize campaigns (Priority: P1) 🎯 MVP

**Goal**: Campaign selection shows clear cover/name/description cards on neutral base.

**Independent Test**: Campaign grid renders with neutral theme, cover image/placeholder, name, and optional description.

- [x] T008 [US1] Implement campaign selection card/grid styles and cover placeholder in `src/features/campaign-selection/ui/campaign-selection.css` (RV-1, RV-4, RV-5, RV-8a)
- [x] T008a [US1] Verify active campaign cover assets resolve at `public/campaigns/{id}/cover.webp`; for missing assets implement deterministic placeholder (campaign primary color gradient + campaign name text) without breaking grid alignment in `src/features/campaign-selection/ui/campaign-selection.css` and asset/documentation notes (RV-8a, RV-5)
- [x] T009 [US1] Wire campaign selection UI state classes for loading skeleton, empty, and error/retry in `src/features/campaign-selection/ui/campaign-selection.css` and relevant UI module (RV-6, RV-7, D-03)
- [x] T010 [P] [US1] Document manual visual checks for campaign grid breakpoints, placeholders, and states in `src/features/campaign-selection/ui/campaign-selection.manual-check.md`

## Phase 4: US2 - Distinguish campaign identity (Priority: P1)

**Goal**: Run selection is themed by selected campaign, with neutral fallback.

**Independent Test**: Active campaign applies `data-campaign` theme and campaign identity; missing visual spec uses neutral base and no watermark.

- [x] T011 [US2] Implement run selection themed header/surface styles consuming campaign tokens in `src/features/campaign-run-selection/ui/campaign-run-selection.css` (RV-2, RV-8)
- [x] T012 [US2] Implement neutral fallback and watermark omission behavior in `src/features/shared-theme/theme/campaign-theme.ts` and related CSS hooks (RV-3, D-16)
- [x] T013 [P] [US2] Document manual checks for at least one themed campaign and one neutral-fallback case in `src/features/campaign-run-selection/ui/run-selection.manual-check.md` (SC closure criteria)

## Phase 5: US3 - Readable run list (Priority: P1)

**Goal**: Runs appear as readable single-column cards with key data and sort toolbar.

**Independent Test**: Run cards show date, player count, difficulty, status, and Entrar; sort controls appear above list; single-column layout.

- [x] T014 [US3] Implement run card single-column layout and key-data presentation styles in `src/features/campaign-run-selection/ui/campaign-run-selection.css` (RV-9, RV-10)
- [x] T015 [US3] Implement sort toolbar styles using shared `select`/`btn` components above run list in `src/features/campaign-run-selection/ui/campaign-run-selection.css` (RV-18, D-15)
- [x] T016 [US3] Implement loading skeleton, error/retry, and simple vertical scroll behavior (no pagination/infinite loading) in `src/features/campaign-run-selection/ui/campaign-run-selection.css` (RV-13, D-03, D-17)

## Phase 6: US4 - Identify heroes/aspects (Priority: P1)

**Goal**: Hero/aspect chips make runs quickly identifiable.

**Independent Test**: Each assigned player aspect renders as Spanish colored pill using official global token; no chip for missing aspect.

- [x] T017 [US4] Implement hero list and aspect chip styles using global `--aspect-*` tokens in `src/features/campaign-run-selection/ui/campaign-run-selection.css` (RV-11, D-12)
- [x] T018a [US4] Write failing UI/unit test for chip visual presentation (omit absent aspects; newly created run with no heroes/aspects shows empty/placeholder area) using 002-owned semantic hooks/data attributes in `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` (RV-11, edge case)
- [x] T018b [US4] Implement aspect-chip visual presentation and empty/placeholder styling in `src/features/campaign-run-selection/ui/campaign-run-selection.css` using global `--aspect-*` tokens; do not add navigation or data logic (RV-11, edge case; UI boundary from `plan.md`)

## Phase 7: US5 - First-run invitation (Priority: P1)

**Goal**: Empty campaign run state clearly invites creating first run.

**Independent Test**: No-runs state shows `Aún no hay partidas` and prominent `Nueva partida`.

- [x] T019 [US5] Implement empty-state invitation and prominent CTA styling in `src/features/campaign-run-selection/ui/campaign-run-selection.css` (RV-12, D-09)
- [x] T020 [US5] Verify empty-state visual presentation keeps the invitation and prominent CTA clearly visible after last-run deletion; behavior ownership remains in 002 T011/T018 in `src/features/campaign-run-selection/ui/run-selection.manual-check.md` (RV-12 visual, D-10 behavior, UI boundary from `plan.md`)

## Phase 8: Polish & Cross-Cutting Concerns

- [x] T021 [P] Implement interaction/accessibility visual states: Entrar primary target styling, card-body non-primary styling, secondary/danger duplicate/delete, modal theme shell, visible focus, >=44px targets in relevant UI/CSS files (RV-14 visual affordance only; behavior owned by 002, RV-15, RV-16 visual shell, D-13)
- [x] T021a [P] Add manual-check/assertion task for delete confirmation modal: active theme styling, focus trap/visible focus, and warning text equivalent to Spec 002 RF-5/D-11 ("no se puede deshacer salvo que exista una copia de seguridad"; no backup detection) in `src/features/campaign-run-selection/ui/run-selection.manual-check.md` and relevant UI test if present (RV-16, D-11)
- [x] T022 [P] Implement reduced-motion and contrast safeguards (`prefers-reduced-motion`, token usage/comments for WCAG AA) in `src/features/shared-theme/styles/tokens.css` and feature CSS files (RV-17, D-14, D-18)
- [x] T023 [P] Complete manual visual checklist covering breakpoints, themed/fallback, states, keyboard focus, touch targets, and reduced motion in `src/features/campaign-selection/ui/campaign-selection.manual-check.md` and `src/features/campaign-run-selection/ui/run-selection.manual-check.md`
- [x] T024 Run `npm run lint:lang`, `npm run build`, `npm run lint`, `npm run test:ci` from `package.json`
- [x] T025 Run `/speckit.analyze` for 003 and resolve findings before closing the feature

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phases 3–7 → Phase 8.
- US2 depends on theme foundation; US3–US5 depend on run-selection screen styles and can share `campaign-run-selection.css` so sequence T014–T020 carefully.
- US4 depends on run card structure from US3.
- Run-selection visual checks (T018a, T020) depend on 002 semantic hooks/data attributes: if a hook is missing, add it in 002 first and then reference it here (UI boundary from `plan.md`).

## Parallel Opportunities

- T002, T004, T006, T007 can run in parallel after T001.
- T010 and T013 can run in parallel with styling tasks in other files.
- T021, T022, T023 can run in parallel once core story styling exists.

## Implementation Strategy

1. Build theme-resolution foundation with tests.
2. Deliver neutral campaign selection MVP (US1).
3. Add campaign-themed run selection (US2), then run list/cards/sort/states (US3).
4. Add hero/aspect chips and empty-state CTA (US4, US5).
5. Finish accessibility/motion/contrast/manual checks and full validation.
