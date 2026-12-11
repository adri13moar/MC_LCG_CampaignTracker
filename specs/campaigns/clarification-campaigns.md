> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

# Campaign Specs QA Review

**Date:** 2026-02-16 (initial), 2026-09-18 (exhaustive re-review), 2026-09-18 (Batch 5 full re-audit), 2026-09-19 (Batch 6 fresh re-audit)
**Scope:** All 12 campaign specifications (001–010, 101, 102)
**Reviewed by:** Opencode QA Agent
**Last updated:** 2026-09-19 (Batch 6 — full re-audit of current files; see section below)

---

## Resolution Status

### Batch 1 — Initial Review (2026-02-16)

| Issue | Status | Resolution |
|-------|--------|------------|
| A1 | ✅ Resolved | Data_spec updated to allow editing when SUCCESSFUL (override documented) |
| A2/CC1 | ✅ Resolved | Warning translated to Spanish in spec.md |
| A3/C4 | ✅ Resolved | FR-4 updated to clarify cap applies to unlocks only; data_spec field type changed to Integer (0+) |
| A4/E1 | ✅ Resolved | ~~Data_spec updated to relax "all 5 required" constraint~~ Reverted: all 5 Future Past cards are required (one per scenario) |
| A5/E2 | ✅ Resolved | ~~savedMorlocks range updated to 0-4 in data_spec~~ Reverted: range is 1-4 (0 means scenario FAILED) |
| A6/C5 | ✅ Resolved | Common CampaignStatus already includes LOST; Age of Apocalypse uses campaignResult field separately |
| A7/E3 | ✅ Resolved | Spec already clearly defines evidence card lifecycle (FR-6, FR-17, edge case line 123) |
| A8 | ✅ Resolved | Data_spec field table updated to "Frozen when attemptState != NONE" |
| C1 | ✅ Resolved | Spec is consistent: automatic reversal + manual cleanup warning |
| C2 | ✅ Resolved | Disclaimers already present in OUT-OF-SCOPE specs |
| C3 | ✅ Resolved | Mojo Mania already documented as blocked in the removed tracker |
| E4 | ✅ Resolved | Spec is clear: freeze is per-scenario, not per-campaign |

### Batch 2 — Exhaustive Re-review (2026-09-18)

| Issue | Status | Resolution |
|-------|--------|------------|
| N1 (008 BLOCKER) | ✅ Resolved | spec.md FR-13 updated: evidence card required before marking scenario 1-4 SUCCESSFUL. FR-3/FR-7 expanded to show evidence section when scenario is CURRENT. |
| N2 (005 MAJOR) | ✅ Resolved | data_spec.md comments cleaned: all 5 Future Past cards required (one per scenario). Misleading "constraint is relaxed" text removed. |
| N3 (006 MAJOR) | ✅ Resolved | data_spec.md: savedMorlocks range corrected to 1-4 (0 means FAILED). UI mapping and validation updated. |
| N4 (007 MINOR) | ✅ Resolved | spec.md FR-8 + data_spec.md: ABANDONED → LOST for "Protect the Professor" not defeated. |
| N5 (001 MINOR) | ✅ Resolved | spec.md: edge case added for intermediate scenario revert of basicUpgrade. |

### Batch 3 — Third Pass (2026-09-18)

| Issue | Status | Resolution |
|-------|--------|------------|
| N6 (006 MINOR) | ✅ Resolved | data_spec.md: savedMorlocks wording clarified — `null` when not yet assigned, editable when CURRENT, set to 1-4 when SUCCESSFUL. |
| N7 (002 MINOR) | ✅ Resolved | data_spec.md: evasionCounters changed from optional to `number \| null`. Required when scenario 4 is SUCCESSFUL; `null` before. |
| N8 (008 MAJOR) | ✅ Resolved | spec.md: edge case "Scenario 5 button + scenario 1-4 revert" corrected — when scenario 1-4 reverts while scenario 5 is SUCCESSFUL, cascade forces scenario 5 to CURRENT, clearing assignedEvidence. Consistent with FR-17. |
| N9 (002 MAJOR) | ✅ Resolved | data_spec.md + spec.md: Expert elimination system — added `eliminatedPlayers: number[]` field with checkbox UI. FR-12 updated to reference new field. Unit calculation updated. |

### Batch 4 — Fourth Pass (2026-09-18)

| Issue | Status | Resolution |
|-------|--------|------------|
| N10 (010 MINOR) | ✅ Resolved | spec.md FR-10: Expert defeat progression clarified — informational message only, no automatic attemptState advance. Edge case and completion criteria updated. **SUPERSEDED by sesión 15** (2026-09-18): the developer decision follows the rulebook — Expert `FAILED` **advances** `attemptState` by 1 step; message + auto-advance. Applied to spec.md FR-10, edge case, and data_spec.md. |

### Batch 5 — Full Re-audit (2026-09-18)

> All 12 individual `clarification.md` files were renewed against the CURRENT file state.
> Specs were modified at 17:48–19:27 on 2026-09-18, after the previous clarification
> passes. Many "resolved" claims in Batches 1–4 no longer match the current files.

