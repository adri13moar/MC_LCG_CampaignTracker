# TDD Tasks — Spec 039

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the
acceptance scenarios and FRs in `spec.md`. Check items only after the corresponding test/command
has actually run.

Note: T030–T031 passed in the implementation run; T032 is the manual browser
check.

## Block 1 — Shared two-step dialog (F039-FR-001–013)

- [x] T001 `[R]` Extend `src/features/campaign-run-detail/ui/scenario-success-dialog.test.ts`:
  with a reward renderer supplied, the dialog opens on step 1 with the heading
  `Registro del escenario`, the option body, the ending-HP fields when provided, and the footer
  `Cancelar` / `Continuar`; the reward region is not rendered yet.
- [x] T002 `[R]` Add failing tests for `Continuar` gating: invalid ending HP, external block and
  campaign `validate` message keep step 1 open with the existing Spanish message and save nothing;
  a valid draft advances to step 2 with the heading `Recompensas del escenario`, the reward region
  and the footer `Cancelar` / `Atrás` / `Superado`.
- [x] T003 `[R]` Add failing tests for navigation and dismissal: `Atrás` returns to step 1 with the
  draft preserved, `Cancelar` and Escape discard at both steps, a campaign without a reward
  renderer keeps the single-step `Cancelar` / `Superado`, and a scenario whose step 1 has no
  control opens on step 2 without `Atrás`.
- [x] T004 `[R]` Add failing tests for the reward draft and save path: a reward edit calls only the
  draft handler (no repository write or notification), `Superado` persists once through the
  existing confirm callback, and a failed save shows the error state and removes the dialog.
- [x] T005 `[G]` Implement the step state, inputs/rewards regions, footer actions, `Continuar`
  gating and focus handling in `scenario-success-dialog.ts`.
- [x] T006 `[G]` Add token-only styles for the step headings, reward list and three-action footer in
  `scenario-success-dialog.css`.
- [x] T007 `[V]` Run the dialog suite and confirm every 029 dialog test still passes.

## Block 2 — Registry and run-detail wiring (F039-FR-014, 015, 031–033)

- [x] T008 `[R]` Extend `campaign-detail-registry.test.ts`: `appendScenarioRewards` and
  `appendScenarioRewardsSummary` exist for campaign 001, are absent for a campaign without reward
  content, and an unknown campaign id still returns `undefined`.
- [x] T009 `[R]` Extend `run-detail-screen.test.ts`: the dialog receives the section reward renderer,
  a `SUCCESSFUL` row contains `[data-role="scenario-rewards-summary"]`, a `CURRENT`/`PENDING` row
  does not, and a campaign 002 scenario still renders the single-step dialog.
- [x] T010 `[G]` Add the two hooks to `CampaignDetailSection`, wire the 001 extension, and pass them
  through `run-detail-screen.ts`.
- [x] T011 `[V]` Run the registry and run-detail suites.

## Block 3 — Campaign 001 reward catalogue and instructions (F039-FR-016–021, 030)

- [x] T012 `[R]` Add `src/features/campaign-001/data/scenario-rewards.test.ts`: Scenarios 1–5 have
  their base entries; Expert entries appear only for `EXPERT`; Scenario 4 switches between the
  prison-defeated and prison-in-play entries; Scenario 5 includes the engaged-player and
  campaign-loss entries in Expert; dynamic text lists engaged players, hero-mode players and
  removed allies; every entry id maps to a row of the campaign 001 "Scenario Rewards" table.
- [x] T013 `[G]` Implement the Spanish reward catalogue with applicability predicates and text
  builders in `src/features/campaign-001/data/scenario-rewards.ts`.
- [x] T014 `[R]` Add `src/features/campaign-001/ui/scenario-rewards.test.ts` for the read-only
  reward step: one `[data-role="scenario-reward"]` per applicable entry, no entry for a Normal run
  that is Expert-only, and the Spanish text rendered as text (no HTML injection).
- [x] T015 `[G]` Implement the instruction part of `appendScenarioRewards` in
  `src/features/campaign-001/ui/scenario-rewards.ts`.
- [x] T016 `[V]` Run the 001 reward data and UI suites.

## Block 4 — Campaign 001 upgrade choices and player panel (F039-FR-016, 017, 022–027)

- [x] T017 `[R]` Add failing tests in `src/features/campaign-001/domain/upgrades.test.ts` for a
  pure reward-selection helper: assigns a unique TECHNOLOGY or BASIC (tier `BASIC`) upgrade to one
  player, rejects an option held by another player, accepts `undefined` as no selection, and
  ignores unknown players.
