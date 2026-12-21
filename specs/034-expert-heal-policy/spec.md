# Spec 034 — Shared Expert Healing Policy Across Campaigns

**Feature Branch**: `034-expert-heal-policy`

**Created**: 2026-12-18

**Status**: Implemented

**Input**: User request: all active campaigns have an Expert healing method, but each campaign has its own handicaps; make healing shareable so each campaign owns and overrides its rules; use the same button style for now; each campaign must specify its Expert healing handicaps and persisted data.

This feature's requirements use the `F034-FR-xxx` namespace. It generalizes the campaign
001 Expert healing flow delivered by feature 033 into a shared policy contract registered for
every active campaign. Campaign 001's current `Curar` flow becomes the first policy and keeps
its behavior. Campaigns 002–008 and 010 MUST define their own Expert healing handicaps and
persisted-data rules in their campaign specifications before their policies are implemented.
Rules from one campaign MUST NOT be copied into another campaign without that campaign's
explicit rule and source.

## 1. Context and objective

Feature 033 added the campaign 001 Expert healing flow: a `Curar` button on each player card,
a native confirmation/result dialog, random unassigned obligation selection, printed-HP
restoration, limit handling and persistence through the shared save path. The domain helpers
and the dialog currently live under the campaign 001 feature.

All active campaigns (`001`, `002`, `003`, `004`, `005`, `006`, `007`, `008`, `010`) have an
Expert healing method, but each campaign defines its own handicap and persisted consequences.
Inheritance between campaign features would couple unrelated rule sets and conflict with the
repository's registry/SOLID architecture. The objective is one shared Expert healing contract
and UI lifecycle with one campaign-owned policy per active campaign:

- Shared contract: pure campaign-owned eligibility, handicap resolution and run mutation,
  with injected randomness/lookup ports and a uniform result shape.
- Shared UI: one `Curar` button style/placement, one native confirmation/result dialog, one
  persistence/focus/error lifecycle for all campaigns.
- Campaign ownership: each campaign specification defines its Expert healing handicaps and
  persisted fields; each campaign's feature module implements its policy behind the contract.
- Explicit registry: every active campaign registers a policy; unknown or inactive campaign
  identifiers never fall back to another campaign's policy.

## 2. Needs

### Users / actors

- A player in an Expert Campaign Run of any active campaign who wants to use `Curar` and have
  that campaign's Expert handicap applied according to its rules.
- A player in a Normal Campaign Run who must not see Expert healing controls.
- A developer adding or changing one campaign's Expert healing rule without touching shared
  UI, other campaigns or campaign-id branches in shared code.

### User stories

- **US1 (P1)**: As a player in any active campaign's Expert run, I want the same `Curar` button
  on each player card, enabled only when that campaign's Expert healing rule allows it, so the
  interaction is consistent across campaigns.
- **US2 (P1)**: As a player, I want `Curar` to apply my campaign's own Expert healing handicap
  and persisted changes, with a confirmation and result explained in European Spanish, so the
  tracker respects that campaign's rules.
- **US3 (P1)**: As a player, I want cancelling or closing the dialog to leave my run untouched,
  and a failed save to never look like a successful heal.
- **US4 (P1)**: As a developer, I want each campaign's Expert healing rules isolated in its
  feature module and registered through one shared contract, with campaign 001 preserved
  exactly and every active campaign covered by contract tests.

## 3. User scenarios and testing

### User Story 1 — Shared `Curar` control across all active campaigns (Priority: P1)

**Independent Test**: Render Expert and Normal player cards for each active campaign and an
unknown campaign identifier; assert the shared button is visible in Expert runs, enabled only
when the campaign policy allows healing, absent in Normal runs, and never rendered through
shared campaign-id branching.

**Acceptance scenarios**:

1. **Given** an Expert run of any active campaign whose registered policy allows healing,
   **When** the player card renders, **Then** the shared `Curar` button style is present and
   enabled.
2. **Given** an Expert run of any active campaign whose registered policy does not allow
   healing, **When** the player card renders, **Then** the same `Curar` button is present and
   disabled.
3. **Given** a Normal run, **When** the player card renders, **Then** no Expert heal button,
   panel or dialog is rendered for any campaign.
