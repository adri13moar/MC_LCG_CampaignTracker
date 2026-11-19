# Pending Items — Campaign Spec Corrections

> Inventory of pending items per campaign, derived from the `clarification.md` files and from the
> current state of the fix sessions. Citable source: rulebook PDFs in English
> (`.sources/campaigns/`). Final correction decisions belong to the developer
> unless explicit autonomy is granted.

## Global status of the session plan

| Session | Campaign | Status |
|---|---|---|
| 0 | Hero catalog (common spec) | ✅ Completed |
| 1 | 003 The Mad Titan's Shadow | ✅ Completed |
| 2 | 002 Galaxy's Most Wanted | ✅ Completed |
| 3 | 004 Sinister Motives | ✅ Completed (approved) |
| 4 | 005 Mutant Genesis | ✅ Completed |
| 5 | 006 Next Evolution | ✅ Completed |
| 6 | 007 The Age of Apocalypse | ✅ Completed |
| 7 | 008 Agents of S.H.I.E.L.D. | ✅ Completed |
| 8 | 010 Fear No Evil | ✅ Completed |
| 9 | 009 Civil War (annotate out of scope) | ✅ Completed |
| 10 | 102 Synthezoid Smackdown (annotate out of scope) | ✅ Completed |
| 11 | 101 Mojo Mania (document blockage) | ✅ Completed |
| — | Final verification (`[NEEDS CLARIFICATION]` + resolutions) | ✅ Completed |
| 13 | Batch 5 — Full re-audit of 12 campaigns | ✅ Completed |
| 14 | Batch 5 — P0+P1 corrections (spec.md + data_spec.md) | ✅ Completed |
| 16 | 003 data folder rename to `003-the-mad-titans-shadow` | ✅ Completed |
| 17 | Batch 6 — Full per-campaign correction + visual sweep (native CSS) | ✅ Completed |
| 18 | Batch 7 — Clarification of the common visual theme (`specs/campaigns/visual_spec.md`) | ✅ Complete (2026-09-20) — P1–P8 decisions taken; common theme rewritten; campaign corrections applied; 009/101/102 banners added (#14) |
| 19 | Batch 8 — Closing of global pending items (002 costs, C4, C8) | ✅ Complete (2026-09-20) — definitive `marketCardsData.json` (resourceCost + unitCost); C4 spec 004 finalised + wire format in the common contract; C8 live read documented |

---

## Global pending items

1. ~~**[002]** 23 market card costs unconfirmed in the rulebook (only 5 verified:
   Contingency Plan=1, Close Call=3, Armor Plating=4, Navigation Column=6,
   Power Unleashed=7). Requires manual review of the PDF. Documented in the Open Questions
   of 002.~~ **RESOLVED (2026-09-20)** — `marketCardsData.json` confirmed by the
   developer as the source of truth for the 28 cards (new field `resourceCost` =
   cost to play the card; `unitCost` = cost in campaign units, the one used by the
   market). 002 Spec/data_spec/clarification updated.
2. ~~**[003]** `campaignData.json:19` "Defender la torre" (lowercase) vs "Defender la
   Torre" (sheet/spec).~~ **RESOLVED** — corrected to "Defender la Torre".
3. ~~**[003]** Data folder `003-the-mad-titan-shadow` (singular) vs the spec/sources
   folders (plural).~~ **RESOLVED** — renamed to `003-the-mad-titans-shadow` (2026-09-19)
4. ~~**[001]** Datasets not aligned with the spec (findings of the 13th pass): `techUpgradesData.json`,
   `expertObligationsData.json` (ES names), typo "Exoearmadura" in
   `experimentalWeaponData.json`, EN name "Zola" vs "Arnim Zola" in `campaignData.json`,
   inconsistent capitalisation, `spec.md:82` FR-32 omits `rescuedAlliesCount`.~~ **RESOLVED
   (2026-09-28, closed in parts)** —
   (a) ES names corrected in the JSONs; typo "Exoearmadura"→"Exoarmadura"; "Zola"→"Arnim Zola";
   (b) `spec.md:82` FR-32 already listed `rescuedAlliesCount` (the 001 tracker was going stale);
   (c) capitalisation: closed by developer decision with a **sentence case**
   criterion for common card names ("Cañón láser", "Escáner táctico"). The previous
   correction was only applied to 3 of 4 tech cards; card no. 3 ("Escáner Táctico" vs
   "Escáner táctico") stayed open until 2026-09-28 and was normalised in `spec.md:45` and
   `data_spec.md:52,54,152`.
   **Note:** "Tigre blanco" vs "Tigre Blanco" was NOT a defect — "Tigre Blanco" is a proper
   noun. The proper-noun exception and the basic upgrade label exception
   (`basicUpgradesData.json` keeps title case: app labels without a printed card)
   are documented in `001/data_spec.md:136-150`. Scope: campaign 001 only.
5. **[004]** `spec.md` Open Questions: line "[PENDING] Complete reputation milestones JSON".
   **RESOLVED** — the JSONs were already authoritative; cleaned to `[RESOLVED]`.
6. ~~**[Common contract — C4]** Run lifecycle (duplicate/delete/continue/cancel) and
   import merge by ID missing from the common data spec (all campaign specs extend it).~~ **RESOLVED (2026-09-20)** —
   `specs/004-run-lifecycle-and-backup/spec.md` defines the behaviour (RF-1…RF-33); the versioned
   wire format of the backup (structure + `schemaVersion`) was added to the common data spec
   (`specs/campaigns/data_spec.md` → "Backup/Export Wire Format"). The 2 Open
   Questions of spec 004 (filename + schema) were opened.
7. ~~**[Common contract — C8]** `heroePrintedHp`/`heroeAlterEgo` are read live from the catalog,
   not persisted; a catalog update silently changes old runs. Pending
   developer decision (persist a copy vs accept the live read).~~ **RESOLVED
   (2026-09-20)** — decision: **live read (keep)**; only `heroeId`/`heroeName`
   are copied and persisted. Documented in the common data spec ("Catalogo Data Preservation").
8. **[009 — OOS]** `--civil-steel` palette conflict: `#708090` in the token table vs
   `#C0C0C0` in the `:root` block. Pending decision if the scope changes.
9. **[Delivery]** Commit of the complete working tree — pending developer decision.
10. ~~**[Common visual contract — overrides]** The common theme (`visual_spec.md` §§2.2/2.3/7)
    marks a "(campaigns override)" set (`--color-primary`, `--color-primary-hover`,
    `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary`,
    `--surface-input`, `--surface-header`, `--surface-hover`) that **no** campaign visual spec
    (001–010, 101, 102) overrides — `.btn`/`.input`/`.table` would resolve to
    base values (blue `#3B82F6`, light surfaces) in dark themes.~~ **RESOLVED
    (2026-09-20)** — decision: **optional** override with a documented fallback to base
    values; no validation and no forced per-campaign corrections. Common theme updated
    in §2.2/§7.
11. ~~**[Common visual contract — taxonomy]** Parallel token families with no map to the
    contract: `--font-body`/`--font-subhead` (vs `--font-sans`), scale
    `--text-display/-h1/-h2` (vs `--text-xs..4xl`), `--shadow-card/-glow-*`
    (vs `--shadow-sm..2xl`), `--text-on-accent` (vs `--text-on-primary`).~~ **RESOLVED
    (2026-09-20)** — decision: formal synonym map in theme §2.7 (alias=canonical
    token); new development uses only canonical tokens. Namespaced campaign tokens
    (`--campaign-*`, `--xforce-*`, ...) stay as campaign space, outside the
    contract.
12. ~~**[Common visual contract — "Abandonada"]** The theme's `.status-abandoned` uses
    `--color-gray-500`, but 007/008/009/010 map "Abandonada" to `--color-danger`
    (identical to "Derrotada"/LOST).~~ **RESOLVED (2026-09-20)** — decision: canonical base
    `.status-abandoned` = `--color-gray-600` in the theme; campaigns keep their
    override (documented fallback model). Theme updated in §3.3.
13. ~~**[Common visual contract — multi-theme]** No mechanism defined to apply a
    campaign theme in a multi-campaign SPA.~~ **RESOLVED (2026-09-20)** — decision:
    scoping via `:root[data-campaign="NNN"]`; a single active theme at a time; the app sets
    the `data-campaign` attribute on the root. Theme updated in §1/§7.
14. ~~**[Banners 009/101/102 — visual_spec]** `009`, `101` and `102` do not carry their
    OUT OF SCOPE / BLOCKED banner in `visual_spec.md` (only in `spec.md`/`data_spec.md`), despite
    the "banners present ✓" claim in the tracking.~~ **RESOLVED (2026-09-20)** — OUT OF
    SCOPE / BLOCKED banners added to the header of the three `visual_spec.md` (same text as
    `spec.md`/`data_spec.md`). 009/102 without correction (out of scope); 101 without a
    legible source (blocked).
15. **[001 — developer decision]** Terminal status vs Scenario 4 editability
    (Batch 5 §3.3 finding): `data_spec.md:253` documents that the Scenario 4 fields
    remain editable in `COMPLETED`/`ABANDONED`/`LOST` while `basicUpgrade.tier` stays
    frozen, but **`spec.md` does not capture that behaviour** (it only declares the freezing
    at `:127`) and there is no warning nor FR that validates it. **PENDING DECISION:** (a) accept the
    current behaviour and add the edge case to `spec.md`, or (b) block the editing of
    Scenario 4 in terminal status through a new FR. It does not block the implementation of
    001 as long as (a) is accepted. Recorded in `001/clarification.md` §Batch 7.

---

## 001 — The Rise of Red Skull

- ~~**Blocked (source):** English PDFs image-only (no text layer); card names
  only resolvable by OCR/human reading.~~
- ~~**Pending data alignment:** see "Global pending items" #4.~~ **RESOLVED** —
  datasets corrected in the audit session.

## 002 — Galaxy's Most Wanted

- No pending spec findings (session completed).
- ~~**Manual pending item:** validate the 23 remaining market card costs against the PDF/
  physical sheet~~ **RESOLVED (2026-09-20)** — `marketCardsData.json` set by the
  developer as the source of truth (28 cards; real `resourceCost` + `unitCost`).

## 003 — The Mad Titan's Shadow

- **Blocked (source):** English PDFs image-only. Programmatic comparison of the English text not possible;
  the legible ES sheet resolved the findings.
- ~~**Pending data alignment:** items "Global pending items" #2 and #3.~~
  #2 **RESOLVED** (corrected "Defender la Torre"); #3 **RESOLVED** (data folder
  renamed to `003-the-mad-titans-shadow`, 2026-09-19).

