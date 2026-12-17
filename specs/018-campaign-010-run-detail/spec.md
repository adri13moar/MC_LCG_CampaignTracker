# Spec 018 — Campaign 010 Run Detail, Non-linear Attempts and Playable Creation

**Feature Branch**: `018-campaign-010-run-detail`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Implement campaign 010 Fear No Evil: non-linear scenarios, villains, attempts, Kingpin and playable creation."

Campaign 010 rules are cited as `010 FR-x`; this feature's requirements use `F018-FR-xxx`.

## 1. Context and objective

Campaign `010-fear-no-evil` is the last active campaign without implementation. It is non-linear:
five fixed scenarios are attempted in any order, tracked by `isCompleted` and `attemptState`,
with unique villain assignment, a scenario randomizer, the Kingpin lock and the Mary outcome. This
feature adds the dedicated non-linear rendering path, creation-time villain mode, validation,
playability and preview demos.

## 2. Needs

- Player group continuing a 010 run.
- Player assigning villains in order or at random, using the scenario randomizer.
- Player tracking attempts, completions, Kingpin and Mary.
- Player starting a 010 run from `Nueva partida`.

## 3. User scenarios and testing

### US1 — Enter and review
1. Entering a stored run changes nothing.
2. The five scenarios show `Robo al Museo de Arte`, `La huida`, `Red de extorsión`,
   `Fuga de La Balsa`, `¡Paren las rotativas!`.
3. The dedicated non-linear path replaces the sequential scenario list and result buttons.

### US2 — Villains and attempts
1. Villains are unique; ORDER suggests Hammerhead → Bullseye → Electro → Purple Man → Typhoid Mary,
   with a free choice between the last two and the last forced.
2. RANDOM draws a free villain; `Sortear Villano` assigns a free villain to one scenario.
3. The villain freezes once `attemptState` leaves `NONE`; retries keep it.
4. `Generar Escenarios` advances two random available scenarios by one step, or the last one by two,
   clamped at `FAILED`.
5. A scenario requires a villain before being completed (D-84, campaign data contract).

### US3 — Completion, Kingpin and Mary
1. `Completado` requires a villain and is mutually exclusive with `FAILED`.
2. Kingpin is editable only when every scenario is completed or failed; defeating it sets
   `COMPLETED` and `endDate`.
3. Reverting completion or retrying a failed scenario resets `kingpin.isDefeated` when the lock is
   lost.
4. `trustEstablished` and `maryDefeated` are independent; trust without Mary shows the Rule 13
   ally message.
5. Expert failure records `FAILED` and shows the progress message without an extra automatic advance.

### US4 — Removed cards and creation
1. Removed cards are trimmed, non-empty, unique by `(type, name)` and at most 100 characters.
2. The creation form adds a 010-only villain mode (`ORDER`/`RANDOM`), immutable afterwards.
3. A created run gets `010-{heroeId}-{aspect}-{NNN}`, five `NONE` scenarios, no villains, Kingpin
   false and opens its detail.
4. Duplication/export/import preserve everything; preview offers three demos.

## 4. Functional requirements

- **F018-FR-001**: Entering a 010 run SHALL not change data; the dedicated path SHALL skip the
  sequential scenario list and result controls.
- **F018-FR-002**: The five fixed scenario rows SHALL use keys `scenario205`–`scenario209` and the
  source Spanish names.
- **F018-FR-003**: Creation SHALL accept `villainMode` (`ORDER`/`RANDOM`), store it immutably and
  initialize five `NONE`, villain-less, incomplete scenarios, Kingpin false, no removed cards and
  both Mary flags false.
- **F018-FR-004**: Villains SHALL be unique across scenarios and `ORDER` SHALL suggest the first
  free villain in rulebook order; when two remain the player chooses; the last is forced.
- **F018-FR-005**: `Sortear Villano` SHALL assign a random free villain to an unassigned, not
  completed, not failed scenario; manual free selection SHALL remain available.
- **F018-FR-006**: `assignedVillain` SHALL freeze when `attemptState` leaves `NONE`; retries keep it.
- **F018-FR-007**: `Generar Escenarios` SHALL advance two random available scenarios by one step, or
  the sole available scenario by two, clamping at `FAILED`; unavailable means completed or failed.
- **F018-FR-008**: A scenario SHALL NOT be completed without a villain; attempts and the randomizer follow the campaign pool (`not completed` and `not failed`).
- **F018-FR-009**: `Completado` SHALL require a villain and SHALL be mutually exclusive with
  `FAILED`; a completed scenario's attempt and villain controls SHALL lock.
