# Implementation Plan — Spec 039

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Screens are plain DOM
factories; tests use Vitest + jsdom and are co-located with their source. The shared success
dialog (`src/features/campaign-run-detail/ui/scenario-success-dialog.ts`) already owns an
in-memory `CampaignRun` draft, focus handling, Escape/cancel dismissal and a single confirm
callback. Campaign content reaches it through `CampaignDetailSection` in
`src/features/campaign-run-detail/ui/campaign-detail-registry.ts`, and `run-detail-screen.ts`
opens it from a `CURRENT` row.

This feature adds a second, reward step to that dialog, extends the section contract with reward
renderers, and implements the campaign 001 reward content. Campaign 001's TECHNOLOGY and basic
ALTERATION upgrade choices move from the player-panel draft into the reward step. No persisted
field, IndexedDB schema or backup format changes: reward choices write the existing
`player.techUpgrade` / `player.basicUpgrade` fields in the same draft that is already saved once.

### Constitution check

PASS. Reward content is supplied per campaign through the existing registry contract, so shared
code does not branch on campaign identifiers (Open/Closed). The new 001 uniqueness helper is a pure
domain function returning the next run; it performs no DOM or persistence work (Dependency
Inversion). The dialog and reward renderer stay in the UI layer and depend on section contracts.
No dependency is added, the persistence layer is untouched, strict TypeScript and test-first
delivery are kept, player-facing text is European Spanish and technical documents stay English.

1. **Dialog step model** (`F039-FR-001–013`): keep one `draft` and one `confirm` path. Compute the
   available steps at open: step 1 always exists; step 2 exists only when the caller supplies a
   `renderRewards` callback. Render step 1 into `[data-role="scenario-success-inputs"]`, including
   ending-HP fields and the existing options body. After rendering, if step 1 has no control and
   step 2 exists, start on step 2 and omit `Atrás`.
2. **Footer actions** (`F039-FR-002, 005, 008`): `Cancelar` is present in every step;
   `Continuar` (`data-action="next-step"`) replaces `Superado` on step 1; `Atrás`
   (`data-action="previous-step"`) and `Superado` (`data-action="confirm-success"`) appear on step
   2. Single-step mode keeps today's `Cancelar` / `Superado`.
