> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 008: Agents of S.H.I.E.L.D. (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 19:02,
> `data_spec.md` updated 2026-09-18 17:48). Previous passes (post-redesign + v2 PDF
> cross-check) are now stale: the files were modified after the clarifications were written.
> Two clarification documents resolve the same BLOCKER (evidence model) in opposite directions.

### 1. Ambiguities

1. **[MAJOR]** Dual storage of scenario status. data_spec.md schema (lines 153–176) declares BOTH `scenarios: Record<string, ScenarioEntry>;` (inherited common map) AND separate `scenario1: Scenario1Data; … scenario5: Scenario5Data;`, where each `ScenarioNData extends ScenarioEntry` (which carries its own `status`, lines 102–127). The scenario map keys are never defined, the authoritative status field is never identified, and two copies of `status` can diverge.
2. **[MINOR]** `Thunderbolt` and `SurvivableThunderbolt` are identical; JOLT exists nowhere in the model. data_spec.md lines 48–71: both enums list the same 10 names; the comment *"// Thunderbolts available for survival selection (JOLT excluded per rulebook)"* (line 60) and the UI note *"JOLT is excluded from the survival selection per the rulebook"* (line 250) reference a JOLT that is absent from the schema entirely, making the exclusion vacuous.
3. **[MINOR]** Internal "required" wording. data_spec.md line 25: *"Selecting one evidence card is required to mark each scenario 1-4 as `SUCCESSFUL`"* vs line 419 *"Evidence cards are NOT required before marking a scenario 1-4 as `SUCCESSFUL`"* — "required" is never qualified as "required eventually" vs "required as a gate", and no enforcement timing is defined.
4. **[MINOR — HISTORICAL, RESOLVED 2026-11-20]** Tab sync mechanism mismatch. spec.md edge case line 127: *"via Dexie/live query synchronization"* vs common data_spec.md line 302: *"The system uses `BroadcastChannel` or the Storage API"*. Resolved in favor of `BroadcastChannel` only; the quoted texts are preserved as historical evidence.

### 2. Requirement contradictions

