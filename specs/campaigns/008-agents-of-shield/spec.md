<!-- spec-meta
{"campaignId":"008","document":"spec"}
-->

# Agents of S.H.I.E.L.D. — Campaign Functional Specification

> **Derived** template from `templates/common.md` (`functional-spec-generator`
> skill) for **campaign-centered** features. Functional acceptance criteria
> (EARS) for the mole deduction mechanic, accumulated evidence section, deduction
> grids, and scenario completion validation of the Agents of S.H.I.E.L.D.
> campaign. The data model, UI mapping, and business rules go in `data_spec.md`
> (this directory); aesthetics go in `visual_spec.md`.

## 1. Context

This document defines the **functional requirements** of the "Agents of
S.H.I.E.L.D." campaign tracking experience: how the system manages the
accumulated evidence section, how the deduction grids react, and how scenario
completion is validated and locked. The data persisted to support this behaviour
is defined in `data_spec.md`.

The campaign has 5 scenarios played in order. A dedicated "Evidencias
acumuladas" section holds evidence cards: one reveal slot per scenario 1-4,
revealed while the scenario is `CURRENT` or `SUCCESSFUL` (4 max), plus a button
in Scenario 5 to add the last 2 cards (up to 2 presses). Evidence feeds the
deduction grids and the final accusation but is not a gate for marking
scenarios 1-4 `SUCCESSFUL`. The mole is revealed automatically when the
deduction narrows to exactly one suspicion, or when the player records a
failed accusation.

All user-facing messages are in **Spanish (Spain)**.

## Clarifications

### Session 2026-12-10 (developer-approved resolutions)

- **Scenario storage:** `scenarios` is the only persisted scenario map. `scenario1`…`scenario5` are
  compile-time typed views of the same entries; the map status is authoritative.
- **Evidence reveal after reset:** a full reversion clears the scenario's evidence assignment and the
  `Revelar` button reappears; no hidden slot state is preserved.
- **Campaign abandonment:** the common rule wins. Non-successful scenarios become `PENDING`; no
  `CURRENT` scenario is converted to `SUCCESSFUL`.
- **`SUCCESSFUL` → `CURRENT`:** the common reversion rule wins. Scenario fields are preserved and
  unlocked, not reset.
- **Reversion while `ABANDONED`:** scenario reversion actions exist only while the campaign is
  `IN_PROGRESS`; terminal runs stay read-only.
- **JOLT and evidence timing:** there is no JOLT entry in the model, so the exclusion note is removed.
  Evidence is recorded for the final accusation but is not a gate for marking scenarios 1–4
  successful.
- **Thunderbolt lists:** `Thunderbolt` and `SurvivableThunderbolt` intentionally contain the same ten
  names; no separate JOLT entry exists.

## 2. Needs

### Users / Actors

Players (1 to 4), the group playing the Campaign Run, and the system that
enforces campaign rules. Player configuration (including HP tracking, required
only in Expert campaign difficulty) is inherited from
`specs/campaigns/data_spec.md`.

### User Stories

- H1: As a player I want to reveal evidence cards as I complete scenarios so that I can narrow down the mole.
- H2: As a player I want to see which suspicions are eliminated on the deduction grids so that I can track my investigation.
- H3: As a player I want to add up to 2 extra evidence cards in Scenario 5 so that I can complete the final deduction.
- H4: As a player I want to record my final accusation (and whether I needed more than one attempt) so that the campaign keeps a record of the mole outcome.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

#### Campaign Run Creation

- FR-1: WHEN a new Agents of S.H.I.E.L.D. campaign run is created, THEN THE SYSTEM SHALL randomly select one evidence card per type (MEANS, MOTIVE, OPPORTUNITY) as `moleTruth`, and SHALL initialize `moleRevealed` to `false`, `revealedEvidenceScenarios1To4` to all `null`, `remainingSecrets` to 2 per director, `scenario5.assignedEvidence` to an empty array, `scenario5.guessedMole` to `null`, and `scenario5.neededExtraAttempts` to `false`. The 3 `moleTruth` cards are excluded from the evidence reveal pool.
- FR-2: THE SYSTEM SHALL keep `moleTruth` hidden from the UI until the mole is revealed and SHALL NOT allow modifying it after creation.

#### Accumulated Evidence Section (Evidencias acumuladas)

