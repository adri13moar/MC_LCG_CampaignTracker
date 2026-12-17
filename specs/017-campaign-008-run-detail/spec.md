# Spec 017 — Campaign 008 Run Detail, Mole Deduction and Playable Creation

**Feature Branch**: `017-campaign-008-run-detail`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Implement campaign 008 Agents of S.H.I.E.L.D.: evidence, deduction grids, mole reveal and playable creation."

Campaign 008 rules are cited as `008 FR-x`; this feature's requirements use `F017-FR-xxx`.

## 1. Context and objective

Campaign `008-agents-of-shield` has a complete contract and approved resolutions (2026-12-10) but no implementation. This feature adds the evidence section, the three deduction grids, the hidden mole truth and reveal, the scenario-specific fields, the remaining-secrets matrix, scenario reversion, preview demos and playable creation.

## 2. Needs

- Player group continuing a 008 run.
- Player revealing evidence and reading the deduction grids.
- Player recording scenario fields, secrets, surviving Thunderbolts and the final accusation.
- Player starting a 008 run from `Nueva partida`.

## 3. User scenarios and testing

### US1 — Enter and review
1. Entering a stored run changes nothing.
2. Labels `Viuda Negra`, `Batroc`, `M.O.D.O.K.`, `Thunderbolts`, `Barón Zemo`.
3. Unsupported campaigns show the unsupported state.

### US2 — Evidence and deduction
1. Scenario 1–4 slots reveal a random card from the pool while `CURRENT` or `SUCCESSFUL`; revealed cards lock.
2. A revealed card eliminates every grid row containing it; grids are derived and never persisted.
3. When exactly one suspicion row remains across the three grids, the mole is revealed; a failed accusation also reveals it; the reveal is permanent.
4. Scenario 5 adds up to two remaining cards when all 1–4 are successful and it is current.
5. Reverting a scenario returns its evidence to the pool and recalculates.

### US3 — Scenario fields, secrets and completion
1. Remaining secrets start at 2 and clamp to 0–3 (Normal) or 0–2 (Expert).
2. Scenario 1 stores total threat; scenario 2 captives 0–4; scenario 3 at least one Adaptoid upgrade; scenario 4 explicitly records survivors, including none.
3. Scenario 5 success requires `guessedMole` and all 1–4 successful; assigned evidence and extra attempts never gate.
4. A successful scenario's fields lock.
5. `ABANDONED` always wins over the derived status.

### US4 — Creation and preview
1. `Nueva partida` is enabled; a created run gets `008-{heroeId}-{aspect}-{NNN}`, five scenarios, a hidden three-card `moleTruth`, initial evidence/secrets/defaults and opens its detail.
2. Duplication and export/import preserve 008 data.
3. Preview offers early, mid and terminal demos.

## 4. Functional requirements

### Entry and lifecycle

- **F017-FR-001**: Entering a 008 run SHALL not change stored data; `Volver` returns to the run list.
- **F017-FR-002**: Loading SHALL show skeleton, error with `Reintentar`, or not-found with `Volver`.
- **F017-FR-003**: The five scenarios SHALL render in order with the source Spanish labels and standard status labels.
- **F017-FR-004**: Advancing a `CURRENT` scenario 1–4 SHALL set it successful and the next current; the fifth success SHALL complete the run.
- **F017-FR-005**: An Expert scenario 5 defeat SHALL set `FAILED`, `LOST` and `endDate`; a Normal scenario 5 defeat SHALL set `FAILED`, keep the run `IN_PROGRESS` and offer a retry (008 FR-26/FR-27).
- **F017-FR-006**: `ABANDONED` SHALL always win over the derived status; reversion actions SHALL exist only while `IN_PROGRESS`.
- **F017-FR-007**: Tab sync SHALL reload the run; failed writes SHALL keep the previous state.

### Mole truth and evidence

