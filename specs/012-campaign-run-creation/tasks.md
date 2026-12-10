# TDD Tasks — Spec 012

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Canonical identifiers and counters (F012-FR-049–F012-FR-056)

- [x] T001 `[R]` Test parsing and formatting of `{campaignId}-{heroeId}-{aspectId}-{NNN}`,
      zero padding, `001` and `999` bounds, and rejection of non-canonical or out-of-range
      values in `src/features/run-lifecycle/domain/run-id.test.ts`.
- [x] T002 `[G]` Implement `src/features/run-lifecycle/domain/run-id.ts`.
- [x] T003 `[R]` Test sequential reserve, saturation at `999` without consuming, monotonic
      `observe`, ignored non-canonical ids and in-memory parity in
      `src/features/run-lifecycle/data/run-id-counter.test.ts`.
- [x] T004 `[G]` Implement `src/features/run-lifecycle/data/run-id-counter.ts`.
- [x] T005 `[R]` Test persistence across connections, monotonic `observe` and concurrent
      reserves in `src/features/run-lifecycle/data/indexeddb-run-id-counter.test.ts`.
- [x] T006 `[G]` Implement `src/features/run-lifecycle/data/indexeddb-run-id-counter.ts` and
      version 3 of `src/features/run-lifecycle/data/indexeddb-migrations.ts`.
- [x] T007 `[V]` Run the counter suites and the migration suite and confirm existing runs survive
      the upgrade.

## Block 2 — Creation and duplication through the allocator (F012-FR-038–F012-FR-063)

- [x] T008 `[R]` Test creation with an in-memory counter and repository: canonical id, first
      player combination, validation before reservation, existing-id guard and exhausted
      sequence in `src/features/run-lifecycle/domain/lifecycle.test.ts`.
- [x] T009 `[R]` Test duplication: canonical id, preserved data, no-player rejection and no
      overwrite in `src/features/run-lifecycle/domain/lifecycle.test.ts`.
- [x] T010 `[G]` Update `src/features/run-lifecycle/domain/lifecycle.ts` and
      `src/features/run-lifecycle/domain/campaign-run.ts` to use the allocator.
- [x] T011 `[R]` Test real IndexedDB creation, counter persistence and a failed write leaving a
      gap in `src/features/run-lifecycle/data/creation.integration.test.ts`.
- [x] T012 `[G]` Wire the counter into the creation integration path and update the fixtures.
- [x] T013 `[R]` Test two repositories creating for the same combination without collision in
      `src/features/run-lifecycle/data/tab-sync.integration.test.ts`.
- [x] T014 `[V]` Run the lifecycle, creation and tab-sync suites and confirm no regression.

## Block 3 — Creation form domain (F012-FR-008–F012-FR-036)

- [x] T015 `[R]` Test defaults, player count changes, hero option filtering, shared aspects,
      trimming, HP derivation and validation codes with the first invalid field in
      `src/features/campaign-run-creation/domain/creation-form.test.ts`.
- [x] T016 `[G]` Implement `src/features/campaign-run-creation/domain/creation-form.ts`.
- [x] T017 `[R]` Test the playable campaign predicate for `001` and `004` and the remaining
      active campaigns in `src/features/campaign-run-creation/domain/playable-campaigns.test.ts`.
- [x] T018 `[G]` Implement `src/features/campaign-run-creation/domain/playable-campaigns.ts`.

## Block 4 — Creation screen (F012-FR-005–F012-FR-037, F012-FR-064–F012-FR-078)

- [x] T019 `[R]` Test rendering, defaults, campaign context and theme attributes in
      `src/features/campaign-run-creation/ui/run-creation-screen.test.ts`.
- [x] T020 `[R]` Test player sections, hero exclusion and restoration, shared aspects, reduced
      counts and preserved values.
- [x] T021 `[R]` Test validation display, the submitted flag, live revalidation, error
      association and focus on the first invalid control.
- [x] T022 `[R]` Test submit success, in-flight lock, failure message, retry and cancel.
- [x] T023 `[R]` Test the empty catalog state and the live region.
- [x] T024 `[G]` Implement `src/features/campaign-run-creation/ui/run-creation-screen.ts` and
      `src/features/campaign-run-creation/ui/run-creation.css`, and import the stylesheet in
      `src/main.ts`.
- [x] T025 `[V]` Run the new screen suite and confirm the form behavior against the spec.

## Block 5 — Navigation and availability (F012-FR-001–F012-FR-004, F012-FR-047, F012-FR-068)

- [x] T026 `[R]` Test the run selection screen disabling `Nueva partida` for non-playable
      campaigns, showing the message and keeping playable campaigns unaffected in
      `src/features/campaign-run-selection/ui/run-selection-screen.test.ts`.
- [x] T027 `[G]` Implement the availability state in
      `src/features/campaign-run-selection/ui/run-selection-screen.ts`.
- [x] T028 `[R]` Test `App` opening the creation view, landing on the new detail and returning on
      cancel in `src/App.test.ts`.
- [x] T029 `[G]` Implement the creation view, the counter dependency and the navigation in
      `src/App.ts`, and update `src/dev/preview.ts`.
- [x] T030 `[V]` Run the selection, App and preview suites and confirm no regression.

## Block 6 — Import reconciliation (F012-FR-055, F012-FR-056, F012-FR-062)

- [x] T031 `[R]` Test that importing canonical ids advances the counter, non-canonical ids do not
      and no counter is exported in `src/features/run-lifecycle/data/backup.integration.test.ts`
      and `src/features/run-lifecycle/data/backup-004.test.ts`.
- [x] T032 `[G]` Observe merged ids in `src/features/run-lifecycle/ui/backup-actions.ts` and
      update the affected suites.
- [x] T033 `[V]` Run the backup suites and confirm the wire format and schema version are
      unchanged.

## Block 7 — Verification and documentation (SC-001–SC-010)

- [x] T034 `[V]` Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`.
- [x] T035 `[V]` Manually verify creation at 360, 640 and 1024 pixels, theme, keyboard order,
      focus, touch targets, cancel, retry and reload persistence; record the results in a manual
      checklist. The developer accepted the current visual presentation for functional testing on
      2026-12-10; visual refinement is deferred until the functional work is finalized.
- [x] T036 `[V]` Update `specs/README.md`, the decision log and `specs/campaigns/campaign-index.json`
      if the implementation changes campaign coverage, and run `npm run spec:index`.
- [x] T037 `[V]` Confirm no runtime dependency, router, URL state or second persistence mechanism
      was introduced.

## Post-implementation review

An independent review of the implementation diff returned APPROVE WITH MINOR FIXES. The findings were
addressed:

- Cancelling during an in-flight write no longer opens the created run, so the navigation matches the
  user's cancel even though the completed write keeps the run persisted.
- `validateCreateRun` now requires the caller's `runId`; the internal fallback generator was removed,
  and `createRun` passes the canonical id it reserved.
- Each player name input carries a distinct label (`Nombre del jugador N`), the creation error
  container is an alert region, and a dead helper was removed.

The fixes were re-verified with `npm run test:ci` (57 files, 523 tests), `npm run build`,
`npm run lint` and `npm run verify:docs`. The hero catalog source ids were checked against
`^[A-Z0-9]{4}$` (71 ids, no violations). T035 remains a manual visual check.
