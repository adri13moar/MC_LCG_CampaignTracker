<!-- spec-meta
{"campaignId":"009","document":"spec"}
-->

# Civil War — Campaign Functional Specification

> **\u26a0\ufe0f OUT OF SCOPE** \u2014 This product **is not a campaign** (no campaign mode; 4
> prebuilt standalone scenarios + competitive mode). This spec documents the
> current state of the analysis but **will not be implemented** in the tracker.

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for side selection (Registration/Resistance) and scenario pack
> progression of the Civil War campaign. The data model, UI mapping,
> and business rules go in `data_spec.md` (this directory); aesthetics go in
> `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "Civil War" campaign tracking experience: how the system manages the immutable side selection (Registration or Resistance) at campaign creation and the resulting configuration of leaders, main schemes, and modular sets. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to choose a side (Registration or Resistance) so that my campaign uses the correct leaders and modular sets.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

> The FRs below document the analysis state only. This product is out of scope
> and its FRs are not implementation targets.

- FR-1: WHEN a new Civil War campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Campaign-Specific Requirements

- [PENDING: EARS requirements to be extracted from campaign sheet — .sources/campaigns/009-civil-war/]

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/009-civil-war/rulebook_en.pdf`. The rulebook states that, unlike other expansions, "the Civil War expansion does not include five interconnected scenarios and a campaign mode. Instead, this expansion comes with four preconstructed scenarios plus everything you need to build your own custom scenarios." It defines no campaign log, no per-scenario victory gains and no Expert campaign recording, so there are no rewards between scenarios for the tracker to record; scenario status remains the only progression state.

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- [To be derived from data spec rules and common campaign behavior.]

### Out of Scope

- Number of scenarios and scenario-specific data (pending validation).
- Campaign log narrative states (pending validation).
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- [Campaign-specific test criteria to be defined.]

### Open Questions

- [NEEDS CLARIFICATION] Number of scenarios: pending validation against the physical product.
- [NEEDS CLARIFICATION] Scenario names: pending validation.
- [NEEDS CLARIFICATION] Campaign-specific per-scenario data fields: pending validation.
- [NEEDS CLARIFICATION] Campaign log narrative states: pending validation.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Not implemented |
| Implemented by | — |
| Pending verification | — |
| Last reviewed | 2026-12-04 |
<!-- END GENERATED: implementation-status -->
