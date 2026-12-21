# Implementation Plan — Spec 037

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Persisted Campaign Runs use native IndexedDB through the existing repository layer; backups use the versioned JSON codec (`CURRENT_SCHEMA_VERSION = 2`). Components are DOM factories with co-located Vitest + jsdom suites. Styling is native CSS with custom properties; `npm run lint:tokens` rejects hardcoded colours and undefined token references, so visual colours are verified in a browser check. Spanish is limited to player-facing text; all documentation, identifiers and test names are English.

The change has two parts:

1. **Historical aspect snapshot.** Add optional `endingAspects?: Record<number, HeroAspect[]>` to `ScenarioEntry` in `src/features/run-lifecycle/domain/campaign-run.ts`. The shared `recordResult` Expert `SUCCESSFUL` branch captures each player's ordered `aspects` copy into the entry next to `endingHp`; the Normal branch deletes both fields. The snapshot is stored through the same cloned run returned by the existing shared submit path, so all campaign result overrides (001, 004, 007) persist it in the same single write without extra persistence calls. Reversion modules that explicitly delete `endingHp` (campaign 002 `resetScenario`, campaign 004 `clearScenario004Data`) also delete `endingAspects`; campaign 001's generic reset already removes every non-status key. Preserve/retry/duplicate/abandon behavior follows the existing cloned or entry-replacing code automatically. `backup-codec.ts` validates the optional field shape in `isScenarioEntry` when present (player-number record of valid `HeroAspect` arrays) so malformed imported runs are discarded; valid older backups without the field still pass. Storage and backup schema versions stay unchanged because the field is optional and additive.

2. **Aspect-coloured ending HP chip.** Extract the shared aspect hook logic in `src/features/run-lifecycle/ui/aspect-chip.ts` into an exported helper (`applyAspectChipColors` or equivalent) used by `createAspectChip` and the new `createEndingHpChip` in `src/features/campaign-run-detail/ui/ending-hp-chip.ts`. The chip factory sets `data-role="ending-hp-chip"`, `data-player`, the visible text `{heroeName}: {hp}` and the shared aspect hooks (`data-value` / `data-split` plus inline `--aspect-chip-primary` / `--aspect-chip-secondary`). A resolver maps `endingHp` entries in ascending player-number order to run players, preferring `entry.endingAspects[playerNumber]` when the key exists (including `[]`) and falling back to the matching player's current `aspects`, then empty aspects; missing players use `J{playerNumber}: {hp}`. The scenario row replaces the old text field with the chip group container preserving `data-field="ending-hp"`, `data-role="ending-hp"` and `aria-label="HP al final"`. `campaign-run-selection.css` extends its aspect chip base and colour rules to `[data-role="ending-hp-chip"]`; `run-detail.css` adds the scenario-row chip container wrapping layout using declared tokens.

### Constitution check