- **F017-FR-008**: Creation SHALL randomly choose one MEANS, one MOTIVE and one OPPORTUNITY card as `moleTruth`, exclude them from the pool and keep the truth hidden until `moleRevealed`.
- **F017-FR-009**: `moleTruth` SHALL be immutable and preserved by duplication/export.
- **F017-FR-010**: While a scenario 1–4 is `CURRENT` or `SUCCESSFUL`, its evidence slot SHALL offer `Revelar`; pressing it SHALL assign one random available pool card and lock the slot.
- **F017-FR-011**: A revealed card SHALL never repeat; reverting a scenario 1–4 SHALL clear its slot, return the card to the pool and recalculate.
- **F017-FR-012**: WHILE scenarios 1–4 are all `SUCCESSFUL` and scenario 5 is `CURRENT`, THE SYSTEM SHALL offer the "Añadir carta de evidencia" button. Each press SHALL assign one random remaining pool card to `scenario5.assignedEvidence`, up to two cards; the button SHALL disable after two cards or when the pool is empty. Reverting scenario 5 SHALL clear `scenario5.assignedEvidence` and reset the button.
- **F017-FR-013**: The evidence section SHALL be visible when at least one 1–4 is current or successful and SHALL show slots only for those scenarios.

### Deduction

- **F017-FR-014**: The three grids (9 rows each) SHALL be derived from revealed cards; a row is eliminated when any column card is revealed.
- **F017-FR-015**: When exactly one suspicion row remains non-eliminated across all three deduction grids, the mole SHALL be revealed and `moleRevealed` set; `guessedMole: false` SHALL also reveal it; the reveal SHALL never reset.
- **F017-FR-016**: `guessedMole: true` with more than one remaining row SHALL require confirmation.
- **F017-FR-017**: Eliminating every row of one grid SHALL notify that director's inconsistency; eliminating all 27 SHALL notify complete inconsistency.

### Scenario fields and completion

- **F017-FR-018**: Remaining secrets SHALL start at 2 per director for every 1–4 row, clamp to 0–3 (Normal) or 0–2 (Expert), and copy the previous scenario when the scenario transitions to `PENDING` (a full revert; scenario 1 copies the initial 2 per director).
- **F017-FR-019**: Scenario 1 SHALL store `totalThreat` ≥ 0; scenario 2 `rescuedCaptives` 0–4; scenario 3 SHALL require at least one of `flightUpgrade`, `sarahGarzaUpgrade`, `psionicUpgrade` or `strengthUpgrade`; scenario 4 `survivingThunderbolts` explicitly set (including an explicit empty list).
- **F017-FR-020**: Scenario 1–4 success SHALL be blocked while their required field is incomplete, with the Spanish missing-fields message. Evidence SHALL NOT gate success.
- **F017-FR-021**: Scenario 5 success SHALL require `guessedMole` set and all 1–4 successful; 0–2 assigned cards and `neededExtraAttempts` SHALL NOT gate.
- **F017-FR-022**: Successful scenarios SHALL lock their fields. `SUCCESSFUL → CURRENT` unlocks and preserves them; a transition to `PENDING` (full revert) resets them and copies the secrets.
- **F017-FR-023**: Reverting a 1–4 while scenario 5 is `SUCCESSFUL` SHALL demote it to `CURRENT`, clear its `assignedEvidence` and reset the button. WHILE scenario 5 is `CURRENT`, it SHALL stay `CURRENT`. In both cases scenario 5's fields SHALL be preserved and unlocked. The campaign SHALL remain/return to `IN_PROGRESS` unless abandoned; `moleRevealed` SHALL persist.

### Creation, import and presentation

- **F017-FR-024**: Campaign 008 SHALL join the playable set and reuse the creation form.
- **F017-FR-025**: Creation SHALL initialize `moleTruth`, `moleRevealed=false`, four empty evidence slots, 2 secrets per director, scenario fields absent until recorded (readers expose `0`/`false`/`[]` defaults; scenario 4 requires an explicit list), scenario 5 `guessedMole=null`, `assignedEvidence=[]`, `neededExtraAttempts=false` and open the detail (D-78).
- **F017-FR-026**: Duplication/export/import SHALL preserve 008 data; the wire format and schema SHALL stay unchanged.
- **F017-FR-027**: Import validation SHALL reject invalid `moleTruth`, duplicate evidence, out-of-range secrets, invalid scenario fields or `guessedMole` shape.
- **F017-FR-028**: Missing 008 data SHALL read as defaults without migration.
- **F017-FR-029**: The screen SHALL use the 008 theme and European Spanish labels; preview demos SHALL be added.
- **F017-FR-030**: No router, dependency, generic engine, schema or PWA change SHALL be introduced.

