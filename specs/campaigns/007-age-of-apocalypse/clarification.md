> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 007: The Age of Apocalypse (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 18:42,
> `data_spec.md` updated 2026-09-18 18:42). Previous passes (v5 "all detected", v6 PDF
> cross-check) are now stale: v6-2 flagged FR-3 as CRITICAL and recorded resolution as
> "campaignResult field added", but the current spec.md:33 STILL contains the original
> auto-COMPLETED rule unchanged. The resolution claim does not match the file.

### 1. Ambiguities

1. **[MINOR]** `spec.md` FR-6 (line 39) vs data_spec.md "Mission Result Mutual Exclusivity" (lines 144–148) — unqualified "exactly one must be true". FR-6: *"WHEN a side mission result is recorded, THEN THE SYSTEM SHALL enforce mutual exclusivity: exactly one of `isDefeated` or `isNotDefeated` must be `true`."* data_spec line 145: *"**Initial state:** Both `isDefeated: false` and `isNotDefeated: false` (no result recorded)."* FR-6's unconditional phrasing omits the initial both-false state exception.
2. **[MINOR]** data_spec.md line 148 — "after the user has recorded a result" is undefined. *"Validation: The system must reject saving a mission where both are `true` or both are `false` after the user has recorded a result."* There is no persisted "a result was recorded" flag; the system cannot distinguish a never-recorded mission (both false, valid) from one where the user cleared both boxes.
3. **[MINOR]** Field naming — `isDefeated`/`isNotDefeated` read inverted from player intuition. spec.md FR-7/FR-8 and data_spec.md line 22 encode "mission DEFEATED → WIN" (the players defeated the mission), which is the opposite of what `isDefeated` literally suggests.
4. **[MINOR]** `spec.md` FR-1 uses `scenario1` keys; data_spec.md uses numeric `assignedScenario` (1–5). FR-1: *"initialize `scenario1` as `CURRENT`"*; data_spec line 61: *"assignedScenario: number | null; // Scenario where this mission is assigned (1-5)"*. The link between scenario map keys and the numeric values is never defined.

### 2. Requirement contradictions

1. **[BLOCKER]** `spec.md` FR-3 (line 33) vs FR-7/FR-8 (lines 40–41) — automatic `COMPLETED` contradicts mission-determined outcome. FR-3: *"WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED` and set `endDate` to the current date."* FR-8: *"WHEN Scenario 5 becomes SUCCESSFUL and "Protect the Professor" has `isNotDefeated: true`, THEN THE SYSTEM SHALL transition campaign status to `LOST` and set `campaignResult` to `"LOST"`."* Upon scenario 5 SUCCESSFUL, FR-3 mandates automatic `COMPLETED`+endDate while FR-8 mandates `LOST` and FR-7 mandates a result-dependent outcome, and data_spec.md line 169 adds deferral. Three incompatible behaviors for one trigger. **This is exactly the error v6-2 flagged as CRITICAL**, quoting spec.md:33 — yet the line was never changed; it still exists verbatim.
2. **[MAJOR]** `spec.md` FR-4 (line 37) vs data_spec.md "Mission Assignment Editability"/"Scenario-Mission Relationship" (lines 140, 152) — the scenario-5 invariant vs free manual override. FR-4: *"Scenario 5 always receives "Protect the Professor"."* data_spec line 152: *"The professor mission (setNumber 5) is always assigned to scenario 5. The user can manually edit `assignedScenario` to correct errors, even though campaign rules do not permit this."* No rule prevents a manual edit from moving the professor mission off scenario 5 or assigning two missions to one scenario.
3. **[MAJOR]** "Prelate minions" terminology — clarification claims fixed; spec.md contradicts data_spec. data_spec.md consistently uses **Overseers** (schema lines 47–52, UI 112–124, BR "Overseers Defeated Status"). spec.md still says: line 5 *"for side missions, prelate minions, and dynamic assignment mechanics"*, line 11 *"…and prelate minion defeat status"*, line 23 (H3) *"As a player I want to record prelate minion defeats"*. clarification v6-6 says ✅ "Renamed to 'Overseers'" but spec.md was left unrenamed.
4. **[MINOR]** spec.md FR-9/FR-10 (lines 42–43) vs the "Scenario Data Editability" common model. Overseers are tracked "independently of side mission results" and `assignedScenario` is manually editable "at any time", but the common editability-by-status rules (common data_spec.md lines 276–290) are silent on campaign-level tables.

### 3. Uncovered edge cases

