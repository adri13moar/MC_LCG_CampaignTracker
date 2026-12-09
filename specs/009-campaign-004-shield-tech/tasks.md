# TDD Tasks — Spec 009

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification.

## Block 1 — Catalog and pool (F009-FR-001–F009-FR-005, D-33, D-34)

- [ ] T001 `[R]` Test the typed catalog keeps the `setNumber` order and the source Spanish names
      in `src/features/campaign-004/shield-tech/data/shield-tech-catalog.test.ts`.
- [ ] T002 `[R]` Test the pool excludes cards stored by other players and includes the active
      player’s own card in `src/features/campaign-004/shield-tech/domain/shield-tech-pool.test.ts`.
- [ ] T003 `[R]` Test that an unavailable or short catalog disables dealing without writing run
      data.
- [ ] T004 `[G]` Implement `shield-tech-catalog.ts` and `shield-tech-pool.ts`.

## Block 2 — Deal, order and choice (F009-FR-006–F009-FR-012, F009-FR-016, D-34, D-35)

- [ ] T005 `[R]` Test 3 distinct offers from the current pool for 1, 2, 3 and 4 players.
- [ ] T006 `[R]` Test ascending player order and that a chosen card is absent from every later
      player’s offers.
- [ ] T007 `[R]` Test that declining returns the 3 offers to the pool and leaves `shieldTech`
      undefined.
- [ ] T008 `[R]` Test the 4-player invariant: 4 distinct cards stored and 5 cards available before
      the last deal.
- [ ] T009 `[R]` Test that choosing a card stored by another player is rejected without changing
      stored data.
- [ ] T010 `[G]` Implement the draft transitions in `shield-tech-draft.ts`.

## Block 3 — Reroll (F009-FR-013–F009-FR-015, D-36)

- [ ] T011 `[R]` Test that `Aleatorio` replaces the 3 offers from the same pool.
- [ ] T012 `[R]` Test unlimited rerolls and that no discarded offer reaches storage.
- [ ] T013 `[G]` Implement reroll in `shield-tech-draft.ts`.

## Block 4 — Confirmation and persistence (F009-FR-017, F009-FR-019, F009-FR-020,
F009-FR-022, F009-FR-023, D-36, D-37)

- [ ] T014 `[R]` Test `isUpgraded` is `true` at 13 or more and `false` below 13.
- [ ] T015 `[R]` Test that a confirmation writes only `shieldTech` through an in-memory repository
      double, never the offers or the session.
- [ ] T016 `[R]` Test clearing a stored card returns it to the pool and sets `shieldTech` to
      undefined.
- [ ] T017 `[R]` Test reload restoration: stored choices survive, unresolved players start a fresh
      deal.
- [ ] T018 `[G]` Implement `shield-tech-choice.ts` and the repository adapter.

## Block 5 — Reopen and synchronization (F009-FR-018, F009-FR-021, F009-FR-033, D-37)

- [ ] T019 `[R]` Test reopening displays every stored card and allows editing while the run is not
      terminal.
- [ ] T020 `[R]` Test changing a choice returns the previous card to the pool and removes the new
      one without altering other players’ choices.
- [ ] T021 `[R]` Test later unresolved offers are recalculated after a change.
- [ ] T022 `[R]` Test a tab-sync notification re-renders stored cards and regenerates an active
      deal that contains a newly stored card.
- [ ] T023 `[G]` Implement reopen, recalculation and external-update handling.

## Block 6 — Reputation interaction (F009-FR-024–F009-FR-028)

- [ ] T024 `[R]` Test the deal is available at reputation 1 and above, and unavailable below 1.
- [ ] T025 `[R]` Test removal below level 1 resets the local draft and does not restore a card
      when the track rises again.
- [ ] T026 `[R]` Test level-13 stored cards display the upgraded indicator and no second
      calculation is applied.
- [ ] T027 `[G]` Wire the reputation selectors and the upgraded indicator.

## Block 7 — View, accessibility and failures (F009-FR-029–F009-FR-032, F009-FR-034,
F009-FR-035)

- [ ] T028 `[R]` Test the `Tecnologías de S.H.I.E.L.D.` heading and the `Aleatorio`,
      `No seleccionar` and `MEJORADO` labels.
- [ ] T029 `[R]` Test live-region announcements for the offered cards and the active player, and
      focus containment while a deal is open.
- [ ] T030 `[R]` Test every control is unavailable and stored cards are read-only in a terminal
      run.
- [ ] T031 `[R]` Test a failed write is reported, is not shown as saved, and leaves retry
      available.
- [ ] T032 `[G]` Implement `shield-tech-assistant.ts` and `shield-tech-assistant.css`.
- [ ] T033 `[G]` Mount the assistant from the development harness with a local random source.

## Block 8 — Verification (SC-001–SC-009)

- [ ] T034 `[V]` Run `npm run test:ci`, `npm run build`, `npm run lint`, `npm run lint:lang` and
      `npm run verify:docs`.
- [ ] T035 `[V]` Manually check the 360, 640 and 1024 pixel layouts and the keyboard and
      screen-reader flow.
- [ ] T036 `[V]` Confirm the development harness is absent from the production build.
