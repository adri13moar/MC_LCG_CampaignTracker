> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Campaign 101: Mojo Mania (Batch 5 — Full re-review 2026-09-18)

> Exhaustive re-review of the CURRENT file state (`spec.md` unchanged since 2026-02-16,
> `data_spec.md` unchanged since 2026-02-16). Previous passes (v1 "empty file", v2 PDF
> cross-check) are now stale: v1 claimed the data_spec was completely empty (0 lines);
> the current file is 88 lines of placeholder content. v2 acknowledges this but the stale
> v1 BLOCKERs remain in the file, making it self-contradictory.

### 1. Ambiguities

1. **[MINOR]** `spec.md` (whole) / `data_spec.md` (whole). No explicit BLOCKED status banner at the top of either file. A reader of `spec.md` alone cannot tell the spec is blocked: FR-1–3 read as finished acceptance criteria and the only cue is a single `[PENDING]` line 5 sections down.
2. **[MINOR]** `spec.md:34` vs `data_spec.md:18,34,39,44,58,66,88`. Marker language is mixed: `spec.md` uses English "[PENDING: EARS requirements to be extracted from campaign sheet]" while `data_spec.md` uses Spanish "[PENDING: extracción desde .sources/campaigns/101-mojo-mania/]".

### 2. Requirement contradictions

1. **[MAJOR]** `spec.md:28–30` vs `data_spec.md:39–40,88`. Cross-file contradiction about spec readiness. `spec.md`: "FR-1: WHEN a new Mojo Mania campaign run is created, THEN THE SYSTEM SHALL initialize `scenario1` as `CURRENT` and all other scenarios as `PENDING`." (plus FR-2/3). `data_spec.md`: "// The number of scenarios and their keys are pending extraction." and "No schema, UI mapping, or business rules can be finalized until the source data is available." The FRs assert a concrete sequential scenario model that the data spec declares unknowable.
2. **[MINOR]** `spec.md:47–49` vs `data_spec.md:73–75`. Out-of-Scope sets differ: `spec.md` lists only "Visual styling and aesthetics"; `data_spec.md` additionally lists "Number of scenarios and scenario-specific data" and "Campaign log narrative states".
3. **[MINOR]** `spec.md:10,60` / `data_spec.md:18–19` vs `.sources/data/campaigns/101-mojomania/campaignData.json`. The specs declare ALL content pending extraction, but a populated `campaignData.json` exists (scenarios 1–3 "MaGog", "Spiral", "Mojo"; `modularSetCount` "1" / "3" / "1 + 1(P)") plus `modularSetsData.json` (6 genre sets). The specs neither reference nor reconcile this unvalidated dataset.

### 3. Uncovered edge cases

1. **[MINOR]** `spec.md:45`. Edge Cases is a bare placeholder — "[To be derived from data spec rules and common campaign behavior.]" — and `spec.md:65` "[Campaign-specific test criteria to be defined.]" is likewise unfilled.
2. **[MINOR]** `spec.md:28–30`. FR-1/2/3 assume "all other scenarios" exist (i.e., ≥2 scenarios); the common spec only guarantees ≥1 scenario. No edge case for a hypothetical 1-scenario campaign.

### 4. Conflicts with constitution

1. **[MINOR]** `data_spec.md:18,34,39,44,58,66,88`. Spanish placeholder prose ("[PENDING: extracción desde …]", "Diseño pendiente…") in spec documentation. Constitution rule 6: "Code, comments, and specs remain in English."

---

### clarification.md consistency

- **[MAJOR]** `clarification.md:5,13,17` vs current files. v1 (retained in the file) claims `data_spec.md` is empty and that no spec exists, and derives a constitution rule-2 BLOCKER from that. With the current 88-line placeholder, the claims are factually wrong; v2 acknowledges this but the file still presents the stale v1 BLOCKERs verbatim.
- **[MINOR]** `clarification.md:50–51`. v2's line references for the `[PENDING]` markers are off by one for `data_spec.md` (cites `17,33,38,43,57,65,87`; actual `18,34,39,44,58,66,88`).

---

### Files

- `specs/campaigns/101-mojomania/spec.md` — unchanged since 2026-02-16
- `specs/campaigns/101-mojomania/data_spec.md` — unchanged since 2026-02-16
- `specs/campaigns/101-mojomania/clarification.md` — This file (Batch 5)

---

## Resolution (session 15, 2026-09-18)

- **[AMBIGUITY 1.1]** Explicit BLOCKED banner added to the header of `spec.md` and
  `data_spec.md` (image-only source, no ES sheet; placeholder content).
- **[AMBIGUITY 1.2 / CONSTITUTION 4.1]** `[PENDING: extraction …]` markers
  normalized to English (`[PENDING: extraction from … — blocked until the image-only
  PDF is OCR'd/transcribed]`) and the TS conventions of the schema block in English.
  The `spec.md:34` (EARS) marker was also aligned with the "(blocked)" note.
- The remaining findings (placeholder FRs, partial `campaignData.json` dataset) stay
  **blocked** until the PDF is legible by OCR/human reading; documented in
  `clarification-campaigns.md` (B5-46).

---

## Shared theme visual spec — impact (2026-09-20)

Review of `specs/campaigns/visual_spec.md` (full findings in `specs/campaigns/clarification.md`); impact on this campaign's `visual_spec.md`. **BLOCKED** — documented for completeness; correction deferred until the source is readable:
1. No BLOCKED banner in `visual_spec.md` (the banner exists only in `spec.md`/`data_spec.md`); the file presents finalized palettes/fonts with no scope marker.
2. Does NOT override the shared "(campaigns override)" set; shared `.btn`, `.input`, `.table` would resolve to base light/blue values over the dark theme.
3. `--color-success/-danger/-warning/-info` declared in prose (lines 40–43) but absent from the `:root` block (lines 84–139) yet referenced at lines 173–174 and 200–202 — silent fallback to theme base values (intended cyan `#00BFFF` info never realized).
4. Locked state contradicts itself: prose line 191 uses bare light hex `#F3F4F6` vs Global States `var(--surface-card)` (line 203).
5. Parallel `--mojo-*`/`--neon-*`/`--shadow-*`/`--font-body` taxonomy not mapped to the contract.

Deferred (blocked source).

**Correction applied (2026-09-20):** #1 resolved — BLOCKED banner added to the header of `visual_spec.md` (see `clarification-campaigns.md` #14). The rest remains documented; no correction until the source is legible.
