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

In Expert runs, players can use the shared `Curar` flow (feature 034) to heal
damage equal to their hero's REC by placing a secret counter on a Board Member
environment. The first use asks for the hero's REC, stored per player in
`heroeRec` for the rest of the run, and scenarios 2–4 increment the selected
director's `remainingSecrets` row; scenario 5 has no persisted row. Exact
Spanish copy is defined in `data_spec.md`.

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

#### Scenario Rewards (rulebook Victory instructions)

Source: `.sources/data/campaigns/008-agents-of-shield/rulebook_en.pdf`, Victory instructions for Scenarios 1–5. Victory instructions are applied only when the players win; a lost scenario may be reset and retried with no penalty. Evidence cards are not added to any deck: they give the players information about the mole and carry Setup abilities that later scenarios' setup instructions resolve. Expert campaigns record each identity's remaining hit points (capped at base hit points) and exclude a defeated player from the Victory steps. The table lists what each successful scenario grants and where the app records it.

| Scenario | On success (Victory instructions) | App tracking |
|---|---|---|
| 1 — Black Widow | Record the total number of minions and side schemes in play. Record the number of secret counters on each Board Member. If at least one Board Member environment in play has no secret counters, gain 1 evidence card from the S.H.I.E.L.D. envelope and cross out each means/motive/opportunity combination that includes its icon. Expert: record remaining hit points. | `remainingSecrets` per Board Member; `revealedEvidenceScenarios1To4[1]`; deduction grids (FR-3–FR-7, FR-21). |
| 2 — Batroc | Record the number of Rescued Captive allies in play. Board Member secret counters and conditional evidence as in Scenario 1. Expert: record remaining hit points. | `rescuedCaptives`; secret and evidence fields as in Scenario 1. |
| 3 — M.O.D.O.K. | Mark each Adaptoid environment in play. Board Member secret counters and conditional evidence as in Scenario 1. Expert: record remaining hit points. | `adaptoidUpgrades`; secret and evidence fields as in Scenario 1. |
| 4 — Thunderbolts / Citizen V | If any Thunderbolt minions are in play, record each of their names. Board Member secret counters and conditional evidence as in Scenario 1. Expert: record remaining hit points. | `survivingThunderbolts`; secret and evidence fields as in Scenario 1. |
| 5 — Baron Zemo | Zemo is defeated, the mole is exposed, the heroes are exonerated and the players win the campaign. Expert: if the players lose, the heroes are arrested and the players lose the campaign. | Campaign `status` becomes `COMPLETED`; an Expert Scenario 5 `FAILED` becomes `LOST` (FR-26). `assignedEvidence` can hold 0–2 cards (FR-8, FR-15). |

Additional recording rule: for each scenario in which at least one Board Member environment had no secret counters, gain one evidence card from the S.H.I.E.L.D. envelope.

Consequence of recorded wins applied at Scenario 5 setup: the recorded surviving Thunderbolts are shuffled into the encounter deck.

#### Expert Healing (Feature 034)

Source: `.sources/data/campaigns/008-agents-of-shield/rulebook_en.pdf`, Expert Campaign Only setup instructions for Scenarios 2–5: "Each player may place one secret counter on a Board Member environment to heal damage from their identity equal to their REC." The persisted fields are the optional per-player `heroeRec` (REC asked once per player/run) and the selected Board Member's `remainingSecrets` entry for the active scenario row (scenarios 2–4; scenario 5 has no persisted row). Developer decisions D-166, D-171, D-172 and D-173 apply. Exact Spanish copy is specified in `data_spec.md`.

