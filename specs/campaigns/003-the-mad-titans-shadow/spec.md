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

## Clarifications

### Session 2026-12-10

- Q: When a scenario is marked `SUCCESSFUL`, should the 003 narrative checkboxes stay editable for correcting mistakes, or become read-only until the scenario is reverted? → A: Declare an `[OVERRIDE, declared]` deviation — the boolean narrative fields stay editable while their scenario is `SUCCESSFUL`, and are reverted or preserved per FR-6/FR-7.
- Q: Should campaign 003 define a campaign-defeat rule (the run can become `LOST`), or explicitly remain a campaign where a failed final scenario is only ever retried? → A: No campaign-defeat rule — a failed scenario, including scenario 5, is retried in both difficulties; `LOST` is unreachable and documented as such.
- Q: How should the five scenario records be stored: only inside the shared scenario map, or also as the five separate typed scenario fields the 003 schema currently declares alongside it? → A: The `scenarios` map is the single persisted shape; `scenario1`…`scenario5` are typed views of the same entries, never a second copy.
- Q: How should the 003 theme apply its colours so the campaign look reaches shared components and does not leak into other campaigns? → A: Scope the tokens to `:root[data-campaign="003"]` and map the palette onto the shared semantic tokens (primary, surfaces, text, icon), keeping decorative gems/accents as extra tokens.
- Q: Should the eight narrative flags be stored as optional booleans where "missing" means not recorded yet, or as required booleans that always default to `false`? → A: Store them as optional booleans (`boolean | undefined`): a missing flag means "not recorded yet" and renders unchecked; the field is persisted only when the user toggles it. (The fields number nine: two in scenario 1, three in scenario 2, two in scenario 3, two in scenario 4.)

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
- No campaign-defeat rule: a `FAILED` scenario, including scenario 5, is retried via `FAILED` → `CURRENT` in both difficulties. The campaign `status` never becomes `LOST`.

### Out of Scope

- Visual styling and aesthetics (defined in `visual_spec.md`).
- Scenario 5 (Loki) has no campaign log narrative checkboxes; no narrative fields are modelled for it.
- Campaign defeat (`LOST`) and any campaign-level win/loss condition: this campaign defines none, so `LOST` is unreachable.

## 5. Closure

### Completion Criteria

- All FRs (FR-1 to FR-8) have passing unit tests.
- The 4 scenarios with narrative checkboxes (`scenario1`–`scenario4`) render their checkboxes gated by scenario status per FR-4/FR-5.
- Scenario 5 (Loki) renders with no narrative checkboxes.
- Empty-log edge case and reversion edge cases verified (see Edge Cases).
- A failed scenario, including scenario 5, is retryable in both difficulties and no `LOST` transition occurs.
- `scenario1`…`scenario5` and `scenarios["scenario1"]`…`scenarios["scenario5"]` resolve to the same entries, and a run round-trips through export/import with a single stored copy per scenario.
- A run whose narrative flags were never toggled keeps them absent on disk and renders them unchecked; toggling stores an explicit boolean and reading never writes defaults back.

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`014-campaign-003-run-detail`) |
| Implemented by | `014-campaign-003-run-detail` |
| Pending verification | 014 T039 manual visual and accessibility checks |
| Last reviewed | 2026-12-10 |
<!-- END GENERATED: implementation-status -->
