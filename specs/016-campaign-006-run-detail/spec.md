# Spec 016 — Campaign 006 Run Detail, Marauders and Playable Creation

**Feature Branch**: `016-campaign-006-run-detail`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Implement campaign 006 NEXT Evolution: Marauders, side schemes, Morlocks, Hope Summers and playable creation."

Campaign 006 rules are cited as `006 FR-x` (see `specs/campaigns/006-next-evolution/spec.md`); this feature's own requirements use `F016-FR-xxx`.

## 1. Context and objective

Campaign `006-next-evolution` has a complete contract but no implementation. This feature adds its
detail: three unique defeated Marauders, the scenario 2 randomizer, saved Morlocks, Hope Summers'
damage, six fixed player side-scheme trackers with locking, scenario reset actions, the Expert
Stryfe defeat, preview demos and playable creation.

## 2. Needs

### Users / actors

- Player group continuing a 006 run with 1–4 players.
- Player selecting the three unique Marauders and drawing the scenario 2 Marauder.
- Player tracking Morlocks, Hope Summers and the six side schemes.
- Player starting a 006 run from `Nueva partida`.

### User stories

- **US1 (P1)**: Enter and review a 006 run.
- **US2 (P1)**: Record results, block scenario 1 until its prerequisites, lose the Expert final scenario and reopen.
- **US3 (P1)**: Select three unique Marauders, reset the selection and draw the scenario 2 Marauder.
- **US4 (P1)**: Track saved Morlocks and Hope Summers.
- **US5 (P2)**: Manage the six side schemes, their locks and resets.
- **US6 (P1)**: Create a 006 run and review the preview.

## 3. User scenarios and testing

### US1 — Enter and review

1. Entering a stored 006 run changes nothing.
2. Labels `Asedio Morlock`, `A la Fuga`, `Juggernaut`, `Mister Sinister`, `Stryfe`.
3. A campaign without definitions shows the unsupported state.

### US2 — Results and lifecycle

1. `CURRENT` 1–4 success advances the next.
2. Scenario 1 success is blocked until exactly 3 unique Marauders and saved Morlocks 1–4 are set (D-72).
3. The fifth success completes the campaign.
4. An Expert Stryfe defeat sets `LOST`; a Normal final defeat is not offered.
5. Terminal runs are read-only.

### US3 — Marauders

1. Three dropdowns; a selected Marauder is unavailable in the other slots.
2. The selection persists immediately; duplicates are rejected.
3. Scenario 1 success is blocked until three unique values exist.
4. A manual reset clears the selection and the scenario 2 draw while scenario 1 is current.
5. The scenario 2 randomizer is disabled until three are selected and can draw once; it resets when scenario 1 or 2 reverts (D-75).

### US4 — Morlocks and Hope

1. `savedMorlocks` offers 1–4, is required for scenario 1 success, and is read-only once scenario 1 is successful.
2. 0 is not selectable; a lost scenario 1 is recorded `FAILED` and leaves `savedMorlocks` null.
3. Hope damage offers 0–3 for scenarios 3 and 4, defaults to 0 and resets on reversion.

### US5 — Side schemes

1. Six fixed rows with the source names; `chosenScenario` is null or 1–5.
2. A scheme can be assigned while the target scenario is current; `isAchieved` requires an assignment.
3. `isAchieved` stays editable while its scenario is successful.
4. On a full reversion, unachieved schemes lock (preserved assignment, frozen), achieved schemes reset to null/false (D-74).
5. Locked rows are read-only; a successful→current reopen does not lock.

### US6 — Creation and preview

1. Campaign 006 enables `Nueva partida`.
2. A created run uses `006-{heroeId}-{aspect}-{NNN}`, five scenarios, empty Marauders, null Morlocks, zero Hope damage and six default side schemes.
3. Duplication/export/import preserve the fields.
4. Preview offers early, mid and terminal demos.

## 4. Functional requirements

### Entry, results and lifecycle

