# Spec 009 — Campaign 004 S.H.I.E.L.D. Tech Assistant

**Feature Branch**: `009-campaign-004-shield-tech`

**Created**: 2026-12-09

**Status**: Draft

**Input**: Developer decision: replace the manual S.H.I.E.L.D. Tech dropdown in campaign 004 with an
assisted draft that follows the campaign rule (deal 3 random upgrades to each player, they may
add 1), without changing any campaign rule.

Campaign 004 rules are cited by requirement number from
`specs/campaigns/004-sinister-motives/spec.md` (FR-23–FR-26). This feature’s implementation
requirements use `F009-FR-xxx`. Section 4 is the only place where both are mapped.

## 1. Context and objective

Campaign 004 (`004-sinister-motives`) grants a S.H.I.E.L.D. Tech upgrade when the reputation track
reaches level 1: the campaign deals 3 random upgrades to each player and each player may add 1.
The campaign contract already stores the chosen card as `shieldTech.cardId` with an automatic
`isUpgraded` flag, and the campaign data spec still maps the field to a plain dropdown because the
assisted selection was deferred.

This feature defines that deferred assistant. It owns the random distribution, the per-player
turn order over a shared pool, the optional choice, the reroll, the persistence of only the chosen
card, and reopening with recalculation. It does not change the reputation rule, the upgrade rule,
the level-1 or level-13 thresholds, or the stored campaign contract.

The campaign 004 run detail screen does not exist in code yet (campaign 004 has no implementation).
This feature therefore ships a self-contained assistant with an explicit mount contract, so the
campaign 004 detail delivered by features 010 and 011 can integrate it without redesigning the
draft.

## 2. Needs

### Users / actors

- Marvel Champions LCG player running a campaign 004 run with 1–4 players.
- Player group sharing one device and one run, taking turns on the assistant.
- System that enforces the campaign distribution rule without reinterpreting it.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Deal and choose for one player (Priority: P1)

A run reaches reputation level 1, the assistant opens, and the first player receives 3 random
cards from the 8-card catalog, then chooses 1 or none.

**Why this priority**: It is the minimum playable slice of the campaign rule and the only behavior
the current dropdown cannot express.

**Independent Test**: Mount the assistant with one player at reputation 1, deal, verify 3 distinct
cards from the catalog are shown, choose one, and verify only `shieldTech.cardId` is persisted.

**Acceptance Scenarios**:

1. **Given** the reputation track is at least 1, **When** the assistant opens, **Then** the draft
   is available for every player, including players who have no card yet.
2. **Given** player 1 is active, **When** the deal runs, **Then** exactly 3 distinct cards from
   `shieldTechData.json` are offered and no card chosen by another player appears.
3. **Given** player 1 confirms one offered card, **When** the choice is stored, **Then**
   `shieldTech.cardId` holds that card and `isUpgraded` reflects the current reputation track.
4. **Given** player 1 activates `No seleccionar`, **When** the choice is confirmed, **Then**
   `shieldTech` stays undefined for that player and the 3 cards return to the pool.
5. **Given** the reputation track is below 1, **When** the run detail renders, **Then** the
   assistant offers no deal and no card can be added.

### User Story 2 — Share the pool across players (Priority: P1)

Players 1–4 take their turns in ascending order, each receiving 3 random cards from the pool minus
the cards already chosen by previous players.

**Why this priority**: The shared-pool order is what makes the result match the physical game and
is the part most likely to be implemented incorrectly.

**Independent Test**: Run a four-player draft in order, choose one card per player, and verify
every chosen card is distinct and each later offer excludes all previously chosen cards.

**Acceptance Scenarios**:

1. **Given** four unresolved players, **When** the draft starts, **Then** player 1 is active and
   players 2–4 wait in ascending `playerNumber` order.
2. **Given** player 1 chose a card, **When** player 2 is dealt, **Then** player 1’s chosen card is
   absent from player 2’s offers.