### Player-facing messages (European Spanish)

- Missing scenario fields (F017-FR-020): "Faltan campos requeridos para completar el escenario: {lista de campos que faltan}."
- Missing mole accusation (F017-FR-021): "Debe marcar si acertó el topo (¿Acertó? sí/no) antes de completar el Escenario 5."
- Correct-accusation confirmation (F017-FR-016): "Ha marcado que acertó el topo, pero aún hay más de una sospecha posible. ¿Confirma que acertó?"
- Single-grid inconsistency (F017-FR-017): "Inconsistencia detectada: todas las sospechas del director {directorName} han sido eliminadas."
- Complete inconsistency (F017-FR-017): "Inconsistencia completa: todas las sospechas han sido eliminadas. Revise sus selecciones de evidencia."

## 5. Key entities

- **Evidence Catalog**: 9 cards (3 per type).
- **Deduction Grids**: 3 directors × 9 rows × 3 evidence columns.
- **Mole Truth**: one card per type, hidden until revealed.
- **Campaign 008 Fields**: `moleTruth`, `moleRevealed`, `remainingSecrets`, `revealedEvidenceScenarios1To4`, scenario fields.
- **Playable Campaign Set**: includes `008`.

## 6. Success criteria

- **SC-001**: Every behavioral FR has a test written first; the FR-030 constraints are verified by the T029 review.
- **SC-002**: Truth generation is deterministic with an injected RNG and excludes truth cards from the pool.
- **SC-003**: Reveal, lock, pool return and scenario 5 additions are verified.
- **SC-004**: Grid elimination, single-row reveal, failed-accusation reveal and permanence are verified.
- **SC-005**: Required fields, secrets ranges/copy and scenario 5 gates are verified.
- **SC-006**: `ABANDONED` wins and reversion cascades correctly.
- **SC-007**: Creation, duplication and backup preserve 008 data.
- **SC-008**: All gates pass and campaigns 001–006 stay green.

## 7. Assumptions

- The approved 2026-12-10 resolutions supersede conflicting sentences in the campaign files.
- Evidence is not a success gate.
- Scenario 4's explicit empty survivor list is recorded through a dedicated "none survived" choice.
- Grid state is derived; no persistence.
- Mole truth is generated at creation through an injectable RNG.
- "Full revert" means a scenario transition to `PENDING`; `SUCCESSFUL → CURRENT` is an editing unlock that preserves fields.

## 8. Dependencies

Campaign 008 artifacts; common contracts; features 004, 005/010/013–016, 007 and 012.

## 9. Out of scope

Unofficial mole identification, manual grid edits, visual redesign, common run editing, schema/backup changes.

## 10. Developer decisions applied

| ID | Effect |
|---|---|
| D-49, D-51, D-53 | Playability and unchanged creation form. |
| D-76 | `scenarios` is the single stored shape. |
| D-77 | Evidence is not a success gate. |
| D-78 | Creation initializes the hidden mole truth via an injectable RNG. |
| D-79 | Required scenario fields and the scenario 5 accusation gate. |
| D-80 | Grids and mole reveal are derived and permanent. |
| D-81 | Reversion removes evidence and copies secrets; `ABANDONED` wins. |
| D-85 | Losing scenario 5 in Expert sets `LOST` and `endDate` (008 FR-26). |
| D-86 | A Normal scenario 5 defeat is retryable and keeps `IN_PROGRESS` (008 FR-27). |

### Feature 029 amendment (2026-12-17)

Scenario 1 total threat, Scenario 2 rescued captives, Scenario 3 adaptoid upgrades, Scenario 4 surviving Thunderbolts and Scenario 5 guessed mole/extra attempts/evidence controls move into the shared scenario success modal and edit on the draft while `CURRENT`. Missing-field prerequisites validate on modal confirm (existing messages shown inside the dialog without saving); successful rows show read-only Spanish summaries. The guessed-mole confirmation prompt is preserved; evidence reveal, secrets matrix and deduction grids remain in the section unchanged. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
