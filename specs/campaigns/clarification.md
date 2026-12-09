> **Non-normative QA record (reviewed 2026-12-04).** This file preserves historical
> review evidence. It is not a specification and never overrides `spec.md`,
> `data_spec.md`, `visual_spec.md`, the campaign contracts or a decision log. Line
> references and findings may be stale; promote any still-valid item through a
> decision or a specification update before acting on it.

## QA Review — Shared theme visual spec (`specs/campaigns/visual_spec.md`)

**Date:** 2026-09-20
**Scope:** `specs/campaigns/visual_spec.md` — shared visual foundation extended/overridden by every campaign `visual_spec.md`.
**Reviewed by:** Opencode QA Agent
**Baseline:** `.specify/memory/constitution.md` (v1.0.0; Principle I: native CSS, Principle V: specs in English). The 12 campaign `visual_spec.md` files were re-audited against this spec to detect cross-file contradictions.
**Note:** The previous visual-spec sweep (clarification-campaigns.md Batch 6, 2026-09-19) removed Tailwind and normalized status labels. This review re-verifies the shared contract itself and its integration with the campaigns.

### 1. Ambiguities

1. **[MAJOR]** Sections 2.2/2.3 — the "(campaigns override)" annotations are never backed by a normative list. `--color-primary`, `--color-primary-hover`, `--color-danger-hover`, `--color-warning-hover`, `--text-on-primary` (lines 32–36) and `--surface-input`, `--surface-header`, `--surface-hover` (lines 50–52) are annotated "(campaigns override)", and Section 7 says *"Each campaign provides its own CSS variables that override the defaults"* — but no rule states that this set is **mandatory**, what happens when only part of it is overridden, or how an implementation verifies it. Result: all 12 campaign `visual_spec.md` omit the entire set, and the spec does not say whether that is an error or an accepted fallback.
2. **[MINOR]** Section 2.7 — `--font-display` is defined as *"Campaign-specific, fallback: `var(--font-sans)`"* and `--font-sans` is the base body family, but campaigns introduce a parallel `--font-body` (001–010, 101, 102) and `--font-subhead` (010) that shared components referencing `--font-sans` never resolve. The contract has no rule mapping `--font-body` → `--font-sans`, so campaign body typography silently does not apply.
3. **[MINOR]** Section 3.4 `.select` (line 349) — the inline comment claims the chevron *"stroke (#888) matches `--text-secondary`"*, but `--text-secondary` base is `#868E96` (line 59), not `#888888`; the chevron color is hardcoded in the data URI and cannot follow campaign overrides of `--text-secondary`.

### 2. Requirement contradictions

1. **[MAJOR]** Section 7 example contradicts the file it claims to show. The example block (lines 601–626) presents `--surface-base: #0A0A0A; --surface-card: #151515; --surface-elevated: #1E1E1E; --surface-border: #2A2A2A; --text-secondary: #888888; --text-muted: #555555; --font-display: 'Oswald', sans-serif` as *"Example: 001-the-rise-of-red-skull.css"*, but `001/visual_spec.md` defines **different** values (`--surface-base: #121212`, `--surface-card: #1E1E1E`, `--surface-elevated: #2A2A2A`, `--surface-border: #333333`, `--text-secondary: #A0A0A0`, `--text-muted: #666666`, `--font-display: 'Oswald', Impact, sans-serif`). The contract's own worked example does not match the referenced campaign file, so it cannot serve as a normative reference.
2. **[MAJOR]** Section 3.3 `.status-abandoned` (`background-color: var(--color-gray-500)`) conflicts with the campaign mapping of `Abandonada` to `--color-danger` in 007/visual_spec.md (lines 159, 199), 008/visual_spec.md (lines 158, 230), 009/visual_spec.md (line 152) and 010/visual_spec.md (line 140). Under those mappings `Abandonada` and `Derrotada` (LOST) render identically, and the shared `.status-abandoned` is never exercised.
3. **[MINOR]** Section 3.4 focus rings hardcode the base palette instead of tokens: `.input:focus` uses `rgba(30, 58, 138, 0.2)` (= base `--color-info` `#1E3A8A`) and `.input-error:focus` uses `rgba(220, 20, 60, 0.2)` (= base `--color-danger` `#DC143C`). Given the "campaigns override" model (§2.2/§7), campaign overrides of `--color-info`/`--color-danger` (e.g., 101's cyan `#00BFFF`, 102's green `#00AA44`) do not propagate to the focus ring.

### 3. Uncovered edge cases

1. **[MAJOR]** No behavior defined when a campaign omits the "(campaigns override)" tokens — the observed case in every campaign `visual_spec.md`. Shared `.btn-primary` would render base `#3B82F6` blue and `.input`/`.table` would render base light surfaces (`#FFFFFF`/`#F1F3F5`) inside the dark campaign themes. The spec does not define whether that fallback is acceptable, must be disallowed, or must be documented per campaign.
2. **[MINOR]** No mechanism for applying a campaign theme in a multi-campaign SPA is defined (no scope selector such as `[data-campaign="002"]`, no root-scoping rule). Coexistence of several campaign themes in one session is unspecified.
3. **[MINOR]** Badge/status components use the literal `color: white` (lines 237, 242, 258, 264, 274, 298) instead of the `--text-on-primary` / `--color-white` tokens the spec itself defines — the token-literal boundary used elsewhere is not applied to badges.

### 4. Conflicts with constitution

None detected. (The shared theme is written in English and uses native CSS custom properties — rules 1 and 6 are satisfied. The observed rule-6/rule-1 violations live in the campaign files, which are out of scope here; they are referenced above only to illustrate the consequences of the non-normative override contract of §7.)

---

## Next steps

- Per-campaign impact recorded in each `clarification.md` under "Shared theme visual spec — impact".
- Product decisions (mandatory override set, token-taxonomy reconciliation, canonical "Abandonada" color, multi-theme mechanism, missing 009/101/102 banners) registered in `clarification-campaigns.md` (Contrato visual común) pending the developer.
- Correction, when approved, via the `visual-spec-generator` skill on `specs/campaigns/visual_spec.md` and then per-campaign.

---

## Follow-up (2026-11-20)

- Mandatory override set: resolved as optional with a documented base fallback (`visual_spec.md:7`, §7).
- `--font-body`/`--font-subhead`: mapped in the synonym map (§2.7).
- Focus rings and worked example: token-derived; the example is now a placeholder.
- Multi-theme scoping: `:root[data-campaign="NNN"]` defined (§7).
- `.status-abandoned` vs campaign mappings: aligned; `Abandonada` now uses `var(--color-gray-600)` in every campaign visual spec, distinct from `Derrotada`.