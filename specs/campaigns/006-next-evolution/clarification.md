> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 006: NEXT Evolution (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 18:42,
> `data_spec.md` updated 2026-09-18 19:02). Previous passes (v6 "all resolved", v7 PDF
> cross-check) are now stale: the files were modified after the clarification was written.
> v7-3 claimed "0 Morlocks not a practical use case" as resolution, but the current
> data_spec.md:210 explicitly models 0 ⇒ FAILED with a clamp sentence that contradicts
> itself.

### 1. Ambiguities

1. **[MAJOR]** `savedMorlocks` is never associated with a scenario. data_spec.md:70: *"Set to 1-4 when scenario is SUCCESSFUL"*, line 128: *"Set to 1-4 when the scenario is SUCCESSFUL"*, spec.md:46 (FR-12): *"WHEN the number of saved Morlocks is entered, THEN THE SYSTEM SHALL validate it is in the range 1-4…"*. None name **which** scenario (presumably Scenario 1, "Morlock Siege"); the whole CRUD gating (which scenario's CURRENT/SUCCESSFUL/FAILED drives the field) is unspecified.
2. **[MINOR]** Copy-paste header: Marauder labels *"derived from `schemeKey`"* (data_spec.md:106–108). Marauders have no `schemeKey` (only `PlayerSideSchemeProgress` does).
3. **[MINOR]** *"randomizer can only be used once"* vs auto-re-enable. spec.md:41 (FR-7): *"The button can only be used once."* spec.md:62 and data_spec.md:181: *"If Scenario 1 or 2 reverts, `marauderScenario2` reverts to `null` and the button auto-re-enables."* "Once per playthrough" is meant, but the wording is contradictory.
4. **[MINOR]** `savedMorlocks` lock behavior is redundant and confusing. FR-12 ("lock it after campaign completion"), data_spec.md:70/:128 ("Locked (non-editable) after campaign `status` transitions to `COMPLETED` or `ABANDONED`"). Combined with data_spec.md:128 "editable when scenario is CURRENT", the field is *already* locked once the scenario is SUCCESSFUL (common rule), so the "campaign completion" lock adds no distinct state.
5. **[MINOR]** Side-scheme fields' editability windows are undefined. data_spec.md:144–146 specify `chosenScenario` (Dropdown 1–5) and `isAchieved` (checkbox), but never say which scenario status gates editing (beyond the `isLocked` freeze); FR-8/FR-9 only describe transitions.
6. **[MINOR]** FR-4 "before saving" hard block conflicts with the project's immediate-persistence model. spec.md:38: *"require exactly 3 unique Marauder selections **before saving** or marking Scenario 1 as SUCCESSFUL"*; data_spec.md:169: *"the system must reject save attempts…"*. The AGENTS.md persistence model persists changes immediately; "reject save attempts" is an unresolved concept.

### 2. Requirement contradictions

1. **[BLOCKER]** Saved-Morlocks clamp contradicts the 0 ⇒ FAILED rule. data_spec.md:210: *"If the user enters a value outside this range, the system forces it to the nearest valid bound (**values < 1 become 1**; values > 4 become 4). **0 Morlocks means the scenario is FAILED** (players lose) — this is not stored in `savedMorlocks`; the scenario status is set to `FAILED` instead."* For input `0`, one sentence forces it to `1`; the next converts it into a FAILED scenario. Unresolvable within the text.
2. **[MAJOR]** `savedMorlocks` type doc contradicts the range used everywhere else. data_spec.md:92: *"`savedMorlocks` is `number | null`: null when not yet assigned, **0-4 when assigned**."* vs spec.md:46 (FR-12: "range 1-4"), data_spec.md:70 ("Set to **1-4**"), :128 (Integer **(1-4)** | null). The "0-4" statement under-specifies validation.
3. **[MAJOR]** FR-8 allows `isAchieved` toggling at SUCCESSFUL, contradicting the common editability contract. spec.md:42 (FR-8): *"WHEN a player side scheme is assigned to a scenario and the scenario is marked SUCCESSFUL, THEN THE SYSTEM SHALL persist `chosenScenario` and **allow `isAchieved` to be toggled**."* Common data_spec.md:283: *"| `SUCCESSFUL` | Read-only (locked) | Entered data |"*. No "Exception to base spec" is documented.
4. **[MAJOR]** Full-sweep data reset on ANY reversion contradicts the common "NOT reset on SUCCESSFUL→CURRENT" rule. data_spec.md:196: *"If a scenario status reverts from `"SUCCESSFUL"` to `"PENDING"` or `"CURRENT"`, **ALL campaign-specific data fields dependent on that scenario revert to their defined default values**."* Common data_spec.md:268: *"If a scenario status changes from `"SUCCESSFUL"` back to `"CURRENT"`, campaign-specific data fields are **not** reset."* The only documented exception (data_spec.md:212) covers `savedMorlocks` locking, not the reset semantics.
5. **[MAJOR]** Expert-defeat edge case inverts the outcome. spec.md:65: *"**Expert Scenario 5 defeat:** **Defeating Scenario 5** on Expert difficulty overrides normal completion and transitions to `LOST`."* Contra FR-13 (spec.md:47): *"WHEN playing on Expert difficulty and Scenario 5 (Stryfe) is **defeated by the villains**…"* and BR-9 (data_spec.md:222): *"if Scenario 5 (Stryfe) is **defeated by the villains (players fail the objective)**…"*. The edge case says players winning → LOST; the FR/BR say players losing → LOST.
6. **[MINOR]** BR-9 label references BRs 1–8 that do not exist. data_spec.md:220: *"#### BR-9: Expert Campaign — Scenario 5 Defeat"* is the **only** numbered BR in the file, yet spec.md:79 requires *"Each BR in `data_spec.md` has at least one testable condition verified."* Either the sub-sections should be numbered BR-1…BR-9, or the label is wrong.

### 3. Uncovered edge cases

1. **[MINOR]** Re-randomizing Scenario 2 after a revert can produce a different Marauder. data_spec.md:181: *"If Scenario 1 or Scenario 2 reverts, `marauderScenario2` reverts to `null` and the button auto-re-enables."* Whether the retry preserves the earlier random draw (physical-log fidelity) or draws anew is undefined.
2. **[MINOR]** Import validation covers only Marauders. spec.md:48 (FR-14): *"validate that `defeatedMarauders` contains exactly 3 unique values and that `marauderScenario2` is not in `defeatedMarauders`."* No import validation is specified for `savedMorlocks` (0, or >4), `chosenScenario` out of 1–5, `isAchieved` without `chosenScenario`, or `hopeSummersDamage` out of 0–3.
3. **[MINOR]** Locked and unlocked schemes co-assignment to one reverted scenario is undefined. data_spec.md:188: *"Locked schemes are removed from the campaign: `chosenScenario` is preserved, `isAchieved` is frozen… The user must reuse the same locked scheme on retry (cannot reassign)."* Whether the player may additionally assign *other* (unlocked) schemes to that same re-attempted scenario is not addressed.
4. **[MINOR]** `savedMorlocks = null` at the moment of marking SUCCESSFUL is not enforced. data_spec.md:210: *"When the scenario becomes `SUCCESSFUL`, the field must be set to a value in the range 1-4."* Unlike the Marauder hard block (data_spec.md:169), there is no rule that blocks the SUCCESSFUL transition while `savedMorlocks` is still `null`.
5. **[MINOR]** "players lose" vs FAILED-retry semantics for 0 Morlocks. spec.md:46 (FR-12) and data_spec.md:70: *"0 Morlocks means the scenario is FAILED (players lose)."* Common data_spec.md:262: *"A `"FAILED"` scenario… can be re-attempted (retry)"*. If the players truly "lose", a campaign-level result (`LOST`, or at least a non-retryable FAILED) must be modeled; the spec only sets scenario status, leaving the campaign outcome and retry-ability undefined.

### 4. Conflicts with constitution

None detected.

---

### Files

- `specs/campaigns/006-next-evolution/spec.md` — updated 2026-09-18 18:42
- `specs/campaigns/006-next-evolution/data_spec.md` — updated 2026-09-18 19:02
- `specs/campaigns/006-next-evolution/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-5, session 14]** Self-contradiction "values <1 become 1" removed (0 → FAILED).
- **[B5-30, session 14]** Edge case "Defeating" → "Failing" for Scenario 5.
- **[B5-28, session 15]** `isAchieved` toggle in SUCCESSFUL harmonised with the common read-only rule.
- **[B5-29, session 15]** SUCCESSFUL→CURRENT reversion without a full reset (per common "not reset").
- The rulebook findings (v7, session 5) had already been applied (see `clarification-campaigns.md` section 006).

Full detail in `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. Parallel duplicate tokens with identical values across two families (`--campaign-primary`==`--xforce-black`, `--campaign-secondary`==`--tech-silver`==`--color-info`, `--campaign-accent`==`--cable-gold`==`--color-warning`, etc.) — two sources of truth vs the theme's semantics; a component could style with either set and diverge.
3. Only campaign without a `--text-*` scale (004/005 define a parallel one) — three incompatible typography strategies across the same theme-extending file family.
4. Wireframe status text in English ("Status: SUCCESSFUL / CURRENT") vs rule 6 / theme §3.3 ES labels.
5. No component CSS blocks defined (Section 4 is wireframes only) — theme §3 components are the only CSS source.

Product decisions (override set, taxonomy, labels) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #4 resolved — wireframes translated to ES ("Estado: Completado / En curso"); "En curso" and "Derrotada" rows added to Global States. #1 and #3 resolved at theme level (fallback documented and synonym map; see `clarification-campaigns.md` #10/#11).
