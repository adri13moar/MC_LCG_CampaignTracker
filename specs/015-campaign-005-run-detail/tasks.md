# TDD Tasks — Spec 015

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Contract, roles and import validation (F015-FR-007, F015-FR-020–F015-FR-026, F015-FR-047–F015-FR-048)

- [x] T001 `[R]` Test the five scenario keys, order and labels, registry lookup and import typing in `src/features/campaign-005/domain/scenarios.test.ts`.
- [x] T002 `[G]` Implement `scenarios.ts` and the `005` registry entry; move unsupported fixtures to campaign `007`.
- [x] T003 `[R]` Test the role catalog (four roles, Spanish names, aspects, five cards each), role selection, aspect copying, uniqueness and upgrade reset in `src/features/campaign-005/domain/roles.test.ts`.
- [x] T004 `[G]` Implement `src/features/campaign-005/domain/roles.ts`.
- [x] T005 `[R]` Test optional field readers/defaults for roles, defeats, Future Past, Jubilee and allies in `src/features/campaign-005/domain/run-fields.test.ts`.
- [x] T006 `[G]` Implement `run-fields.ts` and extend the run/player types.
- [x] T007 `[R]` Test import validation for roles, upgrades, Future Past, Jubilee, allies and other-campaign no-op in `src/features/campaign-005/domain/validation.test.ts`.
- [x] T008 `[G]` Implement `validation.ts` and register it in `src/features/run-lifecycle/data/backup-codec.ts`.
- [x] T009 `[R]` Test the backup round trip, invalid-role discard, extra-field preservation and duplication in `src/features/run-lifecycle/data/backup-005.test.ts`.
- [x] T010 `[V]` Run the block suites and confirm 001–004 remain green.

## Block 2 — Upgrades, Future Past, Jubilee and allies (F015-FR-027–F015-FR-043)

- [x] T011 `[R]` Test upgrade gating (previous defeat, scenario 1 unconditional), editability by status, per-scenario persistence, uniqueness and random selection with a deterministic RNG in `src/features/campaign-005/domain/upgrades.test.ts`.
- [x] T012 `[G]` Implement `upgrades.ts`.
- [x] T013 `[R]` Test Future Past availability, uniqueness, assignment, victory flags and the completeness summary in `src/features/campaign-005/domain/future-past.test.ts`.
- [x] T014 `[G]` Implement `future-past.ts`.
- [x] T015 `[R]` Test Jubilee independence, 3→4 cascade, locks, stored-value preservation and restoration in `src/features/campaign-005/domain/jubilee.test.ts`.
- [x] T016 `[G]` Implement `jubilee.ts`.
- [x] T017 `[R]` Test captured-ally selection, the trimmed note and scenario defeat gating in `src/features/campaign-005/domain/captured-allies.test.ts`.
- [x] T018 `[G]` Implement `captured-allies.ts` and the defeat-flag helpers.
- [x] T019 `[V]` Run the block suites.

## Block 3 — Section UI (F015-FR-020–F015-FR-043, F015-FR-049)

- [x] T020 `[R]` Test role select/aspects/uniqueness, the scenario 1 success block and terminal locking in `src/features/campaign-005/ui/campaign-005-section.test.ts`.
- [x] T021 `[R]` Test upgrade checkboxes, gating, random selection and disabled states.
- [x] T022 `[R]` Test defeat flags, Future Past dropdowns/victory flags, Jubilee cascade and captured allies.
- [x] T023 `[R]` Test serialized saves and the failed-save drop.
- [x] T024 `[G]` Implement `campaign-005-section.ts`, `campaign-005.css` and the `main.ts` import.
- [x] T025 `[V]` Run the section suite and token checks.

## Block 4 — Detail integration (F015-FR-001–F015-FR-019)

- [x] T026 `[R]` Test entry/render/no mutation, unsupported/inconsistent states, persistence, failed writes and tab sync in `src/features/campaign-run-detail/ui/run-detail-screen-005.test.ts`.
- [x] T027 `[R]` Test the role success block, Expert `LOST`, no Normal defeat, no retry and terminal read-only.
- [x] T028 `[G]` Integrate the section, player/scenario hooks, success block and result branch in `run-detail-screen.ts`.
- [x] T029 `[V]` Run the 005 and 001–004 detail suites.

## Block 5 — Playability, creation and import (F015-FR-044–F015-FR-048)

- [x] T030 `[R]` Test the playable set, availability, canonical creation, five scenarios, empty defaults and App navigation.
- [x] T031 `[G]` Add `005` to the playable set and update fixtures.
- [x] T032 `[R]` Test duplication and backup preservation in the integration suites.
- [x] T033 `[V]` Run creation, selection, App and backup suites.

## Block 6 — Preview, manual verification and docs (F015-FR-049–F015-FR-050)

- [x] T034 `[R]` Test the three 005 seeds and the seeded detail mount.
- [x] T035 `[G]` Add the seeds and preview options.
- [x] T036 `[V]` Record the browser checklist in `src/features/campaign-005/ui/run-detail-005.manual-check.md`.
- [x] T037 `[V]` Update `specs/README.md`, the decision log and the campaign index; run `spec:index`.
- [x] T038 `[V]` Run `verify:docs`, `build`, `lint` and `test:ci`, and confirm no router/dependency/schema change.

- [ ] T039 `[V]` Complete the manual visual and accessibility pass: role uniqueness filtering,
      upgrade gating and random selection, Future Past completeness, Jubilee restoration, captured
      allies, the Expert defeat in a real browser, keyboard focus, screen reader, a forced save
      failure and multi-tab synchronization; record the developer's acceptance. The runtime pass
      (T036) covers creation, the role block, role/aspects, locking, an upgrade, Future Past,
      victory flags, the Jubilee cascade and the 360 px layout.

## Post-implementation review (2026-12-10)

The focused review found no rule defect. Low-severity hardening was applied: the upgrade unlock
predicate no longer treats scenario 0 as unconditional, and tests cover the role requirement after
scenario 1, the Jubilee in-play lock and the side-scheme state.