- **F018-FR-010**: Kingpin SHALL be editable only when all five scenarios are completed or failed;
  setting it SHALL set `COMPLETED` and `endDate` today, and clearing/re-locking SHALL return the run
  to `IN_PROGRESS` with `endDate` null.
- **F018-FR-011**: Reverting a completion or retrying a failed scenario SHALL reset
  `kingpin.isDefeated` when the lock no longer holds.
- **F018-FR-012**: In Expert, a scenario reaching `FAILED` SHALL record `FAILED` and show
  `Registra el progreso de {escenario} en el registro de campaña` using the Spanish name, without an
  additional automatic step.
- **F018-FR-013**: `trustEstablished` and `maryDefeated` SHALL be independent; trust true and Mary
  false SHALL show the Typhoid Mary ally message.
- **F018-FR-014**: Removed cards SHALL be trimmed, non-empty, unique by `(type, name)` and at most
  100 characters; add and remove SHALL persist immediately.
- **F018-FR-015**: The dedicated path SHALL reuse the shared header, summary, player HP/aspects,
  notes, repository, retry and tab-sync contracts.
- **F018-FR-016**: Failed writes SHALL keep the previous state and allow retry; tab changes SHALL
  reload.
- **F018-FR-017**: Campaign 010 SHALL join the playable set and the scenario registry.
- **F018-FR-018**: Duplication/export/import SHALL preserve 010 fields; wire format and schema SHALL
  stay unchanged; import validation SHALL reject invalid modes, duplicate villains, invalid attempt
  states, invalid Kingpin/removed-card shapes and non-boolean Mary flags.
- **F018-FR-019**: Missing 010 fields SHALL read as defaults without migration.
- **F018-FR-020**: The screen SHALL use the 010 theme and European Spanish labels; preview demos
  SHALL be added; no router, dependency, generic engine or schema change SHALL be introduced.

## 5. Key entities

- **Villain catalog**: five villains.
- **Campaign 010 fields**: `villainMode`, per-scenario `scenarioId`, `assignedVillain`,
  `attemptState`, `isCompleted`; `kingpin`, `removedCards`, `trustEstablished`, `maryDefeated`.
- **Playable Campaign Set**: includes `010`.

## 6. Success criteria

- **SC-001**: Every FR has a test written first.
- **SC-002**: Villain uniqueness, ORDER/RANDOM, freezing and the randomizer are verified.
- **SC-003**: Kingpin lock/defeat/re-lock and status transitions are verified.
- **SC-004**: Mary and removed cards are verified.
- **SC-005**: Creation mode, canonical id and defaults are verified.
- **SC-006**: All gates pass and campaigns 001–008 stay green.

## 7. Assumptions

- D-82 and D-83 are approved: the creation mode field and a dedicated non-linear path.
- The shared shell is used for header/summary/players/notes but the sequential scenario list is not
  rendered for 010.
- A villain is required before completing a scenario (D-84); attempts and the randomizer follow the
  campaign pool.
- `scenarioId` is derived from the key; names come from the source.

## 8. Dependencies

Campaign 010 artifacts; common contracts; features 004, 005/010/013–017, 007 and 012.

## 9. Out of scope

Reward/penalty card mechanics, visual redesign, shared-engine refactoring, schema/backup changes.

## 10. Developer decisions applied

| ID | Effect |
|---|---|
| D-49, D-51, D-53 | Playability and creation reuse. |
| D-82 | 010-only `villainMode` creation field, immutable. |
| D-83 | Dedicated non-linear path, no sequential status model. |
| D-84 | A villain is required before completing a scenario; attempts and the randomizer use the campaign pool. |
| D-87 | `Sortear Villano` fills an unassigned scenario before the first attempt; the villain freezes afterwards. |
| D-88 | Expert failure records `FAILED` and shows the message; no extra automatic advance. |
| D-89 | Terminal runs keep the shared read-only lifecycle; attempts are edited after `Reabrir`. |

### Feature 030 amendment (2026-12-17)

Campaign 010 is unchanged by feature 030: Expert runs keep their existing inline editable `HP actual` input, scenario grid and `scenario-completed` checkbox, with no scenario success modal, no `HP al final` modal fieldset and no `endingHp` capture or scenario-card ending HP. Persisted data shapes stay unchanged. See `specs/030-expert-ending-hp-modal/spec.md` (D-153–D-154).