| Campaign | BLOCKER | MAJOR | MINOR | Total | Key finding | Estado (sesión 15) |
|----------|---------|-------|-------|-------|-------------|--------------------|
| 001 | 1 | 2 | 16 | 19 | FR-4 CURRENT→SUCCESSFUL on ABANDONED vs data_spec CURRENT→PENDING | ✅ Resuelto |
| 002 | 0 | 1 | 9 | 10 | Market message cites absent "aliados" mechanic; 23 costs unverified | ✅ Resolved — costs closed in Batch 8 (2026-09-20) |
| 003 | 0 | 1 | 5 | 6 | Edge case says Loki has editable fields; FR-4 says Loki has none | ✅ Resuelto |
| 004 | 3 | 4 | 5 | 12 | Recalc in SUCCESSFUL vs "not possible"; reversion reset vs common | ✅ Resuelto |
| 005 | 0 | 5 | 8 | 13 | Edge case "Defeating S5 → LOST" inverts win/loss; roleAspects no ES map | ✅ Resuelto |
| 006 | 1 | 5 | 7 | 13 | "values <1 become 1" vs "0 ⇒ FAILED" in same paragraph | ✅ Resuelto |
| 007 | 1 | 3 | 6 | 10 | FR-3 auto-COMPLETED vs FR-7/8 outcome deferred (v6-2 CRITICAL still open) | ✅ Resuelto |
| 008 | 1 | 5 | 7 | 13 | FR-13 evidence gate unsatisfiable under data_spec reveal timing | ✅ Resuelto (evidencia = gate; decisión) |
| 010 | 1 | 3 | 5 | 9 | FR-10 "NO auto-advance" vs data_spec "advances by 1" | ✅ Resuelto (villainMode + overrides) |
| 009 | 2 | 5 | 5 | 12 | Banner "no es campaña" vs normative FR-1/2/3; invented immutable side | ⛔ OUT OF SCOPE |
| 101 | 0 | 1 | 4 | 5 | FRs look finished but data_spec says content unknowable; no BLOCKED banner | 🔒 BLOCKED (banner added in session 15) |
| 102 | 2 | 5 | 5 | 12 | Banner vs body; wrong main-scheme names copied from 009 | ⛔ OUT OF SCOPE |

**Batch 5 total:** 12 BLOCKER, 38 MAJOR, 82 MINOR = 132 findings across 12 campaigns.
**Resolution (session 15):** all findings in active campaigns (001–010) were corrected;
009/102 closed as out of scope; 101 blocked (image-only source, banner added).

> NOTE: Batches 1–4 "All Resolved" claims are **stale** for all active campaigns.
> The Batch 5 audit supersedes them. Individual `clarification.md` files document
> the current state; this aggregate tracks the resolution history.

---

## Summary (cumulative)

| Category | Batch 1 | Batch 2 | Batch 3 | Batch 4 | Batch 5 | Total |
|----------|---------|---------|---------|---------|---------|-------|
| Ambiguities | 8 | 0 | 2 | 0 | 34 | 44 |
| Contradictions | 5 | 2 | 1 | 0 | 36 | 44 |
| Edge Cases | 4 | 1 | 0 | 1 | 25 | 31 |
| Constitution Conflicts | 1 | 0 | 0 | 0 | 5 | 6 |
| Missing Features | 0 | 0 | 1 | 0 | 0 | 1 |
| **Total** | **18** | **3** | **4** | **1** | **132** | **158** |

---

## Appendix: Campaign Status Summary

| Campaign | Status | Batch 1 | Batch 2 | Batch 3 | Batch 4 | Batch 5 | Resolved (B1–4) |
|----------|--------|---------|---------|---------|---------|---------|-----------------|
| 001 The Rise of Red Skull | Active | 1 (A1) | 1 (N5) | 0 | 0 | 19 | ✅ (stale) |
| 002 Galaxy's Most Wanted | Active | 2 (A2, CC1) | 0 | 2 (N7, N9) | 0 | 10 | ✅ (stale) |
| 003 The Mad Titan's Shadow | Active | 0 | 0 | 0 | 0 | 6 | ✅ (stale) |
| 004 Sinister Motives | Active | 3 (A3, C1, C4) | 0 | 0 | 0 | 12 | ✅ (stale) |
| 005 Mutant Genesis | Active | 1 (A4) | 1 (N2) | 0 | 0 | 13 | ✅ (stale) |
| 006 Next Evolution | Active | 2 (A5, E2) | 1 (N3) | 1 (N6) | 0 | 13 | ✅ (stale) |
| 007 The Age of Apocalypse | Active | 2 (A6, C5) | 1 (N4) | 0 | 0 | 10 | ✅ (stale) |
| 008 Agents of SHIELD | Active | 2 (A7, E3) | 1 (N1) | 1 (N8) | 0 | 13 | ✅ (stale) |
| 009 Civil War | OUT OF SCOPE | 1 (C2) | 0 | 0 | 0 | 12 | ✅ (stale) |
| 010 Fear No Evil | Active | 2 (A8, E4) | 0 | 0 | 1 (N10) | 9 | ✅ (stale) |
| 101 Mojo Mania | PENDING | 1 (C3) | 0 | 0 | 0 | 5 | ✅ (stale) |
| 102 Synthezoid Smackdown | OUT OF SCOPE | 1 (C2) | 0 | 0 | 0 | 12 | ✅ (stale) |

---

## Key Patterns (Batch 5)

