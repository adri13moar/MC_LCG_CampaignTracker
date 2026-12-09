> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 003: The Mad Titan's Shadow (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` and `data_spec.md` updated
> 2026-09-18 17:48). Previous passes (v3 "all resolved", v4 PDF cross-check) are now
> stale: the files were modified after the clarification was written. v4's "Defender la
> torre" PENDING claim is now resolved in `campaignData.json` (line 19), but the folder
> name discrepancy remains. The `rescuedAlliesData.json` keep-decision (v4) is unsupported
> by the current specs.

### 1. Ambiguities

1. **[MINOR]** `spec.md` FR-4 (line 36): *"…THEN THE SYSTEM SHALL allow the user to toggle each boolean narrative field belonging to that scenario (see `data_spec.md` Section 3, UI mapping)."* The UI mapping tables do not live in "Section 3" (which is "Requirements"); the mapping tables sit under "### Field Specifications & User Interface (UI) Mapping" inside Section 3 but aren't numbered that way — imprecise cross-reference.
2. **[MINOR]** `spec.md` Edge Cases line 52: *"narrative fields of the reactivated last scenario are editable"* — the reactivated last scenario is Loki (scenario 5), which the spec explicitly states has *no* narrative fields; the sentence is vacuous/misleading.

### 2. Requirement contradictions

1. **[MAJOR]** `spec.md` Edge Cases line 52 vs `spec.md` FR-4 and `data_spec.md` UI mapping. Edge case: *"Narrative fields of prior scenarios that were `SUCCESSFUL` remain `true` (they stay locked, per read-only rules for `SUCCESSFUL`); narrative fields of the reactivated last scenario are editable."* FR-4: *"WHEN a scenario's status is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow the user to toggle each boolean narrative field belonging to that scenario"*; every data_spec field says *"Editable when scenario N is `CURRENT` or `SUCCESSFUL`"* (e.g., lines 99–122) and data_spec line 169 says *"remain enabled after `SUCCESSFUL` (for error correction)"*. "Stay locked … per read-only rules for SUCCESSFUL" invokes the common spec's read-only rule that 003 explicitly overrides — directly contradictory.
2. **[MINOR]** Coverage gap vs `data_spec.md` line 159: the CURRENT→PENDING reversion (checkboxes revert to `false`) is defined only in data_spec.md and the common spec; spec.md FR-6 (SUCCESSFUL→PENDING) and FR-7 (SUCCESSFUL→CURRENT) omit it, leaving the functional spec incomplete relative to its own data spec.

### 3. Uncovered edge cases

1. **[MINOR]** FAILED status is unhandled for all narrative checkboxes: FR-4/FR-5, the UI mapping tables, and data_spec line 169 reference only CURRENT/SUCCESSFUL/PENDING. Behavior on FAILED (locked? preserved?) and on FAILED→CURRENT retry is undefined.
2. **[MINOR]** Direct last-scenario reversal in a COMPLETED campaign: common spec allows the user to change the last scenario's status after completion; 003 does not define campaign-status fallout (COMPLETED with scenario 5 PENDING/CURRENT) nor which scenario data remains locked.
3. **[MINOR]** data_spec.md line 37 — leftover unused import: `import { CommonCampaignState, CommonPlayerData, ScenarioEntry, ScenarioStatus } from '../data_spec';` where `ScenarioStatus` is never referenced in the file.

### 4. Conflicts with constitution

None detected. (All UI strings are European Spanish; no English-only user-facing strings and no Spanish inline comments beyond UI-label columns.)

---

### Files

- `specs/campaigns/003-the-mad-titans-shadow/spec.md` — updated 2026-09-18 17:48
- `specs/campaigns/003-the-mad-titans-shadow/data_spec.md` — updated 2026-09-18 17:48
- `specs/campaigns/003-the-mad-titans-shadow/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-17, session 15]** Loki edge case aligned with FR-4: Loki has no editable fields.
- **Global pending #3 (session 16, 2026-09-19):** resolved — data folder renamed from `003-the-mad-titan-shadow` (singular) to `003-the-mad-titans-shadow` (plural), aligned with spec/sources.

Full detail in `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. Global States table omits the "En curso" row and "Derrotada" (LOST); "Completado"/"Abandonado" (masc.) are non-canonical vs theme §3.3.
3. No component CSS blocks defined (Section 4 is wireframes only) — the theme's §3 components are the only CSS source, so 003's completion criterion "All data spec components have visual specification" is not met by delegation alone. Wireframe line 228 uses `gradient(...)`, which is not a valid CSS function (should be `linear-gradient(...)`).
4. Parallel token taxonomy not mapped to the contract: `--font-body`, `--text-display/-h1/...` scale, `--shadow-card`; `--reality-red`/`--reality-orange` duplicate the same gem with conflicting hex.

Product decisions (override set, taxonomy, labels) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #2 resolved — "En curso" row added and labels normalized to "Completada"/"Abandonada". #3 partial: wireframe `gradient(...)` → `linear-gradient(...)` corrected. #1 and #4 resolved at theme level (fallback documented and synonym map; see `clarification-campaigns.md` #10/#11).
