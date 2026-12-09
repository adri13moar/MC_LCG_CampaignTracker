# Implementation Plan — Spec 009

## 1. Technical approach

1. **Typed catalog first.** Transcribe `shieldTechData.json` into
   `src/features/campaign-004/shield-tech/data/shield-tech-catalog.ts`, using `setNumber` as the
   stable card ID and `spanishName` as the display label. Never translate source values at runtime.
2. **Pure draft engine.** Implement pool selection, deal, reroll, choose, decline and reopen as
   pure functions in `src/features/campaign-004/shield-tech/domain/`. The engine receives the
   catalog, the players' stored `shieldTech` values, the reputation value and an injected
   `random` function, so every rule is unit-testable without DOM, storage or timers.
3. **Ephemeral session.** Keep offers, active player and reroll count in a session object owned by
   the UI. Nothing from the session is written to storage; only the confirmed
   `shieldTech.cardId` is persisted.
4. **Persistence adapter.** A thin adapter maps a confirmation to the player record and calls the
   shared run repository. It computes `isUpgraded` from `reputationTrackValue >= 13` at write
   time and reuses the existing retry and failure-reporting policy of spec 004.
5. **Self-contained view.** `mountShieldTechAssistant` renders the assistant inside a supplied
   container from a `run`, `reputationTrackValue`, repository and `random` dependency. It returns
   a `dispose` function, owns focus and live-region announcements, and reuses the shared tokens.
6. **Integration contract, not a screen.** Campaign 004 has no run detail feature yet. The mount
   function is the integration point for that future feature; until then it is exercised through
   the existing development preview entry (`src/dev/`), which stays out of the production build.
7. **Reactive to campaign state.** Reputation changes and tab-sync notifications are pushed into
   the view; it re-renders stored cards and, when an active deal contains a card now stored
   elsewhere, regenerates that deal from the current pool.

## 2. File layout

- `src/features/campaign-004/shield-tech/data/shield-tech-catalog.ts` — typed catalog and order.
- `src/features/campaign-004/shield-tech/domain/shield-tech-pool.ts` — pool and deal helpers.
- `src/features/campaign-004/shield-tech/domain/shield-tech-draft.ts` — session transitions.
- `src/features/campaign-004/shield-tech/domain/shield-tech-choice.ts` — choice validation and
  `isUpgraded` evaluation.
- `src/features/campaign-004/shield-tech/ui/shield-tech-assistant.ts` — mount contract and DOM.
- `src/features/campaign-004/shield-tech/ui/shield-tech-assistant.css` — layout and states.
- Co-located `*.test.ts` files next to each module.
- `src/dev/` — development harness that mounts the assistant with seeded players and a local
  random source.

## 3. Sequencing (TDD)

1. **RED/GREEN — catalog and pool.** Test `setNumber` ordering, display labels and the
   catalog-minus-others rule; then implement the catalog and pool helpers.
2. **RED/GREEN — deal and order.** Test 3 distinct offers, ascending player order, the 4-player
   pool invariant, declining and the shared-pool exclusion; then implement the draft transitions.
3. **RED/GREEN — reroll.** Test unlimited rerolls, discarded offers and unchanged storage.
4. **RED/GREEN — confirmation.** Test `isUpgraded` at and below 13, clearing a choice, rejecting a
   card stored by another player and persistence through an in-memory repository double.
5. **RED/GREEN — reopen and sync.** Test reload restoration, choice changes, later-offer
   recalculation and regeneration after a tab-sync event.
6. **RED/GREEN — view.** Test labels, read-only terminal runs, live-region announcements,
   focus handling and the persisted-failure state.
7. **Verification.** Run the full validation suite and the manual mobile and accessibility checks.

## 4. Key decisions

- D-33: Deliver the campaign-rule deal instead of a free catalog dropdown.
- D-34: Serve players in ascending order from one shared pool; only chosen cards leave the pool.
- D-35: Allow choosing one card or none; declining returns the 3 offers to the pool.
- D-36: Allow unlimited rerolls before confirmation; persist only the confirmed card.
- D-37: Keep the assistant reopenable; changing a choice recalculates the pool and later offers.

## 5. Risks and mitigations

- **Biased randomness:** use a Fisher–Yates shuffle over the pool and inject the random source so
  tests are deterministic.
- **Duplicate cards:** derive every offer from the current pool and re-validate the choice just
  before writing; a card stored by another player is always rejected.
- **Stale offers after tab sync:** re-render on external updates and regenerate an active deal
  that now contains a card stored elsewhere.
- **Accidental persistence of offers:** the repository adapter accepts only a card ID and the
  current reputation value; the session object never reaches storage.
- **Pool arithmetic regression:** keep the 4-player invariant as a test: at most 3 cards are
  stored before the last player is dealt, so 5 cards are always available.
- **Premature integration:** expose the mount contract and the development harness only; do not
  add a production screen before the campaign 004 detail feature exists.
- **Campaign rule drift:** cite campaign 004 requirements and keep `isUpgraded`, removal below
  level 1 and level-13 behaviour in the campaign layer.