- **F016-FR-001**: Entering a 006 run SHALL open its detail without changing stored data.
- **F016-FR-002**: `Volver` SHALL return to the 006 run list; navigation stays ephemeral.
- **F016-FR-003**: Loading SHALL show skeleton, error with `Reintentar`, or not-found with `Volver`.
- **F016-FR-004**: The header/summary SHALL show campaign name, cover, date, players, difficulties and status with the standard labels.
- **F016-FR-005**: The five scenarios SHALL render as `Asedio Morlock`, `A la Fuga`, `Juggernaut`, `Mister Sinister`, `Stryfe` with the standard status labels.
- **F016-FR-006**: Unsupported and inconsistent states SHALL follow the shared detail.
- **F016-FR-007**: Advancing a current scenario 1–4 SHALL set it successful and the next current; the fifth success SHALL complete the run.
- **F016-FR-008**: Scenario 1 SHALL NOT be markable successful unless exactly three unique Marauders are selected and `savedMorlocks` is 1–4 (D-72).
- **F016-FR-009**: A defeat action SHALL exist only for scenario 5 in `EXPERT`; it SHALL set it `FAILED`, the run `LOST` and `endDate`; no retry SHALL be offered.
- **F016-FR-010**: A Normal final defeat SHALL NOT be offered.
- **F016-FR-011**: `Abandonar` and `Reabrir` SHALL reuse feature 004; terminal runs SHALL disable gameplay controls.
- **F016-FR-012**: Tab sync SHALL reload the run; failed writes SHALL keep the previous state and allow retry.

### Marauders

- **F016-FR-013**: `defeatedMarauders` SHALL be an array of 0–3 unique Marauders from the seven source keys.
- **F016-FR-014**: Three dropdowns SHALL render the Spanish labels; a selected Marauder SHALL be unavailable in the other slots.
- **F016-FR-015**: Assigning/clearing a slot SHALL persist immediately and reject duplicates.
- **F016-FR-016**: A manual reset SHALL clear the selection and `marauderScenario2`, enabled only while scenario 1 is current.
- **F016-FR-017**: `marauderScenario2` SHALL be null or one of the four Marauders not defeated.
- **F016-FR-018**: The randomizer SHALL be disabled until three Marauders are selected and once a draw exists; it SHALL pick one remaining Marauder with an injectable RNG (D-75).
- **F016-FR-019**: Reverting scenario 1 or 2 to `CURRENT` or `PENDING` SHALL reset `marauderScenario2` to null; `defeatedMarauders` SHALL NOT reset automatically.
- **F016-FR-020**: Every Marauder change SHALL keep the selection unique and within the seven source keys.

### Morlocks and Hope Summers

- **F016-FR-021**: `savedMorlocks` SHALL be null or an integer 1–4; 0 SHALL never be stored.
- **F016-FR-022**: `savedMorlocks` SHALL be editable only while scenario 1 is current and SHALL be read-only once it is successful or the run is terminal.
- **F016-FR-023**: Hope Summers damage SHALL be 0–3 for scenarios 3 and 4, default 0, editable while the scenario is current or successful, and reset to 0 on reversion.
- **F016-FR-024**: Hope controls SHALL use the labels `Daño de Hope Summers (Escenario 3)` and `Daño de Hope Summers (Escenario 4)` with values 0–3.

### Side schemes

- **F016-FR-025**: The run SHALL expose six fixed side-scheme rows in source order with the keys `GATHER_THE_TEAM`, `ESTABLISH_SAFE_HAVEN`, `GEAR_UP`, `MISSION_PREP`, `PRACTICE_MANEUVERS`, `PREPARE_DEFENSES`.
- **F016-FR-026**: The rows SHALL show the Spanish scheme name, encounter card and environment from the data contract.
- **F016-FR-027**: `chosenScenario` SHALL be null or 1–5 and assignable while the target scenario is current; locked rows SHALL preserve it.
- **F016-FR-028**: `isAchieved` SHALL require an assignment, be editable while the assigned scenario is current, and stay editable while it is successful.
- **F016-FR-029**: A full reversion of a scenario SHALL lock every assigned, unachieved scheme (preserving the assignment) and reset every assigned, achieved scheme to null/false.
- **F016-FR-030**: A `SUCCESSFUL`→`CURRENT` reopen SHALL NOT lock or reset side schemes.
- **F016-FR-031**: Locked rows SHALL be read-only, SHALL ignore reassignment/achievement changes and SHALL be shown as blocked.
- **F016-FR-032**: Reversion actions SHALL offer `Reabrir escenario` only for the last successful scenario and `Revertir a pendiente` for any successful scenario, with confirmation (D-74).
- **F016-FR-033**: A reset SHALL also clear the Hope damage of the reverted scenario and reset the scenario 2 Marauder when scenario 1 or 2 reverts.

