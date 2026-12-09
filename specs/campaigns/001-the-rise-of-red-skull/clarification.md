> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 001: The Rise of Red Skull (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` = 48 FRs, `data_spec.md` = 330 lines).
> Previous passes (11ª–13ª) are now stale: `spec.md` was updated at 18:42 and `data_spec.md` at 18:18
> on 2026-09-18, after the last clarification was written. Several "resolved" claims in the 11ª pass
> contradict the current files. The 13ª pass findings (#5 capitalization, #6 `rescuedAlliesCount`
> omission) remain open.

### 1. Ambiguities

1. **[MINOR]** `spec.md` FR-9/FR-10 (lines 47–48) — Draft finalization is not operable. FR-9: *"WHEN all players have selected their tech upgrade (or fewer players choose to select), THEN THE SYSTEM SHALL finalize the draft."* The "(or fewer players choose to select)" branch has no trigger mechanism and no defined way to express "chooses not to select."
2. **[MINOR]** `spec.md` FR-34 (line 84) — Cascade of the re-order invariant. *"…and re-order remaining scenarios to maintain the invariant: all scenarios before `CURRENT` are `SUCCESSFUL`, and all scenarios after `CURRENT` are `PENDING`."* When an intermediate scenario (e.g., S3 or S4) reverts SUCCESSFUL→PENDING it is not specified whether later SUCCESSFUL scenarios are forced back to PENDING/CURRENT, nor whether their data (`techUpgrade`, `endingHp`, etc.) is cleared in the cascade.
3. **[MINOR]** `spec.md` FR-34 vs `data_spec.md` — reversion default of `rescuedAlly` is unpinned. FR-34 says fields revert *"to their default values"* but the type is optional (`rescuedAlly?: RedSkullRescuedAlly[]`, data_spec line 83), the UI rule keeps `[]` ("stays as `[]` when all removed"), and FR-22 also yields `[]`. Whether the reverted default is `[]` or `undefined` is ambiguous.
4. **[MINOR]** `data_spec.md` line 20 — derived-status gap. *"If at least one scenario is `CURRENT`, the status is `"IN_PROGRESS"`."* No branch covers zero-CURRENT non-completed states (last scenario FAILED in NORMAL). Only spec.md edge case line 126 covers it implicitly.

### 2. Requirement contradictions

1. **[BLOCKER]** `spec.md` FR-4 (line 39) vs `data_spec.md` line 22 and common `data_spec.md` line 261. FR-4: *"WHEN the campaign `status` transitions to `COMPLETED` or `ABANDONED`, THEN THE SYSTEM SHALL set any scenario with status `CURRENT` to `SUCCESSFUL`."* vs data_spec.md line 22: *"When the campaign transitions to `ABANDONED`, all non-`SUCCESSFUL` scenarios become `PENDING`."* and common spec: *"When the user manually sets `status` to `"ABANDONED"`, all scenarios that are not `"SUCCESSFUL"` are set to `"PENDING"`."* On abandonment, a CURRENT scenario becomes SUCCESSFUL (spec.md) or PENDING (data_spec.md + common spec). Incompatible.
2. **[MAJOR]** `spec.md` FR-41 (line 103) vs `data_spec.md` lines 125 and 202. FR-41: *"THE SYSTEM SHALL provide a free-form textarea labeled "Notas de campaña"… The field has no defined maximum length."* vs data_spec: *"`notes?: string; // Free-form text. Max 2000 characters.`"* and UI label *"Notas de campaña (max 2000 chars)"*. Unbounded vs 2000-char cap.
3. **[MAJOR]** `spec.md` Completion Criteria line 157 vs FR-32/data_spec. Criterion: *"Scenario data fields are editable when CURRENT, and disabled when PENDING, SUCCESSFUL, or FAILED."* vs FR-32: *"WHEN a scenario is `CURRENT` or `SUCCESSFUL`, THEN THE SYSTEM SHALL allow entry and editing…"* and data_spec line 310: *"editable when `CURRENT` or `SUCCESSFUL`, locked when `PENDING` or `FAILED`."* The acceptance criterion directly contradicts the FR it validates.
4. **[MINOR]** `spec.md` FR-32 (line 82) vs `data_spec.md` line 310 — field-list mismatch. FR-32 lists *"`experimentalWeaponsAdded`, `delayCountersOnMainScheme`, `hydraPrisonDefeated`, `playersEndedInHeroMode`, `playersEngagedWithEnemy`, `alliesRemovedFromCampaign`"* and omits `rescuedAlliesCount`, which data_spec.md line 310 includes and which FR-34's revert list also includes. (Still unfixed since 13ª pass #6.)
5. **[MINOR]** `data_spec.md` line 20 vs common `data_spec.md` "Valid Status Transitions" (lines 200–219). Line 20 says *"The campaign `status` is derived automatically from scenario statuses"*, while the common baseline defines user-controlled transitions (e.g., `COMPLETED`→`ABANDONED`, `LOST`→`COMPLETED`); the 001 derived-status rule has no account of user-driven transitions, only COMPLETED/IN_PROGRESS/LOST/ABANDONED derivations.
6. **[MINOR]** Common `data_spec.md` line 134 vs line 182 (baseline cross-ref): the field table states endDate is set only when status changes *"a `COMPLETED` o `ABANDONED`"*, but the Completion Date rule (line 182) also sets it on `LOST`; 001's FR-42/FR-43 rely on the LOST sentence, so the common table contradicts the common rule the campaign inherits.

### 3. Uncovered edge cases

1. **[MINOR]** `spec.md` FR-19/FR-23 and `data_spec.md` lines 83/147/300/306 — FAILED status is never covered for rescued-ally gating. FR-23 says *"WHEN Scenario 3 is `PENDING` or `SUCCESSFUL`, THEN THE SYSTEM SHALL disable the rescued ally management UI"*; behavior during FAILED/retry is undefined.
2. **[MINOR]** `spec.md` FR-34 revert list omits `obligations` (only `techUpgrade`, `basicUpgrade`, `rescuedAlly` revert). Whether obligations added before a reverted scenario are removed or preserved is unspecified.
3. **[MINOR]** `data_spec.md` lines 234–236 "Terminal state blocking" vs FR-32 editability: scenario 4 fields remain editable while SUCCESSFUL even in a COMPLETED campaign, so toggling `hydraPrisonDefeated` in a terminal state fires the FR-17 re-evaluation that FR-18 blocks — leaving a frozen tier inconsistent with its own conditions. No warning or resolution path is defined.
4. **[MINOR]** `spec.md` FR-5/FR-43 cover COMPLETED→IN_PROGRESS and LOST→IN_PROGRESS reversions, but ABANDONED→IN_PROGRESS reversion (which per common spec resurrects the first non-SUCCESSFUL scenario) is not specified for 001 anywhere (data_spec line 25 also covers only COMPLETED/LOST), leaving per-player data behavior on that path undocumented.

### 4. Conflicts with constitution

1. **[MINOR]** Constitution Rule 6: *"All user-facing messages, labels, and UI text are written in European Spanish. Code, comments, and specs remain in English."* `data_spec.md` embeds Spanish comments in a spec that must remain in English — e.g., line 102 *"El HP final de cada jugador al terminar el escenario (Expert) proviene del campo común `endingHp` de `ScenarioEntry`; no se duplica aquí."*, and lines 109, 181, 213, 258, 310. The file's own conventions block (lines 133–134: *"Comments in Spanish when describing sheet content; identifiers in English."*) institutionalizes the deviation, which conflicts with Rule 6.

---

## Previous pass status (11ª–13ª)

The 11ª pass (11 issues) and 12ª/13ª passes (7 issues) were written against earlier file versions. Many "resolved" claims in the 11ª pass contradict the current file state:
- 11ª pass #1 (BLOCKER: FR-34 vs Campaign Reversal) — the resolution claim ("Campaign reversal preserves per-player data; tier re-evaluated when scenario4 conditions change after reversal") is consistent with the current data_spec.md:25 but the underlying FR-34 still says "revert … to default values" for SUCCESSFUL→CURRENT, which the common spec says does NOT reset data.
- 11ª pass #2 (MAJOR: Draft turn order) — still resolved (FR-7 now specifies player-number order).
- 11ª pass #3 (MAJOR: rescuedAlly gating vs FR-23) — still resolved (FR-23 updated to CURRENT only).
- 13ª pass #5 (capitalization: "Escáner táctico" vs "Escáner Táctico", "Tigre blanco" vs "Tigre Blanco") — **resolved 2026-09-28**; see "Batch 7" below. Only the "Escáner" half was ever a real defect: "Tigre Blanco" is a proper noun.
- 13ª pass #6 (FR-32 omits `rescuedAlliesCount`) — **resolved**; FR-32 (`spec.md:82`) now lists the field. This line was stale until 2026-09-28.

### Files

- `specs/campaigns/001-the-rise-of-red-skull/spec.md` — 48 FRs, 166 lines
- `specs/campaigns/001-the-rise-of-red-skull/data_spec.md` — 347 lines (was 330; +17 from the display-name capitalization block)
- `specs/campaigns/001-the-rise-of-red-skull/clarification.md` — This file (Batch 5 + Batch 7)

---

## Resolution (sessions 14–15, 2026-09-18)

- **[B5-1, session 14]** FR-4 rewritten: COMPLETED → CURRENT→SUCCESSFUL; ABANDONED → non-SUCCESSFUL→PENDING (per common spec). Applied in spec.md.
- **[B5-14, session 15]** FR-41 notes maxlength aligned with data_spec (2000 chars).
- **[B5-15, session 15]** Completion criterion line 157 aligned with FR-32 (editability).
- The 001 dataset findings (ES names, the "Exoearmadura" typo, "Arnim Zola", etc.) had already been fixed in the previous audit (see global `clarification-campaigns.md` #4).

Detalle completo en `specs/campaigns/clarification-campaigns.md`.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Does NOT override the shared "(campaigns override)" set (`--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`). Shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme (theme §2.2/2.3/7).
2. Status-badge labels non-canonical vs theme §3.3 ("En curso / Completada / Abandonada / Derrotada"): file uses "En Progreso" / "Completado" / "Abandonado" (masc.); the badge component omits "Derrotada" (LOST), which appears only in the Global States table.
3. Parallel token taxonomy not mapped to the contract: `--font-body`, `--text-display/-h1/...` scale (vs `--text-xs..4xl`), `--shadow-card` (vs `--shadow-sm..2xl`).

Product decisions (override set, taxonomy, labels) pending in `clarification-campaigns.md` — common visual contract.

**Correction applied (2026-09-20):** #2 resolved — badges and Global States rows normalised to the canonical ES labels ("En curso" / "Completada" / "Abandonada" / "Derrotada"), added the "Derrotada" (LOST) badge and the "En curso" row. #1 and #3 resolved at theme level (documented fallback and synonym map; see `clarification-campaigns.md` #10/#11).

---

## Batch 7 — Re-validation of the 15 Batch 5 findings (2026-09-28)

The 15 findings in sections 1–4 of this document were written against the file state
of 2026-09-18 18:42. Sessions 14–15 and Batch 6 (2026-09-19) touched `spec.md`,
`data_spec.md` and `visual_spec.md` without updating this tracker, so most
of the "Previous pass status" section went stale. Re-verification finding
by finding against the current files:

| # | Finding (Batch 5) | Real status | Evidence |
|---|---|---|---|
| 1.1 | FR-9/FR-10 with no "do not select" mechanism | **CLOSED** (stale) | `spec.md:47` defines the "No seleccionar" skip and the absence of a partial timeout; `spec.md:48` FR-10; edge case `spec.md:122` |
| 1.2 | FR-34 cascade when reverting an intermediate scenario | **CLOSED** | `spec.md:84` closes by forcing later `SUCCESSFUL` scenarios back to `PENDING` and reverting their fields |
| 1.3 | `rescuedAlly` default on revert, `[]` vs `undefined` | **CLOSED** | `spec.md:84` (FR-34) pins `[]`; `data_spec.md:24`; edge cases `spec.md:135,129` |
| 1.4 | Derived-status gap with zero CURRENT | **CLOSED** | `data_spec.md:20` adds the branch "If no scenario is `CURRENT` and not all scenarios are `SUCCESSFUL` … remains `IN_PROGRESS`" |
| 2.1 | **[BLOCKER]** FR-4 vs ABANDONED | **CLOSED** (recorded B5-1) | `spec.md:39` |
| 2.2 | **[MAJOR]** FR-41 without maxlength | **CLOSED** (recorded B5-14) | `spec.md:103` = 2000 chars |
| 2.3 | **[MAJOR]** Criterion `:157` vs FR-32 | **CLOSED** (recorded B5-15) | `spec.md:159` (the original line 157 shifted to 159 through CRLF→LF normalisation), aligned with FR-32 |
| 2.4 | FR-32 omits `rescuedAlliesCount` | **CLOSED** — the tracker said "still open" | `spec.md:82` already includes the field |
| 2.5 | Derived status vs "Valid Status Transitions" | **CLOSED** | `data_spec.md:20` adds the manual override taking precedence |
| 2.6 | `endDate` does not cover `LOST` (common contract) | **CLOSED globally, not recorded here** | `specs/campaigns/clarification-campaigns.md:124` |
| 3.1 | Rescued-ally gating with a `FAILED` scenario | **CLOSED** | `spec.md:67` (FR-23 covers `PENDING`/`SUCCESSFUL`/`FAILED`) + edge case `spec.md:136` |
| 3.2 | `obligations` missing from the FR-34 revert list | **CLOSED** | `spec.md:84` declares them explicitly NOT reverted; `data_spec.md:24`; `spec.md:135` |
| 3.3 | Terminal state vs Scenario 4 editability | **DOCUMENTED, not resolved** | `data_spec.md:253` declares the behaviour (editing allowed, tier frozen, re-evaluated only on revert). No FR or notice in `spec.md` picks it up |
| 3.4 | ABANDONED→IN_PROGRESS unspecified | **CLOSED** | `data_spec.md:25` + edge case `spec.md:137` |
| 4.1 | Comments in Spanish (Rule 6) | **CLOSED (this session)** | `data_spec.md:110` was the only residual violation; translated. The conventions block `data_spec.md:129-134` is already in English |

**Balance:** 14 of 15 closed. Two points remain, neither of which is a coherence defect:

1. **§3.3** — it has become a *documented* contradiction rather than a resolved one.
   `data_spec.md:253` and `spec.md:127` agree with each other, but `spec.md` does not declare
   the editing behaviour in a terminal state. If the developer wants the tier to genuinely
   freeze on edit in a terminal state, an FR is needed; if the current behaviour is accepted,
   an edge case in `spec.md` is enough.
2. **`visual_spec.md:110`** — residual Spanish prose ("Tokens CSS … sin Tailwind"), finding
   V3 of the constitutional sweep, which affects the 10 campaign visual specs. Outside the
   scope of this session.

### Changes applied in this session

1. **ES capitalization (developer decision, sentence case for card names).**
   `Cañón Láser` → `Cañón láser` and `Escáner Táctico` → `Escáner táctico` in
   `techUpgradesData.json:5`, `spec.md:45`, `data_spec.md:52,54,152`. With this, `spec.md`,
   `data_spec.md` and the 7 JSONs in `.sources` agree on the 4 tech cards. The criterion,
   its proper-noun exception and the basic-upgrade label exception are
   documented in `data_spec.md:136-150`.
2. **13ª finding #5 reclassified.** The "Tigre blanco" vs "Tigre Blanco" half was not a
   defect: "Tigre Blanco" is a proper noun (White Tiger). Corrected on line 44.
3. **13ª finding #6 closed.** FR-32 already listed `rescuedAlliesCount`; line 45, which
   declared it open, was stale.
4. **Rule 6 (constitution).** Translated the comment on `alliesRemovedFromCampaign`
   (`data_spec.md:110`).
5. **Line references in this document** updated (the files changed size).

### Note on the ID scheme

The earlier sections mix two schemes: `[B5-1, session 14]` is a local Batch 5
ID, while `[B5-14]` and `[B5-15]` are IDs from the global batch in
`clarification-campaigns.md` (they are not findings 14 and 15 of this document, which has
only 15 items numbered 1–4/1–6/1–4/1). Batches 5–6 use the local section index
(§2.1, §3.3); this section keeps that local criterion. IDs already
recorded in `clarification-campaigns.md` are not renumbered, to avoid breaking existing cross-references.

### Files

- `.sources/data/campaigns/001-the-rise-of-red-skull/techUpgradesData.json` — modified
  (capitalization of card 1's `spanishName`; 3 of the 4 audit corrections were already
  in the working tree uncommitted)
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` — modified (line 45)
- `specs/campaigns/001-the-rise-of-red-skull/data_spec.md` — modified (lines 52, 54,
  110, 136-150, 152)
- `specs/campaigns/001-the-rise-of-red-skull/clarification.md` — this document
