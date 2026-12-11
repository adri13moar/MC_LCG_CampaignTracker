# TDD Tasks — Spec 013

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Campaign contract, catalogs and import validation (F013-FR-007–F013-FR-010, F013-FR-054, F013-FR-057, F013-FR-069–F013-FR-071)

- [x] T001 `[R]` Test the optional campaign 002 run, player and scenario readers with missing and
      complete data, their documented defaults, the unknown-hero Power Gem normalization and the
      additive typing on runs and players in
      `src/features/campaign-002/domain/run-fields.test.ts`.
- [x] T002 `[G]` Implement `src/features/campaign-002/domain/run-fields.ts` and merge the optional
      campaign 002 run and player fields in
      `src/features/run-lifecycle/domain/campaign-run.ts`.
- [x] T003 `[R]` Test the five scenario keys, order, `nextCampaign002ScenarioKey` and Spanish labels
      from `campaignData.json`, and test that the registry returns 002 definitions while campaign
      003 stays unsupported, updating the stale `002` expectations in
      `src/features/campaign-run-detail/domain/scenario-definitions.test.ts` and
      `src/features/campaign-run-detail/ui/run-detail-screen-004.test.ts` in
      `src/features/campaign-002/domain/scenarios.test.ts`.
- [x] T004 `[G]` Implement `src/features/campaign-002/domain/scenarios.ts` and add the `002` entry
      to `src/features/campaign-run-detail/domain/scenario-definitions.ts`; move the unsupported
      fixtures to campaign `003`.
- [x] T005 `[R]` Test the transcription: 28 unique market cards with Spanish names, `unitCost` and
      `type`, representative costs, 9 artifacts with exactly setNumbers 6–9 eligible, and the five
      Headhunter encounter labels with their thresholds in
      `src/features/campaign-002/data/catalogs.test.ts`.
- [x] T006 `[G]` Implement `src/features/campaign-002/data/catalogs.ts` from the source JSON.
- [x] T007 `[R]` Test valid and invalid campaign 002 shapes: negative or fractional units,
      out-of-range evasion, duplicate artifacts, cross-player duplicate market cards, unknown
      catalog ids, unknown player numbers and the no-op for other campaigns in
      `src/features/campaign-002/domain/validation.test.ts`.
- [x] T008 `[G]` Implement `src/features/campaign-002/domain/validation.ts`.
- [x] T009 `[R]` Test the backup codec accepting valid 002 runs, rejecting invalid ones and
      preserving extra fields through export and import in
      `src/features/run-lifecycle/data/backup-002.test.ts`.
- [x] T010 `[G]` Register the 002 validator in
      `src/features/run-lifecycle/data/backup-codec.ts` without changing the envelope or version.
- [x] T011 `[V]` Run the field, scenario, catalog, validation, registry and backup suites and
      confirm campaigns 001 and 004 tests remain green.

## Block 2 — Derived units, Headhunter, evasion, artifacts and Power Gem (F013-FR-026–F013-FR-029, F013-FR-036, F013-FR-039–F013-FR-047, F013-FR-053–F013-FR-056, F013-FR-060–F013-FR-063)

- [x] T012 `[R]` Test per-player total, spent and available units for 1–4 players in Normal and
      Expert, the elimination exclusion, catalog-driven costs, a negative availability after
      reversion and the read-as-default behavior in
      `src/features/campaign-002/domain/units.test.ts`.
- [x] T013 `[G]` Implement the derived unit totals in `src/features/campaign-002/domain/units.ts`.
- [x] T014 `[R]` Test the Headhunter count over scenarios 1–4, the informational scenario 5 value
      and the five cumulative encounter thresholds in
      `src/features/campaign-002/domain/scenario-data.test.ts`.
- [x] T015 `[G]` Implement the Headhunter count and encounter set in
      `src/features/campaign-002/domain/scenario-data.ts`.
- [x] T016 `[R]` Test evasion clamping to 0–3, the required-before-success predicate and the
      `3 - counters` threat with its `—` case in
      `src/features/campaign-002/domain/scenario-data.test.ts`.
- [x] T017 `[G]` Implement evasion clamping, the success predicate and the derived threat.
- [x] T018 `[R]` Test artifact eligibility and unique availability, collection trimming and empty
      rejection, Power Gem gating, preservation, reset and unknown-hero display in
      `src/features/campaign-002/domain/collection.test.ts`.
- [x] T019 `[G]` Implement `src/features/campaign-002/domain/collection.ts`.
- [x] T020 `[V]` Run the units, scenario-data and collection suites and confirm no persistence was
      added in this block.