- FR-28: WHEN `campaignDifficulty` is `EXPERT`, THEN THE SYSTEM SHALL render the shared `Curar` panel/button (feature 034, `[data-role="expert-heal-panel"]` / `[data-action="heal"]`) on each Expert player card. `NORMAL` runs SHALL hide the Expert heal UI; terminal runs (`COMPLETED`, `ABANDONED`, `LOST`) SHALL keep the button visible but disabled and read-only (D-166).
- FR-29: THE SYSTEM SHALL enable `Curar` only while `campaignDifficulty` is `EXPERT`, the run `status` is `IN_PROGRESS`, `scenario1` is `SUCCESSFUL`, one of `scenario2`–`scenario5` is `CURRENT`, the player exists, the hero catalog entry exists with numeric printed HP, and the player's `currentHp` is numeric and below printed HP (D-173). There is no per-scenario usage marker: repeated uses SHALL be allowed while HP remains damaged, each paying the healing cost.
- FR-30: WHEN an enabled `Curar` button is clicked, THEN THE SYSTEM SHALL open the shared native confirmation dialog with the campaign explanation and campaign fields defined in `data_spec.md`, without writes or randomness: a `REC del héroe` positive-integer input shown only when the player's `heroeRec` is not yet stored, and a `Miembro de la Junta` select among `Director médico` (`medicalDirector`), `Director de vigilancia` (`surveillanceDirector`) and `Directora de operaciones` (`operationsDirector`) in the shared `[data-role="heal-fields"]` form. Cancelling, pressing Escape or the native cancel event SHALL change nothing and consume no randomness (D-166).
- FR-31: WHEN `Curar` is confirmed, THEN THE SYSTEM SHALL re-read the latest run, repeat eligibility, resolve REC (the stored `heroeRec`, otherwise the validated entered value), validate the chosen director, heal damage equal to REC clamped to printed HP (`currentHp = min(printed HP, currentHp + REC)`), store `heroeRec` when newly entered, and for active scenarios 2–4 increment the chosen director's `remainingSecrets[scenarioNumber]` by 1 capped at the difficulty maximum; scenario 5 has no persisted `remainingSecrets` row, so only `currentHp` and `heroeRec` change. The run SHALL be persisted in one write and the result SHALL be shown only after the save succeeds. On save failure the existing save-error handling SHALL run with no success result; on validation or domain refusal the shared dialog SHALL show the mapped Spanish message without persisting (D-166, D-171, D-172).
- FR-32: `remainingSecrets` SHALL use the extended range 0–3 in `EXPERT` and 0–4 in `NORMAL` (previously 0–2 and 0–3) to record the secret counter that flips a Board Member; existing 0–2/0–3 values remain valid, and Expert healing increments clamp to the new maximum (D-172). Scenario 5 SHALL have no `remainingSecrets` row; its Board Members take counters from scenario 4.
- FR-33: Each player SHALL have an optional additive positive-integer `heroeRec` field. It SHALL be asked on the first `Curar` use for that player in the run and persisted for the remainder of the run; reading SHALL never rewrite it; it SHALL be unaffected by scenario reversion, preserved by duplication and round-tripped by backup export/import, and a non-integer or `<= 0` `heroeRec` SHALL fail campaign 008 import validation. No persisted-shape, IndexedDB schema or backup format version bump is required (D-171).

#### Step-1 Instructions (scenario success modal)

