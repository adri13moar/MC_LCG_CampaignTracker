# Spec 019 — Campaign 007 run detail

**Feature Branch**: `019-campaign-007-run-detail`

**Created**: 2026-12-11

**Status**: Implemented

**Input**: Deliver the run detail of campaign `007` ("La Era de Apocalipsis").

This feature implements the campaign contract in `specs/campaigns/007-age-of-apocalypse/spec.md`
(FR-1–FR-10), `data_spec.md` (BR-1–BR-7) and `visual_spec.md`. It reuses the shared run shell
(feature 013/014), the lifecycle (`recordCampaignScenarioResult`), persistence (feature 004),
creation (feature 012) and the tab-sync layer. It never redefines a campaign rule.

## 1. Context and objective

Campaign `007` is specified but has no implementation: it is absent from the playable set, has no
detail section and no creation initializer. The gap is the whole player-facing slice — mission
assignment, mission results, Overseer defeats, the Scenario 5 gate and the campaign result.

This feature closes that gap with a campaign module under `src/features/campaign-007/` plus the
minimal hooks in the shared detail screen, creation and backup codec. Campaign `007` is sequential,
so the shared scenario list and result engine provide progression and HP handling.

## 2. Needs

### Users / actors

- A player recording scenario results, side missions and Overseer defeats for one campaign run.
- The system enforcing the 1:1 mission-scenario relationship and the professor-mission gate.

### User stories

- **US1 (P1)**: As a player I record scenario results so the campaign advances and each new scenario
  receives its side mission.
- **US2 (P1)**: As a player I see and correct which mission belongs to the current scenario and
  record whether it was defeated.
- **US3 (P2)**: As a player I track Overseer defeats independently of the missions.
- **US4 (P1)**: As a player the campaign ends as victory or defeat according to the professor
  mission, and I can reopen and re-derive the outcome.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Creation and progression (Priority: P1)

- **Given** an empty run list, **When** I create a `007` run, **Then** `scenario1` is `CURRENT`,
  one random regular mission is assigned to scenario 1, `Proteger al Profesor` is assigned to
  scenario 5, `overseers` are all false and `campaignResult` is `null`.
- **Given** a `CURRENT` scenario, **When** I mark it `SUCCESSFUL`, **Then** the next scenario becomes
  `CURRENT` and receives one regular mission that is not yet assigned.
- **Given** a reload, **When** I re-enter the run, **Then** every assignment and result is unchanged.

### User Story 2 — Mission table (Priority: P1)

- **Given** the current scenario's mission, **When** I change its `Escenario asignado`, **Then** the
  change persists if the 1:1 relation and the professor invariant hold.
- **Given** a mission whose scenario is not `CURRENT`, **When** I look at its controls, **Then** the
  assignment and result controls are disabled.
- **Given** a mission, **When** I check `Derrotada`, **Then** `No derrotada` clears, and the reverse.

### User Story 3 — Overseers (Priority: P2)

- **Given** the Overseer group, **When** I toggle one, **Then** only that Overseer is stored and
  mission results are untouched.

### User Story 4 — Gated outcome (Priority: P1)

- **Given** scenario 5 is `CURRENT` and the professor mission has no result, **When** I inspect the
  scenario actions, **Then** neither `Superado` nor `Derrota final` is offered.
- **Given** the professor mission is `Derrotada`, **Then** only `Superado` is offered and completing
  it stores `COMPLETED`, `campaignResult: "WIN"` and the end date.
- **Given** the professor mission is `No derrotada`, **Then** only `Derrota final` is offered and
  failing scenario 5 stores `LOST`, `campaignResult: "LOST"` and the end date in both difficulties.
- **Given** a terminal 007 run, **When** I reopen it, **Then** the status returns to `IN_PROGRESS`,
  `endDate` and `campaignResult` clear and the professor result is preserved.
- **Given** a scenario 1–4, **When** I revert it to pending, **Then** the later non-pending
  scenarios cascade, their missions are unassigned and their results cleared.

## 4. Functional requirements *(mandatory)*

- **F019-FR-001**: When a `007` run is created, the system MUST initialize scenario statuses, assign
  the scenario 1 mission and the professor mission, and set empty Overseers and a null result.
- **F019-FR-002**: When a run is reloaded, the system MUST keep every assignment and result.
- **F019-FR-003**: The detail MUST render the five missions with name, assignment dropdown and the
  two result checkboxes, plus the five Overseer checkboxes.