- FR-3: WHEN a scenario 1-4 is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL enable one evidence reveal slot in the "Evidencias acumuladas" section for that scenario. The slot contains a "Revelar" button and an empty card placeholder.
- FR-4: WHEN the player presses the "Revelar" button for a scenario 1-4 slot, THEN THE SYSTEM SHALL randomly assign one evidence card from the available pool (cards not in `moleTruth` and not already revealed in another slot) to `revealedEvidenceScenarios1To4[scenarioNumber]`, display the card name as read-only, and recalculate the deduction grids.
- FR-5: ONCE an evidence card has been revealed in a slot, THEN THE SYSTEM SHALL lock that slot (no re-roll, no manual change). The card cannot be changed without reverting the scenario.
- FR-6: WHEN a scenario 1-4 reverts from `SUCCESSFUL` back to `PENDING` or `CURRENT`, THEN THE SYSTEM SHALL remove its accumulated evidence card from the section, return it to the available pool, clear `revealedEvidenceScenarios1To4[scenarioNumber]`, reset the slot state (the slot becomes enabled again if the scenario is `CURRENT` per FR-3, or hidden if `PENDING`), and recalculate the deduction grids.
- FR-7: THE SYSTEM SHALL display the accumulated evidence section when at least one scenario 1-4 is `CURRENT` or `SUCCESSFUL`. The section lists one row per slot, showing the scenario number, the revealed card name (or empty placeholder), and the reveal button (disabled when slot is filled or scenario is not `CURRENT` or `SUCCESSFUL`).

#### Scenario 5

- FR-8: WHEN scenario 5 is `CURRENT` AND all scenarios 1-4 are `SUCCESSFUL`, THEN THE SYSTEM SHALL enable the "Añadir carta de evidencia" button in the Scenario 5 section. The button may be pressed up to 2 times. Each press randomly assigns one remaining card (from the pool excluding `moleTruth` and already-revealed cards) to `scenario5.assignedEvidence`, displays it in the Scenario 5 section, and recalculates the deduction grids. The button is disabled after 2 presses or when the pool is empty.
- FR-9: WHILE scenario 5 is `CURRENT`, THE SYSTEM SHALL allow setting the radio button `scenario5.guessedMole` (`true`/`false`) and the checkbox `scenario5.neededExtraAttempts`; WHILE scenario 5 is `SUCCESSFUL`, THE SYSTEM SHALL lock both of them.
- FR-10: IF the user sets `scenario5.guessedMole` to `true` while more than one suspicion row remains non-eliminated across the deduction grids, THEN THE SYSTEM SHALL request explicit confirmation (Spanish message) before accepting the value.
- FR-11: WHEN exactly one suspicion row remains non-eliminated across the deduction grids, THE SYSTEM SHALL reveal the mole and set `moleRevealed` to `true`.
- FR-12: IF the user sets `scenario5.guessedMole` to `false`, THEN THE SYSTEM SHALL reveal the mole (the scenario revealed it with penalties) and set `moleRevealed` to `true`.

#### Scenario Completion Validation

- FR-13: IF a scenario 1-4 is missing any of its required specific fields when the user attempts to mark it `SUCCESSFUL`, THEN THE SYSTEM SHALL block the status change and display a Spanish error message listing the missing fields. A revealed evidence card is not required (approved resolution 2026-12-10).
- FR-14: IF `scenario5.guessedMole` is `null`, or any scenario 1-4 is not `SUCCESSFUL`, when the user attempts to mark scenario 5 `SUCCESSFUL`, THEN THE SYSTEM SHALL block the status change and display a Spanish error message.
- FR-15: THE SYSTEM SHALL allow marking scenario 5 `SUCCESSFUL` with any number of assigned evidence cards (0 to 2) as long as `scenario5.guessedMole` is set.

#### Locking and Reversion

- FR-16: WHEN a scenario becomes `SUCCESSFUL`, THE SYSTEM SHALL lock all its scenario-specific fields.
- FR-17: WHEN a scenario 1-4 changes from `SUCCESSFUL` back to `PENDING` or `CURRENT`, THEN THE SYSTEM SHALL unlock its fields, remove the accumulated evidence card (returning it to the pool), and re-enable the "Revelar" button while the scenario is `CURRENT`. On the transition to `CURRENT` (editing unlock), the scenario-specific data fields are preserved (common unlock rule, FR-18). On the transition to `PENDING` (full revert), the scenario-specific data fields revert to their default values and `remainingSecrets[scenarioNumber]` is restored to the values recorded for the previous scenario (the initial 2 per director for scenario 1). IF scenario 5 is `SUCCESSFUL` at the time of the revert, THEN scenario 5 also reverts to `CURRENT` (per base spec invariant), its `assignedEvidence` is cleared, and the "Añadir carta" button resets to 0 presses.
- FR-18: WHEN scenario 5 changes from `SUCCESSFUL` back to `PENDING` or `CURRENT`, THEN THE SYSTEM SHALL unlock its fields, clear `scenario5.assignedEvidence` (cards return to the pool), reset the "Añadir carta" button to 0 presses, revert the scenario-specific data fields (only on transition to `PENDING`; on transition to `CURRENT` they are preserved per the common unlock rule), and set the campaign `status` to `"IN_PROGRESS"` and `endDate` to `null` — UNLESS the campaign `status` is `"ABANDONED"`, in which case it stays `"ABANDONED"` (FR-20).
- FR-19: THE SYSTEM SHALL NOT reset `moleRevealed` on any scenario reversion.

