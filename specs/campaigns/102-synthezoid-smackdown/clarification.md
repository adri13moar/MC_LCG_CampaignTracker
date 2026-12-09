> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 102: Synthezoid Smackdown (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` and `data_spec.md` unchanged
> since 2026-02-16). Both files carry an OUT-OF-SCOPE banner. Previous passes (v1, v2 PDF
> cross-check) are now stale: v2's INFO section claims scenario count=2 and names resolved,
> but the files still carry `[NEEDS CLARIFICATION]` markers and the wrong main-scheme names
> from campaign 009.

### 1. Ambiguities

1. **[MINOR]** `spec.md:8–10`. The derived header describes the document as "Functional acceptance criteria (EARS) for side selection (Registration/Resistance) and scenario pack progression" — retained boilerplate that never clarifies whether it documents the (abandoned) analysis or a binding spec, given the banner.
2. **[MINOR]** `spec.md:16`. "how the system manages the immutable side selection (Registration or Resistance) at campaign creation" in the same sentence as "This is a scenario pack (not a Campaign Box)" — the coexistence of "campaign tracking experience" terminology with "scenario pack … no campaign mode" is left unexplained.

### 2. Requirement contradictions

1. **[BLOCKER]** `spec.md:3–5` vs `spec.md:16,27,35–37`. Banner: *"Este producto es un **Scenario Pack** (modo competitivo, sin campaign mode). … **no será implementada** en el tracker."* Body: "FR-1: WHEN a new Synthezoid Smackdown campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT`…" and "FR-3: … transition campaign `status` to `COMPLETED`…" and "H2: … choose a side (Registration or Resistance) so that my campaign uses the correct leaders and modular sets."
2. **[BLOCKER]** `data_spec.md:104–105,111–112` vs citable source (clarification v2 CRITICAL). The side-configuration tables are known-wrong, copied from 009: "| She-Hulk (Hulka) | Superhuman Registration Act | S.H.I.E.L.D. Ops |", etc. Per the PDF, Registration = "Enforce the Law", "Mighty Avengers"; Resistance = "Protect Secret Identities", "Expose Overreach". None of the copied names appear in the PDF.
3. **[MAJOR]** `data_spec.md:23,25,132` vs banner/source. "The campaign follows the Civil War mechanic: at creation, the player chooses a **side**…" and "The chosen side is immutable after creation." — a persisted-run model for a scenario pack whose own banner says "sin campaign mode".
4. **[MAJOR]** `data_spec.md:136` vs COMMON `data_spec.md:266–268,289`. Same false reversion summary as 009: "if a scenario status changes from `SUCCESSFUL` back to `PENDING` or `CURRENT`, all campaign-specific data for that scenario reverts to defaults." The common spec says on `SUCCESSFUL → CURRENT` "campaign-specific data fields are **not** reset."
5. **[MAJOR]** `spec.md:16,56,69–72` / `data_spec.md:26,160–163` vs clarification v2. Everything is still "pending validation" / `[NEEDS CLARIFICATION]`, while clarification v2 INFO resolves scenario count=2, names=She-Hulk/Vision, and states the `[PENDING: EARS …]` marker "can now be written" — which was never done.
6. **[MINOR]** `data_spec.md:27` vs COMMON `data_spec.md:15,262`. Scenario statuses listed as "(`SUCCESSFUL | CURRENT | PENDING`)" omit `FAILED`.
7. **[MINOR]** `data_spec.md:140` vs COMMON `data_spec.md:14,182`. `notes` editability named for "`COMPLETED` or `ABANDONED`" only, omitting `LOST`.
8. **[MINOR]** `data_spec.md:146` vs `spec.md:35–37`. Out-of-Scope defers scenario progression to the common spec while the functional spec defines FR-1/2/3 locally.

### 3. Uncovered edge cases

1. **[MINOR]** `data_spec.md:52–64`. `SynthezoidSideConfig.leaders` models a leader as a single `{leaderEnglishName, leaderSpanishName}` pair; the citable source has leaders with 4 stages (stages III/IV replace I/II in Expert), which clarification v2 INFO #2 explicitly flags as unrepresented.
2. **[MINOR]** `data_spec.md:25,91,132`. No behavior defined for an attempt to change `chosenSide` after creation.
3. **[MINOR]** `data_spec.md:140`. No edge case for `notes` when status is `LOST`.

### 4. Conflicts with constitution

1. **[MINOR]** `spec.md:3–5` and `data_spec.md:3–5`. Spanish spec-prose banners. Constitution rule 6: "Code, comments, and specs remain in English."

---

### clarification.md consistency

- **[MAJOR]** `clarification.md:70–77,85–87`. v2's "resolved"/writeable items are not applied to the files: count=2 and names She-Hulk/Vision vs spec.md:69–70 "pending validation"; the `[PENDING: EARS …]` marker at spec.md:41 that v2 says "can now be written" is still present unchanged.
- **[MINOR]** `clarification.md:59,73,87`. Line references stale: cites data_spec.md:99–100,106–107 (the main-scheme rows are at 104–105,111–112) and spec.md:37 (the marker is at 41).
- **[MINOR]** `clarification.md:40–43`. v1's conclusion ("la estructura es similar a Civil War pero con contenido propio") is retained and contradicts both the banner and v2.

---

### Files

- `specs/campaigns/102-synthezoid-smackdown/spec.md` — unchanged since 2026-02-16
- `specs/campaigns/102-synthezoid-smackdown/data_spec.md` — unchanged since 2026-02-16
- `specs/campaigns/102-synthezoid-smackdown/clarification.md` — This file (Batch 5)

---

## Resolution (sessions 14–15, 2026-09-18)

- **CLOSED — OUT OF SCOPE.** The product is a Scenario Pack (competitive mode, no campaign mode); the spec documents the analysis but will not be implemented. No corrections are applied to the files.
- **[B5-12/13 / B5-47/48, sessions 14–15]** closed without correction (OUT OF SCOPE banners already present).
- The `[NEEDS CLARIFICATION]` items and the normative FRs are kept as a historical record of the analysis.

Full detail in `specs/campaigns/clarification-campaigns.md` section 102.

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`. **OUT OF SCOPE** — documented for completeness if the scope decision changes:
1. No OUT-OF-SCOPE banner in `visual_spec.md` (tracking "banners present ✓" applies only to `spec.md`/`data_spec.md`).
2. Does NOT override the shared "(campaigns override)" set; shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme.
3. `--color-success/-danger/-warning/-info` declared in prose (lines 40–43) but absent from the `:root` block (lines 82–122) yet referenced at lines 149–150 and 184–186 — silent fallback to theme base values (intended green `#00AA44` info never realized).
4. Locked state contradicts itself: prose line 168 uses bare light hex `#F3F4F6` vs Global States `var(--surface-card)` (line 187).
5. Wireframe "faction color" (line 139/157) is not a defined token; parallel `--synth-*`/`--shadow-*`/`--font-body` taxonomy not mapped to the contract.

No correction applied (out of scope).

**Correction applied (2026-09-20):** #1 resolved — OUT OF SCOPE banner added to the header of `visual_spec.md` (see `clarification-campaigns.md` #14). The rest remains documented; no correction unless the scope changes.
