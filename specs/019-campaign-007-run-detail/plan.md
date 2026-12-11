# Implementation Plan — Spec 019

## 1. Technical approach

### Technical context

TypeScript with Vite, native DOM rendering and IndexedDB through the existing repository; tests with
Vitest and jsdom. The campaign reuses the shared detail shell, result engine, creation flow and
backup codec. No new runtime dependency, schema version or router is introduced.

### Constitution check

`PASS`: feature-based layout, strict typing, test-first evidence per block, no new dependencies,
specification before code and English artefacts with Spanish player-facing text.

1. Keep the shared progression engine and add a campaign-007 post-step for the campaign result and
   the mission of the newly current scenario (F019-FR-008, F019-FR-010).
2. Validate every assignment edit in the domain so the UI and import share one rule
   (F019-FR-004, F019-FR-005).
3. Gate the scenario 5 result actions in the shared scenario list from the professor mission
   (F019-FR-009).

## 2. File layout

- `src/features/campaign-007/data/catalogs.ts` — missions, Overseers and scenario labels.
- `src/features/campaign-007/domain/run-fields.ts` — typed readers and defaults.
- `src/features/campaign-007/domain/missions.ts` — assignment, manual guard, results.
- `src/features/campaign-007/domain/outcome.ts` — scenario 5 options, outcome and result clearing.
- `src/features/campaign-007/domain/creation.ts` — creation initializer.
- `src/features/campaign-007/domain/reversion.ts` — revert, cascade and reopen.
- `src/features/campaign-007/domain/validation.ts` — import validation.
- `src/features/campaign-007/ui/campaign-007-section.ts` — section and scenario controls.
- `src/features/campaign-007/ui/campaign-007.css` — campaign identity.
- `src/features/campaign-007/domain/*.test.ts` — domain suites.
- `src/features/campaign-007/ui/campaign-007-section.test.ts` — section suite.
- `src/features/campaign-run-detail/ui/run-detail-screen-007.test.ts` — detail path.
- `src/features/run-lifecycle/data/backup-007.test.ts` — import and duplication.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Catalogs, fields and rules

- Test catalogs, readers, assignment, manual guard, mutual exclusivity and the outcome.
- Implement `catalogs.ts`, `run-fields.ts`, `missions.ts`, `outcome.ts`.

### Block 2 — Creation, reversion and import

- Test the initializer, revert/cascade/reopen and the backup round trip.
- Implement `creation.ts`, `reversion.ts`, `validation.ts` and register the codec.

### Block 3 — Section and detail path

- Test the section and the detail path (mount, gate, outcome, revert, terminal).
- Implement the section, stylesheet and the shared-shell hooks.

### Block 4 — Playability, preview and closure

- Test playability and the seeded demos.
- Add the campaign to the playable set and the preview options, then record the browser pass.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| — | No new decision; the campaign contract and BR-1–BR-7 define the behaviour. |

## 5. Risks and mitigations

- **Shared-shell coupling.** The 007 hooks live in named branches of `run-detail-screen.ts`, so other
  campaigns keep their current paths; the 001–010 detail suites guard the regression surface.
- **Outcome drift.** `campaignResult` is only written by the 007 outcome step and cleared on reopen,
  which keeps it derived from the professor mission.
- **Mission duplication.** Assignment always reads the stored table and refuses a scenario that
  already holds a mission, so the 1:1 rule cannot drift through the UI or an import.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite.
- Manual browser checks recorded in `src/features/campaign-007/ui/run-detail-007.manual-check.md`.
