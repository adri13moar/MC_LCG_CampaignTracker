# Implementation Plan — Spec 011

## 1. Technical approach

1. **Campaign 004 data contract first.** Add an additive, optional campaign 004 field module
   (players, scenarios, campaign-level Osborn Tech) and extend the common run and player types
   the same way campaign 001 already does. Every field stays optional so older runs remain
   valid, and a dedicated validator covers shapes, ranges, uniqueness and catalog membership for
   backup import.
2. **Pure domain before UI.** Implement the calculator totals, the derived track, milestone
   crossing and reversal, community service availability, Waking Nightmare, Last Ones Standing,
   Osborn Tech thresholds and the final score as pure functions over a `CampaignRun`. The UI
   only collects values, calls these functions and persists the returned run once per mutation.
3. **One mutation, one save, one event list.** A domain mutation returns the next run plus the
   milestone events produced by the changed track. The screen persists the next run with the
   existing repository and then opens the dialog from the event list. Loading, re-rendering and
   tab sync derive the track without producing events or rewriting milestone fields.
4. **Extend the feature 010 screen, do not fork it.** Feature 010 dispatches campaign 004 to its
   own section builder. Feature 011 adds the reputation section, per-scenario campaign controls,
   the player asset fields and the frontier actions to that builder, and mounts the feature 009
   assistant from the same place. The shared detail screen keeps ownership of lifecycle, read
   mode, notes, aspects, hit points and tab sync.
5. **Frontier actions as explicit transitions.** Only the last `SUCCESSFUL` scenario offers
   `Reiniciar escenario`; it returns that scenario to `PENDING`, and a later `CURRENT` scenario is
   demoted to `PENDING` and stripped of its campaign 004 data in the same action, so only one
   scenario is ever active. When no scenario is `CURRENT`, the first `PENDING` scenario offers
   `Empezar`. Each action returns a complete next run, so the persistence and tab-sync paths stay
   identical to the result actions.
6. **Retry clears campaign data at the transition.** Feature 011 wraps the feature 010 retry
   action for campaign 004: `FAILED` to `CURRENT` resets the scenario calculator, community
   service card, Waking Nightmare count, Last Ones Standing list and final score before the
   replay starts, then derives the track again (D-47).
7. **Catalogs as typed transcriptions.** Transcribe the community service, Osborn Tech and
   Sinister Assault catalogs plus the milestone levels and Spanish rule text into a campaign 004
   data module. The source JSON files remain authoritative and are never imported at runtime
   outside the build, so the app keeps working without the external `.sources` directory.
8. **Preview and manual checks.** Add a campaign 004 reputation demo to the single preview page
   with partial progress, calculator data and assets. Keep it outside the production entry point
   and do not change the existing 001 or 010 demos.

## 2. File layout

- `src/features/campaign-004/domain/run-fields.ts` — optional player, scenario and campaign
  field types plus documented defaults.
- `src/features/campaign-004/data/catalogs.ts` — community service, Osborn Tech and Sinister
  Assault catalogs and the milestone catalog with Spanish texts.
- `src/features/campaign-004/domain/reputation.ts` — calculator total, derived track, milestone
  crossing, milestone side effects and reversal.
- `src/features/campaign-004/domain/community-service.ts` — available options, selection,
  clearing and random choice.
- `src/features/campaign-004/domain/scenario-assets.ts` — Waking Nightmare, Last Ones Standing
  and final reputation score helpers.
- `src/features/campaign-004/domain/osborn-tech.ts` — pending threshold, recording, random
  choice and descending removal.
- `src/features/campaign-004/domain/frontier.ts` — reset (including stored ending HP), start and retry clearing.
- `src/features/campaign-004/domain/validation.ts` — campaign 004 import validation.
- `src/features/campaign-004/ui/reputation-track.ts` — track widget, reached markers and
  accessible summary.
- `src/features/campaign-004/ui/milestone-dialog.ts` — accessible dialog for crossings and
  reversal warnings.
- `src/features/campaign-004/ui/scenario-controls.ts` — calculator, community service, Waking
  Nightmare, Last Ones Standing and final score controls.
- `src/features/campaign-004/ui/player-assets.ts` — advantage aspect and planning ahead fields
  plus Osborn Tech controls.
- `src/features/campaign-004/ui/campaign-004-reputation.ts` — section composition, feature 009
  assistant mount and frontier actions.
- `src/features/campaign-004/ui/campaign-004.css` — layout and states for the new sections using
  existing tokens.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — campaign 004 section dispatch,
  mutation persistence and dialog events.
- `src/features/run-lifecycle/domain/campaign-run.ts` — additive optional campaign 004 types on
  the run and player records.
- `src/features/run-lifecycle/data/backup-codec.ts` — campaign 004 validation during import.
- `src/dev/seed-run.ts` and `src/dev/preview.ts` — campaign 004 reputation demo.
- Co-located `*.test.ts` files next to every domain and UI module.

