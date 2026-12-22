# Spec 011 — Campaign 004 Reputation and Assets

**Feature Branch**: `011-campaign-004-reputation`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "Add the Sinister Motives reputation engine on top of the run detail built by feature 010, including the calculator, the track and milestones, the campaign assets and the S.H.I.E.L.D. Tech assistant specified by feature 009."

Campaign 004 rules are cited as `004 FR-x` (see
`specs/campaigns/004-sinister-motives/spec.md`); this feature's own requirements use
`F011-FR-xxx`. The reference table in section 4 is the only place where both namespaces meet.

## 1. Context and objective

Feature 010 delivered the campaign 004 run detail foundation: entry, the five ordered
scenarios, results, the Expert defeat, the Normal retry, hit points, aspects, notes, read mode,
tab synchronization and preview demos. It deliberately stopped before the reputation engine.
Feature 009 is a complete contract for the S.H.I.E.L.D. Tech assisted draft, but it has no
production screen to mount on. Campaign 004 already defines the reputation calculator, the
1–25 track and its milestones, the community service cards, Waking Nightmare, Last Ones
Standing, Osborn Tech and the optional final reputation score.

This feature implements that remaining campaign 004 slice on the feature 010 screen. It derives
the reputation value, records the per-scenario calculator and community service card, applies
and reverses milestones, manages Osborn Tech, inherits Waking Nightmare and Last Ones Standing
into later scenarios, records the optional final score, and mounts the feature 009 assistant
with the level-1, level-13 and below-level-1 rules. It also finishes the reversion slice that
feature 010 left open: resetting the last successful scenario, resuming the first pending one and
recalculating after a retry.

The feature reuses the feature 004 repository, retry policy, lifecycle operations and tab
synchronization, the shared detail layout of feature 005, the feature 010 foundation, the
feature 003 visual tokens and the single development preview page of feature 007. It introduces
no router, no runtime dependency, no second persistence mechanism and no campaign plugin
framework.

## 2. Needs

### Users / actors

- Marvel Champions LCG player recording the reputation earned by a campaign 004 scenario.
- Player group that needs the track, the milestone effects and the campaign assets to stay
  consistent while the run advances, regresses or is retried.
- Player who has to record a random Osborn Tech attachment and the shared S.H.I.E.L.D. Tech
  draft without the app deciding for them.
- Developer reviewing the whole reputation experience through the development preview.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Record the reputation of a scenario (Priority: P1)

The player fills the reputation calculator for the current scenario, selects the community
service card that appeared, and marks the scenario successful to add its contribution to the
track.

**Why this priority**: The calculator and the community service card are the inputs the whole
reputation engine derives from. Without them the track cannot exist.

**Independent Test**: Open a 004 run with `scenario1` current, enter victory points and
checkboxes, choose a community service card, mark the scenario successful and verify the stored
values, the locked fields and the next scenario state.

**Acceptance Scenarios**:

1. **Given** `scenario1` is `CURRENT`, **When** the player enters a non-negative integer in `Puntos de Victoria en la zona de victoria`, **Then** the value is persisted immediately and does not alter the track until the scenario succeeds.
2. **Given** `scenario1` is `CURRENT`, **When** the player checks any of the five condition boxes, **Then** each checked box adds one point to the scenario total and is persisted immediately.
3. **Given** `scenario1` is `CURRENT`, **When** the player selects a community service card, **Then** the card disappears from the options of scenarios 2–4 and is persisted.
4. **Given** `scenario1` is `SUCCESSFUL`, **When** the player views the scenario, **Then** the calculator and the community service card are read-only.
5. **Given** the scenario total is computed, **When** the player marks the scenario successful, **Then** its total is added to the derived track and the milestone dialog reports any newly crossed threshold.

### User Story 2 — Follow the track and its milestones (Priority: P1)

The player sees the derived reputation value and the unlocked advantages and handicaps, and is
warned when a milestone is unlocked or reversed.

**Why this priority**: The track is the campaign's central progress signal and the milestone
effects must be visible to be playable.

**Independent Test**: Seed scenarios with calculator totals that cross several levels, verify
the track value and the marked levels, then revert a scenario and verify the reversed milestones
and the warning.

**Acceptance Scenarios**:

1. **Given** two successful scenarios with totals 4 and 3, **When** the detail view opens, **Then** the track shows 7 and every level up to 7 is marked as reached.
2. **Given** the track rises from 4 to 6, **When** the change is saved, **Then** the modal reports level 5 on both sides and marks both effects as informational.
3. **Given** the track rises from 8 to 10, **When** the change is saved, **Then** the modal reports level 9 and the advantage text field becomes editable for every player.
4. **Given** the track drops from 10 to 8, **When** the change is saved, **Then** every stored advantage aspect card is cleared, the modal warns about removing card copies from decks and the level is no longer marked.
5. **Given** the track value is 27, **When** the widget renders, **Then** it shows 27 while milestones stop marking at 25.