## 004 — Sinister Motives

- ~~**Pending:** clean up/align the "[PENDING] Complete reputation milestones JSON" line
  in the Open Questions of `spec.md` (the JSONs are already the source).~~ **RESOLVED.**
- Session 3 completed; no other pending items.

## 005 — Mutant Genesis

- ✅ Session 4 completed. All rulebook (v7) findings resolved and applied
  to `data_spec.md` and `spec.md`:
  1. [CRITICAL] Inverted S2/S3 defeat gating → **APPLIED** (swap in schema,
     BR-6, UI mapping).
  2. `magnetoFortressDefeated` with no source → **APPLIED** (informational, editable only
     when Scenario 5 is CURRENT in BR-6).
  3. Jubilee: `scenario2Removed` extrapolates → **APPLIED** (field removed; Removed only
     in Scenario 3/4 in BR-8).
  4. Revert Jubilee in the same scenario → **APPLIED** (keeps the previous value in BR-8).
  5. Per-scenario/per-player role upgrades with a previous gate → **APPLIED** (BR-5 rewritten,
     schema changes to `Record<number, number[]>`).
  6. Role-building cards removed → **APPLIED** (`customUpgradeCard`/`customEventCard`
     removed from schema and UI mapping).
  7. [MAJOR] Appendix corrected → **APPLIED** (E2: Zero Tolerance required, E4:
     Brotherhood required + Mystique recommended).
  8. [MAJOR] Expert Scenario 5 = `LOST` → **APPLIED** (BR-9 added).
  9. [MINOR] Future Past constraint relaxed → **APPLIED** (flexible rule in BR-4).
  10. EARS in `spec.md` → **APPLIED** (FR-4 to FR-14 written).
  11. `roleAspects` localisation → **APPLIED** (mapping table documented in UI
      Mapping and Closure).
  12. Role import validation → **APPLIED** (BR-5 updated).
  13. Testable criteria → **APPLIED** (Closure in data_spec.md and spec.md).