1. **[BLOCKER]** Evidence model: spec.md requires evidence before SUCCESSFUL and shows the section while CURRENT; data_spec.md reveals evidence only AFTER SUCCESSFUL and does not gate on it; the two clarification files "resolve" it in opposite directions.
   - spec.md FR-13 (line 69): *"IF a scenario 1-4 is missing its revealed evidence card or any of its required specific fields when the user attempts to mark it `SUCCESSFUL`, THEN THE SYSTEM SHALL block the status change."*
   - spec.md FR-3 (line 53): *"WHEN a scenario 1-4 is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL enable one evidence reveal slot…"*
   - spec.md edge case (line 114): *"A scenario 1-4 cannot be marked `SUCCESSFUL` until its evidence card has been revealed. The reveal button is enabled when the scenario is `CURRENT`."*
   - data_spec.md line 419: *"Evidence cards are NOT required before marking a scenario 1-4 as `SUCCESSFUL` (they are revealed in the accumulated section after completion)"*
   - data_spec.md lines 274–275: *"The section is visible only when at least one scenario 1-4 is `SUCCESSFUL`. The row is visible only when that scenario is `SUCCESSFUL`."*
   - 008/clarification.md (line 29): *"Resuelto: la evidencia ya no es requisito para marcar SUCCESSFUL los escenarios 1-4 (el slot solo existe tras el éxito)."*
   - clarification-campaigns.md N1 (line 33): *"spec.md FR-13 updated: evidence card required before marking scenario 1-4 SUCCESSFUL."*
   FR-13's gate is **unsatisfiable** under the data_spec's reveal timing (the row doesn't exist until after SUCCESSFUL). The two clarification documents each confirm a different half of the contradiction.
2. **[MAJOR]** FR-6 "disable the slot" vs data_spec.md "button reappears". spec.md FR-6 (line 56): *"…disable the slot, and recalculate the deduction grids"*; data_spec.md line 433: *"The 'Revelar' button reappears in the accumulated section for this slot."* Directly opposing instructions for the same revert action.
3. **[MAJOR]** Abandonment conversion contradicts the common spec and FR-14. spec.md edge case (line 125): *"**Campaign abandonment:** …every `CURRENT` scenario becomes `SUCCESSFUL` (fields locked)."* data_spec.md line 23: *"When the campaign transitions to `COMPLETED` or `ABANDONED`, any `CURRENT` scenario automatically becomes `SUCCESSFUL`."* Common data_spec.md line 261: *"**Manual campaign abandonment**: When the user manually sets `status` to `"ABANDONED"`, all scenarios that are not `"SUCCESSFUL"` are set to `"PENDING"`."* The 008 files convert CURRENT→SUCCESSFUL; the common spec converts non-SUCCESSFUL→PENDING. Additionally, converting Scenario 5 to SUCCESSFUL while `guessedMole` is `null` violates FR-14.
4. **[MAJOR]** Reset-on-SUCCESSFUL→CURRENT contradicting the common reversion rules. data_spec.md line 26: *"If a scenario status changes from `SUCCESSFUL` back to `PENDING` or from `SUCCESSFUL` to `CURRENT`, all scenario-specific data fields revert to their default values…"* But common data_spec.md:268: *"If a scenario status changes from `"SUCCESSFUL"` back to `"CURRENT"`, campaign-specific data fields are **not** reset."* The 008 files do not declare this override.
5. **[MAJOR]** FR-18 vs FR-20 — scenario reversion vs terminal ABANDONED. FR-18 (line 77): *"…and set the campaign `status` to `"IN_PROGRESS"` and `endDate` to `null`"*; FR-20 (line 82): *"WHILE the campaign `status` is `"ABANDONED"`, THE SYSTEM SHALL keep it `"ABANDONED"` regardless of scenario statuses"*. Reverting scenario 5 while the campaign is ABANDONED produces two directly contradictory requirements.

### 3. Uncovered edge cases

1. **[MAJOR]** Reverting a scenario 1-4 while scenario 5 is CURRENT (not SUCCESSFUL). FR-17 covers the cascade only *"IF scenario 5 is `SUCCESSFUL` at the time of the revert"*. If scenario 5 is merely CURRENT, no rule defines whether it stays CURRENT (and remains markable SUCCESSFUL — FR-14 does not require scenarios 1-4 to be SUCCESSFUL), enabling a non-sequential completion state.
2. **[MINOR]** FR-17 does not reset `endDate`/campaign status. Reverting a scenario 1-4 after campaign COMPLETED leaves data_spec line 20's derived status IN_PROGRESS while `endDate` stays set (FR-18 clears it, FR-17 does not).
3. **[MINOR]** Evidence reveal after abandonment. If every CURRENT scenario is converted to SUCCESSFUL on abandonment (line 125), new reveal slots appear while the campaign is terminal; whether reveals remain allowed post-abandonment is not specified.
4. **[MINOR]** Derived-status rule incomplete for PENDING. data_spec.md line 20 covers *"if all scenarios are `SUCCESSFUL`"* and *"If at least one scenario is `CURRENT`"*, but no rule is given when scenarios are PENDING; only the explicit FR-18 status assignment rescues that case.

### 4. Conflicts with constitution

None detected.

---

### Files

- `specs/campaigns/008-agents-of-shield/spec.md` — updated 2026-09-18 19:02
- `specs/campaigns/008-agents-of-shield/data_spec.md` — updated 2026-09-18 17:48
- `specs/campaigns/008-agents-of-shield/clarification.md` — This file (Batch 5)

---

## Resolution (session 15, 2026-09-18)

Developer decision on the evidence model [BLOCKER 2.1]:

- Evidence is a **gate BEFORE marking `SUCCESSFUL`** (direction of `spec.md` FR-13).
- The "Revelar" slot of each scenario 1-4 is enabled while the scenario is `CURRENT`
  (or `SUCCESSFUL`) and must be filled in before the `SUCCESSFUL`.
- After a reversion (`SUCCESSFUL`→`CURRENT`), the slot **reappears and is enableable in
  `CURRENT`** (reveal before the new `SUCCESSFUL`); any reversion clears the
  evidence card of the scenario 1-4 and `assignedEvidence` of scenario 5.
- `data_spec.md` was aligned with this direction (requirement gate, editability,
  dual storage resolved: `scenarios` NOT used, typed `scenario1…5` as the single source of
  truth).

All other findings (1.1–1.4, 2.2–2.5, 3.1–3.4) were resolved with the corrections
applied in this session to `spec.md` and `data_spec.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. "Abandonada" mapped to `--color-danger` (lines 158, 230) — identical to "Derrotada"/LOST and contradicts theme §3.3 `.status-abandoned = --color-gray-500`.
3. Global States table omits the LOST/"Derrotada" row despite §3.3.
4. Live Spanish working note at line 220 ("Los iconos exactos están pendientes de definición...") — rule 6 violation and an unfinished asset dependency for the Deduction Grids widget.
5. Parallel `--campaign-*`/`--font-body`/`--shadow-card` taxonomy not mapped to the contract.

Product decisions (override set, "Abandonada" color, taxonomy) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #3 resolved — "En curso" and "Derrotada" rows added to Global States. #4 resolved — Spanish note translated to English. #5 partial: wireframes translated to ES ("Estado: Completado / En curso"). #2 and #1 resolved at theme level (fallback documented; 'Abandonada' keeps its override — see `clarification-campaigns.md` #10/#12).