1. **Spec-common overrides undocumented.** 004, 005, 006, 008 override the common data contract (reversion reset, editability at SUCCESSFUL) without the "Exception to base spec" note that the common spec's structure implies. **FIXED (session 15)** — overrides declared in 005, 006, 008 and 010 (non-linear progression + Expert aspect). 009/102 out of scope.
2. **"Defeating Scenario 5 → LOST" phrasing inverted.** 005 and 006 edge cases say "defeating" (winning) transitions to LOST, while the FRs correctly say defeat (losing) does. Identical defective phrasing in both files. **FIXED (session 14)** — changed to "Failing" in 005 and 006.
3. **Two clarification docs resolving the same BLOCKER in opposite directions.** 008's evidence model: `008/clarification.md` says evidence NOT required before SUCCESSFUL; `clarification-campaigns.md` N1 says evidence IS required. Both cannot be right. **RESUELTO (sesión 15)** — decisión del desarrollador: evidencia = gate ANTES de marcar `SUCCESSFUL`; slot habilitado mientras el escenario 1-4 es CURRENT (o SUCCESSFUL); según reversión, reaparece en CURRENT. `data_spec.md` alineado.
4. **FR-3 auto-COMPLETED persists despite correction claims.** 007's FR-3 (spec.md:33) was flagged CRITICAL in v6-2 and recorded as "resolved" — but the line was never changed. **FIXED (session 14)** — FR-3 removed; mission gating implemented.
5. **Common-spec endDate/LOST omission.** The common data_spec.md's endDate field table (line 134) omits `LOST` as a trigger, while line 182 includes it. Affects 001, 002, 009, 102. **FIXED** — line 134 added `LOST`; line 247 parenthetical too.

---

## Batch 5 — Resoluciones aplicadas (sesión 15, 2026-09-18)

> Corrections applied to the active campaign specs (001–010) and the common spec.
> The historical tracker was removed; its findings are preserved in this review. Out-of-scope (009/102) and blocked (101) cases were closed without correction.

- **001 (B5-14/15):** FR-41 notes maxlength alineado (2000); completion criterion alineado con FR-32.
- **002 (B5-16):** mensaje de mercado corregido.
- **003 (B5-17):** edge case Loki alineado con FR-4.
- **004 (B5-18/20/21/22):** `finalReputationScore` = final record with no contribution; Osborn Tech harmonized; milestone threshold; LOST rule added.
- **005 (B5-24/25/26):** EN→ES map for `roleAspects`; overrides declared; Future Past harmonized.
- **006 (B5-28/29):** toggle `isAchieved`/editing aligned with the common read-only rule; reversion without a full reset.
- **007 (B5-31/32/33/34):** Scenario 5 invariant reconciled; "Overseers"; mission at creation; result lock after COMPLETED.
- **008 (B5-35/38 + evidence BLOCKER):** dual storage resolved (typed `scenario1…5` single source); reset-on-revert with override; **evidence = gate before SUCCESSFUL** (developer decision).
- **010 (B5-39/40/41):** `villainMode` (ORDER/RANDOM) chosen when creating the run, immutable (developer decision); non-linear progression and Expert aspect overrides declared; **AGENTS.md + common data_spec.md**: aspect editable at all difficulties.
- **Common:** parentética `LOST` (data_spec:247). **101:** banner BLOCKED añadido; marcadores normalizados a inglés.

---

## Batch 6 — Fresh Re-audit of ALL current files (2026-09-19)

> Complete re-audit of the current state of every file in `specs/campaigns/` (common
> contracts, 12 campaign spec sets, and tracking docs), independent of all prior claims.
> Many "✅ Resuelto" entries in Batches 1–5 were validated in the files; the items below
> are what is STILL wrong or unclear as of today. Verified against verbatim file content.

### A. Tracking documents (historical; tracker removed)

| # | Severity | Finding |
|---|----------|---------|
| T1 | [MAJOR] | The removed tracker contradicted itself on the 003 data-folder rename: lines 38–39 say **RESOLVED** (renamed to `003-the-mad-titans-shadow`, 2026-09-19) while lines 68–69 and 245–246 still list it as **PENDING**. Actual state: rename is DONE (folders, `.sources/data`, git staging). Fix the two stale spots. |
| T2 | [MAJOR] | `clarification-campaigns.md:3` header says "Last updated: 2026-09-18 (Batch 5)" and the aggregate never records the 2026-09-19 003 rename. Header must be bumped (done by this section). |
| T3 | [MAJOR] | `clarification-campaigns.md:63` marks the 002 "23 market card costs" item "✅ Resuelto (… manual/PDF pendiente)" — it is genuinely OPEN (002/spec.md:144, 002/data_spec.md:256 carry a live `[NEEDS CLARIFICATION]`). |
| T4 | [MAJOR] | `clarification-campaigns.md:228–232` says `[NEEDS CLARIFICATION]` exists "solo en out-of-scope (009/102)" — false: **002/spec.md:144** (active) legitimately carries one for the 23 costs. |
| T5 | [MINOR] | The removed tracker's session table ended at session 14, but `003/clarification.md:43` references "session 16"; line 24 lists "commits" as ✅ while line 239 leaves the commit "pending developer decision". Self-contradictory. |
| T6 | [MINOR] | Non-word "**Pendencia**" (should be "Pendiente") in `002/clarification.md:46` and `003/clarification.md:43`. |
| T7 | [MINOR] | Language convention mixed: the removed tracker was Spanish while this file is English — no declared convention for tracking docs. |