3. **Given** players 1 and 2 chose cards, **When** player 3 is dealt, **Then** both chosen cards
   are absent from the offers.
4. **Given** a player chooses none, **When** the next player is dealt, **Then** the declining
   player’s 3 offers are back in the pool and may appear again.
5. **Given** four players each chose a distinct card, **When** the last player confirms, **Then**
   4 cards are stored and 4 remain in the pool; no offer ever contained fewer than 3 cards.

### User Story 3 — Reroll before confirming (Priority: P2)

A player may ask for another deal of 3 cards before confirming, as a randomness aid, with no limit
and no persistence of the discarded offers.

**Why this priority**: It is an explicit developer decision and prevents disputes over a physical
draw.

**Independent Test**: Deal, record the offers, activate `Aleatorio` several times, then confirm one
card and verify only the confirmed card is stored.

**Acceptance Scenarios**:

1. **Given** player 1 has 3 offers, **When** `Aleatorio` is activated, **Then** 3 cards are
   generated again from the same pool and the previous offers are discarded.
2. **Given** the offers were rerolled, **When** the player confirms, **Then** only the confirmed
   card is written and no discarded offer is stored.
3. **Given** the pool excludes cards chosen by other players, **When** any reroll happens,
   **Then** those excluded cards never appear.

### User Story 4 — Reopen and change a choice (Priority: P1)

The assistant can be reopened while the run is active. Changing a confirmed choice returns the
previous card to the pool, removes the new one, and recalculates later offers.

**Why this priority**: Campaign rules allow the player to add the card later, and a wrong card must
be correctable without editing storage by hand.

**Independent Test**: Complete a two-player draft, reopen player 1, change the card, and verify the
old card is offered again to player 2 while player 2’s stored choice is unchanged.

**Acceptance Scenarios**:

1. **Given** all players have a stored card, **When** the assistant reopens, **Then** every stored
   choice is displayed on its player and the draft is editable.
2. **Given** player 1 changes to a card not chosen by another player, **When** the change is
   confirmed, **Then** the previous card returns to the pool and the new card leaves it.
3. **Given** player 1 tries to choose a card stored by player 2, **When** the choice is attempted,
   **Then** the card is unavailable and no data changes.
4. **Given** player 1 clears their choice, **When** the change is confirmed, **Then**
   `shieldTech` becomes undefined for player 1 and the card returns to the pool.
5. **Given** a choice changed, **When** an unresolved later player is dealt, **Then** the offers
   are recalculated from the current pool.
6. **Given** the run is reloaded, **When** the assistant reopens, **Then** stored choices are
   restored and unresolved players start a fresh deal.

### User Story 5 — Keep reputation and upgrade state consistent (Priority: P1)

The assistant reads the reputation track, applies the level-13 upgrade state on persistence, and
disappears below level 1.

**Why this priority**: The campaign contract already owns those rules; the assistant must not
duplicate or contradict them.

**Independent Test**: Add a card at level 12, raise the track to 13, verify `isUpgraded`, then drop
below 1 and verify `shieldTech` is removed.

**Acceptance Scenarios**:

1. **Given** the track is at 13 or more, **When** a player adds a card, **Then** the stored
   `isUpgraded` is `true` immediately.
2. **Given** the track is below 13, **When** a player adds a card, **Then** the stored
   `isUpgraded` is `false`.
3. **Given** the track crosses 13 with stored cards, **When** the run state is recomputed, **Then**
   every stored card shows the upgraded indicator.
4. **Given** the track drops below 1, **When** the run state is recomputed, **Then** `shieldTech`
   is removed for every player and the assistant shows no card.
5. **Given** a card is added while the track is at 13 or more, **When** it is displayed, **Then**
   the upgraded indicator is visible without a second action.

### User Story 6 — Present and persist safely (Priority: P2)

The assistant respects the run status, persistence failure policy, multi-tab synchronization,
accessibility and mobile layout already established by the shared specs.

**Why this priority**: The draft mutates stored run data and must behave like every other run
control.