## 006 — Next Evolution

- ✅ Session 5 completed. All rulebook (v7) findings resolved and applied:
  1. Hope Summers: renamed to `hopeSummersDamageScenario3/4` (range 0-3, default 0).
     **APPLIED** in schema, UI mapping, closure.
  2. `encounterCardsData.json` typos: corrected (mininon→minion ×4, Baho Presión→Bajo
     Presión, Oveburdened→Overburdened). **APPLIED**.
  3. `morlocksSaved` clamp: kept at 1-4 (design decision). ** DOCUMENTED**.
  4. Black Tom Cassidy: moved to `requiredModularSets` in `campaignData.json`. **APPLIED**.
  5. Side scheme revert: added `isLocked` field; unachieved schemes are locked when
     reverting. **APPLIED** in schema, UI mapping, BRs.
  6. Expert Scenario 5 = `LOST`: BR-9 added. **APPLIED**.
  7. v6 findings: resolved through the base editability rules and new BRs. **APPLIED**.
- EARS (FR-4 to FR-14), edge cases and testable criteria written in `spec.md`.

## 007 — The Age of Apocalypse

- ✅ Session 6 completed. All rulebook (v6) findings resolved and applied:
  1. [CRITICAL] E4 modular sets swapped → **APPLIED** in `campaignData.json`
     (Blue Moon/Genosha/Savage Land → required; Dystopian Nightmare → recommended).
  2. [CRITICAL] FR-3 wrong completion → **APPLIED**. `campaignResult` field
     (WIN/LOST/null) added to the schema. Completion determined by "Protect the Professor"
     after Scenario 5.
  3. [MAJOR] Volatile assignments → **APPLIED**. Assignments are now persistent
     in data_spec.md and spec.md.
  4. [MAJOR] setNumber ordering → **RESOLVED**. setNumber is an internal ID; printed order does
     not matter for the logic.
  5. [MINOR] "Sabotage the Seawall" → **APPLIED**. Corrected to "Sabotage the Sea Wall".
  6. [MINOR] "Prelate minions" → **APPLIED**. Renamed to "Overseers" in schema, UI and BRs.
  7. [MINOR] E3 "Overseer" → **APPLIED**. Renamed to "Prelates" in campaignData.json
     and modularSetsData.json.
  8. [INFO] Missing "Celestial Tech" → **APPLIED**. Added to modularSetsData.json (ID 10).
  9. [INFO] Writable EARS → **APPLIED**. FR-4 to FR-10 written in spec.md.
