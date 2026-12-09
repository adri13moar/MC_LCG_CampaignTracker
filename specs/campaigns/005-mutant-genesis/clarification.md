> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 005: Mutant Genesis (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 18:41,
> `data_spec.md` updated 2026-09-18 18:41). Previous passes (v6 "all resolved", v7 PDF
> cross-check) are now stale: the files were modified after the clarification was written.
> v7-6 claimed "Constraint relaxed; rulebook allows multiple Future Past cards per deck"
> but the current data_spec.md mandates "all 5 required" (one per scenario). The 005
> clarification.md is stale and directly contradicts the current files.

### 1. Ambiguities

1. **[MINOR]** `roleAspects` — no ES mapping table exists despite the clarification claim. data_spec.md:51: `roleAspects: string[];` and the UI labels at lines 126–129 show "Luchador (Aggression + Protection)". clarification.md:29 claims resolution via "Mapping table documented in data_spec.md UI Mapping section", but the only tables present render the aspects in English; no EN→ES aspect mapping exists (common data_spec:114–120 defines the labels Liderazgo/Justicia/Agresión/Protección, but nothing links "Aggression" → "Agresión").
2. **[MINOR]** `scenario3RemovedAllies` free-text vs FR-11 "marking". spec.md:46 (FR-11): *"THEN THE SYSTEM SHALL allow **marking** which allies are removed from the campaign in Scenario 3."* data_spec.md:81: *"`scenario3RemovedAllies?: string; // Free text for Scenario 3 removed allies`"*. A selection of the 4 known `CapturedAlly` values versus arbitrary free text changes the UI and validation meaningfully.
3. **[MINOR]** Captured-allies UI header mixes Scenario 2 and Scenario 3 schemes. data_spec.md:209: **Scenario 2 (under "Rescatar a los cautivos" / "Localizar a los prisioneros"):** — "Localizar a los prisioneros" (Locate the Prisoners, 173A) is Scenario 3's scheme per the v7 swap. It is unclear which table the allies belong to.
4. **[MINOR]** `roleUpgradesUsed` editability window is undefined. data_spec.md:137–146 and spec.md:48 (FR-13) define gating and retirement, but never state whether the per-scenario upgrade checkboxes are editable only while the scenario is CURRENT, also when SUCCESSFUL, or how retroactive unlocks interact with an already-completed scenario.
5. **[MINOR]** Future Past assignment timing is undefined. data_spec.md:174: "All 5 cards must be assigned (one per scenario)." It is not stated whether this is enforced at run creation, per-scenario, or blocks saving.

### 2. Requirement contradictions

1. **[MAJOR]** BR-6 editability ("CURRENT or SUCCESSFUL") contradicts the common data contract. data_spec.md:266: *"Editable only when `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING`."* Common data_spec.md:283: *"| `SUCCESSFUL` | Read-only (locked) | Entered data |"*. The 005 spec silently overrides the base editability rule without an explicit "Exception to base spec" note.
2. **[MAJOR]** Future Past "all 5 required" vs FR-8 vs the stale clarification. data_spec.md:92: *"Record<number, FuturePastCard>; // Keys 1-5, all required."* and line 174: "All 5 cards must be assigned (one per scenario)." spec.md:43 (FR-8) only says *"Each card can only be assigned once across Scenarios 1–5"* — no "all 5 required". clarification.md:79 records the opposite decision: "Constraint relaxed; rulebook allows multiple Future Past cards per deck", while clarification-campaigns.md:34 (N2) says this was reverted. The 005 clarification.md is therefore stale.
3. **[MAJOR]** Expert-defeat edge case inverts the outcome. spec.md:66: *"**Expert Scenario 5 defeat:** Defeating Scenario 5 on Expert difficulty overrides normal completion and transitions to `LOST`."* "Defeating Scenario 5" (winning) cannot transition to `LOST`. Contra FR-12 (spec.md:47): *"WHEN playing on Expert difficulty and Scenario 5 (Magneto) **is defeated**…"* and BR-9 (data_spec.md:302): *"if Scenario 5 (Magneto) is defeated **(side scheme not completed or objective failed)**"*. The edge case says players winning → LOST; the FR/BR say players losing → LOST.
4. **[MINOR]** FR-9 omits the same-scenario InPlay cascade that BR-8 defines. spec.md:44 (FR-9): *"THEN THE SYSTEM SHALL force `InPlay=false` for **all later scenarios**…"* data_spec.md:296 (BR-8): *"For any scenario N (N >= 3): if `scenarioNRemoved` is `true`, `scenarioNInPlay` is automatically forced to `false`."* The FR covers only "later" scenarios; the data rule also forces the *same* scenario's InPlay false.
5. **[MINOR]** "Expert difficulty" is ambiguous (campaign vs scenario difficulty). spec.md:47 (FR-12) says "WHEN playing on Expert difficulty" while data_spec.md:300–302 (BR-9) says "In Expert **campaign** difficulty". The common spec distinguishes `campaignDifficulty` from `scenarioDifficulty`.