- **F019-FR-004**: The system MUST allow assignment and result edits only while the mission's
  assigned scenario is `CURRENT` and the run is `IN_PROGRESS`.
- **F019-FR-005**: The system MUST reject a manual assignment that breaks the 1:1 relation, moves
  the professor mission off scenario 5 or puts another mission on scenario 5.
- **F019-FR-006**: The system MUST keep `isDefeated` and `isNotDefeated` mutually exclusive, with
  both false as the valid unrecorded state.
- **F019-FR-007**: The system MUST persist Overseer defeats independently of missions.
- **F019-FR-008**: When a scenario becomes `SUCCESSFUL`, the system MUST advance the next scenario
  and assign it an unassigned regular mission.
- **F019-FR-009**: The system MUST offer the scenario 5 result actions only as allowed by the
  professor mission result.
- **F019-FR-010**: When scenario 5 is `SUCCESSFUL`, the system MUST store `COMPLETED`, `"WIN"` and
  the end date; when `FAILED`, `LOST`, `"LOST"` and the end date, in both difficulties.
- **F019-FR-011**: When a terminal run is reopened, the system MUST clear `endDate` and
  `campaignResult` and keep the professor result.
- **F019-FR-012**: When a scenario 1–4 is reverted to pending, the system MUST cascade the later
  scenarios, unassign their missions and clear their results; a reopen MUST preserve them.
- **F019-FR-013**: Every change MUST be persisted through the shared repository with the shared
  retry and save-error behaviour.
- **F019-FR-014**: Backup import MUST reject broken assignments, ambiguous results, unknown keys or
  an unknown `campaignResult`.
- **F019-FR-015**: The campaign MUST join the playable set and the preview seeds without adding a
  router, dependency, schema version or PWA change.

## 5. Key entities

- `SideMissionProgress`: `missionKey`, `missionNameEs`, `setNumber`, `assignedScenario` (1–5 or
  null), `isDefeated`, `isNotDefeated`. Exactly five, ordered by `setNumber`.
- `overseers`: map of the five Overseer keys to booleans, default false.
- `campaignResult`: `"WIN" | "LOST" | null`, derived from the professor mission.
- Scenario entries: the shared `scenario1`–`scenario5` records with their statuses.

## 6. Success criteria *(mandatory)*

- Every functional requirement has a passing test and every BR has a testable assertion.
- The manual checklist `src/features/campaign-007/ui/run-detail-007.manual-check.md` records the
  browser pass: creation, table editability, gates, outcome, reversion, terminal state and 360 px.
- `npm run test:ci`, `npx tsc -b`, `npm run lint`, `npm run verify:docs` and `npm run build` pass.
- No router, runtime dependency, schema version or PWA change is introduced.

## 7. Assumptions

- Scenario labels come from `campaignData.json`: `Unus`, `Cuatro Jinetes`, `Apocalipsis`,
  `Bestia Oscura`, `En Sabah Nur`.
- Mission and Overseer labels come from `missionsData.json` and `overseersData.json`.
- The mission assigned to scenario 1 is random among the four regular missions at creation.
- Reverting a scenario unassigns the cascaded missions because the assignment rule runs on the
  `PENDING` → `CURRENT` transition.

## 8. Dependencies

- `specs/campaigns/007-age-of-apocalypse/*` and `.sources/data/campaigns/007-age-of-apocalypse/`.
- Shared shell and lifecycle: `src/features/campaign-run-detail/`, `src/features/run-lifecycle/`.
- Creation: `src/features/campaign-run-creation/`; persistence and backup: `src/features/run-lifecycle/data/`.
- Theme: `src/features/shared-theme/styles/campaigns/007-age-of-apocalypse.css` (already present).

## 9. Out of scope

- Modelled mission rewards or benefits; the side missions are trackers only.
- Any change to other campaigns' behaviour or to the shared progression rules.
- A generic campaign engine or a per-campaign router.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| — | No new decision was needed; the campaign contract and its BR-1–BR-7 govern this feature. |

### Feature 029 amendment (2026-12-17)

The shared success modal has no scenario-row options for campaign 007 and successful rows add no option summary. `scenarioResultOptions` gating of `Superado`/`Derrota final` is unchanged, confirming applies the existing outcome/mission behavior, and reversion actions plus the missions and overseers sections are unchanged. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