3. **Step-1 gating** (`F039-FR-003–004`): on `Continuar`, resolve the ending-HP raw inputs into the
   draft (updating each player's `currentHp`), then evaluate the external block and the campaign
   `validate` callback. Any message keeps step 1 open and is shown in the shared message container.
   This is the same validation the single-step confirm performs today.
4. **Reward rendering** (`F039-FR-005, 011`): `renderRewards(container, draft, handlers)` runs into
   `[data-role="scenario-success-rewards"]`; edits call the existing `apply(nextRun)` handler, which
   replaces the draft and re-renders the reward step with focus restoration. No persistence or run
   detail notification happens before `Superado`.
5. **Registry contract** (`F039-FR-014, 015`): `CampaignDetailSection` gains
   `appendScenarioRewards?(container, run, scenarioKey, handlers)` and
   `appendScenarioRewardsSummary?(container, run, scenarioKey)`. Two narrow hooks keep the modal
   editor and the read-only row summary separate. `run-detail-screen.ts` passes the first to the
   dialog and renders the second inside the existing `SUCCESSFUL` summary block as
   `[data-role="scenario-rewards-summary"]`.
6. **Campaign 001 reward content** (`F039-FR-016–021, 030, 035, 036`, D-192): a static Spanish
   catalogue in `src/features/campaign-001/data/scenario-rewards.ts` holds only the entries that
   need a player decision or a manual tabletop step: the Scenario 1 TECHNOLOGY choice, the
   Scenario 2 basic ALTERATION choice, the Scenario 5 campaign conclusion and the Scenario 5 Expert
   encounter-card notice. Each entry carries `id`, an applicability predicate, a text builder and an
   optional choice kind (`TECH_UPGRADE` / `BASIC_UPGRADE`). Scenarios 3 and 4 have no entries, so
   the section reports no reward content for them and the dialog stays single-step. No rule is added
   in the UI module.
7. **001 upgrade choices** (`F039-FR-016, 017, 022–027`): a pure helper in
   `src/features/campaign-001/domain/upgrades.ts` applies an optional, unique per-player selection to
   `techUpgrade` or `basicUpgrade` (BASIC tier) on the draft. The reward UI renders one select per
   eligible player plus `Sin selección`; options already taken by another player are not offered.
   In Expert, a player whose resolved `currentHp` is `0` is excluded and named in the entry. The
   existing post-success `openDraftAfterSuccess` call is removed from the 001 submit path;
   `appendPlayerControls` keeps the draft select only while a legacy draft exists and otherwise
   shows the recorded value read-only.
8. **Summary and reversion** (`F039-FR-014, 015, 028, 029`): the summary renderer walks the same
   catalogue against the stored run; choice entries list `{player}: {Spanish upgrade name}` or
   `Sin selección`, instruction entries render their text. Reverting to `CURRENT` preserves the
   stored fields and the modal pre-fills them; reverting to `PENDING` keeps the existing 001
   reversion resets.
9. **Tests** (`F039-FR-001–034`): extend the dialog suite for step transitions, gating, focus,
   cancel and save failure; extend run-detail tests for the reward hook and summary; add 001 data
   tests for every scenario/condition and 001 UI tests for choices, defeated exclusion, uniqueness,
   legacy drafts, summary and reversion. Existing campaigns 002–008 must stay green without changes.

## 2. File layout

- Shared dialog and flow:
  - `src/features/campaign-run-detail/ui/scenario-success-dialog.ts` — step state, inputs and
    rewards regions, footer actions, Continuar gating.
  - `src/features/campaign-run-detail/ui/scenario-success-dialog.test.ts` — step, gating, focus,
    draft, cancel and save-failure behavior.
  - `src/features/campaign-run-detail/ui/scenario-success-dialog.css` — step headings, reward
    list and multi-action footer with existing tokens.
  - `src/features/campaign-run-detail/ui/scenario-success-test-helpers.ts` — open/confirm helpers
    used by run-detail tests.
  - `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` and `.test.ts` — reward
    hooks and 001 wiring.
  - `src/features/campaign-run-detail/ui/run-detail-screen.ts` and its test suites — reward
    renderer pass-through, `scenario-rewards-summary`, no behavior change for 002–008.
- Campaign 001:
  - `src/features/campaign-001/data/scenario-rewards.ts` and `.test.ts` — reward catalogue per
    scenario, conditions and Spanish text builders.
  - `src/features/campaign-001/ui/scenario-rewards.ts` and `.test.ts` — reward step and summary
    renderers, upgrade selects and notices.
  - `src/features/campaign-001/domain/upgrades.ts` and `.test.ts` — pure reward upgrade selection
    (uniqueness, optional value, BASIC tier).
  - `src/features/campaign-001/ui/decision-controls.ts` and `.test.ts` — player panel shows
    recorded upgrades read-only; legacy drafts still editable.
  - `src/features/campaign-001/ui/campaign-001-ui.test.ts` — integration assertions for the 001
    reward step, panel, summary and reversion.
- Documentation:
  - `specs/039-scenario-rewards/spec.md`, `plan.md`, `tasks.md`.
  - `specs/decisions-2026-12-21-scenario-rewards.md`.
  - Amendments in `specs/029-scenario-success-modal/spec.md`,
    `specs/campaigns/001-the-rise-of-red-skull/spec.md`,
    `specs/campaigns/001-the-rise-of-red-skull/data_spec.md`,
    `specs/campaigns/001-the-rise-of-red-skull/visual_spec.md`,
    `specs/005-campaign-run-detail/spec.md`, `specs/006-campaign-001-decisions/spec.md` and
    `specs/README.md`.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Shared two-step dialog

- Test step composition for a campaign with rewards: step 1 heading/controls/footer, `Continuar`
  gating by ending HP, external block and validation, step 2 heading/rewards/footer, `Atrás`
  preserving the draft, `Cancelar`/Escape at both steps, no-step-2 campaigns, and step-1-empty
  scenarios starting on step 2.
- Implement the step state, regions and actions in the dialog; keep the single-step behavior
  byte-for-byte compatible for campaigns without `renderRewards`.

### Block 2 — Registry and run-detail wiring

- Test the two new section hooks across at least two campaigns and an unknown campaign id (absent
  hook), and the reward summary container on `SUCCESSFUL` rows.
- Implement the contract properties and wire `run-detail-screen` to pass `appendScenarioRewards`
  to the dialog and `appendScenarioRewardsSummary` to the row.

### Block 3 — Campaign 001 reward content

- Test the catalogue for Scenarios 1–5: base entries, Expert-only entries, Scenario 4 prison
  branches, Scenario 5 engaged-player and campaign-loss entries, and dynamic text from run data.
- Implement the catalogue and the read-only part of the renderer with `data-role="scenario-reward"`
  entries.

### Block 4 — Campaign 001 upgrade choices

- Test the pure selection helper (unique, optional, BASIC tier, unknown player/no-op) and the
  renderer (per-player selects, no duplicate options, `Sin selección`, Expert defeated exclusion,
  no controls for defeated players).
- Test the player panel: no new draft opens after Scenario 1/2 success, recorded values are
  read-only, legacy open drafts still resolve.
- Implement the helper, the choice controls and the panel change; remove the post-success 001
  draft opening.

### Block 5 — Summary and reversion

- Test the reward summary for every scenario, chosen upgrade values, `Sin selección`, Expert
  gating, prison branches, absence after revert to `PENDING` and pre-filled step 2 after revert to
  `CURRENT`.
- Implement the summary renderer and verify reversion behavior end to end.

### Block 6 — Documentation and validation

- Amend the dependent specs, add the decision log and the README feature row.
- Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-189 | The dialog keeps one draft and one save across two steps (`inputs` → `rewards`). |
| D-190 | The same 001 catalogue feeds the modal reward step and the `SUCCESSFUL` reward summary. |
| D-191 | 001 upgrade choices are applied in the reward step through a pure domain helper; the panel becomes read-only except for legacy drafts. |

## 5. Risks and mitigations

- **Step re-render losing focus or duplicating listeners.** Re-render only the active step body from
  the updated draft, bind listeners on newly created controls, and restore focus by control
  identity as the dialog already does for option edits. Tests edit two choices in a row.
- **Ending-HP resolution timing.** The defeated-player exclusion needs the resolved HP before step
  2 renders. Resolve the raw inputs into the draft on `Continuar` and keep the existing resolution
  on final confirm (idempotent). Tests cover invalid, capped and zero HP.
- **Legacy upgrade drafts.** Removing the post-success draft opening must not strand runs persisted
  with an open draft. The panel keeps the draft select while `run.drafts` has an unresolved entry;
  tests use a legacy fixture.
- **Reward text drifting from the rulebook.** The catalogue is derived from the campaign 001
  "Scenario Rewards" table and the Spanish rulebook; a data test asserts one entry per table row
  behavior and no entry without a source. Any new rule requires a spec change first.
- **Summary noise and condition drift.** Modal and summary share the catalogue; tests assert the
  same entry ids on both surfaces for the same run, and Expert/prison conditions on each.
- **Single-step regression for campaigns 002–008.** The two-step mode is opt-in through
  `renderRewards`; their existing dialog and run-detail suites must pass unchanged.
- **Panel behavior change for 001.** The draft-to-read-only move touches existing 001 tests;
  migrate them explicitly and keep reversion semantics covered.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, campaign data and generated
  index.
- `npm run build` — strict TypeScript and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new dialog, registry, 001 data/UI/domain
  suites and the unchanged 002–008 suites.
- Manual browser check at mobile and desktop widths: open a 001 scenario, complete step 1, review
  rewards, change an upgrade, go `Atrás` and forward, confirm, inspect the row summary, revert to
  `CURRENT` and `PENDING`, and verify a 002 scenario keeps its single-step dialog.
