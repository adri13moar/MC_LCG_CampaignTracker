> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 004: Sinister Motives (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 18:16,
> `data_spec.md` updated 2026-09-18 18:16). Previous passes (Round 2 "all resolved",
> Round 3 PDF cross-check) are now stale: the files were modified after the clarification
> was written. Round 2's "all issues resolved" verdict does not match the current files.

### 1. Ambiguities

1. **[MINOR]** `data_spec.md` schema duality — `scenarios` map vs typed `scenario1..5` fields (lines 120–130). The same data appears modeled twice: the inherited `scenarios: Record<string, ScenarioEntry>` and five top-level typed properties. It is unspecified whether `scenarios["scenario1"]` IS `scenario1` or a separate duplicate store, and which keys the campaign defines for the common "Scenario Key Validation" rule.
2. **[MAJOR]** `data_spec.md:253` + `spec.md` FR-34/FR-35 — `finalReputationScore` is circularly defined. data_spec.md:253: "If filled, `finalReputationScore` equals the track total capped at 25. It contributes to the track only through the standard sum in step 2." If `finalReputationScore` equals *the whole track total*, it cannot simultaneously be an element of the sum that produces that total without double-counting. The spec never states whether the user enters scenario 5's own calculator result or the campaign-wide cumulative total.
3. **[MINOR]** `data_spec.md:197` vs `data_spec.md:253` — scenario 5's calculator structure. Line 197 says "Reactive calculator per scenario (1-5)" while line 253 says "Scenario 5 uses the same conditions calculator but fills `finalReputationScore`", and `spec.md:105` (FR-35) says the field is "optional… If left empty, no track contribution is added." Whether scenario 5 presents the 6-field calculator (victoryPoints + 5 checkboxes) or a single optional number is not pinned down.
4. **[MINOR]** `data_spec.md:155` — `isUpgraded` UI description omits the card-ownership qualifier. Line 155: "`isUpgraded` is set automatically for ALL players when `reputationTrackValue >= 13` and reverted to `false` when `reputationTrackValue < 13`." This contradicts FR-25 ("for all players **that have a S.H.I.E.L.D. Tech card**") and data_spec.md:285 ("If a player has not yet added a SHIELD Tech card, `isUpgraded` has no effect").
5. **[MINOR]** `spec.md` FR-33 vs `data_spec.md:220` — display gating of the "Light at the End" threat. FR-33 requires "scenario 4 is in `CURRENT` status **and** scenario 3 is `SUCCESSFUL`"; data_spec.md:220 says: "Only shown when Scenario 3 is `SUCCESSFUL`. Otherwise shows `—`." The scenario-4-CURRENT condition is missing from the data spec.
6. **[MINOR]** `data_spec.md:220` — `scenario4.lightAtTheEndThreat` is declared in the UI table but absent from the `Scenario4Data` interface (lines 107–111). How the derived value is exposed (transient vs persisted) is undefined.

### 2. Requirement contradictions