### 3. Uncovered edge cases

1. **[MINOR]** `previous value` preservation in BR-8 is not representable in the schema. data_spec.md:296: *"Reverting `scenarioNRemoved` to `false` preserves the previous value of `scenarioNInPlay`."* The `JubileeTrack` schema (data_spec.md:71–77) has only plain booleans — the pre-cascade value is overwritten and cannot be restored without undeclared transient storage.
2. **[MINOR]** BR-6 omits the `FAILED` status entirely. data_spec.md:266: "Editable only when `CURRENT` or `SUCCESSFUL`. Disabled when `PENDING`." Behavior when the scenario is `FAILED` is unspecified (common data_spec:285 defines FAILED as read-only).
3. **[MINOR]** Import validation does not reject duplicate card numbers within a scenario. data_spec.md:262 (BR-5): rejects "more than 5 entries in any scenario's upgrade array" and "any card number does not belong to the player's current role card set" — but a duplicate card number passes both checks.
4. **[MINOR]** Same-scenario `InPlay` lock state is ambiguous. data_spec.md:296 forces `scenarioNInPlay` false but never states whether that checkbox is locked (like the cascaded M>N ones at line 290) or still clickable while `scenarioNRemoved` is true.

### 4. Conflicts with constitution

1. **[MINOR]** Constitution rule 6 ("User-facing Spanish") — aspects rendered in English in UI labels. data_spec.md:126–129: "BRAWLER → Luchador (Aggression + Protection)", "COMMANDER → Comandante (Aggression + Leadership)", etc. The aspects are user-facing strings displayed in English; the mapping needed to localize them is not present.

---

### Files

- `specs/campaigns/005-mutant-genesis/spec.md` — updated 2026-09-18 18:41
- `specs/campaigns/005-mutant-genesis/data_spec.md` — updated 2026-09-18 18:41
- `specs/campaigns/005-mutant-genesis/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-23, session 14]** Edge case "Defeating" → "Failing" for Scenario 5 (LOST only on losing).
- **[B5-24, session 15]** English→Spanish map of `roleAspects` documented (ES convention in the UI).
- **[B5-25, session 15]** Editability override in BR-6 declared ("Exception to base spec").
- **[B5-26, session 15]** Future Past "all required" harmonised with FR-8 in BR-4.
- The rulebook findings (v7, session 4) had already been applied (see `clarification-campaigns.md` section 005).

Full detail in `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. Uses `--text-on-accent` (not a theme token) instead of `--text-on-primary`; `--text-on-primary` never overridden.
3. No component CSS blocks defined (Section 4 is wireframes only) — the theme's §3 components are the only CSS source, so the completion criterion "All data spec components have visual specification" is not met by delegation alone.
4. Parallel `--text-display/-h1/...` scale shadows the theme's `--text-xs..4xl`; `--text-caption` defined in `:root` but missing from the type-scale table.

Product decisions (override set, taxonomy, labels) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #4 resolved — `--text-caption` row added to the type scale table; wireframe `gradient(...)` → `linear-gradient(...)`; "En curso" row added and "LOST" → "Derrotada" in Global States. #1 and #2 resolved at theme level (fallback documented and synonym map; see `clarification-campaigns.md` #10/#11).