1. **[MAJOR]** Scenario 1 never receives a side mission. FR-4 (and data_spec.md "Mission Assignment Timing", lines 130–136) only assigns a mission *"When a scenario transitions from `"PENDING"` to `"CURRENT"`"*. Common data_spec.md line 253 mandates: *"At creation: The first scenario is initialized with `status: "CURRENT"`"*. Scenario 1 therefore has no PENDING→CURRENT transition and **no rule assigns its mission**. There is no creation-time assignment step.
2. **[MAJOR]** Outcome can be silently flipped after campaign end. "Mission result editability" edge case: *"Once a result is recorded (isDefeated or isNotDefeated = true), the user can change it by toggling the other checkbox"*. After FR-7/FR-8 set `COMPLETED`/`LOST` + `campaignResult` + `endDate`, toggling the result has no defined re-derivation; neither campaign status, `campaignResult`, nor `endDate` logic is specified.
3. **[MINOR]** Campaign status during the deferred outcome. data_spec.md line 169: *"If neither result has been recorded for "Protect the Professor" when Scenario 5 becomes `SUCCESSFUL`, the campaign outcome is deferred"* — the campaign `status` value during deferral (IN_PROGRESS?) is never stated.
4. **[MINOR]** Mutual-exclusivity validation is only defined for persistence, not for the manual edit dropdown. Import validation (spec.md line 59) only checks *"`assignedScenario` values must be unique across missions"*, not the professor-mission-on-scenario-5 invariant.
5. **[MINOR]** `setNumber` type mismatch. data_spec.md line 61: *"setNumber: number; // Static set number from missionsData.json (1-5)"* — the actual `missionsData.json` stores `"setNumber": "1"` … `"5"` as **strings**.
6. **[MINOR]** Unused import. data_spec.md line 36 imports `ScenarioStatus` which never appears in the campaign schema/BRs.

### 4. Conflicts with constitution

None detected. (UI labels in data_spec.md are Spanish; no other constitution rules implicated.)

---

### Files

- `specs/campaigns/007-age-of-apocalypse/spec.md` — updated 2026-09-18 18:42
- `specs/campaigns/007-age-of-apocalypse/data_spec.md` — updated 2026-09-18 18:42
- `specs/campaigns/007-age-of-apocalypse/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-6, session 14]** FR-3 auto-COMPLETED removed; mission result gating on the Scenario 5 state.
- **[B5-31, session 15]** Scenario-5 invariant vs manual override reconciled.
- **[B5-32, session 15]** "Prelate minions" renamed to "Overseers" in spec.md.
- **[B5-33, session 15]** Scenario 1 receives a mission at creation (FR-3).
- **[B5-34, session 15]** Result with an editability lock after COMPLETED and re-derivation on reversion.

Full detail in `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. "Abandonada" mapped to `--color-danger` (lines 159, 199) — identical to "Derrotada"/LOST and contradicts theme §3.3 `.status-abandoned = --color-gray-500`.
3. Global States table omits the LOST/"Derrotada" row despite §3.3; §2 palette tables use unprefixed `campaign-*` names vs the `:root` block.
4. Parallel `--campaign-*`/`--font-body`/`--shadow-card` taxonomy not mapped to the contract; wireframe status text in English ("Status: SUCCESSFUL / CURRENT").

Product decisions (override set, "Abandonada" color, taxonomy) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #3 resolved — "En curso" and "Derrotada" rows added to Global States. #4 partial: wireframes translated to ES ("Estado: Completado / En curso"). #2 and #1 resolved at theme level (fallback documented; 'Abandonada' keeps its override — see `clarification-campaigns.md` #10/#12).

---

## Residual-item closure (2026-12-10)

- **[B6-007 #4]** Business rules in `data_spec.md` are now numbered `BR-1`–`BR-7`, so the existing `(BR-2)` references resolve and the completion criterion is testable. `assignedScenario` manual edits are gated to the mission's assigned scenario being `CURRENT` (`spec.md` FR-10, `data_spec.md` BR-2); correcting a terminal scenario requires reverting it first.
- **[B6-007 #5]** "Prelate Minions" renamed to "Overseers" in `visual_spec.md`; the `data_spec.md` common-deviation table now locks mission results on Scenario 5 `SUCCESSFUL` or `FAILED` (campaign `COMPLETED` or `LOST`), matching `spec.md` and BR-7.
- **[B6-007 #1/#2/#3]** Already aligned: FR-6 states the `LOST` transition explicitly (`WHEN Scenario 5 is marked FAILED`, including `endDate`), FR-7/FR-8 keep the deferral path, and mission-result editability follows the assigned scenario. The reversion edge case now covers both `SUCCESSFUL` and `FAILED`.

No open clarification items remain for campaign 007.