- EARS, edge cases and testable criteria written in `spec.md`.

## 008 — Agents of S.H.I.E.L.D.

- ✅ Session 7 completed. All rulebook (v2) findings resolved and applied:
  1. [CRITICAL] `survivingThunderbolt` singular → **APPLIED**. Changed to
     `survivingThunderbolts: SurvivableThunderbolt[]` (array, 0-10 selections).
  2. [CRITICAL] JOLT excluded → **APPLIED**. New `SurvivableThunderbolt` type
     without JOLT; JOLT removed from the `Thunderbolt` enum.
  3. [MINOR] "operationsDirector" → **APPLIED**. Renamed to "Chief Tactical
     Officer" / "Oficial táctico jefe" in schema, UI mapping and deduction grid.
  4. [MINOR] `rescuedPrisoners` → **APPLIED**. Renamed to `rescuedCaptives` /
     "Cautivos rescatados".
  5. [MINOR] E4 Thunderbolt sets → **APPLIED**. "Gravitational Pull" and "Hard Sound"
     moved to `requiredModularSets` in campaignData.json.
  6. [DATA] modularSetsData.json "Joystick" → **APPLIED**. Corrected to "Extreme Risk".
  7. [DATA] "Joystic" → **APPLIED**. Corrected to "Joystick" in thunderbolts data.
  8. [DATA] "Black widow" → **APPLIED**. Corrected to "Black Widow".
  9. [INFO] Scenario names → **RESOLVED**. 1 Black Widow, 2 Batroc,
     3 M.O.D.O.K., 4 Thunderbolts, 5 Baron Zemo.
