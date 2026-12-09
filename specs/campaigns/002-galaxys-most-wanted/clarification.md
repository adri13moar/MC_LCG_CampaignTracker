> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 002: Galaxy's Most Wanted (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 19:04,
> `data_spec.md` updated 2026-09-18 19:04). Previous passes (v6 "all resolved", v7 PDF
> cross-check) are now stale: the files were modified after the clarification was written.
> The v6 "Remaining" note about 23 unverified market card costs was closed on
> 2026-09-20 by developer-confirmed `marketCardsData.json`; the two cross-file
> issues found in this pass were also resolved. The wording below is preserved
> as historical QA evidence.

### 1. Ambiguities

1. **[MINOR]** `spec.md` FR-16 (line 75): *"WHEN `headhunterDefeatCount` is >= 4, THEN THE SYSTEM SHALL not add any additional reward and the campaign ends at scenario 5 as normal."* Ambiguous: FR-15's own table adds `FUGITIVE_RECOVERY` at ≥4, so "not add any additional reward" is unclear — no reward beyond `FUGITIVE_RECOVERY`, or some campaign boon? data_spec.md line 195 ("No special reward when all 4 headhunters are defeated") is equally non-operational.
2. **[MINOR]** data_spec.md line 220: *"The user should mark players as eliminated at the moment the scenario becomes SUCCESSFUL (based on `currentHp === 0`), but the system does not enforce this automatically — it relies on manual input."* The elimination criterion ("should") is non-normative and no invariant ties `eliminatedPlayers` to `currentHp === 0`.

### 2. Requirement contradictions

1. **[MAJOR]** spec.md line 117 (Edge Cases — empty market pool) vs the campaign's own data model. The message is defined as: *"No se pueden comprar aliados hasta que se rellene el Mercado"* ("allies cannot be purchased until the Market is refilled"). Grep across all 002 files shows "aliado(s)" appears exactly once — this line — while the market pool is defined exclusively as events/upgrades (FR-4…FR-12b, marketCardsData.json). The market sells no allies, and no "refill" mechanic exists in 002; the message references a mechanic absent from the campaign.
2. **[MINOR]** `spec.md` FR-7 (line 50) + FR-11 (line 54) vs common `data_spec.md` line 266 (reversion rule). FR-7 requires *"revert its `earnedUnits` to the default value (0), subject to the guard rule (FR-11)"*, but FR-11 *"block[s] the operation"* outright when units would go negative — so a scenario reversion can be permanently blocked by card spending, a state the common reversion rule (which assumes reversion always proceeds) does not anticipate.
3. **[MINOR]** Common `data_spec.md` cross-refs: line 134 omits LOST from endDate auto-assignment while line 182 includes it; line 247's parenthetical *"(IN_PROGRESS → `COMPLETED` or `ABANDONED`)"* omits LOST although 002 defines the LOST path via FR-19a and the valid-transitions table.

### 3. Uncovered edge cases

1. **[MINOR]** `spec.md` FR-20…FR-23 and `data_spec.md` lines 170–175 — FAILED status is never handled for `hasPowerGemControl`. Gating covers PENDING/CURRENT/SUCCESSFUL and the two reversions, but scenario 4 in FAILED (retry) and the FAILED→CURRENT retry transition leave the dropdown state undefined.
2. **[MINOR]** data_spec.md line 64/117 — `evasionCounters` "Integer 0-3 required when scenario 4 is SUCCESSFUL" has no enforcement statement for out-of-range values (negative → derived threat >3; >3 → negative threat), and the interface (line 64: `evasionCounters: number | null;`) declares it required on **every** scenario entry, including scenarios 1–3 and 5 where it is meaningless.
3. **[MINOR]** `spec.md` FR-13/FR-14 — the informational scenario-5 `headhunterDefeated` checkbox has no reversion rule; when scenario 5 goes SUCCESSFUL→PENDING, common-rules defaults would reset it, but no 002 statement covers it (FR-7 only covers earnedUnits).
4. **[MINOR]** data_spec.md line 107 — unrestricted unbuy/refund. *"Delete Button (Eliminar): Removes the item from the list and restores available units."* No restriction, timing, or interaction with FR-10/FR-11/FR-12b uniqueness is defined (can a removed card be re-bought by another player? is refund allowed after scenario/campaign end?).
5. **[MINOR]** data_spec.md lines 147–157, 238 — the `unitCost` values are runtime-derived and 23 of 28 are **unverified**. A post-correct dataset change retroactively recomputes `unitsSpent`/`availableUnits` for existing runs and can drive `availableUnits` negative; no guard/migration is specified.

### 4. Conflicts with constitution

None detected. (All user-facing strings are European Spanish; the only English occurrences are internal/technical identifiers per Rule 6's exception for code strings.)

---

### Files

- `specs/campaigns/002-galaxys-most-wanted/spec.md` — updated 2026-09-18 19:04
- `specs/campaigns/002-galaxys-most-wanted/data_spec.md` — updated 2026-09-18 19:04
- `specs/campaigns/002-galaxys-most-wanted/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-16, session 15]** "aliados"/"Mercado" message corrected: the quote of a non-existent mechanic in 002 was removed.
- **[Batch 3, already applied]** `evasionCounters` (number|null) and `eliminatedPlayers` field for elimination in Expert (see `clarification-campaigns.md`).
- **RESOLVED (2026-09-20):** `unitCost` of the 28 market cards confirmed by the developer as the source of truth in `marketCardsData.json` (+ new `resourceCost` field, cost to play the card). The "Pendiente manual" item was removed from the Open Questions of spec.md.

Full detail in `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. Status-badge labels non-canonical vs theme §3.3 ("En curso / Completada / Abandonada / Derrotada"): file uses "En Progreso" / "Completado" / "Abandonado" (masc.); the badge component omits "Derrotada" (LOST), which appears only in the Global States table.
3. Parallel token taxonomy not mapped to the contract: `--font-body`, `--text-display/-h1/...` scale, `--shadow-card`; `--font-display` fallback ('Arial Black') is a graphics-only face, not the §2.7 `var(--font-sans)` pattern.

Product decisions (override set, taxonomy, labels) pending in `clarification-campaigns.md` — Common visual contract.

**Applied correction (2026-09-20):** #2 resolved — Global States badges and rows normalized to the canonical ES labels ("En curso" / "Completada" / "Abandonada" / "Derrotada"), "Derrotada" badge (LOST) and "En curso" row added. #1 and #3 resolved at theme level (fallback documented and synonym map; see `clarification-campaigns.md` #10/#11).