**Independent Test**: Mount the assistant in a terminal run, verify read-only; then simulate a
failed write and verify the failure is reported and not shown as saved.

**Acceptance Scenarios**:

1. **Given** the run status is `COMPLETED`, `ABANDONED` or `LOST`, **When** the assistant renders,
   **Then** dealing, rerolling and confirming are unavailable and stored cards are read-only.
2. **Given** storage rejects a confirmed choice, **When** the write fails, **Then** an explicit
   failure is reported, the UI does not show the choice as saved, and retry stays available.
3. **Given** another tab changes a stored card, **When** the notification arrives, **Then** the
   assistant re-renders the stored cards and regenerates an active offer that now contains a
   card chosen elsewhere.
4. **Given** a keyboard-only or screen-reader user, **When** the offers appear, **Then** each card
   is reachable, focus stays inside the assistant, and the offered cards are announced.
5. **Given** a 360-pixel-wide viewport, **When** the assistant renders, **Then** the 3 offers and
   actions remain usable without horizontal scrolling.

### Edge Cases

- One, two, three and four players.
- Every player declines; every player chooses; mixed choices and declines.
- A player changes a choice to the card they already had.
- A choice change while another player is mid-deal.
- Reload or tab-sync during an open deal; only stored choices survive.
- Reputation drops below 1 mid-draft; reputation reaches 13 mid-draft.
- A catalog that fails to load or has fewer than 8 entries.
- A legacy run with a stored card but no draft state.
- A terminal run with stored cards; a reverted run reopened to `IN_PROGRESS`.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 004 owns the rules. This feature owns the assisted selection only. If a sentence below
restates a campaign rule, the campaign spec wins.

| Area | Campaign 004 reference | Delta owned by this feature |
|---|---|---|
| Unlock at level 1 | FR-23 | Assisted deal, optional choice and draft availability |
| Removal below level 1 | FR-24 | Draft reset when the field is removed |
| Upgrade at level 13 | FR-25 | `isUpgraded` written at confirmation time |
| Revert below level 13 | FR-26 | Displayed upgrade indicator follows the stored flag |
| Stored card shape | `specs/campaigns/004-sinister-motives/data_spec.md` | Draft state is ephemeral; only `shieldTech` is stored |

Only the delta column introduces implementation constraints; the campaign reference column is not
restated normatively here.

### Catalog and pool

- **F009-FR-001**: THE SYSTEM SHALL source the card catalog from `shieldTechData.json`, using each entry’s `setNumber` as its stable key and display order, and SHALL NOT translate source values.
- **F009-FR-002**: THE SYSTEM SHALL compute the pool as the full catalog minus the cards currently stored for other players.
- **F009-FR-003**: THE SYSTEM SHALL include a player’s own stored card in their pool so a reopened choice can be kept or changed.
- **F009-FR-004**: THE SYSTEM SHALL deal exactly 3 distinct cards from the current pool on each deal.
- **F009-FR-005**: IF the catalog is unavailable or cannot supply 3 distinct cards, THEN THE SYSTEM SHALL disable dealing and report the catalog as unavailable without writing run data.

### Turn order and choice

- **F009-FR-006**: WHEN the draft starts, THE SYSTEM SHALL activate players in ascending `playerNumber` order.
- **F009-FR-007**: WHILE a player is active, THE SYSTEM SHALL enable choices only for that player.
- **F009-FR-008**: WHEN the active player confirms one offered card, THE SYSTEM SHALL store that card as `shieldTech.cardId` and remove it from the pool for later players.
- **F009-FR-009**: WHEN the active player activates `No seleccionar`, THE SYSTEM SHALL leave `shieldTech` undefined for that player and return that player’s 3 offers to the pool.
- **F009-FR-010**: WHEN every player has either a stored card or a confirmed decline, THE SYSTEM SHALL mark the draft as complete for the current pass and SHALL keep the assistant reopenable.
- **F009-FR-011**: THE SYSTEM SHALL allow a player to choose none even when the campaign text says they may add one.
- **F009-FR-012**: IF a player attempts to choose a card stored by another player, THEN THE SYSTEM SHALL reject the choice without changing stored data.

