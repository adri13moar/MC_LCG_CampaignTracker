# Spec 024 — Run Progress Summary

This feature's requirements use the `F024-FR-xxx` namespace. It amends the card fields of specs 002
and 022 and the run summary of spec 005 with one derived scenario-progress field.

## 1. Context and objective

The per-campaign run list (spec 002) and the cross-campaign `Mis partidas` list (spec 022) describe
each run with its dates, players, heroes and difficulty, and the run detail (spec 005) opens with a
summary of the same configuration. None of those surfaces states how far the run has advanced, so
the player must enter a run to learn how many scenarios are already successful.

This spec adds one read-only, derived field to those three surfaces: the number of successful
scenarios over the number of scenarios stored in the run, formatted `completed/total` (for example
`3/5`). The field is computed when the run is rendered. It adds no persistence, no dependency and no
navigation change, and it does not alter any campaign rule.

## 2. Needs

### Users / actors

- Campaign Tracker player scanning several runs and choosing which one to continue.
- Assistive-technology user who needs the count exposed as text with a visible label.

### User stories

- US1 (P1): As a player I want to see how many scenarios each run has completed without entering it
  so that I can compare runs at a glance.
- US2 (P2): As a keyboard or screen-reader user I want the count labelled and consistent on every
  surface where it appears.

## 3. User scenarios and testing

### User Story 1 — Progress on run cards and the run summary (Priority: P1)

Every run card and the run detail summary show the successful scenario count.

**Why this priority**: Comparing runs at a glance is the reason the field exists.

**Independent Test**: Seed runs with zero, three and five successful scenarios and verify the
matching `x/total` value on the per-campaign card, the `Mis partidas` card and the run detail
summary.

**Acceptance scenarios**:

1. **Given** a run card in the per-campaign list, **When** it renders, **Then** it shows a
   `data-field="scenarios-completed"` field.
2. **Given** a run card in `Mis partidas`, **When** it renders, **Then** it shows the same field.
3. **Given** an open run detail, **When** the summary renders, **Then** it shows the same field.
4. **Given** five stored scenarios and three of them `SUCCESSFUL`, **When** the field renders,
   **Then** its value is `3/5`.
5. **Given** a completed run whose five scenarios are `SUCCESSFUL`, **When** the field renders,
   **Then** its value is `5/5`.
6. **Given** a run with no `SUCCESSFUL` scenario, **When** the field renders, **Then** its value is
   `0/5`.
7. **Given** scenarios with status `CURRENT`, `PENDING` or `FAILED`, **When** the field renders,
   **Then** those scenarios are not counted as completed.
8. **Given** an Expert run whose last scenario is `FAILED` after four successes, **When** the field
   renders, **Then** its value is `4/5`.
9. **Given** a run whose stored scenario map is empty or shorter than the campaign definition,
   **When** the field renders, **Then** the denominator is the number of stored entries (for
   example `0/0` or `2/2`).

### User Story 2 — Label and accessibility (Priority: P2)

The count is identified everywhere it appears and does not break the mobile layout.

**Why this priority**: A bare fraction is ambiguous without a label, and the three surfaces share
the same visual contract.

**Independent Test**: Inspect the field on all three surfaces and check the visible label, the text
exposure and the 320 CSS px layout.

**Acceptance scenarios**:

1. **Given** any of the three surfaces, **When** the progress field renders, **Then** its visible
   label is `Escenarios superados`.
2. **Given** the three surfaces, **When** the field is inspected, **Then** its value is exposed as
   plain text in the `completed/total` format, not as an icon or a title-only attribute.
3. **Given** a run card, **When** a screen reader reads the card content, **Then** the fraction is
   part of the card text.
4. **Given** a 320 CSS px viewport, **When** the cards and the summary render, **Then** the field
   does not cause horizontal scrolling.
5. **Given** a run in a read-only status (`COMPLETED`, `ABANDONED` or `LOST`), **When** the field
   renders, **Then** it shows the count and remains read-only.

### Edge cases

- A run references a campaign missing from the catalog: the card still shows the count derived from
  its stored scenarios.
- A legacy run with missing or extra scenario keys: the denominator follows the stored entries and
  rendering does not throw.