### User Story 3 — Manage Osborn Tech and S.H.I.E.L.D. Tech (Priority: P1)

The track unlocks one random Osborn Tech attachment at levels 1, 13 and 21, and the S.H.I.E.L.D.
Tech draft specified by feature 009 becomes available at level 1 and upgraded at level 13.

**Why this priority**: These are the track's main persistent rewards and penalties, and feature
009 cannot be exercised without this integration.

**Independent Test**: Raise the track through 1, 13 and 21 recording the Osborn Tech attachments,
verify the S.H.I.E.L.D. Tech draft and the upgraded state, then lower the track and verify the
removals.

**Acceptance Scenarios**:

1. **Given** the track reaches 1, **When** the player records an attachment with `Aleatorio`, **Then** the chosen attachment is stored once and the next pending threshold is 13.
2. **Given** the track reaches 13, **When** the player has a stored S.H.I.E.L.D. Tech card, **Then** the card shows `MEJORADO`.
3. **Given** a player adds a card while the track is at least 13, **When** the choice is confirmed, **Then** the stored card is upgraded immediately.
4. **Given** the track drops below 13, **When** the change is saved, **Then** every stored card stops showing `MEJORADO`.
5. **Given** the track drops below 1, **When** the change is saved, **Then** every stored S.H.I.E.L.D. Tech card is removed and the assistant offers no deal.
6. **Given** the track drops from 22 to 5, **When** the change is saved, **Then** the level-21 and level-13 Osborn Tech entries are removed and the level-1 entry remains.

### User Story 4 — Inherit scenario data (Priority: P1)

The player records the Waking Nightmare count in scenario 3, sees the derived threat in scenario
4, and records the Last Ones Standing villains in scenario 4 for scenario 5.

**Why this priority**: These are campaign-specific setup values that the next scenario consumes;
without them the later scenarios cannot be prepared correctly.

**Independent Test**: Record a Waking Nightmare count and four villains, complete scenarios 3 and
4, and verify the derived threat and the inherited list in the following scenarios.

**Acceptance Scenarios**:

1. **Given** scenario 3 is `CURRENT`, **When** the player sets the Waking Nightmare count to 6, **Then** the value is persisted and the scenario 4 threat shows `—` while scenario 4 is not `CURRENT`.
2. **Given** scenario 3 is `SUCCESSFUL` and scenario 4 is `CURRENT`, **When** the player views scenario 4, **Then** the read-only `La luz al final del túnel` threat equals the recorded count.
3. **Given** scenario 4 is `CURRENT`, **When** the player adds a villain, **Then** that villain disappears from the available list and duplicates are rejected.
4. **Given** scenario 4 is `SUCCESSFUL`, **When** the player views scenario 5, **Then** the recorded villains appear as a read-only inherited list.
5. **Given** scenario 3 or scenario 4 is reset, **When** the transition is saved, **Then** the Waking Nightmare count or the Last Ones Standing list returns to its default.

### User Story 5 — Correct progress without breaking the track (Priority: P1)

The player resets the last successful scenario one step at a time, starts the first pending
scenario again, and retries a failed scenario with clean campaign data.

**Why this priority**: The campaign contract allows correcting a wrongly recorded scenario, and
feature 010 explicitly deferred that slice so the reputation engine stays consistent.

**Independent Test**: Complete three scenarios, reset the last one, verify the cleared data and
the lowered track, reset the previous scenario, start the first pending scenario, then retry a
normal defeat and verify the cleared scenario data.

**Acceptance Scenarios**:

1. **Given** the last successful scenario is scenario 3 and scenario 4 is `CURRENT`, **When** the player confirms `Reiniciar escenario`, **Then** scenario 3 and scenario 4 become `PENDING`, both lose their campaign 004 data, the track drops by scenario 3's contribution and a warning explains the reset.
2. **Given** the same run after one reset, **When** the player confirms `Reiniciar escenario` again, **Then** scenario 2 becomes `PENDING`, its campaign 004 data returns to defaults and the track drops by its contribution.
3. **Given** the repeated reset leaves no `CURRENT` scenario, **When** the player views the first `PENDING` scenario, **Then** an `Empezar` action makes it `CURRENT`.
4. **Given** `scenario5` is `CURRENT` in a Normal run, **When** the player records defeat and then retries, **Then** scenario 5 returns to `CURRENT` with empty campaign 004 data and the run stays `IN_PROGRESS`.
5. **Given** a completed run is reopened, **When** the detail view re-renders, **Then** the last scenario is `CURRENT`, the track is recomputed and all campaign 004 controls are editable again.

### User Story 6 — Record the optional final score (Priority: P2)

The player records the final reputation track position for scenario 5 as a campaign log entry
that does not feed back into the track.