- [x] T018 `[G]` Implement the pure helper in `src/features/campaign-001/domain/upgrades.ts`.
- [x] T019 `[R]` Extend `scenario-rewards.test.ts`: Scenario 1 and 2 render one select per eligible
  player plus `Sin selección`, taken options are not offered to another player, selecting updates
  the draft through the handler, and in Expert a player with resolved HP `0` has no select and is
  named in the entry.
- [x] T020 `[G]` Implement the choice controls in the 001 reward renderer using the domain helper.
- [x] T021 `[R]` Extend `decision-controls.test.ts` and `campaign-001-ui.test.ts`: after Scenario 1/2
  success no new draft opens, the panel shows the recorded upgrade read-only, and a run with a
  legacy open draft still renders its select and can resolve it.
- [x] T022 `[G]` Make the panel upgrade control read-only unless a legacy draft exists and remove
  the `openDraftAfterSuccess` call from the campaign 001 submit path.
- [x] T023 `[V]` Run the 001 domain, UI and run-detail suites.

## Block 5 — Campaign 001 reward summary and reversion (F039-FR-014, 015, 028, 029)

- [x] T024 `[R]` Add failing tests for the 001 reward summary: entries per scenario, chosen upgrade names per player, `Sin selección` for a skipped player,
  Expert-only gating, prison branches, no block on `PENDING`, and no editable control inside the
  summary.
- [x] T025 `[G]` Implement `appendScenarioRewardsSummary` in the 001 reward renderer.
- [x] T026 `[R]` Add failing reversion tests: revert to `CURRENT` reopens step 2 pre-filled with the
  stored upgrades, revert to `PENDING` resets the 001 fields per the existing rules.
- [x] T027 `[V]` Run the 001 summary and reversion suites.

## Block 6 — Documentation and validation (F039-FR-030–034)

- [x] T028 `[V]` Amend `specs/029-scenario-success-modal/spec.md` (step contract),
  `specs/campaigns/001-the-rise-of-red-skull/spec.md` (rewards FR references),
  `data_spec.md` and `visual_spec.md`, and the 005/006 feature specs.
- [x] T029 `[V]` Create `specs/decisions-2026-12-21-scenario-rewards.md` with D-189–D-191 and add
  the `039-scenario-rewards/` row to `specs/README.md`.
- [x] T030 `[V]` Run `npm run verify:docs`.
- [x] T031 `[V]` Run `npm run build`, `npm run lint` and `npm run test:ci`, and confirm no runtime
  dependency, schema version or backup-format change was introduced.
- [ ] T032 `[V]` Manual browser check at mobile and desktop widths recorded in the feature notes:
  two-step flow, `Atrás`, cancel, defeated exclusion, summary, reversion and a 002 single-step
  regression.

## Block 7 — Amendment D-192: reward copy limited to decisions (F039-FR-016–022, 034–036)

- [x] T033 `[R]` Update `src/features/campaign-001/data/scenario-rewards.test.ts`: Scenario 1 only
  exposes `scenario1-tech-upgrade`, Scenario 2 only `scenario2-basic-upgrade`, Scenarios 3 and 4
  return an empty list on Normal and Expert, Scenario 5 keeps `scenario5-campaign-victory` plus the
  Expert-only `scenario5-engaged-encounter-card`, and no entry asks the player to record a value
  already captured in step 1.
- [x] T034 `[R]` Update `src/features/campaign-001/ui/scenario-rewards.test.ts` for the trimmed
  catalogue: only the upgrade choice entries render controls and text, and no experimental-weapon,
  delay-counter, rescued-ally, engaged-player, removed-ally, superior-upgrade or Expert Health line
  appears. Confirmed `src/features/campaign-001/ui/campaign-001-ui.test.ts` has no assertions tied
  to the removed entries, so it needed no change.
- [x] T035 `[R]` Extend `src/features/campaign-run-detail/ui/campaign-detail-registry.test.ts` and
  `run-detail-screen.test.ts`: the campaign 001 section reports `hasScenarioRewards` false for
  Scenarios 3 and 4 and true for Scenarios 1, 2 and 5; the Scenarios 3 and 4 success dialog keeps
  the single-step `Cancelar` / `Superado` layout with no reward step.
- [x] T036 `[G]` Trim the campaign 001 reward catalogue in
  `src/features/campaign-001/data/scenario-rewards.ts` to the D-192 entries and delete the unused
  helpers.
- [x] T037 `[G]` Add the optional `hasScenarioRewards` hook to `CampaignDetailSection`, implement it
  in the campaign 001 extension and pass `renderRewards` from `run-detail-screen.ts` only when the
  scenario has reward content.
- [x] T038 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint` and `npm run verify:docs`.