- `[NEEDS CLARIFICATION]` removed from spec.md and data_spec.md.

## 009 — Civil War

- ✅ Session 9 completed. Documented "out of scope":
  1. [CRITICAL] The product is NOT a campaign — 4 standalone scenarios + competitive mode.
     No campaign log nor campaign mode. **OUT OF SCOPE**.
  2. [CRITICAL] "Selección de bando inmutable" is invented — the side is a per-run
     decision, not a persisted attribute. **OUT OF SCOPE**.
  3. [MAJOR] Main scheme names incorrect (copied from Civil War). **OUT OF SCOPE**.
  4. [MAJOR] Under-specified model (8 main schemes per side, leader stages). **OUT
     OF SCOPE**.
  5. [MINOR] "No per-scenario data" contradicts the rulebook. **OUT OF SCOPE**.
  6. [MINOR] Competitive mode missing. **OUT OF SCOPE**.
  7. [MINOR] Leader stages in expert not represented. **OUT OF SCOPE**.

## 010 — Fear No Evil

- ✅ Session 8 completed. All rulebook (v5) findings resolved and applied:
  1. [INFO] Expert aspect-change: the rulebook allows it; follow the rulebook. **APPLIED**.
  2. [MINOR] Spanish label "Stop the Presses!": normalised to "¡Paren las rotativas!".
     **APPLIED** in data_spec.md.
  3. [CRITICAL] FR-2/FR-3 non-linear design → **APPLIED**. Rewritten for a non-linear
     randomizer. New FR-2 to FR-13 (B5-39/40/41, session 15).
  4. [CRITICAL] `MaryOutcome` radio → **APPLIED**. Replaced by
     `trustEstablished: boolean` + `maryDefeated: boolean`.
  5. [MINOR] `assignedVillain` freeze → **APPLIED**. Frozen on the first attempt
     (`attemptState != "NONE"`), not on completion.
  6. [MINOR] Expert defeat → **APPLIED**. FAILED in Expert advances attemptState +1
     (informational message + auto-advance; FR-10).
  7. [MINOR] First game villain → **SUPERSEDED by B5-39 (session 15)**: villain mode
     (`villainMode`) chosen at creation — ORDER (list order, free choice among
     the 2 last ones) or RANDOM (random among the free ones). FR-5/FR-12/FR-13 + BR.
  8. [INFO] EARS → **APPLIED**. FR-1 to FR-13 written. Edge cases and closure documented.
  9. [MAJOR] B5-40 non-linear override declared → **APPLIED**. B5-41 Expert aspect:
     AGENTS.md + common data_spec.md updated (aspect editable in all
     difficulties).

## 101 — Mojo Mania