4. **Given** a terminal run (`COMPLETED`, `ABANDONED`, or `LOST`), **When** the player card
   renders, **Then** the shared `Curar` button remains visible in Expert runs but is disabled
   and no heal dialog can be opened.
5. **Given** an inactive or unknown campaign identifier, **When** the registry is queried,
   **Then** it returns no policy and shared code never substitutes campaign 001's policy.
6. **Given** the shared player panel source, **When** reviewed, **Then** it contains no
   campaign-identifier branch that selects heal behavior; policies are resolved by registry
   lookup only.

### User Story 2 — Campaign-owned healing handicaps and persisted data (Priority: P1)

**Independent Test**: For each active campaign, verify the campaign specification documents
eligibility, handicap selection/effects, limits, persisted fields and Spanish dialog copy;
confirm `Curar` applies that campaign's policy to the latest run and shows its result text.

**Acceptance scenarios**:

1. **Given** an enabled `Curar` button, **When** the player clicks it, **Then** the shared
   native confirmation dialog opens with the active campaign policy's Spanish explanation,
   `Cancelar` and `Curar` actions, and no run change or randomness is consumed.
2. **Given** the player confirms `Curar`, **When** the confirmation runs, **Then** the shared
   control re-reads the latest run, re-evaluates the campaign policy, calls the policy's heal
   operation with the injected random and hero-lookup ports, applies only that campaign's
   documented handicap and field changes, and returns a uniform success/failure result.
3. **Given** a successful persist, **When** the save resolves, **Then** the dialog shows the
   campaign policy's Spanish result text and `Cerrar`; closing restores focus to the opener
   when connected or the existing focus fallback.
4. **Given** a campaign's specification, **When** reviewed before implementation, **Then**
   its `spec.md` and `data_spec.md` define its Expert healing handicap: eligibility conditions,
   handicap selection and effects, per-player/scenario/campaign limits, persisted fields read
   and written (including defaults, reversion and backup/import implications), required
   Spanish explanation/result/error text, and source citations from `.sources/` or a recorded
   developer decision.
5. **Given** a campaign whose rules are absent or ambiguous, **When** implementation begins,
   **Then** the developer clarifies them before coding; another campaign's rules are never
   used as a fallback.

### User Story 3 — Consistent confirmation, cancellation, save and failure lifecycle (Priority: P1)

**Independent Test**: Exercise cancel/Escape/cancel-event, confirmation, pending state, save
failure, domain failure and focus restoration through the shared dialog/control for two
different campaign policies and an unknown identifier.

**Acceptance scenarios**:

1. **Given** the confirmation dialog is open, **When** `Cancelar`, Escape or the native
   cancel event occurs, **Then** the dialog closes without writes, notifications, or random
   draws.
2. **Given** `Curar` is confirmed, **When** the save is pending, **Then** both actions are
   disabled and repeated clicks do not trigger a second heal or save.
3. **Given** the save resolves successfully, **When** the dialog updates, **Then** the result
   state appears in the same dialog exactly once; **When** persistence fails, **Then** the
   existing save-error handling runs, no success result is shown and the stored run is
   unchanged.
4. **Given** a domain rule refuses the heal at confirmation time, **When** the policy returns
   a failure, **Then** the dialog shows the campaign's mapped Spanish message and the run is
   unchanged.
5. **Given** another browser tab updates the stored run while the dialog is open, **When**
   `Curar` is confirmed, **Then** the policy is applied to the latest host run state, not the
   render-time snapshot, and concurrent updates are preserved.

### User Story 4 — Campaign 001 parity, contract coverage and extensibility (Priority: P1)

**Independent Test**: Run the campaign 001 UI/domain suites against the shared implementation
and run the shared contract suite over every active campaign policy plus an unknown campaign.

**Acceptance scenarios**:

1. **Given** campaign 001 Expert runs, **When** the shared `Curar` flow is used, **Then** its
   existing obligation selection, four-obligation limit, printed-HP restoration, exact copy,
   disabled states and result text remain unchanged.
2. **Given** every active campaign policy, **When** the shared contract suite runs, **Then**
   each policy returns a uniform result shape, does not mutate the input run, does not draw
   randomness when unavailable and refuses unsupported/unknown campaigns.