## Block 3 — Mutations, result policy and reversion (F013-FR-012–F013-FR-021, F013-FR-030–F013-FR-033, F013-FR-035, F013-FR-037–F013-FR-038, F013-FR-042, F013-FR-044, F013-FR-048–F013-FR-052, F013-FR-057–F013-FR-058)

- [x] T021 `[R]` Test earned-unit editing in `CURRENT`, `SUCCESSFUL` and `FAILED`, rejection in
      `PENDING`, the reduction guard message, the automatic-reversion exemption and the blocked
      purchase while availability is negative in
      `src/features/campaign-002/domain/units.test.ts`.
- [x] T022 `[R]` Test market card purchase, insufficient units, global uniqueness, refund and the
      empty-pool case in `src/features/campaign-002/domain/units.test.ts`.
- [x] T023 `[G]` Implement the earned-unit and market card mutations with typed errors in
      `src/features/campaign-002/domain/units.ts`.
- [x] T024 `[R]` Test Headhunter, evasion and eliminated-player mutations, including status
      editability, terminal rejection and invalid player numbers, in
      `src/features/campaign-002/domain/scenario-data.test.ts`.
- [x] T025 `[G]` Implement those mutations in
      `src/features/campaign-002/domain/scenario-data.ts`.
- [x] T026 `[R]` Test artifact, collection and Power Gem mutations, including gating, uniqueness,
      terminal rejection and trim-on-save, in
      `src/features/campaign-002/domain/collection.test.ts`.
- [x] T027 `[G]` Implement those mutations in
      `src/features/campaign-002/domain/collection.ts`.
- [x] T028 `[R]` Test the result policy: Normal final defeat allowed and retryable for 002, Expert
      final defeat sets `LOST`, campaign 001 behavior unchanged and the strict default for unknown
      campaigns, in `src/features/campaign-run-detail/domain/scenario-policies.test.ts` and the
      affected `scenario-progress` cases.
- [x] T029 `[G]` Implement `src/features/campaign-run-detail/domain/scenario-policies.ts` and read
      it from `src/features/campaign-run-detail/domain/scenario-progress.ts` instead of the
      `'004'` literals.
- [x] T030 `[R]` Test reopen and reset: data preserved on reopen, later scenarios demoted and reset,
      the reset cascade with all 002 fields, `scenario4` evasion and Power Gem resets, the
      last-successful frontier rule and the one-active-scenario invariant in
      `src/features/campaign-002/domain/reversion.test.ts`.
- [x] T031 `[G]` Implement `src/features/campaign-002/domain/reversion.ts`.
- [x] T032 `[V]` Run the mutation, policy and reversion suites and confirm the campaign 001 and 004
      suites stay green.

## Block 4 — Campaign 002 section UI (F013-FR-023, F013-FR-029–F013-FR-036, F013-FR-039–F013-FR-041, F013-FR-043–F013-FR-049, F013-FR-054–F013-FR-062, F013-FR-072)

- [x] T033 `[R]` Test the player controls: three read-only unit values, the market card dropdown
      with global disabling, cost display, add, remove and the empty-pool message in
      `src/features/campaign-002/ui/campaign-002-section.test.ts`.
- [x] T034 `[R]` Test the run-level section: Headhunter count and encounter labels, artifact
      dropdown and list, collection entries, Power Gem gating and unknown-hero display.
- [x] T035 `[R]` Test scenario controls: earned units by status, Headhunter checkbox in all five
      rows, evasion on scenario 4 only, eliminated players only in Expert, the derived threat on
      scenario 5 and the reversion buttons by status.
- [x] T036 `[R]` Test read-only and terminal behavior for every 002 control, the typed error
      messages and focus behavior.
- [x] T037 `[G]` Implement `src/features/campaign-002/ui/campaign-002-section.ts`,
      `src/features/campaign-002/ui/campaign-002.css` and the stylesheet import in `src/main.ts`.
- [x] T038 `[V]` Run the section suite and confirm all labels are in European Spanish and the CSS
      uses declared tokens.

## Block 5 — Detail screen integration (F013-FR-001–F013-FR-006, F013-FR-011, F013-FR-021–F013-FR-025, F013-FR-045, F013-FR-052–F013-FR-053, F013-FR-073)

- [x] T039 `[R]` Test that entering a 002 run renders the header, summary, player panel, 002
      section and five scenario rows, leaves the stored run unchanged, and that campaign 003 still
      shows the unsupported state, in
      `src/features/campaign-run-detail/ui/run-detail-screen-002.test.ts`.
- [x] T040 `[R]` Test one-save-per-mutation persistence, the failed-write save state, retry and
      tab-sync reload with recomputed derived values.
- [x] T041 `[R]` Test the scenario 4 success block, Expert and Normal final defeat, retry,
      reopen, reset and terminal read-only.