**Why this priority**: It is an optional campaign-log record, useful for closing the campaign
but not required to play.

**Independent Test**: Reach scenario 5 with a track of 18, verify the prefilled value, change it,
mark the scenario successful and verify it stays locked and does not alter the track.

**Acceptance Scenarios**:

1. **Given** scenario 5 becomes `CURRENT` with a derived track of 18, **When** the field renders, **Then** it proposes 18.
2. **Given** the player clears the field, **When** the scenario is marked successful, **Then** nothing is stored for the final score.
3. **Given** the player enters 30, **When** the value is committed, **Then** it is clamped to 25.
4. **Given** the player enters 12.5, **When** the value is committed, **Then** it is rejected and the previous value is kept.
5. **Given** the final score is stored, **When** the track is recomputed, **Then** the value is not added to it.

### User Story 7 — Verify the reputation experience (Priority: P2)

The developer exercises the full reputation slice through the preview and verifies terminal
states, persistence, synchronization and responsive layout.

**Why this priority**: Manual review is the acceptance mechanism for visual and interaction
behavior.

**Independent Test**: Open the 004 reputation demo, complete a scenario, reload, open a second
tab, revert a scenario and check the modal, then verify a terminal run.

**Acceptance Scenarios**:

1. **Given** the development preview page, **When** the developer selects the 004 reputation demo, **Then** a run with partial progress, calculator data and assets opens.
2. **Given** the preview run, **When** the developer records a result and reloads, **Then** the stored values and the derived track are restored.
3. **Given** the preview run is open in two tabs, **When** one tab changes the track, **Then** the other tab re-renders the track, assets and assistant without duplicating the milestone dialog.
4. **Given** a terminal run, **When** the detail view opens, **Then** the track is visible and every campaign 004 control is read-only.
5. **Given** the manual review, **When** the layout is checked at 360, 640 and 1024 pixels, **Then** the track, modal and controls remain usable with keyboard focus and touch targets verified.

### Edge Cases

- Two successful scenarios produce the same track value before and after a mutation; no milestone is reported.
- A single mutation crosses several thresholds at once, including both the advantage and handicap sides of the same level.
- The track exceeds 25, then a reversion brings it back below 25.
- A milestone is reversed while a text field was never filled or a card was never added.
- The Osborn Tech selection is deferred at level 1 and the track later reaches level 13 or 21.
- The Osborn Tech catalog is unavailable when a threshold is crossed.
- The community service catalog is unavailable or has fewer cards than the four scenarios.
- The same community service card is stored in two scenarios from corrupt imported data.
- Waking Nightmare is zero, a large integer, negative or fractional.
- Last Ones Standing contains duplicates, more than six villains or an unknown name.
- The final score is empty, 0, 25, 26, negative or fractional.
- A scenario is reset while a later scenario is successful because of corrupt data.
- A tab-sync notification arrives while the milestone dialog is open.
- A terminal run is reopened while the final score field still holds a value.
- The S.H.I.E.L.D. Tech assistant is open when the track drops below 1 or reaches 13.
- A backup contains campaign 004 fields with the wrong type or an inconsistent status.

## 4. Functional requirements *(mandatory)*

### Campaign rule references

Campaign 004 (`specs/campaigns/004-sinister-motives/spec.md` and its `data_spec.md` and
`visual_spec.md`), the common contracts (`specs/campaigns/data_spec.md`) and features 004, 005,
009 and 010 own the rules. This feature owns their campaign 004 implementation. If a sentence
below restates a rule, the referenced artifact wins.

| Area | Authoritative reference | Delta owned by this feature |
|---|---|---|
| Derived reputation | `004 FR-4`, `004 FR-6`; data spec "Reactive Reputation Calculation" | Runtime derivation, cap for unlocks, actual sum display |
| Calculator | `004 FR-8`–`004 FR-11`; data spec calculator table | Typed controls, editability, immediate persistence |
| Milestones and reversal | `004 FR-5`, `004 FR-7`, `004 FR-27`–`004 FR-28`; data spec milestone table | Crossing detection, modal, field unlock and clear warnings |
| Community service cards | `004 FR-12`–`004 FR-16` | Dropdown, uniqueness, random selection, locking |
| Waking Nightmare | `004 FR-32`–`004 FR-33` | Input, locking and derived threat display |
| Last Ones Standing | `004 FR-17`–`004 FR-19` | List editor and scenario 5 inheritance display |
| Osborn Tech | `004 FR-20`–`004 FR-22`; D-46 | Pending threshold order, random recording, removal |
| S.H.I.E.L.D. Tech | `004 FR-23`–`004 FR-26`; `009 F009-FR-001`–`F009-FR-035`; D-33–D-37 | Mount and reactive integration only |
| Reversion, start and retry | `004 FR-10`, `004 FR-29`–`004 FR-31`; common reversion rules; D-41, D-42, D-47 | Frontier actions, `Empezar`, campaign data clearing |
| Final reputation score | `004 FR-34`–`004 FR-35`; D-44 | Proposal, clamp, optional persistence |
| Persistence and import | Feature 004 repository; feature 005 detail contract | Campaign 004 field validation and preservation |
| Presentation and preview | `004 visual_spec`; feature 007; D-43 | Track widget, modal, preview demo |