3. **Given** a new active campaign, **When** it is added to the active campaign list without a
   policy, **Then** the registry completeness test and type check fail until its policy and
   campaign specification exist.
4. **Given** the shared dialog and control, **When** tested with synthetic policies from two
   campaigns and an unknown identifier, **Then** shared behavior is proven independent of
   campaign 001's obligation wording.

## 4. Functional requirements

- **F034-FR-001**: THE SYSTEM SHALL define one shared Expert heal policy contract with pure
  campaign-owned eligibility (`canHeal`), confirmation explanation, and heal operation
  returning a uniform discriminated result, using injected randomness and hero-lookup ports.
- **F034-FR-002**: THE SYSTEM SHALL register exactly one Expert heal policy for every active
  campaign identifier (`001`, `002`, `003`, `004`, `005`, `006`, `007`, `008`, `010`);
  unknown or inactive identifiers SHALL return no policy and SHALL NOT fall back to campaign
  001 or any other policy.
- **F034-FR-003**: THE SYSTEM SHALL render one shared `Curar` button with the same visual
  style and player-card placement across active campaigns in Expert runs; Normal runs SHALL
  render no Expert heal UI; terminal runs SHALL render the button visible, disabled and
  read-only.
- **F034-FR-004**: THE SYSTEM SHALL enable `Curar` only when the active campaign's policy
  reports eligibility for the current run/player, the run is `IN_PROGRESS`, and the screen is
  not read-only; all campaign-specific eligibility rules SHALL live in that campaign's policy
  and specification.
- **F034-FR-005**: WHEN an enabled `Curar` button is activated, THE SYSTEM SHALL open the
  shared native confirmation dialog with the active campaign policy's European Spanish
  explanation and `Cancelar`/`Curar` actions without mutating the run, persisting, notifying
  or consuming randomness.
- **F034-FR-006**: WHEN the dialog is cancelled, dismissed with Escape or closed, THE SYSTEM
  SHALL remove it without persistence, notification or randomness consumption.
- **F034-FR-007**: WHEN `Curar` is confirmed, THE SYSTEM SHALL re-read the latest run, re-check
  the campaign policy, invoke the policy heal with injected ports, apply only that campaign's
  documented handicap and persisted-field changes, and reject the heal when the policy
  refuses without mutating the source run or consuming randomness.
- **F034-FR-008**: THE SYSTEM SHALL persist a successful heal through the existing repository
  save path in one write, disable confirmation actions while pending, show the campaign's
  Spanish result text in the same dialog only after the save resolves successfully, and on
  save failure use the existing save-error handling without showing a success result or
  double-notifying.
- **F034-FR-009**: EACH active campaign's `spec.md` and `data_spec.md` SHALL define its Expert
  healing handicaps before or with its policy: eligibility, handicap selection and effects,
  limits, persisted fields read/written, defaults/reversion/backup impact, required Spanish
  dialog copy (explanation/result/error) and source citations; Do not invent rules and ask the
  developer when sources or specifications are ambiguous.
- **F034-FR-010**: THE SYSTEM SHALL NOT introduce a generic persisted heal or handicap field;
  each campaign SHALL use only the fields documented in its `data_spec.md`; existing
  persisted shapes, IndexedDB schema versions and backup formats SHALL remain unchanged unless
  that campaign's specification, a developer decision and the required versioned
  migration/export tests authorize a change.
- **F034-FR-010a**: Campaign-specific persisted extensions SHALL follow D-169–D-173: campaign
  002 records `healedPlayers` per scenario to spend 1 available unit; campaigns 003–007 record
  per-scenario `healedPlayers` for once-per-setup usage; campaigns 008 and 010 record per-player
  `heroeRec` (asked on first `Curar` use and reused for the run) and heal damage equal to REC
  clamped to printed HP, with campaign 008 updating the selected director's `remainingSecrets`
  row (scenarios 2–4) under the extended cap 0–3 Expert / 0–4 Normal and `healedPlayers` absent
  on repeat while damaged; campaign 010 has no scenario gate. All of these are optional
  additive fields requiring no persisted-shape, IndexedDB schema or backup envelope version
  bump.