#### Campaign Status

- FR-20: WHILE the campaign `status` is `"ABANDONED"`, THE SYSTEM SHALL keep it `"ABANDONED"` regardless of scenario statuses (explicit abandonment always wins over the derived `COMPLETED`/`IN_PROGRESS`).
- FR-26: IF scenario 5 is marked `FAILED` in an `EXPERT` run, THEN THE SYSTEM SHALL set the campaign `status` to `"LOST"` and `endDate` to the current date.
- FR-27: IF scenario 5 is marked `FAILED` in a `NORMAL` run, THEN THE SYSTEM SHALL set the scenario to `FAILED`, keep the campaign `status` as `"IN_PROGRESS"`, and allow the scenario to be retried (`FAILED` → `CURRENT`).

#### Deduction Grid Calculation

- FR-21: THE SYSTEM SHALL calculate the state of the 3 deduction grids in real time from the accumulated evidence cards (scenarios 1-4 reveal slots + Scenario 5 assigned cards) without persisting grid state.
- FR-22: THE SYSTEM SHALL eliminate a suspicion row when any of its 3 columns contains an accumulated evidence card; a card eliminates every row in which it appears, in each of the 3 director grids where it appears.
- FR-23: THE SYSTEM SHALL complete each deduction grid calculation in under 100ms.

#### Inconsistency Notifications

- FR-24: IF all 9 suspicions of a single director grid are eliminated, THEN THE SYSTEM SHALL notify the user of that director's inconsistency (Spanish).
- FR-25: IF all 27 suspicions across the 3 grids are eliminated, THEN THE SYSTEM SHALL notify the user of complete inconsistency (Spanish).

## 4. Rules and Constraints

### Non-Functional Requirements

- The deduction grid calculation must complete in under 100ms for a responsive user experience.
- The system must work offline (no backend calls for grid calculation or mole selection).
- All user-facing messages must be in Spanish (Spain).

### Error Messages (Spanish)

- FR-13 message: "Faltan campos requeridos para completar el escenario: {lista de campos que faltan}."
- FR-14 message: "Debe marcar si acertó el topo (¿Acertó? sí/no) antes de completar el Escenario 5."
- FR-10 confirmation: "Ha marcado que acertó el topo, pero aún hay más de una sospecha posible. ¿Confirma que acertó?"
- FR-24 message: "Inconsistencia detectada: todas las sospechas del director {directorName} han sido eliminadas."
- FR-25 message: "Inconsistencia completa: todas las sospechas han sido eliminadas. Revise sus selecciones de evidencia."

### Edge Cases