### Derived reputation

- **F011-FR-001**: THE SYSTEM SHALL derive `reputationTrackValue` as the sum of the calculator totals of all `SUCCESSFUL` scenarios among scenarios 1–4 (`004 FR-4`).
- **F011-FR-002**: THE SYSTEM SHALL exclude `scenario5` from the sum and SHALL exclude every `CURRENT`, `PENDING` or `FAILED` scenario (`004 FR-4`, `004 FR-11`).
- **F011-FR-003**: THE SYSTEM SHALL NOT persist `reputationTrackValue`; it SHALL be derived when the run loads, after every campaign 004 mutation and after every tab-sync reload.
- **F011-FR-004**: THE SYSTEM SHALL display the actual derived sum even when it exceeds 25, and SHALL cap milestone evaluation at 25 (`004 FR-6`).
- **F011-FR-005**: WHILE a scenario is `CURRENT`, THE SYSTEM SHALL persist calculator and community service changes immediately but SHALL NOT change the derived track until the scenario becomes `SUCCESSFUL`.
- **F011-FR-006**: WHEN a `CURRENT` scenario becomes `SUCCESSFUL`, THE SYSTEM SHALL lock its calculator and community service card and SHALL include its total in the derived track (`004 FR-9`).
- **F011-FR-007**: WHEN a scenario transitions from `SUCCESSFUL` back to `CURRENT` (for example when a completed campaign is reopened), THE SYSTEM SHALL keep its campaign 004 data, unlock its fields and lower the derived track immediately, because the track is derived from `SUCCESSFUL` scenarios (D-41; this supersedes the display wording of `004 FR-10`).
- **F011-FR-008**: WHEN a scenario is reset to `PENDING` or retried, THE SYSTEM SHALL clear the campaign 004 fields defined for that scenario and SHALL derive the track again from the remaining `SUCCESSFUL` scenarios (`004 FR-10`, `004 FR-31`, D-42, D-47).

### Reputation calculator

- **F011-FR-009**: WHEN the player enters `Puntos de Victoria en la zona de victoria`, THE SYSTEM SHALL accept only a non-negative integer, SHALL reject a fractional or negative value with an error and SHALL keep the previous stored value.
- **F011-FR-010**: THE SYSTEM SHALL provide the five condition checkboxes `No hay Esbirros en juego`, `No hay Planes secundarios en juego`, `No hay Amenaza sobre el Plan principal`, `Hay menos de 1 ficha de Aceleración en juego` and `Ningún Superhéroe ha sido derrotado`; each checked box SHALL add one point and SHALL default to unchecked.
- **F011-FR-011**: THE SYSTEM SHALL allow calculator and community service editing only while the scenario is `CURRENT` and SHALL show the stored values read-only while it is `SUCCESSFUL`, `PENDING` or `FAILED`.
- **F011-FR-012**: THE SYSTEM SHALL NOT render a reputation calculator for `scenario5` (`004 FR-34`).
- **F011-FR-013**: IF a stored run lacks campaign 004 calculator fields, THEN THE SYSTEM SHALL read victory points as 0 and every condition as unchecked, and SHALL persist the complete defaults on the first calculator write.
- **F011-FR-014**: THE SYSTEM SHALL persist every valid calculator and community service change immediately through the feature 004 repository, without a submit button, and SHALL apply the shared failure policy when a write fails.

### Community service cards

- **F011-FR-015**: WHILE a scenario among 1–4 is `CURRENT`, THE SYSTEM SHALL offer a `Carta de Servicio Comunitario` dropdown sourced from `communityServiceData.json`, using each entry's stable key and Spanish name.
- **F011-FR-016**: THE SYSTEM SHALL compute the available options as the full catalog minus the cards stored in the other scenarios 1–4 (`004 FR-13`).
- **F011-FR-017**: THE SYSTEM SHALL enforce that a community service card is stored in at most one scenario and SHALL allow clearing a selection so the card returns to the pool (`004 FR-15`).
- **F011-FR-018**: THE SYSTEM SHALL always show an `Aleatorio` action while the scenario is editable, SHALL pick uniformly from the currently available cards and SHALL disable the action with an empty dropdown when the catalog is unavailable (`004 FR-14`).
- **F011-FR-019**: THE SYSTEM SHALL lock the community service card when the scenario is `SUCCESSFUL`, `PENDING` or `FAILED` (`004 FR-16`) and SHALL NOT include it in the track calculation.