- A run with no heroes or aspects: unrelated placeholders are unchanged.
- Another tab changes a run: each surface reflects the run it loaded, as already specified by specs
  002, 005 and 022.
- The field is never editable; there is no action associated with it.

## 4. Functional requirements

- **F024-FR-001**: THE SYSTEM SHALL render a scenario-progress field on every run card in the
  per-campaign run list, every run card in `Mis partidas` and the run detail summary.
- **F024-FR-002**: THE SYSTEM SHALL format the field as `completed/total`, with no spaces around the
  slash.
- **F024-FR-003**: THE SYSTEM SHALL count as completed only scenario entries whose status is
  `SUCCESSFUL`.
- **F024-FR-004**: THE SYSTEM SHALL derive the denominator from the scenario entries stored in the
  run at render time.
- **F024-FR-005**: WHEN the stored scenario map has no entries, THE SYSTEM SHALL render `0/0`.
- **F024-FR-006**: THE SYSTEM SHALL expose the field under `data-field="scenarios-completed"` on all
  three surfaces.
- **F024-FR-007**: THE SYSTEM SHALL show the visible label `Escenarios superados` for the field on
  all three surfaces.
- **F024-FR-008**: THE SYSTEM SHALL expose the value as plain text contained in the rendered
  surface.
- **F024-FR-009**: THE SYSTEM SHALL compute the field on render and SHALL NOT persist it or add a
  stored run property.
- **F024-FR-010**: THE SYSTEM SHALL show the field for runs in every status, including the read-only
  statuses.
- **F024-FR-011**: THE SYSTEM SHALL NOT introduce a campaign-specific denominator constant; the
  value follows the run data.

### Non-functional requirements

- Mobile-first: the field remains usable at 320 CSS px width and does not introduce horizontal
  scrolling.
- Accessibility: the visible label is rendered with CSS generated content, matching the existing
  card-field labels, and the value stays selectable text.
- Styling uses the existing design tokens and shared card hooks; no new runtime dependency.
- Player-facing text is European Spanish; code and documentation are English.

## 5. Key entities

- **Scenario progress**: the derived pair (completed, total) computed from a run's scenario map.
  Completed counts `SUCCESSFUL` entries; total counts stored entries.
- **Run card**: the existing card of specs 002 and 022, extended with one read-only field.
- **Run summary**: the existing header block of spec 005, extended with the same field.

## 6. Success criteria

- Every functional requirement is covered by an automated test that fails before the implementation
  and passes after it.
- The progress helper is unit-tested for zero, partial, complete, failed and empty scenario maps.
- The three surfaces are asserted to render the same field and value for the same run.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` pass.
- A manual check at 320 CSS px shows the field without horizontal scrolling.

## 7. Assumptions

- Every supported campaign stores exactly five scenarios, so the denominator is five in normal use;
  the rule stays data-driven to tolerate legacy or inconsistent runs.
- The count is derived on every render; no cached or persisted value is added.
- The field is read-only on every surface; no interaction, filter or sort uses it.
- The label placement follows the existing card-field label pattern (uppercase CSS generated
  content) and the run-summary field pattern.

## 8. Dependencies

- `specs/002-campaign-run-selection/spec.md` for the per-campaign card contract, amended by this
  spec.
- `specs/005-campaign-run-detail/spec.md` for the run summary contract, amended by this spec.
- `specs/022-my-runs/spec.md` for the cross-campaign card contract, amended by this spec.
- `specs/campaigns/data_spec.md` for the common Campaign Run shape.
- `src/features/run-lifecycle/domain/campaign-run.ts` for the stored scenario map.

## 9. Out of scope

- Persisting the completed count or adding a stored run property.
- A per-campaign scenario denominator in the catalog or static campaign data.
- Progress bars, charts or percentage values.
- Sorting or filtering runs by progress.
- Changing scenario statuses, completion rules or campaign rules.
- New dependencies, navigation changes or storage schema changes.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-110 | The completed-scenario count appears as `completed/total` on per-campaign cards, `Mis partidas` cards and the run detail summary. |
| D-111 | Only `SUCCESSFUL` scenarios count as completed, and the denominator is the number of scenarios stored in the run. |