- **Empty accumulated section:** If no scenario 1-4 is `CURRENT` or `SUCCESSFUL`, the section is hidden and the grids show no eliminated suspicions.
- **Evidence timing:** A scenario 1-4 can be marked `SUCCESSFUL` without a revealed evidence card. The slot stays revealable while the scenario is `CURRENT` or `SUCCESSFUL`; revealing after success still feeds the grids and locks the slot.
- **All evidence accumulated:** With 4 revealed cards (scenarios 1-4) plus up to 2 optional cards (Scenario 5 button), the grids show the final deduction state. If exactly one suspicion remains, the mole is revealed permanently (FR-11).
- **More than one suspicion remaining after Scenario 5:** Allowed; scenario 5 completion is not gated by the grid. The player sets `guessedMole` explicitly (FR-15), with confirmation if marked correct while more than one suspicion remains (FR-10). If after all evidence is accumulated more than one suspicion remains, the system displays a message: "No se pudo identificar al topo de forma concluyente. Quedan múltiples sospechas posibles."
- **Single director inconsistency:** FR-24.
- **Complete inconsistency:** FR-25.
- **Pool sizing:** The available pool has 6 cards (9 total minus 3 `moleTruth`). Revealing up to 4 cards (scenarios 1-4) + up to 2 cards (Scenario 5 button) = all 6 used. The Scenario 5 button reveals the remaining cards from the pool.
- **Reveal order independence:** Slots in the accumulated section are independent; the player may reveal in any order across scenarios 1-4.
- **Scenario reversion with evidence:** On revert of a scenario 1-4, the card is removed from the section and returned to the pool; grids recalculate (FR-6/FR-17). On revert of scenario 5, `assignedEvidence` is cleared and the button resets (FR-18).
- **Scenario reversion with invalid defaults:** After reversion, the scenario remains `PENDING`/`CURRENT` until required fields are completed (FR-17/FR-13).
- **Scenario reversion cascade:** If a scenario 1-4 is reverted while scenario 5 is `SUCCESSFUL`, scenario 5's status also reverts to `CURRENT` (per base spec rules), its fields are unlocked, `assignedEvidence` is cleared, and the "Añadir carta" button resets. If scenario 5 was `CURRENT` at the time, it stays `CURRENT` — but marking it `SUCCESSFUL` is gated by FR-14 (all scenarios 1-4 must be `SUCCESSFUL`). If the campaign had already been set `COMPLETED` by scenario 5, reverting scenario 5 (cascade or direct) resets the campaign to `IN_PROGRESS` and clears `endDate`. The reverted scenario 1-4 loses its accumulated card. All affected scenarios must re-complete required fields.
- **Scenario 5 button + scenario 1-4 revert:** If the Scenario 5 button was used (cards added) and a scenario 1-4 subsequently reverts while scenario 5 is `SUCCESSFUL`, the base spec cascade forces scenario 5 to `CURRENT` (per FR-17), which clears `assignedEvidence` (cards return to the pool) and resets the button to 0 presses. The reverted scenario 1-4 also returns its card to the pool. All affected scenarios must re-complete required fields.
- **Campaign abandonment:** The grids remain viewable with the last calculated state; every non-`SUCCESSFUL` scenario becomes `PENDING` (per common spec reversion rules). The accumulated evidence section locks all revealed cards (no new reveal slots: only already-`SUCCESSFUL` scenarios keep their locked slots; `PENDING` ones are hidden). Scenario 5 reverts to `PENDING` if it was `CURRENT`, clearing `guessedMole` and `assignedEvidence`.
- **Expert final defeat:** Marking scenario 5 `FAILED` in an `EXPERT` run ends the campaign as `LOST` and sets `endDate` (FR-26).
- **Normal final defeat:** Marking scenario 5 `FAILED` in a `NORMAL` run keeps the campaign `IN_PROGRESS`; the scenario can be retried (FR-27).
- **Reveal permanence:** Once the mole is revealed (`moleRevealed` `true`), it stays visible even if the deduction changes later.
- **Concurrent tabs:** Evidence reveals and the mole outcome in one tab must be reflected in other tabs (via `BroadcastChannel`, per the common contract).

### Out of Scope

- The mole is identified automatically by the system through deduction grid calculation (FR-11/FR-21): when exactly one suspicion row remains non-eliminated, that row matches the hidden `moleTruth` and the system reveals it. The player does not need to manually identify the mole from the grids.
- Visual behavior of the deduction grid (icons, colors, layout) is defined in `visual_spec.md`.

## 5. Closure

### Completion Criteria

- All FRs (FR-1 through FR-27) have passing unit tests.
- Grid calculation logic is tested with various evidence accumulation combinations, including rows shared across director grids.
- Scenario 5 validation (`guessedMole` required; 0-2 assigned cards accepted) is tested.
- Evidence is not a gate for marking scenarios 1-4 successful (tested).
- Field locking after `SUCCESSFUL` is tested.
- Mole reveal (deduction and failed accusation) and reveal permanence are tested.
- Campaign creation initializes `moleTruth`, `moleRevealed`, and all scenario 5 fields correctly (tested).
- Accumulated evidence section shows correct slots, reveal buttons, and card display (tested).
- Scenario reversion removes accumulated cards, returns them to the pool, and resets Scenario 5 button (tested).
- The Expert scenario 5 defeat sets `LOST` and `endDate` (FR-26, tested).
- The Normal scenario 5 defeat stays `IN_PROGRESS` and is retryable (FR-27, tested).
- Explicit `ABANDONED` wins over the derived status (tested).
- All user-facing messages are in Spanish (Spain).

### Open Questions

- [RESOLVED] Scenario names confirmed via rulebook: 1 Black Widow, 2 Batroc, 3 M.O.D.O.K., 4 Thunderbolts, 5 Baron Zemo.

## Implementation status

<!-- BEGIN GENERATED: implementation-status -->
| Field | Value |
|---|---|
| Implementation | Complete (`017-campaign-008-run-detail`) |
| Implemented by | `017-campaign-008-run-detail` |
| Pending verification | 017 T030 manual visual and accessibility checks |
| Last reviewed | 2026-12-10 |
<!-- END GENERATED: implementation-status -->