### Milestones and reversal

- **F011-FR-020**: THE SYSTEM SHALL use the advantage and handicap milestones at levels 1, 5, 9, 13, 17, 21 and 25 on both sides, with the Spanish rule text sourced from `reputationAdvantegesData.json` and `reputationDisadvantages.json`.
- **F011-FR-021**: WHEN a saved mutation changes the derived track, THE SYSTEM SHALL compare the previous and new values and SHALL report only the thresholds newly crossed by that mutation, in ascending level order; opening the view, re-rendering or receiving a tab-sync notification SHALL NOT report milestones.
- **F011-FR-022**: WHEN thresholds are crossed, THE SYSTEM SHALL open one accessible modal dialog that lists the advantage and handicap effects of each crossed level, marks informational effects, and can be closed with a button or Escape while restoring focus (`004 FR-5`, D-43).
- **F011-FR-023**: WHEN the track crosses level 9 upward, THE SYSTEM SHALL unlock the `Aspecto de ventaja` text field for every player; WHEN it crosses level 17 upward, THE SYSTEM SHALL unlock the `Planificación preventiva` text field for every player.
- **F011-FR-024**: WHEN the track drops below 9, THE SYSTEM SHALL clear every stored `Aspecto de ventaja`; WHEN it drops below 17, THE SYSTEM SHALL clear every stored `Planificación preventiva`; both SHALL be reported in the warning dialog (`004 FR-27`–`004 FR-28`).
- **F011-FR-025**: WHEN the track crosses level 13 upward, THE SYSTEM SHALL set `isUpgraded` to true for every player with a stored S.H.I.E.L.D. Tech card; WHEN it drops below 13, THE SYSTEM SHALL set it to false (`004 FR-25`–`004 FR-26`).
- **F011-FR-026**: WHEN the track drops below 1, THE SYSTEM SHALL remove the entire `shieldTech` field from every player (`004 FR-24`).
- **F011-FR-027**: WHEN the track rises through 1, 13 or 21, THE SYSTEM SHALL open the corresponding pending Osborn Tech threshold; WHEN it drops below 21, 13 or 1, THE SYSTEM SHALL remove the trailing Osborn Tech entries in descending threshold order (`004 FR-20`–`004 FR-22`).
- **F011-FR-028**: WHEN milestones are reversed, THE SYSTEM SHALL open the dialog in warning mode listing the manual game-state cleanups, including removing card copies from decks when a text field is cleared (`004 FR-27`).
- **F011-FR-029**: WHEN a milestone is crossed again after a reversal, THE SYSTEM SHALL unlock the same fields again but SHALL NOT restore cleared text values, removed S.H.I.E.L.D. Tech cards or removed Osborn Tech entries; the player records them again (`004 FR-7`, `009 F009-FR-026`).

### Waking Nightmare and Last Ones Standing

- **F011-FR-030**: WHILE scenario 3 is `CURRENT`, THE SYSTEM SHALL provide a `Pesadilla viviente` integer field with a minimum of 0 and stepper controls, SHALL reject negative or fractional values and SHALL lock the field whenever the scenario is not `CURRENT` (`004 FR-32`).
- **F011-FR-031**: WHEN scenario 4 is `CURRENT` and scenario 3 is `SUCCESSFUL`, THE SYSTEM SHALL show the read-only `Amenaza en «La luz al final del túnel»` value equal to `wakingNightmareCount`; otherwise it SHALL show `—` (`004 FR-33`).
- **F011-FR-032**: WHILE scenario 4 is `CURRENT`, THE SYSTEM SHALL allow adding and removing villains from `sinisterAssaultData.json`, SHALL enforce at most six unique names and SHALL exclude already selected names from the options (`004 FR-17`–`004 FR-19`).
- **F011-FR-033**: WHEN scenario 4 becomes `SUCCESSFUL`, THE SYSTEM SHALL lock the Last Ones Standing list, and WHILE scenario 5 is `CURRENT` or `SUCCESSFUL` THE SYSTEM SHALL display the inherited names as a read-only list (`004 FR-18`–`004 FR-19`).
- **F011-FR-034**: WHEN scenario 3 is reset to `PENDING`, THE SYSTEM SHALL reset `wakingNightmareCount` to 0; WHEN scenario 4 is reset to `PENDING`, THE SYSTEM SHALL reset `lastOnesStanding` to an empty list (D-42).

### Osborn Tech

