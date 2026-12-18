# Spec 032 — Hero Aspect Exceptions

**Feature Branch**: `032-hero-aspect-exceptions`

**Created**: 2026-12-18

**Status**: Draft

**Input**: User description: "I want to add two exceptions when you pick an aspect while choosing a superhero: Adam Warlock is multiaspect exclusively, so no aspect must be chosen; Spiderwoman must choose two different aspects, showing both aspects. Create a multiaspect category only allowed on specific superheroes, with a purple chip for Warlock and both colours divided by a diagonal line for Spiderwoman."

This feature's requirements use the `F032-FR-xxx` namespace. It extends the player aspect catalog
from `specs/031-aspect-source-catalog/spec.md` and the player model in
`specs/campaigns/data_spec.md`. A hero aspect policy gives Adam Warlock no aspect, Spiderwoman
two distinct aspects and every other hero the existing single aspect. Player data moves from a
single `aspect` to an `aspects` array, with IndexedDB migration, backup schema version 2 and
updated UI rendering and validation.

## 1. Context and objective

Players currently choose one aspect for every hero, and that single value is persisted as
`PlayerData.aspect`. It also feeds the run identifier, backup validation, aspect filters,
statistics and aspect chips in `Mis partidas` and the campaign run list. The same five-aspect
assumption exists in creation, run detail, filters, statistics and backup code.

The game has two exceptions:

- Adam Warlock (`ADWA`) is multiaspect: he has no single aspect to select and must be displayed
  as the purple `Multiaspecto` tag.
- Spiderwoman (`SPWO`) chooses two different aspects; creation and run detail must require two
  distinct values, and her chips must show both colours split diagonally.

The objective is to introduce a small, explicit hero aspect policy for these two heroes, persist
zero, one or two aspects per player, and carry that model through creation, editing, chips,
filters, statistics, run identifiers, IndexedDB and backup import/export.

## 2. Needs

### Users / actors

- Campaign Tracker player creating a run who selects Adam Warlock or Spiderwoman and expects the
  aspect fields to adapt to that hero.
- Campaign Tracker player editing a run between scenarios and expecting the same hero aspect
  rules to apply.
- Campaign Tracker player reviewing runs in the campaign list, `Mis partidas`, filters and
  statistics and seeing the correct aspect information.
- Campaign Tracker player with existing runs or backups who must keep their data after the
  schema change.

### User stories

- **US1 (P1)**: As a player creating a run, I want Adam Warlock to have no aspect selector and
  Spiderwoman to require two different aspects, so that each hero follows its game rules.
- **US2 (P1)**: As a player viewing run lists, I want a purple `Multiaspecto` chip for Adam
  Warlock and a diagonal two-colour chip for Spiderwoman, so that I can identify their aspects
  at a glance.
- **US3 (P1)**: As a player editing a run between scenarios, I want the hero aspect rules to
  remain enforced, so that Adam Warlock stays multiaspect and Spiderwoman keeps two different
  aspects.
- **US4 (P1)**: As an existing player, I want my stored runs and v1 backups migrated to the new
  aspect shape without losing data, so that upgrading does not discard my runs.
- **US5 (P2)**: As a player using aspect filters and statistics, I want filtered runs and counts
  to reflect Spiderwoman's two aspects and exclude Adam Warlock from aspect counts, so that the
  summaries remain accurate.

## 3. User scenarios and testing

### User Story 1 — Hero-specific aspect selection in creation (Priority: P1)

**Independent Test**: Render the run creation screen, select Adam Warlock and verify no aspect
control is present while the `Multiaspecto` tag is shown; select Spiderwoman and verify two
aspect selectors are present and require distinct values; verify a normal hero keeps the single
selector and the existing validation.

**Acceptance scenarios**:

1. **Given** the creation screen with an empty player section, **When** the player selects any
   hero other than Adam Warlock and Spiderwoman, **Then** one `Aspecto` selector is shown with
   the five aspects in source order and it must be selected before the run can be created.
2. **Given** the creation screen, **When** the player selects Adam Warlock, **Then** no
   `Aspecto` selector exists for that player, a purple `Multiaspecto` tag is shown, no aspect
   validation error can occur, and the submitted player stores an empty `aspects` array.
3. **Given** the creation screen, **When** the player selects Spiderwoman, **Then** two aspect
   selectors are shown (each offering the five aspects in source order), both are required, each
   selector disables the aspect currently chosen in the other selector, the same aspect cannot be
   chosen twice, and an invalid pair is not persisted.
4. **Given** Spiderwoman is selected and one or both aspect selectors are empty, **When** the
   draft is validated, **Then** `Selecciona un aspecto.` is shown for each empty selector, the
   first empty control receives focus and nothing is persisted.