- FR-34: WHEN Scenario 1 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="total-threat-group"`) with the legend `Total de amenazas en juego`, a helper paragraph (`data-role="scenario-instruction"`) reading `Anota el número total de Esbirros y Planes secundarios que estén en juego.`, and the `total-threat` input inside it.
- FR-35: WHEN Scenario 2 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="rescued-captives-group"`) with the legend `Cautivos rescatados`, the helper text `Indica el número de Aliados «Cautivo rescatado» que estén en juego.`, and the `rescued-captives` select inside it.
- FR-36: WHEN Scenario 3 is `CURRENT`, THEN the existing `adaptoid-upgrades` fieldset SHALL contain, after its legend, the helper text `Marca cada Entorno de Adaptoide que esté en juego.`
- FR-37: WHEN Scenario 4 is `CURRENT`, THEN the existing `surviving-thunderbolts` fieldset SHALL contain, after its legend, the helper text `Marca cada Esbirro Thunderbolt que esté en juego; si ninguno sobrevivió, marca «Ninguno sobrevivió».`
- FR-38: WHEN Scenario 5 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="mole-guess-group"`) with the legend `¿Acertó el topo?`, the helper text `Indica si tu acusación coincide con el topo real. Si eliges «Sí» y aún quedan varias sospechas posibles, se pedirá confirmación.`, and the `guessed-mole` select (with `aria-label` `¿Acertó el topo?`) inside it.
- FR-39: WHEN Scenario 5 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="extra-attempts-group"`) with the legend `¿Se necesitó más de un intento?`, the helper text `Marca esta casilla si necesitaste más de un intento para identificar al topo. Es un registro opcional.`, and the `needed-extra-attempts` checkbox inside it.
- FR-40: WHEN Scenario 5 is `CURRENT`, THEN the modal SHALL render a `fieldset` (`data-role="evidence-group"`) with the legend `Cartas de evidencia`, the helper text `Cada carta aporta información sobre el topo. «Añadir carta de evidencia» reparte una carta al azar del sobre de S.H.I.E.L.D. (máximo 2).`, and the evidence list and add button inside it when present.
- FR-41: The helper texts SHALL derive only from the Scenario Rewards table, introducing no new rule (D-198). Expert ending HP uses the shared helper from feature 029 (D-193).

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
- FR-28–FR-33 Expert healing explanation, field labels, result and validation messages: defined in `data_spec.md` (Expert Healing Flow).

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
- **Expert healing (`Curar`, FR-28–FR-33):** In Expert, an eligible player may place a secret counter on a Board Member environment while scenarios 2–5 are active. REC is asked once per player per run (`heroeRec`) and reused; repeated uses are allowed while HP remains damaged, each paying the cost. For scenarios 2–4, the chosen director's `remainingSecrets[scenarioNumber]` increments by 1 capped at 3 (Expert) or 4 (Normal). Healing is clamped to printed HP (`min(printed HP, currentHp + REC)`). Normal runs hide the heal UI; terminal runs keep `Curar` visible but disabled and read-only. Scenario reversion never resets `heroeRec`.
- **Expert healing on scenario 5:** While scenario 5 is `CURRENT` in an Expert run, an eligible player can use `Curar`; because scenario 5 has no persisted `remainingSecrets` row (its Board Members take counters from scenario 4), only `currentHp` and `heroeRec` (when newly entered) change.
- **Expert healing at the secret cap:** When the selected director's active-scenario count is already at the maximum (3 in Expert, 4 in Normal), the heal still applies HP and `heroeRec` changes, and the row stays capped at the maximum. Existing 0–2/0–3 values remain valid under the extended cap.
- **Expert healing invalid input:** When `heroeRec` is not stored, a non-integer or `<= 0` REC is rejected with `Introduce un REC válido.`; if no board member is selected, `Selecciona un miembro de la Junta.` is shown; neither refusal persists or consumes randomness. A stored `heroeRec` is not asked again and is never rewritten on read.
- **Imported invalid `heroeRec`:** A 008 run whose player `heroeRec` is present but not a positive integer fails campaign 008 import validation and is discarded; valid runs still import and local data is untouched.
- **Reveal permanence:** Once the mole is revealed (`moleRevealed` `true`), it stays visible even if the deduction changes later.
- **Concurrent tabs:** Evidence reveals and the mole outcome in one tab must be reflected in other tabs (via `BroadcastChannel`, per the common contract).

### Out of Scope

- The mole is identified automatically by the system through deduction grid calculation (FR-11/FR-21): when exactly one suspicion row remains non-eliminated, that row matches the hidden `moleTruth` and the system reveals it. The player does not need to manually identify the mole from the grids.
- Visual behavior of the deduction grid (icons, colors, layout) is defined in `visual_spec.md`.
- Persisting or modelling the physical Board Member environment flip or its state beyond the secret count; the extended `remainingSecrets` cap (3 Expert / 4 Normal) records the secret counter that flips a Board Member (D-172).
- Static hero REC values in the hero catalogue: REC is asked once per player per run and stored in `heroeRec` (D-171).

## 5. Closure

### Completion Criteria

- All FRs (FR-1 through FR-41) have passing unit tests.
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
- Expert healing eligibility (no per-scenario usage marker), shared `Curar` confirmation/result lifecycle, REC input/persistence in `heroeRec`, damage-equal-to-REC healing clamped to printed HP, secret-counter increment for scenarios 2–4, scenario 5 behavior, extended `remainingSecrets` cap (0–3 Expert / 0–4 Normal), reversion/duplication/backup/import handling and mapped Spanish copy are tested (feature 034, D-166, D-171, D-172, D-173).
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
| Pending verification | — |
| Last reviewed | 2026-12-11 |
<!-- END GENERATED: implementation-status -->
