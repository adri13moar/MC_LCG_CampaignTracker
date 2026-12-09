> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 009: Civil War (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` and `data_spec.md` unchanged
> since 2026-02-16). Both files carry an OUT-OF-SCOPE banner. Previous passes (v1, v2 PDF
> cross-check) are now stale: v2's INFO section claims all open questions resolved but the
> `[NEEDS CLARIFICATION]` markers still exist in the files, and the banner vs body
> contradiction persists. `clarification.md` v1 retains a stale quote ("scenarios played in
> order") that does not appear in the current files.

### 1. Ambiguities

1. **[MINOR]** `spec.md:3–5` vs `spec.md:7–9,16,27,35–37`. The banner says the spec is analysis-only and **"no será implementada"**, but the body keeps a full set of normative EARS ("FR-1… THEN THE SYSTEM SHALL …"). The banner does not state whether the retained body is historical record or still-binding requirements.
2. **[MINOR]** `data_spec.md:25`. "Number of scenarios is defined by the physical product (pending validation)." Ambiguous what "scenarios" means for a product explicitly classified as "no es una campaña" (4 standalone preconstructed scenarios), and it contradicts clarification v2's resolved count of 4.
3. **[MINOR]** `data_spec.md:135`. "Since this campaign has no per-scenario data beyond the common status, reversion only affects `scenarios`." Ambiguous: `endingHp` lives *inside* `scenarios[key]` (common `ScenarioEntry`), so "only affects `scenarios`" does not communicate whether `endingHp` is cleared or preserved on reversion.

### 2. Requirement contradictions

1. **[BLOCKER]** `spec.md:3–5` vs `spec.md:35–37,27,16`. Mutually exclusive content in one file: *"Este producto **no es una campaña** (sin campaign mode; 4 escenarios standalone preconstruidos + modo competitivo)"* vs "FR-1: WHEN a new Civil War campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT`…" and "FR-3: WHEN the last scenario becomes `SUCCESSFUL`, THEN THE SYSTEM SHALL transition campaign `status` to `COMPLETED`…". The clarification v2 CRITICAL #1 states these FRs "no son aplicables" — yet they remain as normative acceptance criteria.
2. **[BLOCKER]** `data_spec.md:22,24,70,90,129–131`. The persisted, immutable side selection is known-fabricated per clarification v2 CRITICAL #2: *"**'Selección de bando inmutable tras la creación' es inventada.** … una decisión por partida (setup) … no un atributo persistido de la run"*. The field exists: `data_spec.md:24` "The chosen side is immutable after creation." and `data_spec.md:131` "The `chosenSide` field is set once at campaign creation and cannot be changed afterward."
3. **[MAJOR]** `data_spec.md:135` vs COMMON `data_spec.md:266–268,289`. Campaign file: "if a scenario status changes from `SUCCESSFUL` back to `PENDING` or `CURRENT`, all campaign-specific data for that scenario reverts to defaults." Common spec: "If a scenario status changes from `"SUCCESSFUL"` back to `"CURRENT"`, campaign-specific data fields are **not** reset. The fields are simply unlocked for editing. `endingHp` is preserved."
4. **[MAJOR]** `data_spec.md:26` vs COMMON `data_spec.md:15,262`. Campaign file lists scenario statuses as "(`SUCCESSFUL | CURRENT | PENDING`)" omitting `FAILED`; the COMMON spec defines `ScenarioStatus` with 4 variants including `FAILED` and has a whole common rule for "Scenario failure".
5. **[MAJOR]** `data_spec.md:103–104,110–111` vs citable source (per clarification v2 MAJOR #3). The spec's main scheme lists ("Superhuman Registration Act" / "Registration Measures" for Registration; "Superhero Resistance" / "Acts of Resistance" for Resistance) are names the PDF cross-check found wrong. Actual names: "Cut Off Support", "Negative Zone Prison", "S.H.I.E.L.D. Recruits", "Hunting Rebel Heroes" / "Gathering Support", "Secret Avengers", "Open Rebellion", "Neighborhood Protectors".
6. **[MAJOR]** `spec.md:69–72` / `data_spec.md:159–162` vs clarification.md/clarification-campaigns.md. The open-question markers were declared resolved in v2 INFO #8, yet the files still say e.g. `spec.md:69` "[NEEDS CLARIFICATION] Number of scenarios: pending validation against the physical product."
7. **[MINOR]** `data_spec.md:145` vs `spec.md:35–37`. data_spec.md Out-of-Scope states "Scenario progression and auto-completion: defined in `specs/campaigns/data_spec.md`", while spec.md FR-1/2/3 define progression locally.
8. **[MINOR]** `data_spec.md:139` vs COMMON `data_spec.md:14,182`. "The `notes` field remains editable at any time, including after the campaign ends (`COMPLETED` or `ABANDONED`)." Omits `LOST`.

### 3. Uncovered edge cases

1. **[MINOR]** `data_spec.md:24,90,131`. No defined behavior when a user attempts to change `chosenSide` after creation — the spec states only "Immutable after creation" with no UI/validation behavior.
2. **[MINOR]** `data_spec.md:139`. No edge case for `notes` editability when the run ends via `LOST`.

### 4. Conflicts with constitution

1. **[MINOR]** `spec.md:3–5` and `data_spec.md:3–5`. The OUT-OF-SCOPE banners are spec prose written in Spanish. Constitution rule 6: "All user-facing messages, labels, and UI text are written in European Spanish. Code, comments, and specs remain in English."

---

### clarification.md consistency

- **[MINOR]** `clarification.md:16`. v1 claims "la spec declara 'scenarios played in order'"; that exact phrase does not appear anywhere in the current files.
- **[MINOR]** `clarification.md:104–106`. v1's conclusion ("la estructura es similar a Synthezoid Smackdown pero con contenido propio de Civil War") is self-contradicted by v2 in the same file.
- **[MINOR]** `clarification.md:72,78,85,92`. v2 line references are stale (±5 lines).
- **[MAJOR]** `clarification.md:101–102` vs `spec.md:69–72` / `data_spec.md:159–162`. v2 INFO claims all open questions resolved, but the unresolved `[NEEDS CLARIFICATION]` markers remain in both files.

---

### Files

- `specs/campaigns/009-civil-war/spec.md` — unchanged since 2026-02-16
- `specs/campaigns/009-civil-war/data_spec.md` — unchanged since 2026-02-16
- `specs/campaigns/009-civil-war/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **CLOSED — OUT OF SCOPE.** The product is not a campaign (no campaign mode); the spec documents analysis but will not be implemented. No corrections are applied to the files.
- **[B5-10/11 / B5-42/43/44/45, sessions 14–15]** closed without correction (OUT OF SCOPE banners already present).
- The `[NEEDS CLARIFICATION]` markers and the normative FRs are kept as a historical record of the analysis.

Full detail in `specs/campaigns/clarification-campaigns.md` section 009.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`. **OUT OF SCOPE** — documented for completeness if the scope decision changes:
1. No OUT-OF-SCOPE banner in `visual_spec.md` (tracking "banners present ✓" applies only to `spec.md`/`data_spec.md`).
2. Does NOT override the shared "(campaigns override)" set; shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme.
3. `--color-success/-danger/-warning/-info` listed in the §2 palette table (lines 41–44) but absent from the `:root` block (lines 84–124) yet referenced at lines 151–152 and 186–188 — silent fallback to theme base values (`--color-warning` advertised `#FFD700` vs base `#DAA520`; `--color-info` advertised `#4A90D9` vs base `#1E3A8A`).
4. "Abandonada" mapped to `--color-danger` — identical to "Derrotada"/LOST and contradicts theme §3.3 `.status-abandoned`; Locked uses bare light hex `#F3F4F6` (Tailwind gray-100) vs the dark palette.
5. `--civil-steel` value conflict (`#708090` table vs `#C0C0C0` `:root`) tracked as clarification-campaigns.md #8.

No correction applied (out of scope).

**Correction applied (2026-09-20):** #1 resolved — OUT OF SCOPE banner added to the header of `visual_spec.md` (see `clarification-campaigns.md` #14). The rest remains documented; no correction unless the scope changes.
