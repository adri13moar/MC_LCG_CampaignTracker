<!-- spec-meta
{"campaignId":"007","document":"spec"}
-->

# The Age of Apocalypse — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for side missions, Overseers, and dynamic assignment mechanics
> of The Age of Apocalypse campaign. The data model, UI mapping, and business
> rules go in `data_spec.md` (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "The Age of Apocalypse" campaign tracking experience: how the system manages side mission assignment (randomized per scenario with the professor mission fixed to Scenario 5), mission defeat/not-defeated tracking with mutual exclusivity, and Overseer defeat status. The campaign has 5 scenarios played in order. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to track side mission assignments and outcomes so that the campaign log is accurate.
- H3: As a player I want to record Overseer defeats so that campaign progress is tracked.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

> The `scenarioN` keys referenced below correspond to the numeric scenario index
> (1–5) used by `assignedScenario` in `data_spec.md` (Scenario 1 ↔ key `scenario1`, etc.).

- FR-1: WHEN a new The Age of Apocalypse campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.

#### Campaign-Specific Requirements

- FR-3: WHEN a scenario transitions from PENDING to CURRENT, THEN THE SYSTEM SHALL randomly assign one available side mission (not yet assigned) to that scenario. Scenario 1 (which starts as `CURRENT`) also receives a mission at run creation. Scenarios 1–4 receive regular missions; Scenario 5 always receives "Protect the Professor".
- FR-4: WHEN a side mission is assigned to a scenario, THEN THE SYSTEM SHALL persist the assignment in `assignedScenario` across sessions (assignments are not volatile).
- FR-5: WHEN a side mission result is recorded, THEN THE SYSTEM SHALL enforce mutual exclusivity: exactly one of `isDefeated` or `isNotDefeated` must be `true`, except for the initial unrecorded state where both are `false`.

#### Mission-Gated Scenario Completion

- FR-6: IF "Protect the Professor" has `isNotDefeated: true` (mission failed), THEN THE SYSTEM SHALL restrict Scenario 5 status to `FAILED` only — `SUCCESSFUL` is not available. WHEN Scenario 5 is marked `FAILED`, THEN THE SYSTEM SHALL transition campaign status to `LOST`, set `campaignResult` to `"LOST"`, and set `endDate` to the current date.
- FR-7: IF "Protect the Professor" has `isDefeated: true` (mission succeeded), THEN THE SYSTEM SHALL allow Scenario 5 to be marked `SUCCESSFUL`. WHEN Scenario 5 becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign status to `COMPLETED`, set `campaignResult` to `"WIN"`, and set `endDate` to the current date.
- FR-8: IF "Protect the Professor" has no result recorded yet (`isDefeated` and `isNotDefeated` both `false`), THEN THE SYSTEM SHALL restrict Scenario 5 status changes — neither `SUCCESSFUL` nor `FAILED` is available until the mission result is recorded.

#### Overseers and Manual Override

- FR-9: WHEN an Overseer is defeated, THEN THE SYSTEM SHALL record it in the `overseers` map independently of side mission results.
- FR-10: WHEN the user manually edits `assignedScenario` to correct an error, THEN THE SYSTEM SHALL allow the change only while the mission's assigned scenario is `CURRENT` and only if it preserves the 1:1 scenario–mission relationship (no duplicate assignments to a scenario) and keeps "Protect the Professor" on Scenario 5.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Campaign completion deferred:** If Scenario 5 becomes `CURRENT` but "Protect the Professor" has no result recorded yet, the campaign outcome is deferred (FR-8). Scenario 5 cannot be marked `SUCCESSFUL` or `FAILED` until the mission result is recorded. The campaign status remains `IN_PROGRESS`.
- **Mission result gates scenario status:** If the mission is failed (`isNotDefeated: true`), Scenario 5 can only be `FAILED` (FR-6). If the mission is succeeded (`isDefeated: true`), Scenario 5 can be `SUCCESSFUL` (FR-7).
- **Mission assignment persistence:** Assignments persist across sessions. If a session is reloaded, the same missions remain assigned to the same scenarios.
- **Professor mission fixed:** "Protect the Professor" is always assigned to Scenario 5 and cannot be assigned to any other scenario.
- **Mission assignment editability:** Manual corrections to `assignedScenario` are editable only while the mission's assigned scenario is `CURRENT`; once that scenario is `SUCCESSFUL` or `FAILED`, correcting the assignment requires reverting that scenario first (FR-10, `data_spec.md` BR-2).
- **Mission result editability:** The result checkboxes (`isDefeated`/`isNotDefeated`) of a mission are editable only while the scenario to which the mission is assigned is `CURRENT` (for the professor mission, Scenario 5). Once that scenario is recorded as `SUCCESSFUL` or `FAILED`, they are read-only (scenario record lock, per the common spec). Correcting a mis-recorded outcome requires reverting that scenario first.
- **Campaign outcome re-derivation on reversion:** Reverting Scenario 5 from `SUCCESSFUL` or `FAILED` reverts the campaign outcome if it was determined by it: campaign `status` returns to `IN_PROGRESS`, `campaignResult` to `null`, and `endDate` is cleared. The outcome is recomputed the next time Scenario 5 is marked `SUCCESSFUL` or `FAILED`.
- **Overseers independence:** Overseer defeat tracking is independent of side mission results. No rule links them.
- **Import validation:** `assignedScenario` values must be unique across missions (1:1 scenario-mission relationship); when assigned, "Protect the Professor" (setNumber 5) must be on scenario 5; and `campaignResult` must be `"WIN"`, `"LOST"`, or `null`.

### Out of Scope

- Side missions are trackers only; defeating them does not grant modeled benefits.
- Mission assignments persist across sessions (not volatile).
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- Each BR in `data_spec.md` has at least one testable condition verified.
- Mission assignment persists across sessions (FR-4).
- Mutual exclusivity of mission results is enforced (FR-5).
- Mission result gates Scenario 5 status: failed → FAILED only (FR-6); succeeded → SUCCESSFUL allowed (FR-7); no result → blocked (FR-8).
- Campaign completion is determined by "Protect the Professor" outcome (FR-7, FR-8).
- Overseer defeat tracking works independently (FR-9).
- Manual mission assignment correction is allowed only while the mission's assigned scenario is `CURRENT` and must preserve scenario-mission 1:1 and the professor-mission-on-Scenario-5 invariant (FR-10).
- Mission result editability: result checkboxes are read-only once Scenario 5 is `SUCCESSFUL` or `FAILED`; reverting Scenario 5 re-derives the campaign outcome.
- `campaignResult` is set correctly based on mission outcome.

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`019-campaign-007-run-detail`) |
| Implemented by | `019-campaign-007-run-detail` |
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