### Reroll

- **F009-FR-013**: WHILE a player has an unconfirmed deal, THE SYSTEM SHALL provide an `Aleatorio` action that replaces the 3 offers with a new deal from the same pool.
- **F009-FR-014**: THE SYSTEM SHALL allow any number of rerolls before confirmation.
- **F009-FR-015**: WHEN a reroll happens, THE SYSTEM SHALL discard the previous offers without persisting them.

### Persistence and reopening

- **F009-FR-016**: THE SYSTEM SHALL persist only the confirmed `shieldTech` object and SHALL treat offers, turn position and draft progress as ephemeral.
- **F009-FR-017**: WHEN a card is confirmed, THE SYSTEM SHALL set `isUpgraded` to `true` if the current `reputationTrackValue` is at least 13 and to `false` otherwise.
- **F009-FR-018**: WHEN the assistant is reopened, THE SYSTEM SHALL display every stored `shieldTech` and SHALL allow every player’s choice to be changed while the run is not terminal.
- **F009-FR-019**: WHEN a player changes a stored card, THE SYSTEM SHALL return the previous card to the pool and remove the newly chosen card.
- **F009-FR-020**: WHEN a player clears a stored card, THE SYSTEM SHALL set `shieldTech` to undefined for that player and return the card to the pool.
- **F009-FR-021**: WHEN a later unresolved player is dealt after a choice change, THE SYSTEM SHALL compute the offers from the current pool.
- **F009-FR-022**: WHEN the run is reloaded, THE SYSTEM SHALL restore stored choices and SHALL start a fresh deal for unresolved players.
- **F009-FR-023**: THE SYSTEM SHALL NOT write draft state, offers or turn position to storage.

### Reputation interaction

- **F009-FR-024**: WHILE `reputationTrackValue` is at least 1 and the run is not terminal, THE SYSTEM SHALL make the deal available to every player.
- **F009-FR-025**: WHILE `reputationTrackValue` is below 1, THE SYSTEM SHALL offer no deal and SHALL NOT add a card.
- **F009-FR-026**: WHEN `shieldTech` is removed because the track drops below 1, THE SYSTEM SHALL reset the local draft and SHALL NOT restore the removed card automatically if the track rises again.
- **F009-FR-027**: WHEN the track crosses level 13 with stored cards, THE SYSTEM SHALL reflect the campaign-owned `isUpgraded` value and SHALL NOT apply a second calculation.
- **F009-FR-028**: THE SYSTEM SHALL display the upgraded indicator only for a stored card whose `isUpgraded` is `true`.

### Presentation, accessibility and failure handling

- **F009-FR-029**: THE SYSTEM SHALL present the assistant with the `Tecnologías de S.H.I.E.L.D.` heading and the Spanish actions `Aleatorio`, `No seleccionar` and the upgraded label `MEJORADO`.
- **F009-FR-030**: THE SYSTEM SHALL announce the offered cards and the active player through an accessible live region, and SHALL keep keyboard focus within the assistant while a deal is open.
- **F009-FR-031**: THE SYSTEM SHALL keep stored cards visible and read-only while the run status is `COMPLETED`, `ABANDONED` or `LOST`.
- **F009-FR-032**: WHEN a persistence write fails, THE SYSTEM SHALL report the failure explicitly, SHALL NOT display the choice as saved, and SHALL keep retry available through the shared repository policy.
- **F009-FR-033**: WHEN a tab-sync notification changes a stored card, THE SYSTEM SHALL re-render the stored cards and SHALL regenerate an active deal that contains a newly stored card.
- **F009-FR-034**: THE SYSTEM SHALL keep the assistant usable at 360, 640 and 1024 pixels and SHALL reuse the campaign 004 visual tokens and the shared theme.
- **F009-FR-035**: THE SYSTEM SHALL NOT introduce a router, URL state, runtime dependency or campaign generalization.

