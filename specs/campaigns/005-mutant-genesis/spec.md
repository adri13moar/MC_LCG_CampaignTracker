<!-- spec-meta
{"campaignId":"005","document":"spec"}
-->

# Mutant Genesis — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for player roles, future/past cards, captured allies, and card-pool
> selection of the Mutant Genesis campaign. The data model, UI mapping, and
> business rules go in `data_spec.md` (this directory); aesthetics go in
> `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of "Mutant Genesis" campaign tracking experience: how the system manages player role selection with associated aspects and upgrades, future/past card assignment across 5 scenarios, captured allies tracking, and the Jubilee removal cascade mechanic. The campaign has 5 scenarios played in order, with scenario-defeat trackers and a card-pool selection system. The data persisted to support this behaviour is defined in `data_spec.md`.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that enforces campaign rules. Player configuration (including HP tracking, required only in Expert campaign difficulty) is inherited from `specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to record scenario results to advance the campaign.
- H2: As a player I want to select a unique role so that my deck-building options are defined.
- H3: As a player I want to assign future/past cards to scenarios so that the encounter deck is set up correctly.
- H4: As a player I want to track captured allies so that the campaign log reflects rescue progress.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new Mutant Genesis campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`.
- FR-2: WHEN a `CURRENT` scenario is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL advance the next scenario to `CURRENT`.
- FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date.

#### Campaign-Specific Requirements

- FR-4: WHEN a new Mutant Genesis campaign run is created, THEN THE SYSTEM SHALL initialize `role` as editable and all role upgrade arrays as empty for each player.
- FR-5: WHEN a player selects a role during Scenario 1, THEN THE SYSTEM SHALL copy the associated aspects from `campaignRoles.json` and enforce role uniqueness across players.
- FR-6: WHEN Scenario 1 is marked `SUCCESSFUL`, THEN THE SYSTEM SHALL lock all player roles (immutability).
- FR-7: WHEN a scenario side scheme is defeated (scenario defeat checkbox checked), THEN THE SYSTEM SHALL unlock role upgrade cards for the next scenario (Scenario 1 upgrades are unconditional).
- FR-8: WHEN a Future Past card is recorded in a scenario's encounter deck (Scenarios 1–4), THEN THE SYSTEM SHALL store it in that scenario's card list. Multiple cards may be recorded in one scenario, and the same card may be recorded in more than one scenario. Scenario 5 consumes the recorded cards but adds no new record.
- FR-9: WHEN Jubilee is marked as removed in Scenario 3 or 4, THEN THE SYSTEM SHALL force `InPlay=false` for that same scenario (if in Scenario 3/4) and all later scenarios, and lock the corresponding checkboxes.
- FR-10: WHEN Jubilee removal is reverted (Removed unchecked), THEN THE SYSTEM SHALL restore the previous `InPlay` values for affected scenarios.
- FR-11: WHEN captured allies are recorded in Scenario 2, THEN THE SYSTEM SHALL allow recording which allies are removed from the campaign in Scenario 3 (free-text note).
- FR-12: WHEN `campaignDifficulty` is `EXPERT` and Scenario 5 (Magneto) is defeated by the villains (objective failed), THEN THE SYSTEM SHALL transition campaign status to `LOST`.
- FR-13: WHEN a role upgrade is used in a scenario, THEN THE SYSTEM SHALL persist it per scenario (not cumulative) and retire it at the end of that scenario.
- FR-14: WHEN a backup is imported, THEN THE SYSTEM SHALL validate that each player's `role` exists in `campaignRoles.json` and reject invalid roles.

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/005-mutant-genesis/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5 (`Proyecto Despertar`, `Molde Maestro`, `Ataque a la Mansión`, `Magneto`): "Each player may place 1 acceleration token on the main scheme to heal their identity to its full hit point value." The persisted usage marker is `scenarios[key].healedPlayers`; developer decisions D-166, D-170 and D-173 apply.

- FR-15: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` panel/button (feature 034) on each Expert player card (`[data-role="expert-heal-panel"]` / `[data-action="heal"]`). `NORMAL` runs SHALL hide the Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (D-166).
- FR-16: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, the player's `currentHp` is numeric and below printed HP, and the player number is not already in the active scenario's `healedPlayers` list (D-173).
- FR-17: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the campaign's Spanish explanation (exact copy in `data_spec.md`) without writes or randomness. Cancelling, pressing Escape or the native cancel event SHALL change nothing (D-166).
- FR-18: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, append the player number to the active scenario's `healedPlayers`, restore the player's `currentHp` to printed HP, persist the run in one write, and show the result only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on domain refusal the shared dialog SHALL show the mapped Spanish message (D-166, D-170).
- FR-19: Each Expert heal SHALL restore the player's `currentHp` to the hero's full printed HP, SHALL be allowed at most once per player per scenario setup (recorded in that scenario's `healedPlayers`), and SHALL NOT use random selection; the policy SHALL never call the injected random port. The heal's cost is the tabletop acceleration token described in the dialog copy (1 acceleration token on the main scheme); no other state is persisted (D-170).
- FR-20: `scenarios[key].healedPlayers` SHALL be an optional additive field on every Mutant Genesis scenario entry (including `scenario5`), defaulting to `[]` when missing and never rewritten on read. The field SHALL require no persisted-shape, IndexedDB schema or backup format version bump; existing runs remain readable and backup/import round-trips the field (D-170).

## 4. Rules and Constraints

### Non-Functional Requirements

- The system must work offline (no backend calls for core features).
- All user-facing messages must be in Spanish (Spain).

### Edge Cases

- **Jubilee same-scenario revert:** `scenario2InPlay` is an independent checkbox and preserves its previous value when toggled. It is not affected by cascade rules (removal only applies in Scenarios 3 and 4).
- **Future Past cards:** The campaign log records Future Past cards in the encounter deck for Scenarios 1–4, with multiple cards allowed per scenario and no cross-scenario uniqueness. The victory display is a single list of cards defeated in Scenarios 1–4 and removed from the campaign. Scenario 5 uses the recorded cards but adds no new record.
- **Expert HP tracking:** In Expert difficulty, player HP must be tracked and persisted. HP changes are recorded per scenario.
- **Import role validation:** If a backup contains a player role not found in `campaignRoles.json`, the import must reject the file.
- **magnetoFortressDefeated informational:** This checkbox is informational only and editable exclusively when Scenario 5 is `CURRENT`. It does not gate other fields.
- **Role upgrade gating cascade:** If a player misses defeating a side scheme in Scenario N, upgrades for Scenario N+1 remain locked until the defeat is recorded (retroactive unlock).
- **Expert Scenario 5 defeat:** Failing Scenario 5 on Expert difficulty (players lose the objective) overrides normal campaign completion and transitions to `LOST`.

### Out of Scope

- Rules for scenario titles/rewards beyond the `scenarioDefeats` boolean flags.
- Campaign-specific modular set selection mechanics.
- Visual styling and aesthetics (defined in `visual_spec.md`).

## 5. Closure

### Completion Criteria

- All FRs have passing unit tests.
- Each BR in `data_spec.md` has at least one testable condition verified.
- Role uniqueness validation rejects duplicate roles (BR-1).
- Role immutability prevents changes after Scenario 1 completion (BR-2).
- Role change resets upgrades and aspects correctly (BR-3).
- Future Past cards are recorded per scenario 1–4, multiple cards per scenario, with independent victory-display flags (BR-4).
- Role upgrade per-scenario persistence and gating work correctly (BR-5).
- Jubilee cascade rules apply only to Scenarios 3 and 4 (BR-8).
- Expert Scenario 5 defeat transitions to `LOST` (BR-9).
- Import validation rejects invalid roles and out-of-range card numbers.

### Open Questions

- None.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`015-campaign-005-run-detail`) |
| Implemented by | `015-campaign-005-run-detail` |
| Pending verification | 015 T039 manual visual and accessibility checks |
| Last reviewed | 2026-12-10 |
<!-- END GENERATED: implementation-status -->