PASS. The feature spec and decision log precede production changes; tests are written and observed failing before implementation. Domain rules stay in domain modules (snapshot capture in `scenario-progress.ts`, clearing in each campaign's reversion module), rendering stays in UI factories, and persistence stays behind the existing repository. No new shared framework or runtime dependency is introduced; the optional additive field preserves strict typing and avoids a storage or backup version migration. No campaign-identifier branching is added to shared code, campaign 010 is untouched, and campaign result flows continue to use their existing submission contracts. Spanish player-facing text is limited to the existing accessible label, and all documentation is English.

Steps:

1. Add `endingAspects?: Record<number, HeroAspect[]>` to `ScenarioEntry` and document it in `specs/campaigns/data_spec.md` (F037-FR-007).
2. Capture the snapshot in `scenario-progress.ts` Expert success and delete it in the Normal branch (F037-FR-008, F037-FR-009).
3. Mirror `endingHp` clearing in campaign 002 `resetScenario` and campaign 004 `clearScenario004Data`; add regression tests for campaign 001 generic reset and lifecycle copy/abandon (F037-FR-010).
4. Validate the optional `endingAspects` shape in `backup-codec.ts` and cover export/import round-trip, legacy absence and malformed rejection while asserting schema/storage versions unchanged (F037-FR-011).
5. Move the aspect chip hook application into a shared exported helper and build `ending-hp-chip.ts` with the chip factory and scenario-row chip group resolver (F037-FR-001–F037-FR-004).
6. Update `run-detail-screen.ts` `createScenarioList` to render the chip group in Expert successful rows instead of the ending HP text, extend the shared aspect chip CSS selectors to the new chip role, and add the wrapping container rule in `run-detail.css` (F037-FR-005, F037-FR-006).
7. Update per-campaign run-detail assertions from the old text to chips, run the full validation suite, record the browser check and close the documentation (F037-FR-012, F037-FR-013).

## 2. File layout

- `src/features/run-lifecycle/domain/campaign-run.ts` — optional `endingAspects` on `ScenarioEntry`.
- `src/features/campaign-run-detail/domain/scenario-progress.ts` — capture snapshot on Expert success; delete on Normal success.
- `src/features/campaign-run-detail/domain/scenario-progress.test.ts` — snapshot capture values, catalog order, Normal deletion, clearing/preserving expectations.
- `src/features/campaign-002/domain/reversion.ts` — clear `endingAspects` with `endingHp` in `resetScenario`.
- `src/features/campaign-002/domain/reversion.test.ts` — snapshot clearing/preservation assertions.
- `src/features/campaign-004/domain/frontier.ts` — clear `endingAspects` with `endingHp` in `clearScenario004Data`.
- `src/features/campaign-004/domain/frontier.test.ts` — snapshot clearing/preservation assertions.
- `src/features/campaign-001/domain/reversion.test.ts` (or existing suite) — generic reset clears `endingAspects`; reopening preserves it.
- `src/features/run-lifecycle/domain/lifecycle.test.ts` — duplication copies and abandonment clears snapshots alongside `endingHp`.
- `src/features/run-lifecycle/domain/backup-codec.ts` — optional `endingAspects` shape validation in `isScenarioEntry`.
- `src/features/run-lifecycle/domain/backup-codec.test.ts` (or existing backup suite) — round-trip, legacy absence, malformed rejection.
- `src/features/run-lifecycle/ui/aspect-chip.ts` — shared exported aspect hook helper used by both chip renderers.
- `src/features/run-lifecycle/ui/aspect-chip.test.ts` — existing chip tests stay green; shared helper behavior covered.
- `src/features/campaign-run-detail/ui/ending-hp-chip.ts` — new ending HP chip factory and scenario-row chip group resolver.
- `src/features/campaign-run-detail/ui/ending-hp-chip.test.ts` — new unit suite for chip text, player fallback, aspect hooks single/dual/empty and legacy fallback.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — replace the ending HP text with the chip group in `createScenarioList`.
- `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` and per-campaign run-detail suites (`-002`, `-003`, `-004`) — chip rendering, ordering, fallbacks, absence and updated legacy text assertions.
- `src/features/campaign-run-selection/ui/campaign-run-selection.css` — extend shared aspect chip base/colour/split selectors to `[data-role="ending-hp-chip"]`.
- `src/features/campaign-run-detail/ui/run-detail.css` — wrapping chip group layout tokens.
- `specs/037-expert-ending-hp-chip/spec.md`, `plan.md`, `tasks.md` — feature specification, plan and TDD tasks.
- `specs/decisions-2026-12-21-expert-ending-hp-chip.md` — D-181–D-183 decision record; `specs/README.md` index entry.
- `specs/campaigns/data_spec.md` — schema, capture, reversion, backup amendment for `endingAspects` and chip rendering note.
- `specs/030-expert-ending-hp-modal/spec.md`, `specs/005-campaign-run-detail/spec.md`, `specs/010-campaign-004-run-detail/spec.md` — amendment pointers replacing the `HP al final: J1 …` scenario-card text with chips.
- `specs/campaigns/visual_spec.md` and affected campaign visual specs (if they describe the scenario ending HP presentation or aspect chip role) — shared chip notes.
- `src/features/campaign-run-detail/ui/scenario-success-modal.manual-check.md` (or a dedicated manual-check note) — narrow/wide browser verification record.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Domain snapshot capture, reversion and backup (F037-FR-007–F037-FR-011)

- Test `recordCampaignScenarioResult` Expert success stores `endingAspects` copies for single, dual and empty aspect players in catalog order in the same result as `endingHp`; Normal success deletes both fields; existing exact-equality assertions are updated to include the snapshot.
- Test campaign 001 generic reset, campaign 002 `resetScenario`, campaign 004 frontier reset clearing, `SUCCESSFUL` → `CURRENT` preservation, retry/duplicate preservation and abandonment clearing.
- Test backup round-trip and validation: valid snapshot preserved, missing optional field accepted, malformed shape rejected per run, schema version `2` and storage version `4` unchanged.
- Implement the `ScenarioEntry` field, capture/deletion in `scenario-progress.ts`, clearing in campaign 002 and 004 modules, and optional validation in `backup-codec.ts`.
- Verify the affected domain, reversion, lifecycle and backup suites.

### Block 2 — Aspect-coloured ending HP chip component (F037-FR-002, F037-FR-004, F037-FR-005)

- Test `ending-hp-chip.test.ts`: chip role/player/text; single aspect `data-value`; dual split `data-split` and inline vars; empty list `MULTIASPECT`; group resolver sorts players ascending, prefers stored snapshot including `[]`, falls back to current aspects for missing snapshot, falls back to `J{n}: {hp}` and empty aspects for missing player.
- Test that `createAspectChip` behavior is unchanged after extracting the shared hook helper.
- Implement the shared helper in `aspect-chip.ts`, the chip factory and group resolver in `ending-hp-chip.ts`, the shared selector extension in `campaign-run-selection.css` and the container layout rule in `run-detail.css`.
- Verify both chip suites and `npm run lint:tokens`.

### Block 3 — Scenario card adoption and regression updates (F037-FR-001, F037-FR-003, F037-FR-006, F037-FR-012, F037-FR-013)

- Test the run detail scenario row: chips replace the ending HP text, preserve `data-field`/`data-role`/accessible name, ascending order, aspect hooks, legacy fallback without writes, Normal/non-successful omission, and campaign 010 unchanged; update the existing `HP al final: J1 …` assertions in the run-detail and campaign 002/003/004 suites without weakening other behavior.
- Replace the ending HP text branch in `createScenarioList` with the chip group factory.
- Verify the run-detail and per-campaign suites, then run the full `npm run test:ci`.

### Block 4 — Browser verification and documentation closure (F037-FR-012, F037-FR-013)

- Verify in a browser against the local dev server at narrow and wide widths that Expert successful scenario rows show wrapping aspect-coloured chips for single, dual and multiaspect snapshots, that the old text is gone, and that colors and contrast match the existing aspect chip; record the check in the manual-check note.
- Update the decision log, `specs/README.md`, shared `data_spec.md`/`visual_spec.md`, and feature 005/010/030 amendment notes; check off `tasks.md`.
- Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`, and confirm the final diff contains no unrelated changes.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-181 | Replace the scenario-card ending HP text with a `[data-role="ending-hp"]` chip group containing `[data-role="ending-hp-chip"]` children showing `{heroeName}: {hp}` in ascending player-number order, preserving the `data-field` hook and `HP al final` accessible name. |
| D-182 | Add optional `ScenarioEntry.endingAspects` captured from ordered player aspects in the same Expert success write, mirror `endingHp` reversion/clearing behavior, fall back to current aspects for legacy rows, validate the optional field in backup import, and keep backup schema `2` and storage version `4` unchanged. |
| D-183 | Reuse the aspect chip data hooks and CSS token mappings for the ending HP chip role instead of duplicating colours, with single solid, two-aspect diagonal split and empty-list purple multiaspect presentation. |

## 5. Risks and mitigations

- **Stale or mismatched aspect snapshot on legacy data.** Legacy successful scenarios lack `endingAspects`; the renderer falls back to the matching player's current aspects and never writes during rendering, so old runs render chips without mutating data. New successes capture a full snapshot keyed by player number, including `[]` for multiaspect heroes, so presence of the key is distinguishable from absence.
- **Reversion asymmetry across campaigns.** Campaign 003/005/006/007/008 reversion modules keep stale `endingHp` on demoted entries while 001/002/004 clear it. `endingAspects` mirrors the same behavior rather than introducing a new clearing rule; tests lock the clearing paths named in the spec and the preservation paths.
- **Backup validation rejects existing backups.** `endingAspects` is validated only when the property is present; valid version 2 backups without it remain accepted. Version numbers stay unchanged because no transformation is needed, and tests cover both directions.
- **CSS duplication or token violation.** The chip role shares the existing aspect-chip selector rules; only new layout rules are added and they reference declared spacing/radius tokens, verified by `lint:tokens` and the browser check.
- **Overflowing chips on narrow screens.** The container wraps and chips stay on one line; the browser check at narrow width verifies wrapping and no horizontal overflow. jsdom tests assert the DOM hooks, not computed layout.
- **Test assertions on exact scenario entries.** Several domain tests use exact equality on scenario entries; they are updated to include the new snapshot field while preserving the intended behavior assertions.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run lint:tokens` — shared chip selectors and layout rules use declared tokens only.
- `npm run test:ci` — full Vitest suite, including new domain, chip, scenario-row and backup tests plus updated campaign suites.
- Manual browser check at narrow (below 640 CSS px) and wide widths for single, dual and multiaspect ending HP chips in Expert campaign rows and absence of the old ending HP text.