- **F011-FR-035**: THE SYSTEM SHALL store at most three unique Osborn Tech attachments in `osbornTechAdded`, associated with thresholds 1, 13 and 21 in ascending order (`004 FR-21`, D-46).
- **F011-FR-036**: WHILE at least one threshold is pending, THE SYSTEM SHALL show an indicator, SHALL present the lowest pending threshold first, SHALL keep later thresholds pending until every earlier pending threshold is recorded, and SHALL provide an `Aleatorio` action that picks uniformly from the unrecorded attachments in `osbornTechData.json`; the player MAY reroll before recording and MAY defer recording while the run is active (`004 FR-20`, D-46).
- **F011-FR-037**: THE SYSTEM SHALL disable Osborn Tech recording with an explicit message when the catalog is unavailable, without blocking the run (`004 FR-20`).
- **F011-FR-038**: THE SYSTEM SHALL preserve `osbornTechAdded` across abandonment, completion, defeat and terminal read mode, and SHALL display the Spanish attachment names from the catalog.

### S.H.I.E.L.D. Tech integration

- **F011-FR-039**: WHILE the run is `IN_PROGRESS` and the derived track is at least 1, THE SYSTEM SHALL mount the feature 009 assistant in the campaign 004 detail view (`009 F009-FR-024`).
- **F011-FR-040**: WHILE the derived track is below 1, THE SYSTEM SHALL offer no S.H.I.E.L.D. Tech deal and SHALL show no assistant (`009 F009-FR-025`).
- **F011-FR-041**: WHEN the track drops below 1, THE SYSTEM SHALL remove `shieldTech` from every player and SHALL reset the assistant's transient draft without restoring the removed card if the track rises again (`004 FR-24`, `009 F009-FR-026`).
- **F011-FR-042**: WHEN the track crosses level 13, THE SYSTEM SHALL reflect the campaign-owned `isUpgraded` value and SHALL NOT duplicate the calculation feature 009 performs when a card is confirmed (`009 F009-FR-017`, `009 F009-FR-027`).
- **F011-FR-043**: THE SYSTEM SHALL re-render the assistant after every track change and tab-sync notification, and SHALL keep stored cards visible and read-only while the run is terminal (`009 F009-FR-031`, `009 F009-FR-033`).
- **F011-FR-044**: WHEN the track reaches 1 and a player has no stored card, THE SYSTEM SHALL show the persistent S.H.I.E.L.D. Tech badge until the player records one; an explicit decline is ephemeral per feature 009, so the badge returns after a reload while no card is stored (`004 FR-23`, `009 F009-FR-016`, `009 F009-FR-022`, D-33–D-37).

### Reversion, start and retry

- **F011-FR-045**: THE SYSTEM SHALL offer `Reiniciar escenario` only for the last `SUCCESSFUL` scenario of an `IN_PROGRESS` run; BEFORE applying it, THE SYSTEM SHALL ask for confirmation that explains the reset and the clearing of any later in-progress scenario data (D-42).
- **F011-FR-046**: WHEN `Reiniciar escenario` is confirmed, THE SYSTEM SHALL set the last `SUCCESSFUL` scenario to `PENDING`, clear its campaign 004 data and its stored `endingHp` according to the common reversion rule, demote any later `CURRENT` scenario to `PENDING` with its campaign 004 data and `endingHp` cleared, and derive the track again (D-41, D-42).
- **F011-FR-047**: WHEN `Reiniciar escenario` is confirmed again after a reset, THE SYSTEM SHALL apply the same transition to the new last `SUCCESSFUL` scenario, so repeated confirmations move the reset frontier backwards one scenario at a time and leave earlier scenarios untouched (D-42).
- **F011-FR-048**: WHILE an `IN_PROGRESS` run has no `CURRENT` scenario, THE SYSTEM SHALL offer `Empezar` on the first `PENDING` scenario and SHALL set it to `CURRENT` when confirmed, reusing the feature 010 current-scenario initialization (D-42, `F010-FR-026`).
- **F011-FR-049**: WHEN a `FAILED` scenario is retried, THE SYSTEM SHALL clear the campaign 004 fields defined for that scenario, including its final reputation score, before the replay starts and SHALL derive the track again; only scenario 5 can be failed in campaign 004, so the other scenario fields are cleared defensively (`004 FR-31`, D-38, D-47).
- **F011-FR-050**: WHEN a terminal run is reopened through the feature 004 lifecycle, THE SYSTEM SHALL keep the campaign 004 data that the common reversion preserves, re-enable the controls and derive the track again (`004 FR-29`–`004 FR-30`).
- **F011-FR-051**: WHILE the run status is `COMPLETED`, `ABANDONED` or `LOST`, THE SYSTEM SHALL render the track and every stored campaign 004 value read-only and SHALL keep the allowed status action available.
- **F011-FR-052**: WHEN another tab changes the open run, THE SYSTEM SHALL reload it, derive the track again and re-render the campaign 004 sections without opening a milestone dialog.

### Final reputation score

