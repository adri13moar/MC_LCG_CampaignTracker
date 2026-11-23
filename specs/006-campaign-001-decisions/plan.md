# Implementation Plan — Spec 006

## 1. Technical approach

1. **Catalogs first.** Transcribe the seven campaign-001 JSON sources into typed TypeScript
   modules under `src/features/campaign-001/data/`, following the `hero-catalog.ts` pattern.
   Export keyed options with Spanish labels and `setNumber` ordering; never translate source
   values at runtime.
2. **Additive data contract.** Extend `PlayerData` and `CampaignRun` with the optional fields in
   `data_spec.md` and extend backup-codec validation. Keep all campaign-001 values behind a
   dedicated module so no other campaign observes them. No schema bump.
3. **Pure domain rules.** Implement draft progression, tier evaluation, ally uniqueness,
   obligation assignment with printed-HP restoration, scenario-field normalization and the
   full reversion cascade as pure functions that take a run and return a new run. HP restoration
   runs before any ending-HP capture for the active scenario (D-26).
4. **UI wiring.** Extend the existing `createRunDetailScreen` with gated player fields,
   scenario-data sections, the draft flow and the obligation popup. Reuse the Spec 004
   repository save path, retry handling, tab sync and terminal read mode; do not create a
   second persistence mechanism.
5. **Preview and manual checks.** Add Normal and Expert preview scenarios that expose drafts,
   obligations, ally conflicts and a reverted run. Record the browser verification checklist.

## 2. File layout

- `src/features/campaign-001/data/catalogs.ts` — typed catalogs and label lookups.
- `src/features/campaign-001/domain/upgrades.ts` — draft state and tier rules.
- `src/features/campaign-001/domain/allies.ts` — rescued ally and removal rules.
- `src/features/campaign-001/domain/obligations.ts` — obligation rules and HP restoration.
- `src/features/campaign-001/domain/scenario-data.ts` — field defaults and normalization.
- `src/features/campaign-001/domain/reversion.ts` — full cascade.
- `src/features/run-lifecycle/domain/campaign-run.ts` — additive optional fields.
- `src/features/run-lifecycle/data/backup-codec.ts` — additive validation and round-trip.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — gated controls and flows.
- `src/dev/preview.ts` — decision-focused preview scenarios.

## 3. Sequencing (TDD)

Each block below is RED → GREEN → refactor, with a local commit per block. Tests are co-located
with their source.

1. Catalogs and additive data contract, including backup validation and duplication.
2. Draft state machine and tier evaluation.
3. Ally rules and obligation rules.
4. Scenario-data normalization and the reversion cascade.
5. UI controls, gating, popup, read mode and preview.
6. Full validation and manual browser checks.

## 4. Key decisions

- **D-24** Full deferred scope, delivered in the six blocks above.
- **D-25** Explicit draft state stored on the run; a skip is not the same as a pending turn.
- **D-26** Obligation HP restoration precedes ending-HP capture.
- **D-27** Full FR-34 cascade, including forced reversion of later completed scenarios.
- **D-28** Legacy runs render placeholders and defaults without write-back.

## 5. Risks and mitigations

- **Rule drift**: every rule cites the campaign 001 artifacts; no campaign text is copied into
  code comments as a second source of truth.
- **Persistence regressions**: additive fields stay optional and are covered by backup,
  duplication and legacy-run tests before UI work starts.
- **Scope creep**: campaigns other than 001, routing, creation UI and themed modals stay out.
- **UI complexity**: all decisions are computed in pure domain functions; the screen only
  renders state and forwards user intents.