- ✅ Session 11 completed. Documented blockage:
  1. [BLOCKER] `mojomania-insert.pdf` image-only (10 empty pages). No text layer;
     OCR or human reading necessary.
  2. [BLOCKER] No ES sheet exists for this campaign.
  3. [ALL BLOCKED] All `[PENDING: extracción …]` (`spec.md:34,60`;
     `data_spec.md:17,33,38,43,57,65,87`) remain blocked until OCR or human reading.
- **Plan:** pending until the PDF is legible (OCR or manual transcription).

## 102 — Synthezoid Smackdown

- ✅ Session 10 completed. Documented "out of scope":
  1. [CRITICAL] Main scheme names wrong (copied from 009). Correct ones from the PDF:
     Registration = "Enforce the Law", "Mighty Avengers"; Resistance = "Protect Secret
     Identities", "Expose Overreach". **OUT OF SCOPE**.
  2. [MINOR] ES names inherited from the incorrect EN ones → re-derive. **OUT OF SCOPE**.
  3. [INFO] Number of scenarios = 2 (She-Hulk Registration / Vision Resistance); no
     campaign log nor campaign mode. **OUT OF SCOPE**.

---

## Final verification pending (global)

- ✅ **Corrections applied:** sessions 0–8 completed; sessions 9–11 documented
  (out of scope / blocked).
- ✅ **Full audit (session 9):** cross-review of all campaign specs.
  Corrections applied:
  - Obsolete template paths → updated in 9 data_spec.md.
  - `notes` field → maxlength 2000 defined; TODOs removed in 6 data_spec.md.
  - 001 datasets → ES names corrected (techUpgrades, expertObligations, experimentalWeapons, campaignData, rescuedAllies).
  - 003 dataset → "Defender la Torre" capitalisation corrected.
  - 009/102 → OUT OF SCOPE banners added to spec.md and data_spec.md.
- ✅ **PENDING markers:** unresolved `[NEEDS CLARIFICATION]` / `[PENDING` in the specs of
  completed sessions (003–010) verified — all resolved or informational.
- ✅ **Cross verification (session 15):** grep over the active specs (001–010) confirms
  that no stale phrases persist: the spec files do not contain `<scenario>`,
  "NOT required", "randomizer is used only for retries", "disable the slot",
  "auto-COMPLETED", nor "Defeating Scenario 5"; `[NEEDS CLARIFICATION]` only in
  `002/spec.md:144` (23 market card costs — legitimate, manual/PDF verification
  pending; **RESOLVED in Batch 8, 2026-09-20**), out-of-scope (009/102) and a palette
  note in `010/visual_spec.md`.
  BLOCKED banners added to 101 (spec.md + data_spec.md) and
  `[PENDING: extracción …]` markers normalised to English. Sections
  `## Resolution (sesiones 14–15)` added to the
  `clarification.md` of 001–007 and 009/102 (CLOSED out-of-scope), completing the
  alignment with 008/010/101.
- ✅ **004 pending global #5:** `[PENDING] Complete reputation milestones JSON` cleaned
  up to `[RESOLVED]`.
- ~~Commit of the complete working tree~~ — pending developer decision.
- ✅ **Batch 5 corrections (session 14):** 9 BLOCKERs + 6 MAJORs corrected in spec.md and data_spec.md.
  See "Batch 5 — Pending correction findings" for details.
- ✅ **Batch 5 corrections (session 15):** all remaining MAJORs of active campaigns
  corrected (B5-14 to B5-41). Out-of-scope (009/102) and blocked (101) closed without
  correction. See "Batch 5" below.
- **Remaining pending items:** [009 OOS] `--civil-steel` palette (only if the scope changes).
  Common visual contract: theme rewritten + campaign corrections applied (Batch 7);
  global pending items **#1/#6/#7 closed** (Batch 8, 2026-09-20). Only the commit
  delivery remains (developer decision).

---

## Batch 5 — Pending correction findings (2026-09-18)

> Full re-audit of the 12 campaigns against the current state of the files.
> The `spec.md` and `data_spec.md` were modified after the previous passes
> (Batches 1–4). The "resolved" claims of those batches are **stale** for all
> active campaigns. The resulting findings are documented here for future correction.