No changes to the IndexedDB schema version, the backup envelope or the service worker are
planned. The service worker only precaches the built assets.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Fields, catalogs and derived reputation

- Test the campaign 004 field defaults and the additive run/player typing with missing and
  complete data.
- Test catalog order and labels: five community service cards, six Osborn Tech attachments, six
  Sinister Assault villains and the sixteen milestone entries with their levels and Spanish
  text.
- Test the calculator total, the derived track, the 25 cap, the exclusion of scenario 5 and
  non-successful scenarios, and the 001 fields being ignored.
- Implement the types, catalogs and reputation module.

### Block 2 — Calculator, community service and scenario assets

- Test victory point validation, the five condition boxes, editability, absent-field defaults,
  immediate persistence and failed writes.
- Test community service availability, uniqueness, clearing, random choice and catalog failure.
- Test Waking Nightmare input and derived threat, Last Ones Standing add/remove/limits and
  scenario 5 inheritance, and the final score proposal, clamp, optional persistence and
  exclusion from the track.
- Implement the domain helpers and their controls.

### Block 3 — Milestones, Osborn Tech and S.H.I.E.L.D. Tech

- Test every advantage and handicap level, informational effects, multi-threshold crossings,
  same-value mutations, upward unlock and downward reversal, text-field clearing and warnings.
- Test Osborn Tech pending order, lowest-pending-first presentation, deferral, random recording,
  catalog failure, descending removal and preservation across terminal states.
- Test level 1 availability, level 13 upgrade and below-1 removal against the feature 009
  assistant, including a card added at level 13 or more.
- Implement the milestone engine, the dialog and the assistant mount.

### Block 4 — Frontier, retry and persistence

- Test reset, repeated reset, demotion of a later current scenario, `Empezar`, campaign
  reopen and retry clearing, including the frontier restrictions and the derived track after each
  transition.
- Test terminal read-only state, tab-sync re-render without dialogs, duplicate preservation,
  export and import validation.
- Extend the feature 010 result/retry path to call the campaign 004 mutations and persist once,
  reusing the feature 010 current-scenario initialization (including Expert HP) for `Empezar` and
  any transition that makes a scenario `CURRENT`.
- Implement the frontier module, the retry wrapper and the validation.

### Block 5 — Preview, manual verification and documentation

- Test the campaign 004 reputation seed and the preview option wiring with in-memory doubles.
- Implement the seed and the preview option using the persisted repository.
- Manually verify the track, modal, assets, assistant, responsive layout, keyboard focus, touch
  targets, reload persistence, tab sync and terminal read mode.
- Add the feature 011 row and the decisions log, register D-41 to D-47 for campaign 004 and
  regenerate the campaign artefacts.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-41 | The track is derived on every render; a successful-to-current transition lowers it immediately and reverses milestones with a warning. |
| D-42 | Only the last successful scenario is resettable; reset clears its data and demotes a later current scenario; `Empezar` resumes the first pending scenario. |
| D-43 | One accessible modal dialog for crossings and reversals; informational effects store nothing. |
| D-44 | Scenario 5 proposes the capped track; the value is optional, clearable and never contributes. |
| D-45 | Manual completion is deferred; completion stays automatic. |
| D-46 | Osborn Tech records thresholds in ascending order and re-records after removal. |
| D-47 | Retry clears the scenario's campaign 004 data before the replay starts. |
| D-38–D-40 | The 010 result, retry, expert defeat and preview boundaries reused. |
| D-33–D-37 | The 009 assistant contract reused without duplication. |

## 5. Risks and mitigations

- **Contract drift from feature 010.** Feature 010 owns progression and retry. Feature 011 must
  extend those actions with campaign data clearing instead of writing a second result engine;
  keep one dispatch point and one save per mutation.
- **Milestone double counting or duplicated dialogs.** Derive the track once per mutation, pass
  the previous value, return one event list and open one dialog. Loading and sync must not emit
  events.
- **Silent data loss on reversal.** Clearing text fields and removing cards is a rule, not an
  implementation detail. Warn in the same dialog and keep the warning text testable.
- **Imported or legacy runs with missing fields.** Read defaults without rewriting; only a real
  campaign 004 mutation persists the normalized shape. Validate imports before merging.
- **Osborn Tech ordering.** Keep the catalog key as the stable identity, store the threshold
  order implicitly through insertion order and test ascending recording and descending removal.
- **S.H.I.E.L.D. Tech ownership.** Feature 009 writes `isUpgraded` at confirmation; feature 011
  owns level-13 and below-1 recalculation. Do not add a second calculation in the UI.
- **Preview churn.** Add one demo to the existing page; do not import preview code from
  production and do not alter the 001 or 010 demos.
- **Completion scope.** Manual completion is deferred; do not smuggle it into the frontier
  actions or the status menu.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new campaign 004 domain and UI tests and
  the existing 001, 009 and 010 suites.
- Manual browser checks from `tasks.md` for the preview demo, track and modal, assets, assistant,
  responsive layout, keyboard focus, persistence across reload, tab sync and terminal read mode.
