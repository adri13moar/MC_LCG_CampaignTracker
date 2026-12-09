# TDD Tasks — Spec 011

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`.

## Block 1 — Fields, catalogs and derived reputation (F011-FR-001–F011-FR-008, F011-FR-013, F011-FR-059)

- [ ] T001 `[R]` Test the optional campaign 004 run, player and scenario fields, their defaults and the additive typing with missing and complete data in `src/features/campaign-004/domain/run-fields.test.ts`.
- [ ] T002 `[G]` Implement `src/features/campaign-004/domain/run-fields.ts` and extend the common run and player types with the optional fields.
- [ ] T003 `[R]` Test catalog order and labels: five community service cards, six Osborn Tech attachments, six Sinister Assault villains and the sixteen advantage/handicap milestone entries with their levels and Spanish texts in `src/features/campaign-004/data/catalogs.test.ts`.
- [ ] T004 `[G]` Implement `src/features/campaign-004/data/catalogs.ts` from the source JSON files.
- [ ] T005 `[R]` Test the calculator total, the derived track from scenarios 1–4, the exclusion of scenario 5 and non-successful scenarios, the 25 cap and the actual-sum display in `src/features/campaign-004/domain/reputation.test.ts`.
- [ ] T006 `[R]` Test that campaign 001 fields and runs never contribute to or consume the campaign 004 track.
- [ ] T007 `[G]` Implement the derived reputation, calculator total and cap in `src/features/campaign-004/domain/reputation.ts`.
- [ ] T008 `[V]` Run the campaign 001 and feature 010 domain suites and confirm no behavior change.

## Block 2 — Calculator, community service and scenario assets (F011-FR-009–F011-FR-019, F011-FR-030–F011-FR-034, F011-FR-053–F011-FR-055)

- [ ] T009 `[R]` Test victory point validation, the five condition boxes, editability by status, absent-field defaults and the complete-default first write.
- [ ] T010 `[G]` Implement the calculator controls and their validation in `src/features/campaign-004/ui/scenario-controls.ts`.
- [ ] T011 `[R]` Test community service availability, uniqueness across scenarios 1–4, clearing, random selection, catalog failure and locking.
- [ ] T012 `[G]` Implement `src/features/campaign-004/domain/community-service.ts` and its dropdown and `Aleatorio` wiring.
- [ ] T013 `[R]` Test Waking Nightmare input validation, status locking and the derived threat visibility rule.
- [ ] T014 `[G]` Implement the Waking Nightmare field and the read-only scenario 4 threat display.
- [ ] T015 `[R]` Test Last Ones Standing add, remove, six-villain limit, duplicate rejection, locking and scenario 5 inheritance.
- [ ] T016 `[G]` Implement the Last Ones Standing editor and the scenario 5 inherited list.
- [ ] T017 `[R]` Test the final score proposal, clamp, fractional rejection, optional persistence, clearing and exclusion from the track.
- [ ] T018 `[G]` Implement `src/features/campaign-004/domain/scenario-assets.ts` and the final score control.
- [ ] T019 `[R]` Test that every valid calculator, community, asset and final score change is persisted immediately and that a failed write keeps the previous state.
- [ ] T020 `[V]` Run the campaign 004 domain and control suites and confirm the track is unchanged until a scenario succeeds.

## Block 3 — Milestones, Osborn Tech and S.H.I.E.L.D. Tech (F011-FR-020–F011-FR-029, F011-FR-035–F011-FR-044)

- [ ] T021 `[R]` Test every milestone level, informational effects, multi-threshold crossings in one mutation, same-value mutations and ascending event order in `src/features/campaign-004/domain/reputation.test.ts`.
- [ ] T022 `[R]` Test upward unlock and downward reversal for the aspect card, planning ahead card, upgrade flag, S.H.I.E.L.D. Tech removal and Osborn Tech removal, including the warning payload.
- [ ] T023 `[G]` Implement milestone evaluation, side effects and reversal in `src/features/campaign-004/domain/reputation.ts`.
- [ ] T024 `[R]` Test the accessible dialog content, focus, Escape, close action, informational marker and warning mode in `src/features/campaign-004/ui/milestone-dialog.test.ts`.
- [ ] T025 `[G]` Implement `src/features/campaign-004/ui/milestone-dialog.ts` and the track widget in `src/features/campaign-004/ui/reputation-track.ts`.
- [ ] T026 `[R]` Test Osborn Tech pending order, lowest-pending-first presentation, deferral, random recording, reroll, catalog failure, descending removal and preservation across terminal states in `src/features/campaign-004/domain/osborn-tech.test.ts`.
- [ ] T027 `[G]` Implement `src/features/campaign-004/domain/osborn-tech.ts` and its controls.
- [ ] T028 `[R]` Test level 1 availability, persistent badge after reload and explicit decline, level 13 upgrade, below-1 removal, card added at level 13 or more, campaign reopen and terminal read-only against the feature 009 assistant.
- [ ] T029 `[G]` Mount the feature 009 assistant in `src/features/campaign-004/ui/campaign-004-reputation.ts` and re-render it after track changes and tab sync.
- [ ] T030 `[V]` Run the feature 009 suite and the new milestone suite and confirm one calculation owner per rule.

## Block 4 — Frontier, retry and persistence (F011-FR-045–F011-FR-052, F011-FR-056–F011-FR-059)

- [ ] T031 `[R]` Test that only the last successful scenario offers reset, the campaign data and `endingHp` cleared by reset, the demotion and clearing of a later current scenario and the repeated reset frontier.
- [ ] T032 `[R]` Test `Empezar` on the first pending scenario when no scenario is current, and the resulting final score proposal for scenario 5.
- [ ] T033 `[R]` Test retry clearing of calculator, community card, Waking Nightmare, Last Ones Standing and final score before the replay starts, and the derived track after the transition.
- [ ] T034 `[R]` Test campaign reopen, terminal read-only state, tab-sync re-render without dialogs, duplication, export and import validation.
- [ ] T035 `[G]` Implement `src/features/campaign-004/domain/frontier.ts` and the retry wrapper.
- [ ] T036 `[G]` Integrate the frontier, retry and read-only behavior into the feature 010 screen dispatch with one save per mutation.
- [ ] T037 `[G]` Implement `src/features/campaign-004/domain/validation.ts` and wire it into the backup codec without changing the format or version.
- [ ] T038 `[G]` Implement the player asset fields and Osborn Tech controls in `src/features/campaign-004/ui/player-assets.ts`.
- [ ] T039 `[V]` Run the shared detail, lifecycle and backup suites and confirm 001, 009 and 010 remain green.

## Block 5 — Preview, manual verification and documentation (F011-FR-060–F011-FR-063)

- [ ] T040 `[R]` Test the campaign 004 reputation seed and the preview option wiring with in-memory doubles in `src/dev/seed-run.test.ts` and `src/dev/seeded-run-detail.test.ts`.
- [ ] T041 `[G]` Add the reputation demo seed and preview option using the persisted repository in `src/dev/seed-run.ts` and `src/dev/preview.ts`.
- [ ] T042 `[V]` Manually verify the track, milestone dialog, calculator, community service, assets, Osborn Tech and S.H.I.E.L.D. Tech assistant for the demo.
- [ ] T043 `[V]` Manually verify 360, 640 and 1024 pixels, keyboard focus, modal focus restoration and touch targets.
- [ ] T044 `[V]` Manually verify reload persistence, tab synchronization, the frontier actions and the terminal states.
- [ ] T045 `[V]` Confirm `preview.html` remains outside the production entry point and the service worker behavior is unchanged.
- [ ] T046 `[V]` Add the feature 011 row and the new decisions log to `specs/README.md`, register D-41 to D-47 for campaign 004 in `specs/campaigns/campaign-index.json` and update the feature 010 retry hand-off.
- [ ] T047 `[V]` Run `npm run spec:index` and `npm run verify:docs`.
- [ ] T048 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no router, URL state, runtime dependency or second persistence mechanism was introduced.