5. **Given** Spiderwoman is selected with the same aspect in both selectors, **When** the draft
   is validated, **Then** `Selecciona dos aspectos diferentes.` is shown, the invalid pair is not
   persisted and the first conflicting control receives focus.
6. **Given** a player already has an aspect value, **When** the player changes the selected hero,
   **Then** the player's aspect entries are reset and the controls match the new hero policy.
7. **Given** Spiderwoman with two valid distinct aspects, **When** the run is created, **Then**
   the two aspects are stored in aspect-catalog order.

### User Story 2 — Aspect chips for multiaspect and dual-aspect heroes (Priority: P1)

**Independent Test**: Render run cards in the campaign run list and `Mis partidas` for Adam
Warlock, Spiderwoman and a normal hero, and assert the chip text, values and split styling hooks.

**Acceptance scenarios**:

1. **Given** a normal single-aspect player, **When** the run card renders, **Then** the existing
   aspect chip is shown with the aspect Spanish label and colour token.
2. **Given** an Adam Warlock player with an empty `aspects` array, **When** the run card renders,
   **Then** a purple chip labelled `Multiaspecto` is shown using `--aspect-multiaspect` and the
   English constant `Multiaspect` is exposed alongside the Spanish name.
3. **Given** a Spiderwoman player with two aspects, **When** the run card renders, **Then** one
   chip shows both Spanish aspect labels and its two colours split by a diagonal line.
4. **Given** a migrated legacy Spiderwoman player with one stored aspect, **When** the run card
   renders, **Then** the single aspect chip remains visible without inventing a second aspect.

### User Story 3 — Hero aspect rules in run detail (Priority: P1)

**Independent Test**: Open run detail for a run containing Adam Warlock, Spiderwoman and a normal
hero, verify the aspect controls and persist an edit for each editable case.

**Acceptance scenarios**:

1. **Given** a run containing a normal hero, **When** the player panel renders, **Then** the
   existing aspect selector is shown and changing it persists the single new aspect.
2. **Given** a run containing Adam Warlock, **When** the player panel renders, **Then** no aspect
   selector exists for that player and the purple `Multiaspecto` tag is shown.
3. **Given** a run containing Spiderwoman, **When** the player panel renders, **Then** two
   aspect selectors show her current aspects, each disables the aspect currently chosen in the
   other selector, and a change that produces two distinct aspects is persisted.
4. **Given** Spiderwoman with two different aspects, **When** the player chooses the same aspect
   in both selectors, **Then** `El aspecto no es válido.` is reported, the run is not persisted
   and the stored pair remains unchanged.
5. **Given** a terminal run, **When** the player panel renders for Spiderwoman or a normal hero,
   **Then** the aspect controls are disabled; Adam Warlock still shows the non-editable
   `Multiaspecto` tag.

### User Story 4 — Persistence, run ID and backup migration (Priority: P1)

**Independent Test**: Migrate an IndexedDB v3 database containing old runs, round-trip new v2
backups and import a v1 backup; verify the resulting runs use `aspects`, keep data and accept
existing run IDs.

**Acceptance scenarios**:

1. **Given** a stored run whose players have the old single `aspect`, **When** IndexedDB schema
   version 4 upgrades the database, **Then** each normal player stores `aspects: [aspect]`,
   Adam Warlock stores `aspects: []`, Spiderwoman keeps her one stored aspect as a legacy
   single-aspect pair and all other run fields are preserved.
2. **Given** a v2 backup, **When** it is exported, **Then** every player contains `aspects` and
   no `aspect` field, and the envelope reports schema version 2.
3. **Given** a valid v1 backup, **When** it is imported, **Then** its runs convert with the same
   legacy rules, are merged non-destructively and counts are reported as before.
4. **Given** an invalid run in a v1 or v2 backup, **When** it is imported, **Then** it is
   discarded without changing local runs.
5. **Given** a first player with two aspects or no aspects, **When** a run is created or
   duplicated, **Then** the run ID uses `MULTIASPECT` as its aspect segment and the counter key
   includes that segment; single-aspect runs keep their existing aspect segment.
6. **Given** an existing run ID with one of the five aspect identifiers, **When** it is parsed,
   **Then** it remains valid and unchanged.
7. **Given** a valid or invalid player array, **When** backup or creation validation runs,
   **Then** the hero policy decides validity: normal heroes require one valid aspect, Adam
   Warlock requires none, Spiderwoman requires two distinct aspects on creation and edit, and
   persisted validation accepts a migrated single aspect as her legacy pair.

### User Story 5 — Filters and statistics (Priority: P2)

**Independent Test**: Build filter and statistics results for runs containing Adam Warlock,
Spiderwoman and single-aspect players.

**Acceptance scenarios**:

1. **Given** an aspect filter selected, **When** a Spiderwoman run has either chosen aspect
   selected, **Then** the run matches; when neither matches, the run does not match.