1. **[MAJOR]** `spec.md` FR-5 (line 45) — milestone threshold list omits Advantage level 21. FR-5: "Advantage levels 1, 9, 13, 17; Handicap levels 1, 5, 9, 13, 17, 21, 25; plus Advantage 5 and 25 as informational setup effects" — Advantage 21 is missing, but data_spec.md:277 (track table) defines "21 | Advantage | Setup: Each player may search collection for a Helicarrier support…", and spec.md:148 itself confirms "Advantage levels 1, 5, 9, 13, 17, 21, 25".
2. **[MAJOR]** Osborn Tech mandatory vs optional. data_spec.md:169: "Right-side Handicap. When reputation crosses level 1, 13, or 21, the player MUST choose one Osborn Tech attachment AT RANDOM." vs spec.md:122: "the field is optional and can be recorded later" and spec.md:72 (FR-20): "THE SYSTEM SHALL **allow** players to record an Osborn Tech attachment…" — "MUST" and "optional" are incompatible.
3. **[BLOCKER]** Waking Nightmare recording window — `spec.md` FR-32 vs `data_spec.md:219`. FR-32: "WHEN scenario 3 reaches `SUCCESSFUL` status, THEN THE SYSTEM SHALL **allow recording** the total number of Illusion cards…" vs data_spec.md:219: "**Editable only when `CURRENT`**." FR-32 demands the recording be possible when the scenario is no longer CURRENT; the data spec locks it then. Directly contradictory, with no resolution path.
4. **[BLOCKER]** Scenario reversion semantics contradict the common data contract. data_spec.md:313–316: "If a scenario status reverts (from `SUCCESSFUL` to `CURRENT`): `wakingNightmareCount` is reset to 0 (Scenario 3). `finalReputationScore` (Scenario 5) is cleared if the reverted scenario is 5." The common data_spec.md:268: "If a scenario status changes from `"SUCCESSFUL"` back to `"CURRENT"`, campaign-specific data fields are **not** reset. The fields are simply unlocked for editing. `endingHp` is preserved." The 004 spec overrides the base contract without any documented "Exception to base spec" note.
5. **[MAJOR]** No campaign-specific Expert-defeat (`LOST`) rule is defined. The campaign's spec.md/data_spec.md never mention `LOST`. clarification.md:75 claims: "an explicit Scenario 5 FAILED → campaign `LOST` rule is covered by the common spec. No campaign-specific change required." But common data_spec.md:256 mandates: "Campaign-specific specs define the exact trigger and whether reversion is allowed." The justification is inverted.
6. **[MAJOR]** `osbornTechAdded` schema cannot express FR-22's removal order. FR-22: "…remove the highest-level Osborn Tech attachment first (level 21 before 13 before 1)." The stored field is a plain string array (data_spec.md:134) with no threshold association, so the "highest level first" ordering is impossible to compute from persisted data unless array order = threshold order, which is never stated.
7. **[BLOCKER]** `data_spec.md:161` vs `data_spec.md:307` — recalculation trigger is contradictory even within the data spec. Line 161: "It is recalculated **whenever calculator fields change in `SUCCESSFUL` scenarios**." Line 307: "**Changes to `SUCCESSFUL` scenarios are not possible** — the calculator data is fixed at the moment the scenario becomes `SUCCESSFUL`." Both sentences cannot be implemented. (FR-9/FR-10/FR-31 point to recalculation at status *transitions*, which is the sensible resolution.)

### 3. Uncovered edge cases

1. **[MINOR]** S.H.I.E.L.D. Tech card added after the track has already crossed 13. data_spec.md:285: "If a player has not yet added a SHIELD Tech card, `isUpgraded` has no effect until the card is added." Whether `isUpgraded` is set to `true` retroactively when the card is later added while `reputationTrackValue >= 13` is undefined.
2. **[MINOR]** Manual campaign-status `COMPLETED` while a scenario is CURRENT. data_spec.md:26: "When the campaign transitions to `COMPLETED`, any `CURRENT` scenario automatically becomes `SUCCESSFUL`." Unspecified behavior: is that scenario's calculator contribution computed/locked, is its community service card locked, and does a partly-filled calculator get frozen?

### 4. Conflicts with constitution

None detected. Rule 6 (Spanish UI) is honored in UI labels/messages; rules 2–5 are satisfied structurally.

---

### Files

- `specs/campaigns/004-sinister-motives/spec.md` — updated 2026-09-18 18:16
- `specs/campaigns/004-sinister-motives/data_spec.md` — updated 2026-09-18 18:16
- `specs/campaigns/004-sinister-motives/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-2/3/4, session 14]** Reversion: only unlocks editing, does NOT reset or recalculate; recalculation only on status transitions; Waking Nightmare recorded while CURRENT.
- **[B5-19, session 14]** Advantage 21 added to the milestone list.
- **[B5-18, session 15]** `finalReputationScore` = final record with no contribution (Q1 decision); Scenario 5 neither calculates nor contributes.
- **[B5-20/21, session 15]** Osborn Tech harmonised ("MUST" vs "optional"); `osbornTechAdded` associated to a milestone threshold; removal order feasible.
- **[B5-22, session 15]** Campaign-specific LOST rule added (the common spec requires it).

Full detail in `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. Uses `--text-on-accent` (not a theme token) instead of `--text-on-primary`; `--text-on-primary` never overridden.
3. Global States table uses English labels ("Completed"/"Abandoned"/"Locked") vs theme §3.3 ES labels; no LOST/"Derrotada" row.
4. Parallel `--text-display/-h1/...` scale shadows the theme's `--text-xs..4xl`.

Product decisions (override set, taxonomy, labels) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #3 resolved — Global States in ES labels ("En curso" / "Completada" / "Abandonada" / "Derrotada") with canonical rows added; wireframe `gradient(...)` → `linear-gradient(...)`. #1, #2 and #4 resolved at theme level (fallback documented and synonym map; see `clarification-campaigns.md` #10/#11).