### B. Common contract (specs/campaigns/data_spec.md, visual_spec.md) vs AGENTS.md

| # | Severity | Finding |
|---|----------|---------|
| C1 | [MAJOR] | `data_spec.md:14` defines `CampaignStatus` with 4 values including `LOST`; `AGENTS.md:57–60` lists only In Progress / Completed / Abandoned. Either AGENTS.md or the spec must be updated. |
| C2 | [MAJOR] | `AGENTS.md:53` "Player names are entered for each new Campaign Run" — but `CommonPlayerData` (`data_spec.md:34–40`) has NO `playerName` field; nothing persists the player names. |
| C3 | [MAJOR] | FAILED→CURRENT retry transition is undefined: `data_spec.md:262` says a FAILED scenario "can be re-attempted" but `:289` marks FAILED fields "Read-only (locked)" and no valid transition reopens it; auto-advance (`:254`) only covers CURRENT→SUCCESSFUL. |
| C4 | [MAJOR] | Run lifecycle (duplicate copy-set, delete, continue, cancel) and import/backup merge-by-ID validation are absent from the common data contract that all campaign specs extend. |
| C5 | [MAJOR] | `visual_spec.md:335` still contains a literal placeholder: `background-image: url("data:image/svg+xml,...")` (chevron SVG never filled). |
| C6 | [MAJOR] | `visual_spec.md:186,309,370` reference `--text-primary` / `--text-secondary`, which are NOT defined in the base token set (sections 2.1–2.3); several campaign visual_specs never define them either. |
| C7 | [MAJOR] | No visual definition exists for `LOST` ("Derrotada"): `visual_spec.md` badges cover only `.status-in-progress/.status-completed/.status-abandoned`; common and campaign visual specs render nothing for LOST, yet every campaign can reach it. |
| C8 | [MINOR] | `data_spec.md:85/178` claim hero data "preserved locally in each run", but only `heroeId`/`heroeName` are persisted; `heroePrintedHp`/`heroeAlterEgo` are read live from the catalog for HP caps/init (`:158,164,174,313`) — catalog updates silently change old runs. |
| C9 | [MINOR] | `data_spec.md:258` hardcodes "(normally scenario 5)" in a spec that also states "at least 1 scenario" — a campaign-specific assumption leaking into the common contract. |
| C10 | [MINOR] | `data_spec.md` Field Description/validation tables (lines 128–146) are in Spanish while the rest of the spec is English (constitution rule 6: "specs remain in English"); identical rules exist twice in two languages. |
| C11 | [MINOR] | Multi-tab sync (`:304–306`) has no conflict resolution (last-write-wins vs merge); ABANDONED→IN_PROGRESS with all scenarios SUCCESSFUL produces IN_PROGRESS with no CURRENT scenario (`:259`); "continues from the highest previously used number" (`:235`) reads as if it could reuse the last number; HP-initialization cascade after CURRENT→PENDING clearing (`:270` vs `:174`) is unspecified. |
| C12 | [MINOR] | `data_spec.md:142` "Jugador N" — it is unclear whether `N` is a placeholder or literal. `visual_spec.md:625–633` usage example references undefined classes (`.text-lg`, `.font-semibold`, `.text-secondary`, `.text-sm`, `.mt-4`). |

### C. All campaign visual specs — constitutional conflict + status labels

| # | Severity | Finding |
|---|----------|---------|
| V1 | [MAJOR] | ALL campaign `visual_spec.md` (001, 002, 003, 005, 006, 007, 008, 009, 010, 101, 102) are authored as `// tailwind.config.js` token blocks + "Tailwind classes" + "Token-to-Tailwind Class Mapping" — direct conflict with AGENTS.md ("no Tailwind") and constitution rule 1. Only 004/visual_spec.md is pure CSS custom properties. |
| V2 | [MINOR] | Status/Global-State badge tables use English labels ("In Progress / Completed / Abandoned") — user-facing statuses must be European Spanish (constitution rule 6). Confirmed in 005:234–235, 006:155–156, 007:157–158, 008:159–160, 009, 010, 101, 102 (001–003 badge tables use Spanish labels). |
| V3 | [MINOR] | Working-note marker `> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions…` persists in 005:23, 006:19, 007:20, 008:20, 009, 101, 102 visual specs — and is in Spanish (constitution rule 6). |

### D. Active campaigns (001–008, 010)

**001 — The Rise of Red Skull**
1. [MAJOR] `data_spec.md:34` — obsolete aspect rule "in Normal difficulty but not in Expert difficulty" contradicts AGENTS.md + common data_spec (decision 2026-09-18). No override declared.
2. [MAJOR] `spec.md:84` FR-34 resolves to `undefined`/`[]` for `techUpgrade`/`basicUpgrade`/`rescuedAlly`, but Edge Cases `:128` requires re-evaluating `basicUpgrade.tier` after a scenario-4 revert — two incompatible behaviors for one transition; FR-34 also never states which scenario each per-player field belongs to (only implied at Edge Cases `:128`).
3. [MINOR] `data_spec.md:117–126` — typed `scenario1…4` + `scenarios` map duality stated with no "same object" note (004 documents it); `scenario5` absent from both.
4. [MINOR] rescued-ally gating (`data_spec.md:83,147,300,306`) omits `FAILED`, which `spec.md:67` FR-23 covers — spec/data disagree on the gating set.
5. [MINOR] Manual `COMPLETED` while a retryable scenario is `FAILED` leaves `FAILED` inside a COMPLETED campaign — undefined data state (FR-4 `:39`).
6. [MINOR] `visual_spec.md` Tailwind (V1); `data_spec.md:110` Spanish inline comment (rule 6); `clarification.md:44–45` stale ("13ª pass #6 still open", "Tigre blanco" capitalization).