- **F011-FR-053**: WHILE scenario 5 is `CURRENT`, THE SYSTEM SHALL provide an optional `Puntuación de reputación final` integer field, SHALL accept only values from 0 to 25 and SHALL allow clearing it (`004 FR-34`–`004 FR-35`).
- **F011-FR-054**: WHEN scenario 5 enters `CURRENT` with no stored value, THE SYSTEM SHALL propose the derived track capped at 25; the proposal SHALL be persisted only when the player changes it or marks the scenario successful, and clearing it SHALL leave it unrecorded (D-44).
- **F011-FR-055**: WHEN scenario 5 becomes `SUCCESSFUL`, THE SYSTEM SHALL lock a stored final score, and THE SYSTEM SHALL NOT add any final score to the derived reputation track (`004 FR-34`).

### Persistence, import and preservation

- **F011-FR-056**: THE SYSTEM SHALL persist every valid campaign 004 change immediately through the feature 004 repository; IF a write fails, THEN THE SYSTEM SHALL surface the error, SHALL NOT report the change as saved, SHALL keep the previous state and SHALL allow retry.
- **F011-FR-057**: THE SYSTEM SHALL preserve campaign 004 fields in duplicated runs, backup export and backup import without changing the backup format or its version (`004 FR-33`).
- **F011-FR-058**: WHEN a backup is imported, THE SYSTEM SHALL validate the campaign 004 shapes and ranges before modifying local data and SHALL discard an invalid run instead of partially importing it.
- **F011-FR-059**: IF a stored run has missing campaign 004 fields, THEN THE SYSTEM SHALL read them with their documented defaults without rewriting the run until the player makes a campaign 004 change.

### Presentation, preview and guardrails

- **F011-FR-060**: THE SYSTEM SHALL present every player-facing label, effect and warning in European Spanish, SHALL keep the source campaign and card names untranslated, and SHALL reuse the campaign 004 tokens and shared theme.
- **F011-FR-061**: THE SYSTEM SHALL keep the track, dialog and controls usable at 360, 640 and 1024 pixels, SHALL provide keyboard focus, accessible names and touch targets, and SHALL not rely on color alone to mark reached milestones.
- **F011-FR-062**: THE SYSTEM SHALL extend the single development preview page with a campaign 004 reputation demo that uses the real repository and tab synchronization, and SHALL keep the preview outside the production entry point (D-40).
- **F011-FR-063**: THE SYSTEM SHALL NOT introduce a router, URL state, runtime dependency, second persistence mechanism or campaign plugin framework, SHALL keep campaign 001 behavior unchanged and SHALL build on the feature 010 foundation instead of replacing it.

## 5. Key entities

- **Reputation Calculator**: Per-scenario object holding victory points and five condition flags for scenarios 1–4.
- **Derived Reputation Track**: Ephemeral integer derived from successful scenarios; displayed with its reached advantages and handicaps and never persisted.
- **Milestone Event**: Ephemeral record of the advantages and handicaps newly crossed by one mutation, with a direction for unlock or reversal.
- **Community Service Card**: Optional catalog card stored in at most one of scenarios 1–4.
- **Osborn Tech Attachment**: Campaign-level catalog entry associated with the level 1, 13 or 21 threshold.
- **Scenario Asset Data**: `wakingNightmareCount` for scenario 3, `lastOnesStanding` for scenario 4 and `finalReputationScore` for scenario 5.
- **S.H.I.E.L.D. Tech Item**: Per-player optional card and upgrade flag owned by the feature 009 contract.
- **Scenario Frontier Action**: `Reiniciar escenario` or `Empezar` used to correct the last successful scenario or resume the first pending one.

## 6. Success criteria *(mandatory)*

- **SC-001**: Every functional requirement has a test derived from an acceptance scenario, written before the corresponding production logic.
- **SC-002**: The derived track, the 25-level cap for unlocks and the exclusion of scenario 5 and non-successful scenarios are verified by tests.
- **SC-003**: Every advantage and handicap milestone from 1 to 25 is verified for crossing, informational handling and reversal, including clearing text fields and upgrade flags.
- **SC-004**: Community service uniqueness, random selection, clearing and catalog failure are verified.
- **SC-005**: Waking Nightmare recording, derived threat visibility and Last Ones Standing inheritance are verified.
- **SC-006**: Osborn Tech pending order, random recording, deferral, catalog failure and descending removal are verified.
- **SC-007**: The feature 009 assistant mount, level-1 availability, level-13 upgrade, below-1 removal and terminal read-only state are verified.
- **SC-008**: Campaign reopening, scenario resetting, starting and retrying are verified, including the campaign data cleared on retry and the frontier behavior.
- **SC-009**: The final score proposal, clamp, optional persistence and exclusion from the track are verified.
- **SC-010**: Persistence failures, import validation, duplication and backup preservation are verified.
- **SC-011**: The manual responsive, keyboard, modal-focus and touch-target checks pass at 360, 640 and 1024 pixels.
- **SC-012**: `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` pass, campaign 001 tests remain green and no runtime dependency is added.

## 7. Assumptions