### BLOCKERs — Resolved (session 14, 2026-09-18)

| # | Campaign | Correction applied |
|---|---------|---------------------|
| B5-1 | 001 | FR-4 rewritten: COMPLETED → CURRENT→SUCCESSFUL; ABANDONED → non-SUCCESSFUL→PENDING (per common spec). spec.md:39 |
| B5-2 | 004 | data_spec.md:161 — recalculation changed to "only on status transitions". data_spec.md:307 — reversion behaviour added (unlock without recalc). |
| B5-3 | 004 | data_spec.md:313–319 — SUCCESSFUL→CURRENT reversion: only unlocks editing, does NOT reset data nor recalculate the track. |
| B5-4 | 004 | spec.md FR-32 — Waking Nightmare recorded when CURRENT (not when SUCCESSFUL). data_spec.md:219 was already correct. |
| B5-5 | 006 | data_spec.md:210 — removed the phrase "values <1 become 1" (self-contradiction with 0→FAILED). |
| B5-6 | 007 | spec.md FR-3/FR-6/FR-7/FR-8 rewritten: auto-COMPLETED removed; mission result gating over the Scenario 5 status added. |
| B5-7 | 008 | spec.md FR-6 — "disable the slot" → "reset the slot state". data_spec.md:274-275 — section visible when CURRENT or SUCCESSFUL (previously only SUCCESSFUL). |
| B5-8 | 008 | spec.md edge case — abandonment CURRENT→SUCCESSFUL changed to non-SUCCESSFUL→PENDING (per common spec). |
| B5-9 | 010 | spec.md FR-10 — Expert FAILED now advances attemptState by 1 (auto-advance). data_spec.md:321 already said it correctly. |
| B5-10 | 009 | Out of scope. No correction needed. |
| B5-11 | 009 | Out of scope. No correction needed. |
| B5-12 | 102 | Out of scope. No correction needed. |
| B5-13 | 102 | Out of scope. No correction needed. |

### BLOCKERs — Pending

None.

### MAJORs — Resolved (session 14, 2026-09-18)

| # | Campaign | Correction applied |
|---|---------|---------------------|
| B5-19 | 004 | spec.md FR-5 — Advantage 21 added to the milestone list. |
| B5-23 | 005 | spec.md edge case — "Defeating" → "Failing" Scenario 5. |
| B5-30 | 006 | spec.md edge case — "Defeating" → "Failing" Scenario 5. |
| B5-36 | 008 | spec.md FR-6 — "disable the slot" → "reset the slot state". |
| B5-37 | 008 | spec.md edge case — abandonment behavior changed to per common spec. |
| B5-5 | 006 | data_spec.md — self-contradiction removed. (Already listed above) |

### MAJORs — Resolved (session 15, 2026-09-18)