2. **Given** an aspect filter selected, **When** a run contains only Adam Warlock as an aspect
   holder, **Then** no aspect filter matches that run and `Multiaspecto` is not offered as a
   filter option.
3. **Given** statistics include a Spiderwoman player with two aspects, **When** the aspect
   distribution is built, **Then** both aspects receive a count and Adam Warlock adds no aspect
   row count.

## 4. Functional requirements

- **F032-FR-001**: THE SYSTEM SHALL resolve a hero aspect policy from the persisted `heroeId`:
  `ADWA` has zero aspects and uses the multiaspect tag, `SPWO` has two distinct aspects, and all
  other heroes have one aspect. Only explicitly registered heroes may receive an exception.
- **F032-FR-002**: THE SYSTEM SHALL expose the multiaspect names `Multiaspect` (English) and
  `Multiaspecto` (Spanish) and use the Spanish name for player-facing text.
- **F032-FR-003**: THE SYSTEM SHALL persist `PlayerData.aspects: HeroAspect[]` instead of a
  single `aspect`, with canonical aspect-catalog order for a two-aspect pair.
- **F032-FR-004**: THE SYSTEM SHALL render the creation aspect control according to the selected
  hero policy: one required select for standard heroes, no selector plus the purple
  `Multiaspecto` chip for Adam Warlock, and two required selectors for Spiderwoman whose options
  each disable the aspect currently chosen in the other selector.
- **F032-FR-005**: THE SYSTEM SHALL reject a Spiderwoman creation draft that is missing an
  aspect or contains the same aspect twice, showing `Selecciona un aspecto.` per empty selector
  or `Selecciona dos aspectos diferentes.` for duplicates, and SHALL not persist invalid drafts.
- **F032-FR-006**: THE SYSTEM SHALL reset a player's aspect entries when the selected hero
  changes during creation.
- **F032-FR-007**: THE SYSTEM SHALL render aspect chips from the player aspect list and hero
  policy: single chips as before, a purple `--aspect-multiaspect` chip labelled `Multiaspecto`
  for zero aspects, and a diagonal two-colour split chip with both Spanish labels for two
  aspects in both the campaign run list and `Mis partidas`.
- **F032-FR-008**: THE SYSTEM SHALL enforce hero aspect policies in run detail: one editable
  selection for standard heroes, no selector and a `Multiaspecto` tag for Adam Warlock, two
  editable selections for Spiderwoman requiring distinct values and each disabling the aspect
  currently chosen in the other selector, and disabled controls for terminal runs.
- **F032-FR-009**: THE SYSTEM SHALL reject a run-detail aspect edit that violates the hero
  policy with `INVALID_ASPECT` and the Spanish message `El aspecto no es válido.`, persisting
  nothing.
- **F032-FR-010**: THE SYSTEM SHALL extend the run-ID aspect segment with `MULTIASPECT` for a
  first player with zero or two aspects, keep existing single-aspect run IDs valid, and use the
  resolved segment in counter reserve, observe and duplicate flows.
- **F032-FR-011**: THE SYSTEM SHALL upgrade IndexedDB schema version 3 to version 4 in place,
  converting `player.aspect` to `player.aspects` using the legacy rules in D-160 and preserving
  all other run data.
- **F032-FR-012**: THE SYSTEM SHALL bump the backup schema to version 2, export `aspects`,
  convert valid v1 backups to v2 on import with the D-160 rules, accept legacy single-aspect
  Spiderwoman players in persisted validation and continue discarding invalid runs.
- **F032-FR-013**: THE SYSTEM SHALL match aspect filters against any aspect in any player and
  SHALL NOT offer multiaspect as a filter option; statistics SHALL count every stored aspect for
  every player and add no aspect count for Adam Warlock.
- **F032-FR-014**: THE SYSTEM SHALL declare `--aspect-multiaspect` in the shared tokens and
  expose the multiaspect visual in the shared campaign theme, with no external dependency and no
  CSS hardcoded colour outside token declarations.
- **F032-FR-015**: THE SYSTEM SHALL validate creation input, backup players and run-detail
  edits against the hero policy and SHALL preserve the existing non-destructive import merge and
  retryable persistence semantics.

## 5. Key entities

- **Hero aspect policy**: derived from `heroeId`; one of standard (one aspect), multiaspect
  (`ADWA`, zero aspects) or dual-distinct (`SPWO`, two different aspects). Only explicit
  exceptions deviate from standard.
- **Multiaspect tag**: `{ id: 'MULTIASPECT', englishName: 'Multiaspect', spanishName: 'Multiaspecto' }`,
  a display category for the hero policy, not a selectable `HeroAspect`.
- **Player aspect list**: `aspects: HeroAspect[]` stored on every player; zero, one or two valid
  catalog identifiers depending on the hero policy and legacy state.
