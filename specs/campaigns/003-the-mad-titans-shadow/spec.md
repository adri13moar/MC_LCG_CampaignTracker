<!-- spec-meta
{"campaignId":"003","document":"spec"}
-->

# The Mad Titan's Shadow — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the boolean narrative checkbox mechanics of The Mad Titan's Shadow
> campaign. The data model, UI mapping, and business rules go in `data_spec.md`
> (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "The Mad Titan's Shadow" campaign tracking experience: how the system manages independent boolean checkboxes that track specific campaign log narrative states across 5 scenarios played in order: Ebony Maw, Tower Defense, Thanos, Hela, and Loki. Each scenario has checkboxes that record whether certain cards have been added to the campaign reserve or whether specific conditions were met. Scenario 5 (Loki) has no campaign log checkboxes. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to track narrative checkboxes so that campaign log states are preserved across scenarios.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new The Mad Titan's Shadow campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Campaign-Specific Requirements

- FR-4: WHEN a scenario's status is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow the user to toggle each boolean narrative field belonging to that scenario (see `data_spec.md`, § "Field Specifications & User Interface (UI) Mapping").
- FR-5: WHEN a scenario's status is `PENDING` or `FAILED`, THEN THE SYSTEM SHALL lock (disable) all boolean narrative fields of that scenario. On `FAILED` the current values are preserved; on retry (`FAILED` → `CURRENT`) the fields unlock and keep their values.
- FR-6: WHEN a scenario's status changes back to `PENDING` (from `SUCCESSFUL` or `CURRENT`), THEN THE SYSTEM SHALL revert all boolean narrative fields of that scenario to `false`.
- FR-7: WHEN a scenario's status changes from `SUCCESSFUL` back to `CURRENT`, THEN THE SYSTEM SHALL unlock that scenario's boolean narrative fields for editing while preserving their current values.
- FR-8: THE SYSTEM SHALL treat all campaign log boolean narrative fields as independent — no toggle of one field SHALL affect another field.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- An empty campaign log: all boolean narrative fields remain `false`; the system SHALL show them unchecked and editable when their scenario is `CURRENT` or `SUCCESSFUL` (per FR-4/FR-5).
- Campaign reversion after `COMPLETED`: per the common `data_spec.md` reversion rules, the last scenario becomes `CURRENT` again. Scenario 5 (Loki) has no narrative fields, so only the shared status selector is affected there. Narrative fields of scenarios that are `SUCCESSFUL` remain editable and keep their current values (per FR-4 and the 003 editability override of the common read-only `SUCCESSFUL` rule). Unlocking a scenario does not unlock prior/later scenarios.
- Scenario status changed from `SUCCESSFUL` to `CURRENT`: narrative fields of that scenario remain editable and keep their values (per FR-7).
- Scenario status `FAILED` (retryable): narrative checkboxes are locked and their current values are preserved; on retry (`FAILED` → `CURRENT`) they unlock and keep those values (per FR-5).
- Last-scenario reversal after `COMPLETED`: changing the last scenario's status directly does not auto-revert the campaign `status`; the user must manually set it back to `IN_PROGRESS` (which sets the last scenario to `CURRENT` per the common rule). Since scenario 5 has no narrative fields, this reversal has no checkbox fallout.

### Out of Scope

- Visual styling and aesthetics (defined in `visual_spec.md`).
- Scenario 5 (Loki) has no campaign log narrative checkboxes; no narrative fields are modelled for it.

## 5. Closure

### Completion Criteria

- All FRs (FR-1 to FR-8) have passing unit tests.
- The 4 scenarios with narrative checkboxes (`scenario1`–`scenario4`) render their checkboxes gated by scenario status per FR-4/FR-5.
- Scenario 5 (Loki) renders with no narrative checkboxes.
- Empty-log edge case and reversion edge cases verified (see Edge Cases).

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Not implemented |
| Implemented by | — |
| Pending verification | — |
| Last reviewed | 2026-12-04 |
<!-- END GENERATED: implementation-status -->
