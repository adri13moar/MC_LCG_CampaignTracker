# Implementation Plan — Spec 033

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, native CSS custom properties and Vitest + jsdom. Campaign 001
player controls live in `src/features/campaign-001/ui/decision-controls.ts` and are wired
through `CAMPAIGN_001_EXTENSION` in
`src/features/campaign-run-detail/ui/campaign-detail-registry.ts`. The host run-detail
screen exposes `context.random`, `context.getCurrentRun` and an async-capable
`context.save` handler. Obligation rules live
in `src/features/campaign-001/domain/obligations.ts`.

### Constitution check

PASS. Campaign rules remain in the campaign 001 `domain/` module with no UI, persistence
or browser imports. Randomness and hero lookup are injected ports. The shared detail
screen still delegates campaign behavior through the registry. No persisted schema or
backup change and no new dependency are introduced. Specs and developer decisions are
recorded before implementation.

### Domain design

- Add a heal eligibility helper that checks run status, difficulty, Scenario 1
  `SUCCESSFUL`, active Scenario 2+ index, player presence, hero printed HP, current HP
  below printed HP, fewer than four obligations and at least one unassigned type.
- Add an `addRandomObligation` pure helper using the injected random port to choose
  uniformly from the player's remaining unassigned obligation types in catalog order,
  clamping the random index to the last remaining type, then clone the run, append the
  selected key and restore `currentHp` to the hero catalog printed HP.
- Return a discriminated `RandomObligationResult` carrying the selected obligation key and
  next run on success, or a `HealFailureReason` for Normal difficulty, non-editable run,
  Scenario 1 incomplete, inactive Scenario 2+, unknown player/hero, HP not below printed HP
  and the four-obligation limit without mutating the source run.
- Keep existing `addObligation`, `availableObligations`, `canAddObligation` and
  `obligationLimitMessage` behavior intact for existing callers and tests; export `canHeal`,
  `addRandomObligation`, `HealFailureReason` and `RandomObligationResult`.

### UI design

- In `decision-controls.ts`, render the obligation panel for every Expert player card
  (not only from Scenario 2), hide it in Normal runs, list assigned obligations and the
  limit message when applicable, and render a `Curar` button that is always visible and
  disabled according to `canHeal` and the run-detail `readOnly` flag.
- Add a focused `heal-dialog.ts` module exporting `openHealDialog`, which appends a native
  `<dialog>` to `document.body` and owns confirmation state, result state, focus
  restoration, Escape/cancel handling, error display and the confirmation/result actions.
  Its confirm callback resolves to `{ ok: true, obligationName }` or
  `{ ok: false, message }`; a `null` message closes the dialog and defers to the existing
  save-error state, while the result is shown only after a successful save.
- Extend `DecisionHandlers` with optional `random` and `getCurrentRun` ports and allow
  `apply(next)` to return `void | Promise<boolean>`. Confirmation re-derives the heal from
  `getCurrentRun?.() ?? run` at confirm time before awaiting the repository write; update
  `CAMPAIGN_001_EXTENSION` to pass `context.random`, `context.getCurrentRun` and the save
  promise.
- Replace the old obligation popup CSS with responsive token-based heal dialog styles.

## 2. File layout

- `src/features/campaign-001/domain/obligations.ts` and `obligations.test.ts` — heal
  eligibility, random unassigned obligation selection and result reasons.
- `src/features/campaign-run-detail/ui/heal-dialog.ts` and `heal-dialog.test.ts` — native
  confirmation/result dialog, focus restoration, cancel/Escape and error states (moved to the
  shared run-detail UI by feature 034).
- `src/features/campaign-001/ui/decision-controls.ts` — always-visible `Curar` wiring,
  absence of `Aleatorio`/popup, limit message, handlers and result callback.