**002 — Galaxy's Most Wanted**
1. [MINOR] `data_spec.md:19` "Unit fields are calculated at runtime and not persisted" is overbroad: `earnedUnits` IS a persisted per-scenario input.
2. [MINOR] `evasionCounters` "Required when scenario 4 is SUCCESSFUL" (`:117`) but SUCCESSFUL is read-only and no editability override is declared for it — recording/correction window undefined.
3. [MINOR] `eliminatedPlayers` (`:223`) editability after SUCCESSFUL/FAILED undefined (override covers only `earnedUnits`).
4. [MINOR] `evasionCounters: number | null` is a non-optional member of every scenario entry though only scenario 4 uses it (`:64,117`).
5. [MINOR] `LOST → IN_PROGRESS` reversion of market-card/uniqueness/`hasPowerGemControl` state undeclared (FR-19a `:?`).
6. [MINOR] FR numbering anomaly: FR-12b without FR-12a, FR-16a/16b (`spec.md:55–59,79`).
7. [MINOR] Visual label drift: "CRÉDITOS TOTALES / Gastados / Disponibles" vs data_spec "Unidades totales conseguidas / consumidas / disponibles".
8. The 23 unverified market `unitCost`s: **legitimate open item**, correctly marked `[NEEDS CLARIFICATION]` — not a defect (manual/PDF verification pending).

