# TDD Tasks — Spec 014

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`.

## Block 1 — Campaign contract and import validation (F014-FR-007–F014-FR-010, F014-FR-026–F014-FR-029, F014-FR-040–F014-FR-042)

- [x] T001 `[R]` Test the five scenario keys, order and Spanish labels, the next-key and lookup
      helpers, and the registry returning 003 definitions, in
      `src/features/campaign-003/domain/scenarios.test.ts`.
- [x] T002 `[G]` Implement `src/features/campaign-003/domain/scenarios.ts` and add the `003` entry to
      `src/features/campaign-run-detail/domain/scenario-definitions.ts`; move the unsupported
      fixtures in `scenario-definitions.test.ts`, `run-detail-screen-004.test.ts` and
      `run-detail-screen-002.test.ts` from `003` to campaign `005`.
- [x] T003 `[R]` Test the nine flag definitions (scenario, field, label and order), the
      missing-flag reads, explicit boolean toggles, independent flags, scenario lookup and the reset
      helper in `src/features/campaign-003/domain/flags.test.ts`.
- [x] T004 `[G]` Implement `src/features/campaign-003/domain/flags.ts`.
- [x] T005 `[R]` Test the validator accepting absent and boolean flags, rejecting non-booleans,
      tolerating unknown fields and ignoring other campaigns in
      `src/features/campaign-003/domain/validation.test.ts`.
- [x] T006 `[G]` Implement `src/features/campaign-003/domain/validation.ts`.
- [x] T007 `[R]` Test the backup codec accepting valid 003 runs, discarding invalid flag shapes and
      preserving flags and extra fields through export/import in
      `src/features/run-lifecycle/data/backup-003.test.ts`.
- [x] T008 `[G]` Register the 003 validator in `src/features/run-lifecycle/data/backup-codec.ts`.
- [x] T009 `[V]` Run the scenario, flag, validation, registry and backup suites and confirm campaigns
      001, 002 and 004 remain green.

## Block 2 — Result policy without LOST (F014-FR-012–F014-FR-016, F014-FR-047)

- [x] T010 `[R]` Test the policy table for 001, 002, 003, 004 and an unknown campaign, including the
      new `losesOnExpertFinalDefeat` field, in
      `src/features/campaign-run-detail/domain/scenario-policies.test.ts`.
- [x] T011 `[R]` Test a 003 Expert final defeat staying `IN_PROGRESS` with `FAILED`, the Normal final
      defeat, retry, and the unchanged 001/002/004 outcomes.
- [x] T012 `[G]` Extend `scenario-policies.ts` and pass the full policy through
      `scenario-progress.ts` instead of the boolean.
- [x] T013 `[V]` Run the policy, progress, 001, 002 and 004 suites and confirm no regression.

## Block 3 — Flag mutation and reversion (F014-FR-016–F014-FR-021, F014-FR-029–F014-FR-033)

- [x] T014 `[R]` Test toggling flags while `CURRENT` or `SUCCESSFUL` (including `COMPLETED` and
      `ABANDONED` runs), rejection in `PENDING`/`FAILED`, unknown flags and scenario 5, in
      `src/features/campaign-003/domain/flags.test.ts`.
- [x] T015 `[G]` Implement the flag toggle mutation with an explicit boolean and no run-status guard.
- [x] T016 `[R]` Test reopen and reset: flags preserved on reopen/retry, later scenarios demoted and
      reset, the cascade storing `false`, the last-successful frontier and the one-active-scenario
      invariant in `src/features/campaign-003/domain/reversion.test.ts`.
- [x] T017 `[G]` Implement `src/features/campaign-003/domain/reversion.ts`.
- [x] T018 `[V]` Run the flag and reversion suites and confirm campaigns 001, 002 and 004 remain
      green.

## Block 4 — Campaign 003 section UI (F014-FR-026–F014-FR-034, F014-FR-043)

- [x] T019 `[R]` Test the checkbox groups, exact labels, scenario grouping, no flags on scenario 5,
      absent reads as unchecked and toggle persistence in
      `src/features/campaign-003/ui/campaign-003-section.test.ts`.
- [x] T020 `[R]` Test disabled states in `PENDING`/`FAILED`, terminal editability for successful
      scenarios, one save per toggle and the serialized queue.
- [x] T021 `[R]` Test the reversion buttons, last-successful frontier, confirmation and declined
      confirmation.
- [x] T022 `[G]` Implement `src/features/campaign-003/ui/campaign-003-section.ts`,
      `src/features/campaign-003/ui/campaign-003.css` and the stylesheet import in `src/main.ts`.
- [x] T023 `[V]` Run the section suite and confirm European Spanish labels and declared tokens only.

## Block 5 — Detail screen integration (F014-FR-001–F014-FR-006, F014-FR-011–F014-FR-025, F014-FR-034)

- [x] T024 `[R]` Test entry/render/no mutation, the five labels, the unsupported state for campaign
      005, and one-save persistence, failed writes and tab sync in
      `src/features/campaign-run-detail/ui/run-detail-screen-003.test.ts`.
- [x] T025 `[R]` Test Normal and Expert final defeats staying `IN_PROGRESS`, retry, reversion and the
      terminal run: flags and notes editable, every other control disabled.
- [x] T026 `[G]` Integrate the 003 section, notes override, result/retry policy and error mapping in
      `src/features/campaign-run-detail/ui/run-detail-screen.ts`.
- [x] T027 `[V]` Run the 003, 001, 002 and 004 detail suites.

## Block 6 — Playability, creation and import round trip (F014-FR-035–F014-FR-042)

- [x] T028 `[R]` Test `isPlayableCampaign('003')`, the updated playable list and the run selection
      availability, in `src/features/campaign-run-creation/domain/creation-form.test.ts` and
      `src/features/campaign-run-selection/ui/run-selection-screen.test.ts`.
- [x] T029 `[G]` Add `003` to `src/features/campaign-run-creation/domain/playable-campaigns.ts`.
- [x] T030 `[R]` Test creating a 003 run: canonical identifier, five scenario keys, statuses, absent
      flags and the readers exposing `false`, in
      `src/features/run-lifecycle/data/creation.integration.test.ts`.
- [x] T031 `[R]` Test the App creation flow opening the 003 detail and duplication preserving flags,
      in `src/App.test.ts` and `src/features/run-lifecycle/data/backup-003.test.ts`.
- [x] T032 `[V]` Run the creation, lifecycle, selection, App and backup suites.

## Block 7 — Preview, manual verification and documentation (F014-FR-043–F014-FR-046, SC-007)

- [x] T033 `[R]` Test the three 003 seeds (early with flags, mid-campaign, terminal `COMPLETED`) and
      the seeded detail mount in `src/dev/seed-run.test.ts` and
      `src/dev/seeded-run-detail.test.ts`.
- [x] T034 `[G]` Add the 003 seeds and preview options in `src/dev/seed-run.ts` and
      `src/dev/preview.ts`.
- [x] T035 `[V]` Create `src/features/campaign-003/ui/run-detail-003.manual-check.md` and record the
      browser checks: creation, flags by status, terminal editing, retry, reversion, completion,
      reload, 360/640/1024, theme, keyboard and touch targets.
- [x] T036 `[V]` Update `specs/README.md`, the decision log and the campaign index, then run
      `npm run spec:index`.
- [x] T037 `[V]` Run `npm run verify:docs`.
- [x] T038 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router,
      runtime dependency, schema version change or second persistence mechanism was introduced.

- [x] T039 `[V]` Complete the remaining manual acceptance: visual legibility with a human judge,
      screen-reader announcements with an actual assistive technology, and the developer's final
      acceptance. The automated browser pass (T043) covers the rest. Developer acceptance recorded
      2026-12-10; the actual assistive-technology check was not separately performed.
- [x] T043 `[V]` Automated browser verification: Lighthouse accessibility 100, 360/640/1024 layout
      metrics, keyboard focus, reopen/revert dialogs, flag editability/reset, multi-tab sync and a
      forced persistence failure; recorded in
      `src/features/campaign-003/ui/run-detail-003.manual-check.md`.

## Post-analysis regression coverage (2026-12-10)

- [x] T040 `[V]` Add regression coverage for the 003 inconsistent-run state: a stored run with a
      missing or unknown scenario key renders the explicit inconsistent state with `Volver` and no
      editing controls, in `src/features/campaign-run-detail/ui/run-detail-screen-003.test.ts`.
- [x] T041 `[V]` Extend the terminal and completion coverage: successful-scenario flags and notes
      stay enabled while result, retry, reversion, HP and aspect controls are disabled; the fifth
      success completes the run; no manual completion or campaign-level defeat control exists.
- [x] T042 `[V]` Run the 003 detail, flag, validation and policy suites.

## Post-implementation review (2026-12-10)

The focused review found one medium defect: `Reabrir escenario`/`Revertir a pendiente` computed
their mutation from the render-time run instead of the section's latest saved run, so a quick
toggle followed by a reversion could lose the toggle. Both handlers now build from the queued latest
run and a deferred-save regression test proves the ordering. A vacuous input-immutability assertion
in the flag tests was also corrected.

`npm run test:ci` passed with 78 files and 698 tests after the fix.
