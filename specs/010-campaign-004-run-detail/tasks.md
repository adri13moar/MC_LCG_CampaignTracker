# TDD Tasks — Spec 010

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Campaign definitions and result policies (F010-FR-007, F010-FR-010, F010-FR-012–F010-FR-017, F010-FR-034)

- [x] T001 `[R]` Test the campaign 004 definition against `campaignData.json`: five keys, source
      order and exact labels `Hombre de Arena`, `Veneno`, `Mysterio`, `Los Seis Siniestros`,
      `Duende Veneno` in `src/features/campaign-004/domain/scenarios.test.ts`.
- [x] T002 `[G]` Implement `src/features/campaign-004/domain/scenarios.ts`.
- [x] T003 `[R]` Test the registry resolves 001 and 004, returns `undefined` for unknown IDs and
      reports missing or extra stored keys in
      `src/features/campaign-run-detail/domain/scenario-definitions.test.ts`.
- [x] T004 `[G]` Implement `src/features/campaign-run-detail/domain/scenario-definitions.ts`.
- [x] T005 `[R]` Test campaign 001 parity through the extracted engine: success advancement, final
      completion, Expert final `LOST`, invalid keys and results on `PENDING`.
- [x] T006 `[R]` Test the campaign 004 policy: success progression, completion, Expert final
      `LOST`, Normal final `FAILED` with `IN_PROGRESS`, defeat rejected on scenarios 1–4 and
      `FAILED` → `CURRENT` retry as a status change (campaign data clearing belongs to feature 011).
- [x] T007 `[G]` Implement the policy-driven engine, the campaign 001 wrapper and the campaign 004
      wrapper in `src/features/campaign-run-detail/domain/scenario-progress.ts`.
- [x] T008 `[V]` Run the campaign 001 domain suite and confirm no behavior change beyond the
      documented label alignment.

## Block 2 — Screen, results and lifecycle (F010-FR-001–F010-FR-006, F010-FR-008–F010-FR-009, F010-FR-011, F010-FR-018–F010-FR-021)

- [x] T009 `[R]` Add jsdom tests for 004 entry: header, summary, five ordered rows with source
      labels, unchanged stored run and `Volver`.
- [x] T010 `[R]` Add jsdom tests for 004 results: success, completion, Expert final defeat, Normal
      final defeat, retry, no success on `PENDING`/`FAILED` and no reversion controls.
- [x] T011 `[R]` Add jsdom tests for the unsupported-campaign state, not-found, load retry and
      save failure.
- [x] T012 `[R]` Add jsdom tests for terminal read-only, `Abandonar` and `Reabrir` on 004 runs.
- [x] T013 `[G]` Replace the fixed campaign 001 scenario list with registry dispatch, add the 004
      result and retry actions, align shared status labels and add the unsupported state in
      `src/features/campaign-run-detail/ui/run-detail-screen.ts`.
- [x] T014 `[G]` Reuse the feature 004 lifecycle actions for abandon and reopen, including the
      `LOST` and `ABANDONED` mapping, without adding reputation recalculation.
- [x] T015 `[V]` Run the shared screen suite and confirm 001 and 004 scenarios pass.

## Block 3 — Players, HP, aspects and notes (F010-FR-022–F010-FR-030)

- [x] T016 `[R]` Add Expert HP tests for 1–4 players: field visibility, printed HP, clamping,
      invalid-value rejection, `endingHp` capture and next-scenario initialization.
- [x] T017 `[R]` Add Normal tests: HP field hidden and `currentHp` null.
- [x] T018 `[R]` Add tests for the aspect labels `Liderazgo`, `Justicia`, `Agresión`,
      `Protección` and `Pool`, immediate persistence, the 2000-character notes limit and
      immutability of hero, player count and difficulty.
- [x] T019 `[R]` Add tests for terminal read-only player controls and tab-sync reload.
- [x] T020 `[G]` Gate the campaign 001 tier re-evaluation by `campaignId` and apply the minimum
      shared changes needed for 004 players, HP, aspects and notes.
- [x] T021 `[V]` Run the full screen suite and confirm 001 and 004 players behave as specified.

## Block 4 — Preview and manual verification (F010-FR-031–F010-FR-033)

- [x] T022 `[R]` Test the campaign 004 seed builders and the preview option wiring with in-memory
      doubles in `src/dev/seed-run.test.ts` and `src/dev/seeded-run-detail.test.ts`.
- [x] T023 `[G]` Add the 004 one-player Expert and four-player Normal seeds and the two additive
      preview options using the persisted repository.
- [x] T024 `[V]` Manually verify 360, 640 and 1024 pixels, keyboard focus and touch targets for
      both 004 demos.
- [x] T025 `[V]` Manually verify reload persistence, tab synchronization and the four terminal
      states for a 004 run.
- [x] T026 `[V]` Confirm `preview.html` remains outside the production entry point and the
      service worker behavior is unchanged.

## Block 5 — Documentation and validation (F010-FR-033, F010-FR-034)

- [x] T027 `[V]` Add the feature 010 row and the new decisions log to `specs/README.md`, and
      register D-38, D-39 and D-40 for campaign 004 in `specs/campaigns/campaign-index.json`.
- [x] T028 `[V]` Run `npm run spec:index` and `npm run verify:docs`.
- [x] T029 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`.
- [x] T030 `[V]` Confirm no router, URL state, runtime dependency, second persistence mechanism or
      campaign plugin framework was introduced.