- `src/features/campaign-001/ui/campaign-001-ui.test.ts` — integration tests for button
  states, confirmation/cancel, random add, HP restore, scenario modal prefill, limit,
  terminal and Normal runs.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` — pass `random`,
  `getCurrentRun` and async save result to campaign 001 decision controls.
- `src/features/campaign-run-detail/ui/run-detail.css` — remove obsolete obligation popup
  styles and add responsive design-token-based heal dialog styles.
- `specs/033-expert-heal-obligation/spec.md`, `plan.md`, `tasks.md`,
  `specs/decisions-2026-12-18-expert-heal-obligation.md`.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md`, `data_spec.md`, `visual_spec.md`,
  `specs/006-campaign-001-decisions/spec.md`, `specs/README.md`.

## 3. Sequencing (TDD)

1. **Domain helpers**: extend `obligations.test.ts` first for `canHeal` and
   `addRandomObligation`: enabled condition, random selection among unassigned only,
   upper-bound clamping, HP restoration, refusal at/above printed HP, unknown hero,
   unknown player, Normal difficulty, inactive Scenario 1, four-obligation limit,
   non-mutation and no random call when unavailable. Confirm failures, then implement in
   `obligations.ts`.
2. **Heal dialog**: add failing tests for confirmation open/cancel/Escape, result display
   after confirm, error display, focus restoration and modal semantics, then implement
   `heal-dialog.ts` and styles.
3. **Campaign 001 player card integration**: update/extend
   `campaign-001-ui.test.ts` first for always-visible `Curar`, enabled/disabled conditions,
   absence of `Aleatorio` popup, confirm/cancel persistence and random selection, result
   label, HP restore and scenario modal prefill, limit message, terminal disabled state
   and Normal suppression. Update `decision-controls.ts` and the registry wiring, then
   remove obsolete popup styles.
4. **Documentation and full verification**: amend campaign 001 and 006 specifications,
   update README feature/decision entries, check off tasks, run `npm run test:ci`,
   `npm run build`, `npm run lint`, `npm run verify:docs`, and pass `@reviewer`.

## 4. Decisions applied

- **D-161**: Replace `Aleatorio` with always-visible Expert `Curar`; enable only when
  Scenario 1 is complete, Scenario 2+ is current, the run is in progress, current HP is
  below printed HP and an unassigned obligation exists; Normal stays hidden and terminal
  stays disabled/read-only.
- **D-162**: Confirmation dialog re-evaluates from the latest host run state, selects
  uniformly at random from unassigned obligations using the injected random port, appends,
  restores printed HP, persists once and shows `Obligación añadida: ...`; cancel/Escape/
  no-save paths leave data untouched and do not consume randomness.
- **D-163**: Four-obligation limit stays visible but disabled with the existing limit
  message; no fifth or duplicate obligation is possible.
- **D-164**: Persisted shapes, IndexedDB/backup formats and existing Expert ending-HP
  prefill/capture behavior remain unchanged.

## 5. Risks and mitigations

- **Async save before result**: showing the added obligation before persistence resolves
  would report unsaved data. The heal dialog awaits the save promise and only renders the
  result after a successful save; save failure uses the existing error path.
- **Concurrent tabs**: confirmation re-derives the heal from `getCurrentRun()` so a host
  run updated in another tab is not overwritten with stale state.
- **Stale render after save**: persisting re-renders the player panel and disconnects the
  opener button. The dialog lives on `document.body` and restores focus to the fallback
  when the opener is disconnected.
- **Disabled-state gaps**: tests cover Normal, Scenario 1 not complete, full/above HP,
  missing hero, four obligations, terminal and failed-scenario inactive states.
- **Obsolete selectors**: existing tests reference `add-obligation` and obligation popup
  roles; migrate them to `heal` and add assertions that the old popup is gone so dead
  UI/CSS cannot linger.
- **Randomness determinism**: inject the host random port through the registry and use
  `vi.spyOn(Math, 'random')` in integration tests; domain tests pass explicit random
  functions for selection and edge clamp cases.
- **Visual token lint**: dialog styles use only declared tokens; run `lint:tokens` and
  check desktop/mobile layouts manually.

## 6. Verification

Run `npm run test:ci`, `npm run build`, `npm run lint`, and `npm run verify:docs`.
Manually verify the `Curar` button states, confirmation and result dialogs, restored HP
prefill, four-obligation limit, terminal read-only state and narrow-screen layout.