- [x] T042 `[G]` Integrate the 002 section, player hook, scenario hook, result guard, reversion and
      error mapping into `src/features/campaign-run-detail/ui/run-detail-screen.ts`.
- [x] T043 `[V]` Run the 002, 001 and 004 detail suites and confirm the shared lifecycle and
      read-mode behavior is unchanged.

## Block 6 — Playability, creation and import round trip (F013-FR-064–F013-FR-069, F013-FR-071)

- [x] T044 `[R]` Test `isPlayableCampaign('002')`, the updated playable list, and that the run
      selection screen enables `Nueva partida` for 002 without the unavailable message while still
      disabling it for 003, in
      `src/features/campaign-run-creation/domain/playable-campaigns.test.ts`,
      `src/features/campaign-run-creation/domain/creation-form.test.ts` and
      `src/features/campaign-run-selection/ui/run-selection-screen.test.ts`.
- [x] T045 `[G]` Add `002` to
      `src/features/campaign-run-creation/domain/playable-campaigns.ts` and update the affected
      fixtures.
- [x] T046 `[R]` Test creating a 002 run in IndexedDB: canonical `002-{heroeId}-{aspect}-{NNN}`
      identifier, five scenario keys, scenario statuses, defaults exposed by the readers and the
      detail opening, in `src/features/run-lifecycle/data/creation.integration.test.ts`.
- [x] T047 `[G]` Adjust the creation test fixtures and any campaign-agnostic wiring required by the
      new scenario key set; do not change the creation form.
- [x] T048 `[R]` Test duplication preserving 002 fields and counters, and export/import preserving
      the fields, in `src/features/run-lifecycle/data/backup-002.test.ts`.
- [x] T049 `[G]` Fix any duplication, import or validation gaps found by T048 without changing the
      wire format or schema version.
- [x] T050 `[V]` Run the creation, lifecycle, selection and backup suites.

## Block 7 — Preview, manual verification and documentation (F013-FR-072–F013-FR-076, SC-012)

- [x] T051 `[R]` Test the three 002 seed builders (early run, Expert run with units and purchases,
      terminal `LOST`) and the preview option mapping with in-memory doubles in
      `src/dev/seed-run.test.ts` and `src/dev/seeded-run-detail.test.ts`.
- [x] T052 `[G]` Add the 002 seeds and preview options in `src/dev/seed-run.ts` and
      `src/dev/preview.ts`, keeping production entry untouched.
- [x] T053 `[V]` Create
      `src/features/campaign-002/ui/run-detail-002.manual-check.md` and record the browser checks:
      creation, units, purchases, refund, reversion, Expert defeat, terminal read-only, reload,
      tab sync, 360/640/1024 pixels, theme, keyboard order, focus and touch targets.
- [x] T054 `[V]` Update `specs/README.md`, the decision log and the campaign index for campaign
      002's implementation status, then run `npm run spec:index`.
- [x] T055 `[V]` Run `npm run verify:docs`.
- [x] T056 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router,
      URL state, runtime dependency, schema version change or second persistence mechanism was
      introduced.

## Post-implementation review (2026-12-10)

An independent review of the integration and UI surfaces found two persistence defects and one
read-only gap. All were fixed with red tests:

- **D-60 normalization.** `normalizeCampaign002Run` is now applied by the screen's save path, so an
  unknown Power Gem hero is persisted as `null` with the next campaign 002 mutation.
- **Stale-write race.** The section serializes mutations and computes each one from the latest
  saved run, preventing a rapid second edit from overwriting the first.
- **Terminal read-only.** Earned units, Headhunter, evasion and eliminated-player controls are
  rendered disabled instead of removed, so a terminal run still shows its stored log data.
- **Reopen confirmation.** `Reabrir escenario` now confirms like `Revertir a pendiente`.
- **Shared frontier rule.** The last-successful check lives in `reversion.ts` and both the domain
  action and the section use it; the duplicated scenario-key lists were consolidated.

`npm run test:ci` passed with 71 files and 637 tests after the fixes.

- [x] T057 `[V]` Complete the manual visual and accessibility pass: artifact and collection entry
      through the browser, the reopen and revert confirmation dialogs, a forced save failure,
      multi-tab synchronization, keyboard order and focus, screen-reader announcements and visual
      legibility, and record the developer's acceptance. The runtime browser pass (T053) covers
      creation, units, purchases, evasion, Power Gem, defeat/retry/completion, persistence,
      reload, terminal read-only, duplication and the 360/640/1024 layouts. The 2026-12-11 follow-up
      closed the remaining browser items; only the actual assistive-technology announcement remains
      unperformed and is recorded as a known limitation in
      `src/features/campaign-002/ui/run-detail-002.manual-check.md`.