### Creation, import and presentation

- **F016-FR-034**: Campaign 006 SHALL join the playable set and reuse the creation form.
- **F016-FR-035**: A created run SHALL use `006-{heroeId}-{aspect}-{NNN}`, five scenarios, an empty Marauder list, null Morlocks, zero Hope damage and six default side-scheme rows read through defaults (D-73).
- **F016-FR-036**: Duplication/export/import SHALL preserve 006 fields; the wire format and schema SHALL stay unchanged.
- **F016-FR-037**: Import validation SHALL reject more than three or duplicate Marauders, a scenario 2 draw inside the defeated list, `savedMorlocks` outside null/1–4, missing/invalid side schemes, `chosenScenario` outside null/1–5, achieved-without-assignment, locked inconsistencies and Hope damage outside 0–3.
- **F016-FR-038**: Missing 006 fields SHALL read as defaults without migration.
- **F016-FR-039**: The screen SHALL use the campaign 006 theme and European Spanish labels.
- **F016-FR-040**: Preview demos SHALL be added; no router, dependency, generic engine, schema or PWA change SHALL be introduced.

## 5. Key entities

- **Marauder Catalog**: Seven keys and Spanish labels.
- **Side Scheme Catalog**: Six keys with Spanish scheme, encounter and environment labels.
- **Campaign 006 Run Fields**: `defeatedMarauders`, `marauderScenario2`, `savedMorlocks`, `hopeSummersDamageScenario3`, `hopeSummersDamageScenario4`, `playerSideSchemes` (optional).
- **Side Scheme Progress**: `schemeKey`, `chosenScenario`, `isAchieved`, `isLocked`.
- **Playable Campaign Set**: Expanded to include `006`.

## 6. Success criteria

- **SC-001**: Every FR has a test written before production logic.
- **SC-002**: Entering/leaving leaves the run unchanged.
- **SC-003**: Three unique Marauders, the hard block, reset and randomizer are verified.
- **SC-004**: Morlocks and Hope validation/reset are verified.
- **SC-005**: Side-scheme assignment, achievement, locks and reopen semantics are verified.
- **SC-006**: Expert final defeat sets `LOST`; Normal is not offered.
- **SC-007**: A created 006 run has the canonical id, five scenarios and documented defaults.
- **SC-008**: Campaigns 001–005 stay green; all gates pass.

## 7. Assumptions

- Selections persist immediately; only the scenario 1 `SUCCESSFUL` transition is hard-blocked (D-72).
- `playerSideSchemes` is a fixed six-row tuple; missing data reads as six defaults and the first write persists the complete table (D-73).
- Explicit reversion actions implement BR-5; shared abandonment does not apply campaign-specific locks (D-74).
- The randomizer is injectable and resets whenever scenario 1 or 2 reverts (D-75).
- 006 has no campaign-defeat rule beyond the Expert final defeat; no Normal final defeat or retry.

## 8. Dependencies

- Campaign 006 `spec.md`, `data_spec.md`, `visual_spec.md` and source data.
- Common `specs/campaigns/data_spec.md`, features 004, 005/010/013/014/015 patterns, 007 preview and 012 creation.

## 9. Out of scope

- Benefits from achieving side schemes.
- Modular set selection.
- A visual redesign (existing 006 theme applies).
- Common run editing, creation-form, backup-format or schema changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-04, D-20 | Ephemeral navigation. |
| D-29, D-30 | Preview outside production entry. |
| D-45 | Automatic completion. |
| D-48, D-52 | Canonical ids and counter. |
| D-49 | 006 becomes playable. |
| D-51, D-53 | Creation form unchanged. |
| D-72 | Immediate persistence; scenario 1 success hard-blocked. |
| D-73 | Six side schemes read as defaults; fixed tuple. |
| D-74 | Explicit reversion actions with locks/resets. |
| D-75 | Injectable randomizer, reset on reversion. |

### Feature 029 amendment (2026-12-17)

The success modal has no campaign 006 scenario-row options and successful rows add no option summary. Scenario 1 Marauder/Morlock prerequisites disable the modal confirm with the existing messages and the inline row block is removed; row `Reabrir escenario`/`Revertir a pendiente` actions and the section-level Marauders, saved Morlocks, Hope damage and side schemes are unchanged. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