## 5. Key entities

- **Shield Tech Draft Session**: Ephemeral state for the open assistant: active player, order, current offers, reroll count and which players have confirmed. Never persisted.
- **Offer**: 3 distinct catalog cards dealt to the active player from the current pool. Discarded on reroll, decline, confirmation or reload.
- **Choice**: The persisted `shieldTech` object (`cardId` plus `isUpgraded`) on an existing player record. The only durable outcome of this feature.
- **Pool**: Catalog minus the `shieldTech.cardId` values stored for players other than the active one.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every functional requirement has a test derived from an acceptance scenario, written before the corresponding production logic.
- **SC-002**: Dealing is deterministic under an injected random source and verified for 1, 2, 3 and 4 players, including all-decline and all-choose runs.
- **SC-003**: Tests prove that a chosen card never appears in a later player’s offers and that a declining player’s offers return to the pool.
- **SC-004**: Reroll is verified to replace offers without writing storage.
- **SC-005**: Reopen is verified to return a previous card to the pool, remove the new one and leave other players’ choices unchanged.
- **SC-006**: Store/reload and tab-sync tests prove that only stored choices survive and active offers are regenerated when a card is taken elsewhere.
- **SC-007**: Level-1 availability, level-13 `isUpgraded` and below-1 removal are verified against the campaign contract, including a card added at level 13 or more.
- **SC-008**: Terminal runs render read-only, failed writes are reported as failures, and the 360-pixel layout is manually checked.
- **SC-009**: `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` pass, and no runtime dependency is added.

## 7. Assumptions

- Campaign 004 remains the only campaign in scope; its rules are authoritative in
  `specs/campaigns/004-sinister-motives/`.
- The 8-card catalog in `.sources/data/campaigns/004-sinister-motives/` is fixed, so 4 players
  can never exhaust the pool: at most 3 cards are stored before the last player is dealt.
- Feature 010 provides the campaign 004 run detail foundation and feature 011 mounts this
  assistant; this feature remains a documented contract and is not exposed as a production screen
  on its own.
- The shared repository, retry, lifecycle, read-mode and tab-sync contracts of specs 004 and 005
  are reused unchanged.
- Stored `shieldTech` values are optional; a missing value means the player has no card.

## 8. Dependencies

- `specs/campaigns/004-sinister-motives/spec.md` for FR-23–FR-26.
- `specs/campaigns/004-sinister-motives/data_spec.md` for the `ShieldTechItem` shape and the
  reputation track rules.
- `specs/campaigns/004-sinister-motives/visual_spec.md` for the player-card styling.
- `specs/campaigns/data_spec.md` for shared editability, read-mode, persistence and validation.
- `specs/004-run-lifecycle-and-backup/` for the repository, retry and backup contracts.
- `.sources/data/campaigns/004-sinister-motives/` for `shieldTechData.json`.
- Features 010 and 011 for the production integration point.

## 9. Out of scope

- The campaign 004 run detail screen, scenario progression, reputation calculator and every other
  campaign 004 mechanic.
- Changing campaign rules, thresholds, stored contract or backup format.
- Extra cards, custom decks, physical-card scanning or manual free-text overrides beyond clearing
  a stored choice.
- Automatic retry configuration, router or URL deep links, new visual identity or new dependencies.

## 10. Developer decisions applied

- **D-33**: The assistant deals cards following the campaign rule instead of keeping a free
  catalog dropdown.
- **D-34**: Players are served in ascending order from one shared pool, and only chosen cards leave
  the pool.
- **D-35**: A player may choose one card or none; declining returns the 3 offers to the pool.
- **D-36**: Reroll is available before confirmation without limit, and only the confirmed card is
  persisted; offers are ephemeral.
- **D-37**: The assistant is reopenable while the run is active; changing a choice returns the
  previous card to the pool, removes the new one and recalculates later offers.