- Feature 010 is implemented first; this feature extends its screen and reuses its result and retry actions.
- The feature 009 mount contract, draft behavior and `isUpgraded` write-at-confirmation rule are stable; this feature only integrates them.
- The campaign 004 catalogs (community service, Osborn Tech, Sinister Assault and the two reputation tables) are fixed transcribed data; source values are never translated at runtime and the milestone texts are transcribed from the two reputation JSON files.
- `reputationTrackValue` remains derived and unpersisted; reloading always produces the same value for the same stored scenario statuses.
- Milestone side effects are applied when a mutation changes the track; loading an unchanged run does not rewrite milestone fields.
- Run creation is specified by feature 012; seeded runs and the preview remain available for manual review.
- Manual campaign completion remains out of scope; completion is automatic on the fifth success (D-45).
- The preview extension is additive and does not alter the campaign 001 demos or the fresh feature 010 demos.

## 8. Dependencies

- `specs/campaigns/004-sinister-motives/spec.md` for `004 FR-4`–`004 FR-35`.
- `specs/campaigns/004-sinister-motives/data_spec.md` for the schema, defaults, editability and reversion rules.
- `specs/campaigns/004-sinister-motives/visual_spec.md` for the track, player table and tokens.
- `specs/campaigns/data_spec.md` for shared reversion, retry, display labels and persistence.
- `specs/004-run-lifecycle-and-backup/` for the repository, lifecycle, duplication and backup contracts.
- `specs/005-campaign-run-detail/` for the shared detail screen and player controls.
- `specs/009-campaign-004-shield-tech/` for the assistant, pool, deal and upgrade contract.
- `specs/010-campaign-004-run-detail/` for the run detail foundation this feature extends.
- `specs/007-run-dev-page/` for the single development preview page.
- `.sources/data/campaigns/004-sinister-motives/` for `communityServiceData.json`, `osbornTechData.json`, `sinisterAssaultData.json`, `reputationAdvantegesData.json` and `reputationDisadvantages.json`.

## 9. Out of scope

- The feature 010 run detail foundation, scenario progression, results, Expert defeat and retry status transitions.
- The feature 009 internal draft, pool, reroll, focus and live-region behavior.
- Manual campaign completion and any manual status override other than the documented reversion.
- Minion resolution for Last Ones Standing; scenario 5 only displays the recorded names.
- Changes to campaign rules, thresholds, catalogs, backup format or IndexedDB schema version.
- Campaigns other than 001 and 004, and any shared campaign plugin framework.
- Browser routing, URL deep links, a back-stack entry, runtime dependencies or a new visual identity.
- Custom decks, card scanning or free-text overrides beyond the documented fields and limits.

## 10. Developer decisions applied

- **D-41**: The reputation track is always derived from `SUCCESSFUL` scenarios. Any transition from `SUCCESSFUL` to `CURRENT`, including a campaign reopen, lowers it immediately and reverses milestones with a warning; the display wording of `004 FR-10` is superseded for consistency with the unpersisted track.
- **D-42**: Only the last `SUCCESSFUL` scenario can be reset. `Reiniciar escenario` clears its campaign 004 data and returns it to `PENDING`; any later `CURRENT` scenario is demoted to `PENDING` with its campaign data cleared. Repeated resets move the frontier backwards one scenario at a time, and `Empezar` makes the first `PENDING` scenario `CURRENT` when none is active.
- **D-43**: Milestone crossings and reversals use one accessible modal dialog that lists both track sides with the Spanish rule text; informational effects have no persisted field.
- **D-44**: The final reputation score is proposed from the derived track capped at 25 when scenario 5 becomes current; it remains optional, editable and clearable, and never contributes to the track.
- **D-45**: Manual campaign completion remains out of scope; completion stays automatic on the fifth success.
- **D-46**: Osborn Tech thresholds are recorded in ascending order (1, 13, 21) with a persistent pending indicator, may be deferred, and are re-recorded after removal.
- **D-47**: Retrying a `FAILED` scenario clears its campaign 004 data immediately, as a campaign-specific override of the common preserve-on-retry rule, so the replay starts from defaults.
- **D-33–D-37**, **D-38–D-40**: the feature 009 assistant contract and the feature 010 scope and preview decisions reused here.
- **2026-09-18**: aspects may change between scenarios in all difficulties.

### Feature 029 amendment (2026-12-17)

The scenario reputation calculator, community-service select/`Aleatorio`, Waking Nightmare, Last Ones Standing and final reputation score are edited inside the shared scenario success modal on an in-memory draft while the scenario is `CURRENT`; successful rows show read-only Spanish summaries and edits persist once on confirm together with the result, still applying the reputation transition and milestone events once. The section-level reputation track, Osborn Tech and S.H.I.E.L.D. Tech are unchanged. See `specs/029-scenario-success-modal/spec.md` (D-139–D-149).