- **Run ID aspect segment**: existing `HeroAspect` identifier or `MULTIASPECT`, derived from the
  first player's aspect list.
- **Backup schema v2**: same envelope format with `schemaVersion: 2`; players carry `aspects`
  instead of `aspect`.

## 6. Success criteria

- Unit tests prove the policy resolves only `ADWA` and `SPWO` as exceptions and every other
  catalog hero as standard; they prove `Multiaspect`/`Multiaspecto` names and validation rules.
- Creation and detail tests cover Adam Warlock, Spiderwoman, normal heroes and terminal runs,
  including invalid duplicate selections and persistence results.
- Chip tests cover single, purple multiaspect and diagonal two-colour chips in both list views.
- Migration tests prove IndexedDB v3 data converts to version 4 and v1 backups convert to v2
  without losing runs; run-ID and counter tests cover `MULTIASPECT`.
- Filter and statistics tests cover Spiderwoman matching either aspect and Adam Warlock adding
  no aspect counts.
- `npm run build`, `npm run lint`, `npm run test:ci`, `npm run lint:lang`, `npm run lint:tokens`
  and `npm run verify:docs` pass.
- Visual checks verify the purple tag and diagonal split chip on desktop and mobile, including
  readable text contrast.

## 7. Assumptions

- The hero policy is keyed by the existing stable hero identifiers `ADWA` and `SPWO`; future
  exceptions require adding an explicit policy entry.
- The five-aspect source catalog `.sources/data/player/aspects.json` keeps its current shape and
  entries; multiaspect is not added to that selectable list.
- Spiderwoman's two selects are labelled `Aspecto 1` and `Aspecto 2`; the canonical stored order
  follows the aspect catalog order, independent of selection order.
- Legacy Adam Warlock runs drop their obsolete single aspect because that value no longer
  represents a valid Adam Warlock aspect; this is intentional normalization rather than data
  loss.
- Legacy Spiderwoman runs with one aspect remain readable and display a single chip; the second
  aspect can be chosen in run detail, after which the pair is stored and validated as two
  distinct aspects. Changing only one selector of such a legacy single-aspect run is rejected
  with `El aspecto no es válido.` until both distinct aspects are selected.
- Duplicating a legacy single-aspect Spiderwoman run keeps that aspect's identifier as the
  run-ID segment; `MULTIASPECT` is used only when the first player has zero or two aspects.
- `Multiaspecto` is a display-only tag and not an option in the aspect selector, filter panel or
  statistics distribution.

## 8. Dependencies

- `specs/031-aspect-source-catalog/spec.md` — five-aspect source catalog, labels and order.
- `specs/campaigns/data_spec.md` — shared player data, validation and run ID contract.
- `specs/012-campaign-run-creation/spec.md` — creation selectors, validation and persistence.
- `specs/003-selection-visual/spec.md` — aspect chip and global aspect token contract.
- `specs/004-run-lifecycle-and-backup/spec.md` — run lifecycle, persistence and backup/import.
- `.sources/data/player/aspects.json` — aspect identifiers, labels and display order.
- `src/features/campaign-run-detail/data/hero-catalog.ts` — hero identifiers used to register
  exceptions and to test the policy coverage.

## 9. Out of scope

- Adding new selectable aspects or changing the five aspects or their labels.
- Campaign-specific hero restrictions or deck-building rules beyond the aspect selection policy.
- Changing aspect colour tokens other than adding `--aspect-multiaspect`.
- Adding an aspect filter option or statistics row for `Multiaspecto`.
- Reworking campaign scenario rules, player HP rules or difficulty rules.
- Translating the application into English; the English multiaspect name is exposed as a catalog
  value only.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-155 | Persist `aspects: HeroAspect[]`, register `ADWA`/`SPWO` hero policies, migrate IndexedDB to version 4 and backup format to version 2, and extend run IDs with `MULTIASPECT`. |
| D-156 | `Multiaspecto` is a display-only tag; Spiderwoman matches either aspect filter and statistics count both aspects; Adam Warlock adds no aspect count. |
| D-157 | Adam Warlock has no selector in creation or run detail; Spiderwoman has two distinct selectors; run detail aspect editing remains available. |
| D-158 | Use `Multiaspect`/`Multiaspecto` names, purple `--aspect-multiaspect` chip and diagonal split chip for Spiderwoman's two colours and labels. |
| D-159 | Changing a hero resets aspect entries; stored two-aspect pairs follow aspect-catalog order. |
| D-160 | Legacy v1 runs and backups keep one stored aspect for ordinary heroes and Spiderwoman and drop Adam Warlock's obsolete single aspect; migrated Spiderwoman single-aspect runs remain readable until a second distinct aspect is chosen. |