- **F034-FR-011**: Campaign 001's existing Expert obligation heal SHALL be implemented as the
  first registered policy and preserve its current behavior, limits, HP restoration, Spanish
  copy, states and direct helper tests.
- **F034-FR-012**: Shared UI, dialog, control and registry modules SHALL NOT branch on
  campaign identifiers; campaign rules SHALL live in each campaign's domain/UI module and
  static campaign catalogues may be imported by campaign rules; domain rules SHALL remain
  independent of DOM, persistence implementations and browser storage APIs.
- **F034-FR-013**: THE SYSTEM SHALL use existing design tokens for the shared heal button and
  dialog, preserve the same style across campaigns, remain responsive at 360 px and desktop
  widths, and localize all new player-facing text in European Spanish while keeping code,
  tests and technical documents in English.
- **F034-FR-014**: THE SYSTEM SHALL update affected specifications, visual/data contracts,
  README feature/decision indexes and task records, and SHALL NOT add a runtime dependency or
  change out-of-scope campaigns.

## 5. Key entities

- **Expert heal policy**: Shared contract exposing `canHeal`, confirmation explanation and
  `heal` for one active campaign; returns a uniform result (`ok` with next run and Spanish
  result text, or failure with Spanish message/reason).
- **Campaign heal adapter**: Campaign feature module implementing the policy by composing
  pure campaign domain rules with that campaign's Spanish copy and data catalogues.
- **Shared heal registry**: Lookup from active campaign identifier to its policy; returns
  `undefined` for inactive/unknown identifiers and never substitutes another campaign.
- **Shared heal control and dialog**: One button style, native confirmation/result dialog,
  pending state, focus restoration and save lifecycle used by every campaign.
- **Campaign handicap and persisted fields**: Campaign-specific rule data, effect and fields
  documented in that campaign's `spec.md` and `data_spec.md`; no shared generic field.

## 6. Success criteria

- All active campaign identifiers have a registered policy; unknown/inactive identifiers
  return no policy with no fallback; completeness tests fail if a policy is missing.
- Shared contract tests cover every active campaign policy plus an unknown identifier and
  verify non-mutation, result shape, no random draw on refusal and campaign-specific outcome.
- Shared UI tests cover two different campaign policies with synthetic copy plus unknown
  campaign behavior, cancel/Escape, pending, save failure, domain failure, latest-run re-read,
  focus and mobile layout.
- Campaign 001 preserves its existing obligations/HP behavior and exact Spanish copy; existing
  direct obligation helper tests remain valid.
- Every active campaign's `spec.md` and `data_spec.md` document its Expert handicap and
  persisted fields with source citations before its policy is implemented.
- `npm run test:ci`, `npm run build`, `npm run lint`, and `npm run verify:docs` pass; manual
  preview checks cover at least campaign 001 and one other campaign plus 360 px layout.

## 7. Assumptions

- "All active campaigns" means the `ACTIVE_CAMPAIGN_IDS` list: `001`–`008` and `010`.
  Out-of-scope campaigns `009`, `101`, and `102` are not included.
- "Same button style" means the shared `Curar` button, `Cancelar`/`Curar`/`Cerrar` action
  labels, native dialog shell, placement on each Expert player card and existing design
  tokens; each campaign policy supplies its own Spanish explanation, result text and error
  message.
- Expert healing is Expert-only; Normal runs keep hiding heal controls. Terminal runs stay
  visible but disabled and read-only, matching feature 033.
- Campaign 001's existing obligation/HP rule is the established reference for campaign 001
  only. Campaigns 002–008 and 010 each define their own Expert healing handicaps and persisted
  fields in their campaign specifications from `.sources`/rulebooks and developer decisions
  (D-169–D-173).
- Each campaign owns its persisted fields and rules; no generic handicap field or shared
  migration is assumed. Any new persisted field requires the owning campaign specification,
  developer approval and documented backup/import/migration handling.
- Campaign policies are pure functions with injected randomness and hero lookup; static
  campaign catalogues may be imported as data assets.

## 8. Dependencies