| # | Campaign | Correction applied |
|---|---------|---------------------|
| B5-14 | 001 | FR-41 notes maxlength aligned with data_spec (2000 chars). spec.md |
| B5-15 | 001 | Completion criterion line 157 aligned with FR-32 (editability). |
| B5-16 | 002 | "aliados"/"Mercado" message corrected (without quoting a non-existent mechanic). |
| B5-17 | 003 | Loki edge case aligned with FR-4 (Loki with no editable fields). |
| B5-18 | 004 | finalReputationScore = final record with no contribution (Q1 decision); Scenario 5 neither calculates nor contributes. |
| B5-20 | 004 | Osborn Tech "MUST" harmonised. |
| B5-21 | 004 | osbornTechAdded with a milestone threshold; feasible removal order. |
| B5-22 | 004 | Campaign-specific LOST rule added. |
| B5-24 | 005 | roleAspects EN→ES map added (ES convention). |
| B5-25 | 005 | BR-6 override added ("Exception to base spec"). |
| B5-26 | 005 | Future Past "all required" vs FR-8 harmonised in BR-4. |
| B5-28 | 006 | FR-8 isAchieved toggle on SUCCESSFUL harmonised with the common read-only. |
| B5-29 | 006 | SUCCESSFUL→CURRENT reversion without a full reset (per common). |
| B5-31 | 007 | FR-4 scenario-5 invariant vs manual override reconciled. |
| B5-32 | 007 | "Prelate (Overseer)" renamed to "Overseers" in spec.md. |
| B5-33 | 007 | Scenario 1 receives a mission at creation (FR-3). |
| B5-34 | 007 | Result with an editability lock after COMPLETED; re-derivation. |
| B5-35 | 008 | Dual storage removed: `scenarios` NOT used; typed `scenario1…5` is the only source. |
| B5-38 | 008 | Reset-on-SUCCESSFUL→CURRENT with a declared override (except S5 evidence). |
| B5-39 | 010 | Villain mode: `villainMode` (ORDER/RANDOM) chosen at creation, immutable; ORDER = list order with free choice among the 2 last ones; RANDOM = random among the free ones. FR-5/12/13 + `villainMode` + BR. |
| B5-40 | 010 | Override of the common scenario-status model formally declared (non-linear progression). |
| B5-41 | 010 | Expert-aspect override declared; AGENTS.md and common data_spec.md updated (aspect editable in all difficulties). |

### MAJORs — Closed without correction (out of scope / blocked)

| # | Campaign | Finding | Status |
|---|---------|----------|--------|
| B5-42 | 009 | data_spec reversion "resets to defaults" vs common "not reset" | CLOSED — out of scope |
| B5-43 | 009 | data_spec omits FAILED from ScenarioStatus | CLOSED — out of scope |
| B5-44 | 009 | Main scheme names incorrect vs PDF | CLOSED — out of scope |
| B5-45 | 009 | `[NEEDS CLARIFICATION]` markers persist | CLOSED — out of scope |
| B5-46 | 101 | FRs look finished but data_spec says "unknowable"; no BLOCKED banner | BLOCKED — PDF image-only; no ES sheet |
| B5-47 | 102 | data_spec reversion "resets to defaults" vs common | CLOSED — out of scope |
| B5-48 | 102 | `[NEEDS CLARIFICATION]` markers persist | CLOSED — out of scope |

### Cross-cutting patterns — Corrected

1. ~~**"Defeating Scenario 5 → LOST" inverted.**~~ **CORRECTED** — 005 and 006 changed to "Failing".
2. ~~**Common-spec endDate/LOST omission.**~~ **CORRECTED** — common data_spec line 134 `LOST` added.
3. ~~**FR-3 auto-COMPLETED persists in 007.**~~ **CORRECTED** — FR-3 removed; gating by mission implemented.
4. ~~**008 evidence section only SUCCESSFUL.**~~ **CORRECTED** — changed to CURRENT or SUCCESSFUL.
5. ~~**004 Waking Nightmare timing.**~~ **CORRECTED** — recorded when CURRENT.
6. ~~**004 reversion resets data.**~~ **CORRECTED** — only unlocks editing, does not reset.
7. ~~**Undeclared common-spec overrides (005, 006, 008).**~~ **CORRECTED (session 15)** — overrides declared in 005 (BR-6 "Exception to base spec"), 006 (reversion per common), 008 (dual storage NOT used + JOLT), 010 (non-linear progression + Expert aspect). 009/102 out of scope.
8. ~~**Two clarification documents resolve the same BLOCKER in opposite directions (008 evidence).**~~ **RESOLVED (session 15)** — developer decision: evidence = gate BEFORE SUCCESSFUL; the "Revelar" slot is enabled while scenario 1-4 is CURRENT (or SUCCESSFUL); after reversion it reappears in CURRENT.
9. ~~**Common-spec parenthetical without `LOST` (data_spec:247).**~~ **CORRECTED (session 15)** — `LOST` added to the completion transitions.

### Cross-cutting patterns — Pending

1. **009/102.** No correction: out of scope (OUT OF SCOPE banners already present).