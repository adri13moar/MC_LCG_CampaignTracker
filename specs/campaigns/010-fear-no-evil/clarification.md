> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 010: Fear No Evil (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` updated 2026-09-18 19:27,
> `data_spec.md` updated 2026-09-18 18:17). Previous passes (v4 "all detected", v5 PDF
> cross-check) are now stale: the files were modified after the clarifications were written.
> The two clarification documents resolve FR-10 (Expert defeat progression) in opposite
> directions.

### 1. Ambiguities

1. **[MINOR]** spec.md line 12 wording: "5 scenarios selected by randomizer". *"The campaign has 5 scenarios selected by randomizer plus a final Kingpin scenario."* The randomizer does not select which of the 5 scenarios exist — all 5 fixed scenarios must be resolved; the randomizer only increments attempt steps. Misleading description of the model.
2. **[MINOR]** spec.md FR-3 (line 39) omits the `ATTEMPT_2` case. *"only 1 scenario is available, THEN THE SYSTEM SHALL advance that scenario by 2 steps (clamped at `FAILED`): `NONE`→`ATTEMPT_2`, `ATTEMPT_1`→`FAILED`."* The `ATTEMPT_2` single-scenario path (→ FAILED) is only inferable from "clamped", not stated.
3. **[MINOR]** `RemovedCard` list is unconstrained. data_spec.md lines 85–88: `{ type: RemovedCardType; name: string; }` — no rule on duplicates, name validation, or maximum length.
4. **[MINOR]** Message placeholder convention. spec.md FR-10 message *"Registra el progreso de '<scenario>' en el registro de campaña"* uses angle-bracket interpolation, unlike 008's `{lista de campos que faltan}` convention; the interpolated value is not defined for scenarios with a Spanish display name.

### 2. Requirement contradictions

1. **[BLOCKER]** spec.md FR-10 vs data_spec.md "Expert Campaign — Defeat Progression". FR-10 (line 46): *"WHEN playing on Expert difficulty and a scenario is marked `FAILED`, THEN THE SYSTEM SHALL display an informational message: 'Registra el progreso de \<scenario\> en el registro de campaña'. This is a manual log step; the system does NOT automatically advance `attemptState` on FAILED. The user may manually edit `attemptState` to retry the scenario."* data_spec.md line 321: *"In Expert campaign difficulty, when a scenario is marked as `FAILED` (Fracasado), the campaign log records 'Progress \<scenario\> in the campaign log' — the scenario's `attemptState` advances by 1 step (e.g., `ATTEMPT_1` → `ATTEMPT_2`). This is separate from the randomizer's automatic increment."* One document says the system must NOT auto-advance; the other says it MUST advance by 1. The clarifications split exactly along this line: 010/clarification.md v5-6 says "FAILED in Expert avanza attemptState +1", while clarification-campaigns.md N10 says "informational message only, no automatic attemptState advance".
2. **[MAJOR]** First-game list-order rule vs "Sortear Villano" randomizer. data_spec.md line 325: *"The randomizer is used only for retries (when `attemptState != "NONE"`)."* data_spec.md "Villain Randomizer Tool" (lines 176–185): *"Each available scenario row exposes its own 'Sortear Villano' button that randomly assigns one villain from the free pool to that scenario. Disabled when the row is `isCompleted` or `FAILED`"* — i.e., enabled for `attemptState == "NONE"` scenarios. A NONE scenario can therefore receive a random villain, bypassing FR-5's *"SHALL suggest the first unregistered villain in list order"* mandate.
3. **[MAJOR]** Undeclared deviation from the common scenario-status model. data_spec.md lines 26–27: *"Scenario progress is tracked exclusively in `scenarios[]` (`isCompleted`, `attemptState`). The common `FAILED` scenario status… is represented here per-scenario via `attemptState = "FAILED"`"*. But common data_spec.md lines 253–254 mandate statuses (*"At creation: The first scenario is initialized with `status: 'CURRENT'`. All remaining scenarios are initialized with `status: 'PENDING'`…"*) and line 255 triggers COMPLETED when the last scenario becomes SUCCESSFUL. `FearNoEvilScenarioEntry extends ScenarioEntry` therefore inherits an unused `status`/`endingHp`, the sequential progression is structurally impossible in a non-linear campaign, and no explicit override is declared.
4. **[MAJOR]** Aspect-change-in-Expert override conflicts with AGENTS.md and the common spec, and is only recorded in Open Questions. data_spec.md line 348: *"[RESOLVED] Expert aspect-change: rulebook allows it; AGENTS.md restricts it. Developer decision: follow rulebook (allow aspect changes in Expert). Update AGENTS.md if needed."* AGENTS.md: *"As currently defined, aspects may change between scenarios in Normal difficulty but not in Expert difficulty."* common data_spec.md line 274: *"The `aspect` field is immutable when `campaignDifficulty` is `"EXPERT"`."* The deviation is documented only as an Open Question, not in the spec body or as a formal override; AGENTS.md was not updated.

### 3. Uncovered edge cases

1. **[MAJOR]** Kingpin re-lock only triggers on `isCompleted` revert. spec.md FR-8 (line 44): *"WHEN a scenario's `isCompleted` is reverted to `false` and the Kingpin lock condition is no longer met, THEN THE SYSTEM SHALL automatically reset `kingpin.isDefeated` to `false`"*; data_spec.md lines 302–304 identical. If the lock is broken instead by retrying a FAILED scenario via `attemptState` edit (explicitly allowed: line 291), `kingpin.isDefeated` is NOT reset, leaving a defeated/COMPLETED Kingpin while scenarios remain unresolved.
2. **[MINOR]** `isCompleted=true` scenario can be marked FAILED. data_spec.md "Completion Blocks `FAILED`" (lines 271–275) only prohibits FAILED→isCompleted, while "Attempt State Editability" (line 267) allows *"editable directly by the user at any time"*. Checking "Fracasado" on a completed scenario produces the contradictory state `isCompleted=true` AND `attemptState=FAILED`, corrupting the Kingpin lock condition.
3. **[MINOR]** Campaign reversion has no scenario-equivalent. data_spec.md lines 306–307 *"Status revert: If the campaign `status` is reverted from `COMPLETED` to `IN_PROGRESS`, `kingpin.isDefeated` is automatically reset to `false`"* — but the common manual reversion (COMPLETED→IN_PROGRESS sets the last scenario CURRENT, common data_spec.md line 258) cannot be mirrored in the isCompleted/attemptState model; no rule defines what happens to scenarios on that revert.

### 4. Conflicts with constitution

1. **[MINOR]** Constitution Rule 6 — English message quoted as the recorded log entry. data_spec.md line 321: *"'Progress \<scenario\> in the campaign log'"*. If this string is ever displayed (FR-10's Spanish message suggests the UI equivalent would be Spanish), an English phrase is specified as the log content with no localization mapping.

---

### Files

- `specs/campaigns/010-fear-no-evil/spec.md` — updated 2026-09-18 19:27
- `specs/campaigns/010-fear-no-evil/data_spec.md` — updated 2026-09-18 18:17
- `specs/campaigns/010-fear-no-evil/clarification.md` — This file (Batch 5)

---

## Resolution (session 15, 2026-09-18)

All applied corrections:

- **[BLOCKER 2.1]** FR-10 auto-advance: already resolved in session 14 (Expert FAILED advances
  `attemptState` +1); the contradictory edge case in spec.md was corrected in this session.
- **[MAJOR 2.2 / B5-39]** Villain selection mode (developer decision):
  `villainMode` chosen when creating the run (immutable). `ORDER` = rulebook list
  order (Hammerhead→Bullseye→Electro→Purple Man→Typhoid Mary) with free choice
  between the 2 remaining; `RANDOM` = random among the free villains ("Sortear
  Villano"). FR-5/FR-12/FR-13 + `villainMode` field + BR added.
- **[MAJOR 2.3 / B5-40]** Override of the common scenario-status model formally
  declared (non-linear progression; inherited `status`/`endingHp` unused;
  completion via Kingpin).
- **[MAJOR 2.4 / B5-41]** Expert aspect override declared; AGENTS.md and common
  `data_spec.md` updated (aspect editable in all difficulties).
- **[MINOR 1.1]** Context wording corrected ("5 fixed scenarios… plus Kingpin").
- **[MINOR 1.2]** FR-3 makes `ATTEMPT_2`→`FAILED` explicit (cap).
- **[MINOR 1.3]** `RemovedCard` validated (trim, non-empty, max 100 chars, no duplicates).
- **[MINOR 1.4]** Message placeholder to the `{scenario}` convention with ES name.
- **[MAJOR 3.1]** Kingpin re-lock also when retrying a `FAILED` scenario.
- **[MINOR 3.2]** `FAILED`/`isCompleted` mutually exclusive (both directions).
- **[MINOR 3.3]** Campaign reversion: scenarios preserved, only `kingpin.isDefeated`
  reset.
- **[MINOR 4.1]** Log entry localized to ES (English prose only as a quotation).

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`:
1. Theme semantic tokens `--color-success/-danger/-warning/-info` are declared only in prose (lines 42–45) and absent from the `:root` block (lines 92–118) yet referenced at lines 140–141 and 237–238 — `var(--color-danger)` etc. silently resolve to theme base values (`#A4161A` → `#DC143C`, `#E07A1F` → `#DAA520`, `#8A5A2B` → `#1E3A8A`).
2. "Abandonada" = `--color-danger` (line 140) — identical to "Derrotada"/LOST and contradicts theme §3.3 `.status-abandoned = --color-gray-500`.
3. Locked state uses bare hex `#1F2937` (Tailwind gray-800) on the dark theme (line 239) — a raw palette value in a component rule.
4. Global States table lacks an "En curso" row (theme §3.3 defines it; header block line 139 defines `En curso` = `--campaign-secondary`).
5. Parallel token taxonomy not mapped to the contract: `--font-subhead`, `--font-body`, `--surface-high`, `--muted`, `--rule`, `--shadow-bugle-*`, `--campaign-*`.
6. `--font-display` "Bangers 700" (line 131) not loadable — Bangers ships a single 400 face, contradicting the §2 typography table.

Product decisions (override set, "Abandonada" color, taxonomy) pending in `clarification-campaigns.md` — Common visual contract.

**Correction applied (2026-09-20):** #1 resolved — semantic tokens `--color-success/-danger/-warning/-info` added to the `:root` block. #3 resolved — Locked uses `var(--campaign-surface)` instead of the bare hex `#1F2937`. #4 resolved — "En curso" and "Abandonada" rows added to Global States. #6 resolved — "Bangers 700" → "Bangers 400". #2 and #5 resolved at theme level (fallback documented; 'Abandonada' keeps its override — see `clarification-campaigns.md` #10/#12).