**003 — The Mad Titan's Shadow**
1. [MAJOR] `data_spec.md:30` — obsolete aspect rule (same as 001.1).
2. [MAJOR] `visual_spec.md:95,100,244–256,311` specify a 6-gem "Infinity Stones Track" widget, but the data model has NO per-stone fields (only single boolean `scenario3.isInfinityGauntlet1BCompleted`, `data_spec.md:57,115`) — 6 interactive checkboxes cannot be persisted.
3. [MINOR] `data_spec.md:19` scenario-status parenthetical omits `FAILED` (003's own FR-5 relies on it).
4. [MINOR] `data_spec.md:73–82` typed-fields + `scenarios` map duality without "same object" note (like 001.3).
5. [MINOR] `data_spec.md:164` notes-editability rule omits `LOST`.
6. [MINOR] `clarification.md:5–7` "folder name discrepancy remains" is stale — rename is done (see T1).

**004 — Sinister Motives** (only campaign whose visual_spec is already pure CSS ✓)
1. [BLOCKER] `data_spec.md:219` says `wakingNightmareCount` "**Reverts to 0**" on SUCCESSFUL→CURRENT/PENDING, but `:315` says "`wakingNightmareCount` is **NOT reset**… remains editable while CURRENT" and FR-10 + common `:268` mandate no-reset. Two contradictory statements in one file; `:354` adds a third ("reset to 0") for the retry path — the reversion rule was fixed in one place and missed in the other.
2. [MAJOR] `data_spec.md:335` says `finalReputationScore`'s "contribution is removed on reversion", but `:253` and FR-34 say it "is NEVER added… (no double counting)" — a value that never contributes has no contribution to remove.
3. [MAJOR] Recalc trigger: `data_spec.md:24,161` say the track "is recalculated… (or vice versa)" (SUCCESSFUL→CURRENT), but `:307,318–319` and FR-10 say "NOT recalculated at this point". Direct contradiction.
4. [MINOR] FR-31 discards failed data "when the retry is won" (`transitions FAILED→SUCCESSFUL`) while `data_spec.md:351` resets "before the new attempt begins" — different moments.
5. [MINOR] `data_spec.md:41` unused import (`ScenarioStatus`); `:401–404`/spec Open Questions hold `[RESOLVED]`/`[PENDING FEATURE]` labels; LOST→IN_PROGRESS reversion consequences for track/milestones undeclared; `finalReputationScore` prefill-vs-manual ambiguity (`:115,236`); `clarification.md:48` claims reversion fixed while files at `:219,24,161` still contradict.

**005 — Mutant Genesis**
1. [MINOR] `spec.md:47` FR-12 and `data_spec.md:318` BR-9 phrase "Scenario 5 (Magneto) is **defeated by the villains**" — syntactically inverted; disambiguated only by the parenthetical "(objective failed)".
2. [MINOR] The declared "Exception to base spec" (BR-6, `data_spec.md:278`) enumerates only `scenarioDefeats.*`/`capturedAllies.*`, but BR-4 (`futurePastEncounterDeck`) and BR-5 (`roleUpgradesUsed`) also grant SUCCESSFUL editability and BR-5 even cites the exception — SUCCESSFUL editability for those two rests on an unlisted exception.
3. [MINOR] No rule gates Scenario 1 SUCCESSFUL on every player having a `role` (a player can be left `null`).
4. [MINOR] `clarification.md` findings list is stale vs current files (still asserts "no EN→ES mapping", "no override", "Defeating Scenario 5").
5. [MINOR] Visual badges in the Global-states table are English (V2).

**006 — Next Evolution**
1. [MAJOR] `data_spec.md:128` UI mapping offers dropdown values 1–4 (and FR-12 validates 1–4), but BR-6 `:218` and `spec.md:86` mandate that a value of **0** records "players losing / scenario FAILED" — the documented FAILED path has no user-visible input.
2. [MAJOR] FR-9 / edge cases (`spec.md:43,59–60`) lock side schemes on ANY revert; BR-5 (`data_spec.md:199,206–212`) excludes `SUCCESSFUL→CURRENT` ("No locks are applied"). The data_spec exception was not propagated to spec.md.
3. [MINOR] `data_spec.md:222–230` — BR-7 (Expert defeat) is physically nested under the `### Out of Scope` heading.
4. [MINOR] `chosenScenario` dropdown offers scenarios 1–5 for every side-scheme row; nothing restricts assignment to ^CURRENT scenarios.
5. [MINOR] `006/visual_spec.md:176–177` references `hopeSummersRemainingHpScenario3/4` — fields do not exist (`hopeSummersDamageScenario3/4` is the name).
6. [MINOR] `clarification.md` stale quotes (deleted clamp sentence at old `:210`, "BR-9 is the only numbered BR").

**007 — The Age of Apocalypse**
1. [MAJOR] **Outcome rule vs FR-6:** `data_spec.md:170–172` places the LOST branch "After Scenario 5 becomes `SUCCESSFUL`", but `spec.md:45` FR-6 forbids SUCCESSFUL while `isNotDefeated: true` — nothing can reach a SUCCESSFUL state requiring the LOST outcome; the LOST trigger belongs under Scenario 5 FAILED.
2. [MAJOR] `data_spec.md:173` defers the outcome "when Scenario 5 becomes `SUCCESSFUL`", but `spec.md:47` FR-8 forbids marking Scenario 5 SUCCESSFUL/FAILED while both booleans are false — the deferral premise contradicts its own parenthetical.
3. [MAJOR] Mission-result editability: `spec.md:67` (editable only while **Scenario 5** is CURRENT) vs `data_spec.md:99–100` (editable while the **assigned scenario** is CURRENT, "(Scenario 5)" parenthetical) — for missions assigned to scenarios 1–4 these conflict.
4. [MINOR] `data_spec.md:98,156` `assignedScenario` manual-edit has no status gating; both reference "(BR-2)" but no numbered BRs exist in the file; `spec.md:83` completion criterion requires testable BRs.
5. [MINOR] LOST-path reversion silent on `campaignResult` reset / `isNotDefeated` freeze; `007/visual_spec.md:186–189` still says "Prelate Minions" (rename to Overseers not applied to visual); `clarification.md` stale quotes of the removed auto-COMPLETED FR-3.

**008 — Agents of S.H.I.E.L.D.**
1. [MAJOR] `data_spec.md:38` — obsolete aspect rule (same as 001.1).
2. [MAJOR] FR-17 (`spec.md:78`) + `data_spec.md:403,426–430` still reset scenario-specific fields + `remainingSecrets` on `SUCCESSFUL→CURRENT`, contradicting `data_spec.md:26` ("…WITHOUT resetting them") and FR-18 (scenario 5 preserved). The declared exception covers **evidence cards only** — the override is incomplete.
3. [MINOR] `survivingThunderbolts` "User MUST explicitly set this field" (`:419`) is indistinguishable from "never touched → `[]`" at the type level (no touched flag / no null default).
4. [MINOR] Reversion rules `:431,442` omit the `ABANDONED` exception declared at `:28` / FR-18; cascade for scenario 5 = CURRENT during a 1–4 revert undefined; `endDate` clearing defined only for scenario 5. Open Questions section contains only `[RESOLVED]`/`[DATA PATH DECISION]` markers; `clarification.md` header still says "two documents resolve the same BLOCKER in opposite directions" while its own resolution block says they were aligned.

**009 — Civil War** (OUT OF SCOPE; banners present ✓)
1. [MAJOR — matter if the scope decision changes] `data_spec.md:36` obsolete aspect rule; `:26` ScenarioStatus omits `FAILED`; `:135` "reverts to defaults" contradicts the common no-reset rule.
2. [MINOR] `:139` notes-editability omits `LOST`; Spanish banner prose + "Pendiente" note (rule 6); Tailwind (V1); 4 `[NEEDS CLARIFICATION]` markers retained; visual mockups show a per-scenario side dropdown contradicting the single creation-time choice.

**010 — Fear No Evil** (ACTIVE — key behaviors verified ✓: villainMode immutable, non-linear randomizer, Expert FAILED advances attemptState, aspect editable in all difficulties)
1. [MAJOR] `visual_spec.md:245` specifies Mary outcome as an **exclusive radio** ("Radio exclusivo en clavo… sin selección = borde"), but `data_spec.md:405` mandates two **independent boolean checkboxes** (can both be checked) — a UI contract in direct conflict with the data model.
2. [MAJOR] `visual_spec.md:12–14,280–281` claims "Kingpin (excluded from data spec by developer decision)" — the 010 data spec fully defines `kingpin` as the final scenario. Stale cross-file claim.
3. [MINOR] `spec.md:46` FR-10 message wording ("Registra el progreso de…") differs from `data_spec.md:366–373` ("Progreso de…"); `data_spec.md:38–41` override note is now stale/circular (the base rule it overrides no longer restricts Expert aspects); `:154` map key `scenario205` vs `205` never reconciled; `:279` "scenarios[]" array notation for a Record; `:31` cites a `CAMPAIGN` status token that does not exist in common `ScenarioStatus`.
4. [MINOR] `reportOpen`… `attemptState` advance-by-1 undefined from `NONE`; scenario can reach FAILED with `assignedVillain == null` and freeze blocks a later assignment; common ABANDONED/LOST→IN_PROGRESS reversion structurally unrepresentable (no scenario statuses); init defaults for `kingpin.isDefeated`/`removedCards`/`trustEstablished`/`maryDefeated` unspecified.
5. [MINOR] Open Questions mismatch (`spec.md:92` "None" vs `data_spec.md:411–425` three `[RESOLVED]`); live `[NEEDS CLARIFICATION]` at `visual_spec.md:278`; `clarification.md` stale quotes/line refs (old FR-10 text, old line 321).

### E. Blocked / out-of-scope campaigns

**101 — Mojo Mania** (BLOCKED; banners ✓, markers normalized to English ✓)
1. [MAJOR] FR-1/2/3 (`spec.md:34–36`) read as normative concrete EARS (sequential scenario model) with NO per-requirement `[PENDING]` annotation, while `data_spec.md:46,94` say the number of scenarios and all content are unknowable pending OCR. The banner mitigates, but the imperativo FRs are currently fabricated-concrete.
2. [MAJOR] `visual_spec.md:12–17,34–39` cites "Sources consulted: Physical sheet" and concrete facts (villains list, palette from "la hoja") although the campaign itself declares the PDF image-only and the ES sheet absent — unverifiable content.
3. [MINOR] Short `[PENDING]` token at `spec.md:66` (inconsistent with the full `[PENDING: extraction …]` format); Out-of-Scope sets differ between spec.md and data_spec.md; edge-cases/test-criteria stubs unfilled (acceptable while BLOCKED); Spanish "Pendiente" note; `clarification.md` describes v1/v2 content no longer in the file and cites outdated line numbers.

**102 — Synthezoid Smackdown** (OUT OF SCOPE; banners ✓)
1. [MAJOR — matter if the scope decision changes] `data_spec.md:37` obsolete aspect rule; `:27` ScenarioStatus omits `FAILED`; `:136` "reverts to defaults" contradicts the common no-reset rule.
2. [MINOR] `:140` notes-editability omits `LOST`; Spanish banner prose (rule 6); Tailwind (V1); 4 `[NEEDS CLARIFICATION]` retained; visual mockups show a per-scenario side dropdown vs single creation-time choice; wrong main-scheme tables copied from 009 remain (documented OOS).

---

## Batch 6 — Summary

**Trackers to fix (harmless, fast):** T1–T7.
**Must-fix before implementation (active campaigns):** 001, 003, 008 obsolete aspect rule (only 010 may override); 004 `[BLOCKER]` reversion/reset/contribution contradictions (B6-004 1–3); 007 outcome/deferral/editability contradictions (B6-007 1–3); 006 savedMorlocks-0 UI and FR-9-vs-BR-5; 008 FR-17-vs-lock rule; 001 FR-34-vs-edge-case.
**Common contract must-fix:** C1 (AGENTS.md LOST), C2 (playerName field hole), C3 (FAILED→CURRENT retry), C5 (SVG `...` placeholder), C6 (`--text-*` tokens), C7 (`.status-lost` visual).
**Constitutional sweep (large but mechanical):** V1 Tailwind removal in 10 visual specs; V2/V3 Spanish status labels and "Pendiente" notes.
**Out-of-scope/blocked:** 009/102 documented defects stand (banners present); 101 needs either OCR (unblocks everything) or its imperative FRs formally downgraded to placeholders.

---

## Batch 6 — Resolution status (2026-09-19)

### Trackers (A)
- **T1** ✅ — The removed tracker's 003-rename duplication was fixed (marked RESUELTO in both spots).
- **T2** ✅ — header bumped to 2026-09-19 (this Batch-6 section).
- **T3** ✅ — `clarification-campaigns.md:63` 002 status corrected to "⚠️ 23 costs OPEN (manual/PDF) — remainder ✅ (see T3)". **→ Batch 8 (2026-09-20)** — costs closed: `marketCardsData.json` finalized by the developer.
- **T4** ✅ — The removed tracker's transversal-check claim was corrected: `[NEEDS CLARIFICATION]` legitimately present at `002/spec.md:144` (23 costs) + OOS 009/102 + palette note 010. **→ Batch 8 (2026-09-20)** — `002/spec.md:144` is now `[RESOLVED]`; only 009/102 and the 010 palette note remain.
- **T5** ⚠️ — session row 16 added (✅); checklist line about commits still says "pendiente decisión del desarrollador" (kept by design; T5's commit contradiction left as the explicit open entregable).
- **T6** ✅ — "Pendencia" → "Pendiente" (`002/`, `003/` clarification.md).
- **T7** ⚠️ — language convention mixed (removed tracker ES / this file EN) left as-is; no decision requested.

### Common contract (B)
- **C1** ✅ — `LOST` added to `AGENTS.md` status list (developer decision).
- **C2** ✅ — `playerName: string` added to `CommonPlayerData` + UI mapping (developer decision).
- **C3** ✅ — retry transition documented in common data_spec: `FAILED` → `CURRENT` reopens without reset; new result supersedes/discards the failed attempt at recording time (FR-31 pattern). `FAILED` editability row updated.
- **C4** ⚠️ — open (run lifecycle + import merge-by-ID absent from common contract). Recorded in the removed tracker (#6); now specified in `specs/004-run-lifecycle-and-backup/spec.md`.
- **C5** ✅ — `.select` chevron SVG placeholder filled (URL-encoded inline SVG).
- **C6** ✅ — `--text-primary` / `--text-secondary` / `--text-muted` defined in §2.3b of the base token set.
- **C7** ✅ — `.status-lost` badge added (danger token) + user-facing labels noted ("Derrotada").
- **C8** ⚠️ — open (hero catalog live-read semantics). Recorded in the removed tracker (#7).
- **C9** ✅ — "(normally scenario 5)" → "the last scenario".
- **C10/C11** ⚠️ — left documented (bilingual tables, sync-conflict, edge sub-cases). C12 ✅ (usage example classes → token-based styles; `--text-*` now defined).

### Constitutional sweep (C)
- **V1** ✅ — Tailwind removed from all 10 campaign visual specs (001, 002, 003, 005, 006, 007, 008, 009, 010, 101, 102): `tailwind.config.js` blocks → `:root` CSS custom properties; "Tailwind classes" → native CSS; mapping tables → `/// Token-to-CSS` with `var(...)`; completion criteria updated. 004 was already native CSS.
- **V2** ✅ — status/Global-State badges translated to ES in 005/006/007/008/009/010/101/102 (001–003 already ES) + `Derrotada` (LOST) row/bullet added everywhere.
- **V3** ✅ — Spanish "Pendiente" working notes → English visual note (005/006/007/008/009/101/102).

### Campaigns (D)
- **001** ✅ — aspect rule aligned (all difficulties); FR-34 + edge case + data_spec:24/135 scoped per-player reversion to the granting scenario (basicUpgrade.tier re-evaluated on scenario-4 revert).
- **002** ✅ — recording windows decided (developer): `evasionCounters` (S4) and `eliminatedPlayers` recorded while the scenario is `CURRENT`, required to mark `SUCCESSFUL`, locked after (common FR-6); correcting requires reverting. FR-12/FR-16a + data_spec aligned.
- **003** ✅ — aspect rule aligned; **Infinity Stones Track declared decorative-only** (developer: no gem tracker in any campaign; sole gem-possession datum is `hasPowerGemControl` in 002). 003 appendix gem token names aligned to the palette.
- **004** ✅ — reversion/recall-times of `wakingNightmareCount`/`finalReputationScore`/`reputationTrackValue` aligned to common no-reset-on-CURRENT; unused `ScenarioStatus` import removed; retry semantics wording refined.
- **005** — untouched this session (no Batch-6 showstoppers beyond V1–V3 sweep).
- **006** ✅ — savedMorlocks "0" clarified (0 not selectable; FAILED recorded via status control); FR-9/edge cases aligned to BR-5 no-lock-on-CURRENT; BR-7 moved out of "Out of Scope"; visual field names fixed.
- **007** ✅ — campaign-outcome rule rewritten to mission-gated model (FR-6/7/8); result editability aligned to the mission's assigned scenario.
- **008** ✅ — aspect rule aligned; FR-17 + reversion sections split: `CURRENT` = unlock+preserve (evidence revoked), `PENDING` = full reset; `remainingSecrets` preserved on CURRENT; ABANDONED exception added.
- **010** ✅ — Mary outcome visual → two independent checkboxes (matches data_spec); stale "Kingpin excluded" claims removed; bare tokens → `var(--...)`.

### Open (still requiring action/decision)
- 002: 23 market-card costs (manual PDF check).
- Common contract C4 (run lifecycle + import) and C8 (hero catalog live-read).
- 009 (OOS): `--civil-steel` palette conflict (#708090 vs #C0C0C0).
- 009/102 OOS defects + 101 BLOCKED stand as documented.
- Deliverable: commit the working tree (awaiting developer decision).

---

## Post-audit update (2026-11-20)

- 002 market-card costs: closed 2026-09-20; the stale banner in `002/clarification.md` was corrected.
- Common contract C4 (run lifecycle + import): specified in `specs/004-run-lifecycle-and-backup/spec.md`.
- D1: the common status transition table is now trigger-aware; `COMPLETED`/`LOST` are campaign-rule outcomes, not user actions.
- Shared theme: `Abandonada` is now `var(--color-gray-600)` in all 12 campaign visual specs, matching the shared contract.
- 010 aspect-change override was historical; the base rule now allows changes at all difficulties.
- 009/102 FRs are explicitly marked as analysis-only; 010 visual palette note was closed as deferred.
- Source PDFs/sheets remain external and non-versioned; JSON transcriptions are in `.sources/data/campaigns/`.
- Campaign 007 residual Batch 6 items closed 2026-12-10: "Overseers" applied to the visual spec; business rules numbered `BR-1`–`BR-7`; `assignedScenario` edits gated to the mission's `CURRENT` scenario.