- `specs/033-expert-heal-obligation/spec.md` — campaign 001 heal flow and current behavior.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md`,
  `specs/campaigns/001-the-rise-of-red-skull/data_spec.md` and
  `specs/campaigns/001-the-rise-of-red-skull/visual_spec.md` — campaign 001 obligation
  rules and appearance.
- `specs/006-campaign-001-decisions/spec.md` — campaign 001 decision rules amended by 033.
- `specs/campaigns/data_spec.md` — common persisted contract and additive-field policy.
- Active campaign specifications under `specs/campaigns/002-galaxys-most-wanted/` through
  `specs/campaigns/010-fear-no-evil/` and their `.sources/data/campaigns/` rulebooks,
  campaign sheets and JSON inputs.
- Existing source modules: `src/features/campaign-001/domain/obligations.ts`,
  `src/features/campaign-run-detail/ui/heal-dialog.ts`,
  `src/features/campaign-001/ui/decision-controls.ts`,
  `src/features/campaign-run-detail/ui/run-detail-screen.ts`,
  `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`,
  `src/features/campaign-registry/domain/campaign-ids.ts`,
  `src/features/campaign-registry/domain/campaign-policies.ts` and
  `src/features/campaign-registry/domain/campaign-validators.ts`.
- `specs/README.md` — feature and decision-log index.

## 9. Out of scope

- Defining or inventing Expert healing rules for a campaign without its source/developer
  decision; implementing out-of-scope campaigns `009`, `101`, `102`.
- Adding Expert healing to Normal difficulty or changing campaign victory/defeat rules,
  scenario progression, obligations of campaign 001, or unrelated campaign mechanics.
- Changing the existing persistence format, IndexedDB schema or backup schema unless required
  by a documented campaign-specific rule and approved in a decision.
- Campaign-specific button placement, visual themes or dialog layouts; only one shared button
  style/dialog shell is in scope.
- Introducing a runtime dependency, router, framework, or class-inheritance hierarchy.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-165 | Use a shared pure Expert heal policy contract registered for every active campaign (`001`–`008`, `010`) instead of class inheritance; unknown/inactive ids have no policy and never fall back. |
| D-166 | Use one shared `Curar` button style, native confirmation/result dialog and save/focus lifecycle across campaigns; each campaign policy supplies its eligibility, handicap mutation, Spanish explanation/result/error copy and persisted fields. |
| D-167 | Each campaign `spec.md` and `data_spec.md` must specify its Expert healing handicaps and persisted fields before/with its policy; no generic handicap field and no shape changes without documented migration/backup decisions. |
| D-168 | Preserve campaign 001's obligation/HP heal behavior as the first policy and require shared contract tests across every active campaign plus an unknown identifier. |
| D-169 | Campaign 002 Expert healing spends 1 available unit per use, persisted through an optional per-scenario `healedPlayers` number array counted in `unitsSpent`/`availableUnits`; validation, reversion and backup/import tests cover the field. |
| D-170 | Campaigns 003–007 record heal usage in an optional per-scenario `healedPlayers` number array (default `[]`) so each player heals at most once per scenario setup; the tabletop costs (acceleration token, 3 threat on the MISSION side scheme, facedown encounter cards by scenario) are carried in Spanish copy and not otherwise persisted. |
| D-171 | Campaigns 008 and 010 heal damage equal to the hero's REC. On the first `Curar` use for a player in a run the shared dialog asks for REC and the policy persists it as an optional per-player `heroeRec` for the remainder of the run; later uses reuse it. Healing is clamped to printed HP and repeated uses remain available while damaged. |
| D-172 | Campaign 008 asks the player to choose a Board Member environment in the confirmation dialog and increments that director's `remainingSecrets` entry for the active scenario row (Scenarios 2–4; Scenario 5 has no persisted row) capped at the extended maximum 3 in Expert / 4 in Normal; validation, spec and backup tests cover the extended cap. |
| D-173 | Campaigns 002–008 use the campaign 001 eligibility pattern (Expert, `IN_PROGRESS`, Scenario 1 `SUCCESSFUL`, an active Scenario 2–5 `CURRENT`, known hero, damaged `currentHp`; campaign 002 additionally requires at least 1 available unit). Campaign 010 has no scenario gate (Expert, `IN_PROGRESS`, known hero, damaged `currentHp`). |
