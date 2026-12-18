# Spec 012 — Campaign Run Creation

**Feature Branch**: `012-campaign-run-creation`

**Created**: 2026-12-10

**Status**: Accepted

**Approved**: 2026-12-10

**Input**: User description: "Specify and build the run creation flow that turns the `Nueva partida` action into a validated, persisted Campaign Run, completing the entry path that features 002, 003 and 004 deferred."

This feature implements the common creation contract of feature 004 and the run identifier
contract of the shared data specification. Campaign rules are cited as `001 FR-x` or `004 FR-x`
where they matter; this feature's own requirements use `F012-FR-xxx`.

## 1. Context and objective

Features 002, 003 and 004 built the selection screens, their visual contract and the
persistence rules for a Campaign Run, but they deliberately left the creation form for a
future specification. The `Nueva partida` action is currently a boundary with no destination,
so a run can only appear through duplication, a JSON import or a development seed. For the
campaigns that already have a complete run detail, that makes the main entry into the
application unreachable.

This feature adds the missing creation screen for the playable campaigns, `001` and `004`. It
lets a player enter the start date, the player count, both difficulties and a validated player
roster, persists exactly one `IN_PROGRESS` run and opens its detail. It reuses the feature 004
repository, validation, retry policy and duplication behavior, the hero catalog and ordered
scenario definitions already in the application, the feature 003 visual boundary and the shared
campaign theme. It introduces no router, no runtime dependency and no persistence mechanism
other than the existing IndexedDB data-access layer.

The feature also closes the run identifier gap. The shared data contract defines a
human-readable `RunId` with a never-resetting auto-increment, while the current code injects
arbitrary identifiers. Newly created and duplicated runs will follow the shared contract, with a
persistent per-combination counter that survives deletions and advances when a backup is
imported. Existing runs keep their current identifiers.

## 2. Needs

### Users / actors

- Marvel Champions LCG player starting a new campaign run for campaign 001 or 004.
- Player group entering the shared roster: names, heroes and aspects.
- Player browsing a campaign that does not yet offer a run detail.
- Developer verifying the end-to-end entry path, persistence and responsive behavior.

### User stories

- US1 (P1): As a player, I want to create a new run from the campaign's run list so that I can
  start playing without editing development data.
- US2 (P1): As a player group, I want to enter our names, heroes and aspects with the campaign
  rules enforced so that the persisted run is valid from the first scenario.
- US3 (P1): As a player, I want clear validation messages and preserved input so that fixing a
  mistake does not mean re-entering the whole form.
- US4 (P1): As the developer, I want new runs to follow the canonical identifier contract so
  that run identity stays readable, stable and safe to merge from backups.
- US5 (P2): As a player, I want to cancel a creation and lose nothing already persisted.
- US6 (P2): As a player, I want creation failures to be explicit and retryable, never reported
  as success.
- US7 (P2): As a player, I want to understand why a campaign does not offer creation yet.
- US8 (P2): As the developer, I want to verify the form manually at mobile and desktop widths,
  with keyboard and touch.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Create a valid run (Priority: P1)

The player opens the creation screen from a playable campaign, fills the required values and
confirms. Exactly one run is persisted with the campaign's first scenario active, and its detail
opens.

**Why this priority**: This is the missing entry into the application; without it the run detail
and the campaign rules cannot be reached through the product.

**Independent Test**: From the campaign 001 run list, create a 1-player Normal run with a
non-default start date and verify the persisted run and the opened detail.

**Acceptance Scenarios**:

1. **Given** the campaign 001 run list, **When** the player activates `Nueva partida`, **Then**
   the creation screen opens with the campaign context, the current date, one player, `Normal`
   campaign difficulty and `Normal` scenario difficulty.
2. **Given** a complete valid form with a changed start date, **When** the player activates
   `Crear partida`, **Then** exactly one run is persisted with that start date,
   `IN_PROGRESS`, null `endDate`, the first scenario `CURRENT`, the remaining scenarios
   `PENDING`, and the new run's detail opens.
3. **Given** four players and `Experto` campaign difficulty, **When** the player creates the
   run, **Then** every player stores the printed HP of the selected hero as `currentHp` and the
   run detail opens.
4. **Given** `Normal` campaign difficulty, **When** the player creates the run, **Then** every
   player stores null `currentHp`.
5. **Given** campaign 004, **When** the player creates a valid run, **Then** the same creation
   contract applies and the campaign 004 detail opens.

### User Story 2 — Enter the player roster (Priority: P1)

The player chooses how many people play and enters a distinct hero, a name and the
aspect selection required by that hero's policy (none for Adam Warlock, one for a
standard hero, two different aspects for Spiderwoman) for each one.

**Why this priority**: The roster is the only part of the form that changes shape, and the
unique-hero rule is a campaign constraint that must hold before persistence.

**Independent Test**: Change the player count from one to four, select heroes, change one
selection, change the count back to two and verify the visible sections and the persisted
roster.

**Acceptance Scenarios**:

1. **Given** the default form, **When** the player changes `Número de jugadores` to 3,
   **Then** three player sections appear numbered 1, 2 and 3.
2. **Given** three player sections, **When** the player selects a hero for player 1, **Then**
   that hero is not offered to players 2 and 3.
3. **Given** a hero selected for player 1, **When** the player changes that selection, **Then**
   the previous hero is offered again to the other players.
4. **Given** two players, **When** both select `Liderazgo`, **Then** the form accepts the
   shared aspect.
5. **Given** four player sections with entered values, **When** the player reduces
   `Número de jugadores` to 2, **Then** the sections for players 3 and 4 and their values
   disappear and nothing is persisted.
6. **Given** a player name with leading or trailing spaces, **When** the run is created,
   **Then** the stored name is trimmed.

### User Story 3 — Correct validation errors (Priority: P1)

The player submits an incomplete or invalid form and gets every problem at once, with the input
preserved and the first invalid control focused.

**Why this priority**: Creation must never persist partial data, and the form must stay usable
after a failed submit.

**Independent Test**: Submit an empty form, correct every error, submit again and verify exactly
one run is persisted.

**Acceptance Scenarios**:

1. **Given** an empty form, **When** the player activates `Crear partida`, **Then** every
   missing name, hero and aspect reports its message, nothing is persisted and focus moves to
   the first invalid control.
2. **Given** a start date after the current date, **When** the player submits, **Then**
   `La fecha de inicio no puede ser futura.` is shown and nothing is persisted.
3. **Given** two players with the same hero from corrupt state, **When** the player submits,
   **Then** `Cada jugador debe usar un superhéroe distinto.` is shown and nothing is persisted.
4. **Given** a first failed submission, **When** the player fixes one field, **Then** that
   field's error disappears without another submission.
5. **Given** a first failed submission, **When** the player breaks a previously valid field,
   **Then** its error appears without another submission.
6. **Given** any failed submission, **When** the player continues editing, **Then** every
   entered value is preserved.

### User Story 4 — Stable canonical identifiers (Priority: P1)

Every newly created or duplicated run receives the shared contract's human-readable identifier,
with a counter that survives deletions and backup imports.

**Why this priority**: Run identifiers are the backup merge key and the stable anchor for
duplication; an ad-hoc identifier scheme silently breaks that contract.

**Independent Test**: Create, duplicate, delete, recreate and import runs for the same
combination and verify the sequence, the counter and the persisted identifiers.

**Acceptance Scenarios**:

1. **Given** no run for campaign 001 with the selected hero and aspect, **When** the player
   creates one, **Then** its identifier ends in `001` and follows
   `{campaignId}-{heroeId}-{aspectId}-{NNN}`.
2. **Given** an existing run for the same combination, **When** the player creates another,
   **Then** its identifier ends in the next sequential number.
3. **Given** the highest-numbered run of a combination is deleted, **When** the player creates
   another run for that combination, **Then** the deleted number is not reused.
4. **Given** a run in any status, **When** the player duplicates it, **Then** the duplicate
   receives the next canonical number for its first player's combination.
5. **Given** a backup containing a run with number `007` for a combination, **When** it is
   imported, **Then** the next creation for that combination uses a number greater than `007`.
6. **Given** a counter at `999`, **When** the player creates another run for that combination,
   **Then** nothing is persisted and
   `No se pueden crear más partidas con este superhéroe y aspecto.` is shown.
7. **Given** a run whose identifier does not follow the canonical pattern, **When** it is
   imported, **Then** no counter changes because of it.

### User Story 5 — Cancel a creation (Priority: P2)

The player leaves the creation screen without persisting anything.

**Why this priority**: Creation is an all-or-nothing operation; an abandoned draft must not
create a run.

**Independent Test**: Fill part of the form, cancel, verify the run list and an unchanged
repository.

**Acceptance Scenarios**:

1. **Given** a partially filled creation form, **When** the player activates `Cancelar`,
   **Then** the run list for the same campaign opens and no run is persisted.
2. **Given** a partially filled creation form, **When** the player navigates away by any
   supported action, **Then** the draft is discarded and no run is persisted.

### User Story 6 — Recover from a persistence failure (Priority: P2)

The player gets an explicit failure, keeps the form and can retry the same creation.

**Why this priority**: The constitution forbids reporting data as saved when persistence failed;
transient browser failures must be recoverable without re-entering the form.

**Independent Test**: Force a write failure, verify the message and the preserved values, then
retry successfully and verify one persisted run.

**Acceptance Scenarios**:

1. **Given** a valid form and a failed write, **When** the player submits, **Then**
   `No se pudo crear la partida. Inténtalo de nuevo.` appears, no success is shown and every
   value remains.
2. **Given** the failed creation, **When** the player activates `Reintentar` and the write
   succeeds, **Then** exactly one run is persisted and its detail opens.
3. **Given** a transient persistence failure, **When** the player submits, **Then** the system
   retries automatically according to the existing persistence policy.
4. **Given** a submission already in progress, **When** the player activates `Crear partida`
   again, **Then** no second run is persisted.

### User Story 7 — Understand an unavailable campaign (Priority: P2)

The player selects a campaign that has no run detail yet and sees that creation is not
available.

**Why this priority**: The app lists campaigns that cannot be played yet; a dead action must
explain itself instead of failing silently.

**Independent Test**: Open the run list for campaign 002 and verify the disabled action and the
message; open campaign 001 and verify the action is enabled.

**Acceptance Scenarios**:

1. **Given** the campaign 002 run list, **When** the screen renders, **Then** `Nueva partida` is
   disabled and `La creación de partidas para esta campaña aún no está disponible.` is shown.
2. **Given** the campaign 001 or 004 run list, **When** the screen renders, **Then**
   `Nueva partida` is enabled and no unavailable message is shown.

### User Story 8 — Verify the creation experience (Priority: P2)

The developer verifies layout, theme, keyboard focus and persistence manually.

**Why this priority**: Visual and interaction behavior is verified manually, not with snapshot
tests.

**Independent Test**: Create a four-player Expert run at 360, 640 and 1024 pixels, navigate the
form with the keyboard, reload the detail and verify the persisted values.

**Acceptance Scenarios**:

1. **Given** the creation screen at 360, 640 and 1024 pixels, **When** it renders, **Then** it
   stays in one column without horizontal scrolling and keeps the campaign theme.
2. **Given** keyboard navigation from the screen heading, **When** the player tabs through the
   form, **Then** every control and action is reachable in visual order.
3. **Given** a touch device, **When** the player uses the form, **Then** every action and
   control keeps at least a 44 by 44 CSS pixel target.
4. **Given** a created run, **When** the detail is reloaded, **Then** the persisted values are
   restored.

### Edge Cases

- The hero catalog is empty or unavailable when the creation screen opens.
- The player reduces the player count after entering data in the removed sections.
- The player changes a selected hero after another player has seen the filtered options.
- Two players hold the same hero because of corrupt state or a concurrent update.
- The start date is today, yesterday, a past date with a leap day, the future or an invalid
  calendar date.
- A player name is empty, whitespace-only or surrounded by whitespace.
- Two players share an aspect, or change aspects independently; a Spiderwoman player selects
  the same aspect in both selectors.
- A player changes the selected hero between Adam Warlock, Spiderwoman and a standard hero
  after entering aspect values; Adam Warlock has no aspect selector and no aspect error.
- The auto-increment counter reaches `999`.
- A creation fails after a number has been reserved.
- Two tabs create runs for the same combination at the same time.
- A backup contains canonical identifiers, non-canonical identifiers, duplicate identifiers or
  a number above `999`.
- A legacy run with an arbitrary identifier is duplicated.
- A corrupt run with no players is duplicated.
- A tab-sync notification or an import arrives while the creation screen is open.
- The player submits twice before the first write completes.
- A campaign has no ordered scenario definition.

## 4. Functional requirements *(mandatory)*

### Contract references

The shared data specification, features 002, 003 and 004 and the campaign specifications own the
rules. This feature owns the creation screen and the production implementation of the run
identifier contract. If a sentence below restates a rule, the referenced artifact wins.

| Area | Authoritative reference | Delta owned by this feature |
|---|---|---|
| Creation persistence | `specs/004-run-lifecycle-and-backup/spec.md` US1, F004-FR-001–F004-FR-004 | Form UI, submit behavior, navigation |
| Entry point | `specs/002-campaign-run-selection/spec.md` F002-FR-03, F002-FR-08 | Destination of `Nueva partida` |
| Visual contract | `specs/003-selection-visual/spec.md`; `specs/campaigns/visual_spec.md` | Form layout, responsive and accessibility checks |
| Run fields and validation | `specs/campaigns/data_spec.md` "Field Descriptions & Validation Rules" | On-screen validation and error presentation |
| Run identifier | `specs/campaigns/data_spec.md` "ID Generation" and "Auto-increment Lifecycle" | Generator, persistent counter, import reconciliation |
| Hero catalog | `specs/campaigns/data_spec.md` "Hero Catalog" | Hero dropdown and live printed HP |
| Hero aspect policy | `specs/032-hero-aspect-exceptions/spec.md` F032-FR-001–F032-FR-006, F032-FR-010, F032-FR-015; D-155–D-159 | Hero-aware aspect controls, validation, stored `aspects` and run-ID segment |
| Initial scenario state | `specs/campaigns/data_spec.md` "Scenario Status Progression" | First scenario `CURRENT`, the rest `PENDING` |
| Destination | `specs/005-campaign-run-detail/spec.md`; `specs/010-campaign-004-run-detail/spec.md` | Opening the new run's detail |

### Entry and campaign availability

- **F012-FR-001**: WHEN the player activates `Nueva partida` on the run selection screen of a
  playable campaign, THE SYSTEM SHALL open the run creation screen for that campaign.
- **F012-FR-002**: WHILE the campaign is not playable, THE SYSTEM SHALL disable `Nueva partida`
  on the run selection screen.
- **F012-FR-003**: WHILE the campaign is not playable, THE SYSTEM SHALL show
  `La creación de partidas para esta campaña aún no está disponible.` next to the disabled
  action.
- **F012-FR-004**: THE SYSTEM SHALL treat a campaign as playable when the application has its
  ordered scenario definitions and a run detail view; at this iteration the playable campaigns
  are `001` and `004`.
- **F012-FR-005**: WHEN the run creation screen opens, THE SYSTEM SHALL show the Spec 003
  campaign banner (cover or placeholder, campaign name and watermark) above the
  `Nueva partida` heading, with the campaign's Spanish name supplying the context.
- **F012-FR-006**: WHEN the run creation screen opens, THE SYSTEM SHALL move focus to the
  `Nueva partida` heading.
- **F012-FR-007**: THE SYSTEM SHALL reach the run creation screen only through `Nueva partida`;
  no global creation entry is added.

### Form content and defaults

- **F012-FR-008**: THE SYSTEM SHALL show `Fecha de inicio` initialized to the current date.
- **F012-FR-009**: THE SYSTEM SHALL show `Número de jugadores` as a selector with the integer
  values 1, 2, 3 and 4, initialized to 1.
- **F012-FR-010**: WHEN the player changes `Número de jugadores`, THE SYSTEM SHALL render
  exactly that many player sections numbered from 1 to the selected count in ascending order.
- **F012-FR-011**: WHEN the player reduces `Número de jugadores`, THE SYSTEM SHALL discard the
  removed players' entered values without persisting anything.
- **F012-FR-012**: THE SYSTEM SHALL show `Dificultad de campaña` with `Normal` and `Experto`,
  initialized to `Normal`.
- **F012-FR-013**: THE SYSTEM SHALL show `Dificultad de escenarios` with `Normal` and `Experto`,
  initialized to `Normal`.
- **F012-FR-014**: THE SYSTEM SHALL render each player section with a `Jugador` text input, a
  `Superhéroe` selector and the aspect control required by the selected hero policy: one
  `Aspecto` selector for standard heroes, no aspect selector plus the purple `Multiaspecto` tag
  for Adam Warlock (`ADWA`), and two selectors `Aspecto 1` and `Aspecto 2` for Spiderwoman
  (`SPWO`) (F032-FR-004; D-157).
- **F012-FR-015**: THE SYSTEM SHALL populate the `Superhéroe` selector from the hero catalog in
  catalog order, displaying each entry's `heroeName`.
- **F012-FR-016**: THE SYSTEM SHALL populate each aspect selector offered by the hero policy
  from the aspect catalog in catalog order with `Liderazgo`, `Justicia`, `Protección`,
  `Agresividad` and `Masacrismo`; `Multiaspecto` is display-only and is not an option
  (F032-FR-002, F032-FR-004).
- **F012-FR-017**: THE SYSTEM SHALL initialize every offered `Superhéroe` and `Aspecto` selector
  to an unselected state; Adam Warlock offers no aspect selector.
- **F012-FR-018**: WHEN a hero is assigned to a player, THE SYSTEM SHALL exclude that hero from
  every other player's `Superhéroe` options.
- **F012-FR-019**: WHEN a hero stops being assigned to a player, THE SYSTEM SHALL make that
  hero available to every other player again.
- **F012-FR-020**: THE SYSTEM SHALL allow two players to select the same `Aspecto`; a single
  Spiderwoman player's two aspects SHALL be distinct (F012-FR-079).
- **F012-FR-021**: THE SYSTEM SHALL NOT show a current HP field, a notes field or any
  campaign-specific field on the run creation screen.
- **F012-FR-022**: IF the hero catalog is empty or unavailable, THEN THE SYSTEM SHALL show
  `No hay superhéroes disponibles.` and SHALL disable `Crear partida`.
- **F012-FR-023**: THE SYSTEM SHALL trim leading and trailing whitespace from every player name
  before persisting it.
- **F012-FR-024**: THE SYSTEM SHALL show `Crear partida` and `Cancelar` as the screen actions.

### Validation and errors

- **F012-FR-025**: IF a player name is empty or contains only whitespace, THEN THE SYSTEM SHALL
  show `El nombre del jugador es obligatorio.` next to that player.
- **F012-FR-026**: IF a player has no hero selected, THEN THE SYSTEM SHALL show
  `Selecciona un superhéroe.` next to that player.
- **F012-FR-027**: IF a required aspect selector is empty (the standard hero selector or
  Spiderwoman's `Aspecto 1` or `Aspecto 2`), THEN THE SYSTEM SHALL show `Selecciona un aspecto.`
  for each empty selector next to that player; Adam Warlock never triggers an aspect error
  (F032-FR-005).
- **F012-FR-028**: IF two players have the same hero, THEN THE SYSTEM SHALL show
  `Cada jugador debe usar un superhéroe distinto.` for the affected players.
- **F012-FR-029**: IF `Fecha de inicio` is after the current date, THEN THE SYSTEM SHALL show
  `La fecha de inicio no puede ser futura.`
- **F012-FR-030**: IF `Fecha de inicio` is empty or is not a valid calendar date, THEN THE
  SYSTEM SHALL show `La fecha de inicio no es válida.`
- **F012-FR-031**: WHEN the player submits a form with one or more validation errors, THE SYSTEM
  SHALL persist nothing and SHALL show every error at once.
- **F012-FR-032**: WHEN the player submits a form with one or more validation errors, THE SYSTEM
  SHALL move focus to the first invalid control in visual order.
- **F012-FR-033**: WHEN validation or persistence fails, THE SYSTEM SHALL keep every value the
  player entered.
- **F012-FR-034**: AFTER the first submission, WHEN an invalid field becomes valid, THE SYSTEM
  SHALL remove its error without another submission.
- **F012-FR-035**: AFTER the first submission, WHEN a valid field becomes invalid, THE SYSTEM
  SHALL show its error without another submission.
- **F012-FR-036**: WHEN the player submits a form that passes validation, THE SYSTEM SHALL
  validate the complete form again immediately before persisting.
- **F012-FR-037**: WHILE a creation is in progress, THE SYSTEM SHALL disable `Crear partida`
  and SHALL ignore additional submissions.

### Persistence and initial state

- **F012-FR-038**: WHEN the player submits a valid form, THE SYSTEM SHALL persist exactly one
  new Campaign Run.
- **F012-FR-039**: THE SYSTEM SHALL set the new run's `status` to `IN_PROGRESS` and its
  `endDate` to null.
- **F012-FR-040**: THE SYSTEM SHALL store the selected `startDate` unchanged.
- **F012-FR-041**: THE SYSTEM SHALL store `playerCount` equal to the selected player count and
  `playerNumber` from 1 to `playerCount` in array order.
- **F012-FR-042**: THE SYSTEM SHALL store each player's trimmed `playerName`, selected
  `heroeId`, selected `heroeName` and `aspects: HeroAspect[]`: one aspect for standard heroes,
  two distinct aspects in aspect-catalog order for Spiderwoman, and an empty array for Adam
  Warlock (F032-FR-003; D-155, D-159).
- **F012-FR-043**: IF campaign difficulty is `EXPERT`, THEN THE SYSTEM SHALL initialize each
  player's `currentHp` with the selected hero's printed HP from the hero catalog.
- **F012-FR-044**: IF campaign difficulty is `NORMAL`, THEN THE SYSTEM SHALL store each
  player's `currentHp` as null.
- **F012-FR-045**: THE SYSTEM SHALL initialize the first scenario in the campaign's defined
  order as `CURRENT` and every remaining scenario as `PENDING`.
- **F012-FR-046**: THE SYSTEM SHALL NOT store `notes` or any campaign-specific field in the new
  run.
- **F012-FR-047**: WHEN the new run is persisted, THE SYSTEM SHALL open the new run's detail
  view.
- **F012-FR-048**: THE SYSTEM SHALL allow `Dificultad de campaña` and `Dificultad de escenarios`
  to be chosen independently.

### Run identifiers

- **F012-FR-049**: THE SYSTEM SHALL generate the new run's identifier in the form
  `{campaignId}-{heroeId}-{aspectId}-{NNN}`, where `aspectId` is a hero aspect identifier or
  `MULTIASPECT` (F032-FR-010).
- **F012-FR-050**: THE SYSTEM SHALL derive the identifier's aspect segment from the first
  player's `aspects`: its single aspect identifier when exactly one aspect is stored, or
  `MULTIASPECT` when zero or two aspects are stored; existing five-aspect identifiers remain
  valid (F032-FR-010; D-155).
- **F012-FR-051**: THE SYSTEM SHALL format the auto-increment component as exactly three
  zero-padded digits from `001` to `999`.
- **F012-FR-052**: THE SYSTEM SHALL take the auto-increment component from a persistent counter
  per campaign, hero and aspect segment combination, including the `MULTIASPECT` segment
  (F032-FR-010).
- **F012-FR-053**: THE SYSTEM SHALL keep each counter across reloads and SHALL NOT reset it
  when runs of its combination are deleted.
- **F012-FR-054**: THE SYSTEM SHALL never decrease a counter.
- **F012-FR-055**: WHEN a run with a canonical identifier is persisted by creation or
  duplication, or is merged by import, THE SYSTEM SHALL ensure the counter for the identifier's
  combination is at least the identifier's number.
- **F012-FR-056**: THE SYSTEM SHALL ignore identifiers that do not follow the canonical pattern
  when advancing counters.
- **F012-FR-057**: IF the next number for a combination would exceed `999`, THEN THE SYSTEM
  SHALL persist nothing and SHALL show
  `No se pueden crear más partidas con este superhéroe y aspecto.`
- **F012-FR-058**: IF a run with the generated identifier already exists, THEN THE SYSTEM SHALL
  NOT overwrite it and SHALL report the creation failure.
- **F012-FR-059**: IF a creation fails after reserving an auto-increment number, THEN THE
  SYSTEM SHALL NOT reuse that number for a later creation.
- **F012-FR-060**: WHEN a run is duplicated, THE SYSTEM SHALL generate the duplicate's
  identifier with the canonical format and counter rules.
- **F012-FR-061**: WHEN two creations for the same combination run concurrently, THE SYSTEM
  SHALL assign different auto-increment numbers and SHALL persist both runs.
- **F012-FR-062**: THE SYSTEM SHALL NOT include the identifier counters in the backup file.
- **F012-FR-063**: IF a run selected for duplication has no players, THEN THE SYSTEM SHALL NOT
  duplicate it and SHALL report the failure.

### Failure, cancellation and navigation

- **F012-FR-064**: IF persisting the new run fails, THEN THE SYSTEM SHALL show
  `No se pudo crear la partida. Inténtalo de nuevo.` and SHALL NOT show success.
- **F012-FR-065**: IF persisting the new run fails, THEN THE SYSTEM SHALL offer `Reintentar` and
  SHALL retry the same creation with the current form values.
- **F012-FR-066**: WHEN a transient persistence failure occurs, THE SYSTEM SHALL retry
  automatically according to the existing persistence policy.
- **F012-FR-067**: WHEN the player activates `Cancelar`, THE SYSTEM SHALL discard the draft
  without persisting anything.
- **F012-FR-068**: WHEN the player activates `Cancelar`, THE SYSTEM SHALL return to the run
  selection screen for the same campaign.
- **F012-FR-069**: WHEN the run creation screen is left by any supported navigation, THE SYSTEM
  SHALL discard the draft without persisting it.
- **F012-FR-070**: THE SYSTEM SHALL NOT show a success message before the run is persisted.

### Non-functional requirements

These are the applicable presentation, language, accessibility and platform constraints.

- **F012-FR-071**: THE SYSTEM SHALL use European Spanish for every label, message and action on
  the run creation screen.
- **F012-FR-072**: THE SYSTEM SHALL apply the campaign theme to the run creation screen using
  the shared theme tokens.
- **F012-FR-073**: THE SYSTEM SHALL render the run creation screen without horizontal scrolling
  at 360, 640 and 1024 CSS pixels.
- **F012-FR-074**: THE SYSTEM SHALL keep every control reachable by keyboard in visual order.
- **F012-FR-075**: THE SYSTEM SHALL provide touch targets of at least 44 by 44 CSS pixels for
  every action and control.
- **F012-FR-076**: THE SYSTEM SHALL associate every input with a visible Spanish label.
- **F012-FR-077**: THE SYSTEM SHALL announce form-level validation errors through a live region
  and SHALL associate each field error with its control.
- **F012-FR-078**: THE SYSTEM SHALL NOT introduce a router, URL state, runtime dependency or a
  persistence mechanism other than the existing IndexedDB data-access layer.

### Hero aspect policy (feature 032)

- **F012-FR-079**: IF a Spiderwoman (`SPWO`) player submits the same aspect in both selectors,
  THEN THE SYSTEM SHALL show `Selecciona dos aspectos diferentes.` next to that player, move
  focus to the first conflicting control and SHALL persist nothing (F032-FR-005).
- **F012-FR-080**: WHEN the player changes a player's `Superhéroe` selection during creation,
  THE SYSTEM SHALL reset that player's aspect entries, re-render the aspect controls for the
  new hero policy and preserve the player's other values (F032-FR-006; D-159).
- **F012-FR-081**: WHILE a Spiderwoman (`SPWO`) player has an aspect selected in either creation
  selector, THE SYSTEM SHALL disable that aspect's option in the other selector and re-enable it
  when the selection changes (F032-FR-004).

## 5. Key entities

- **Campaign Run (new)**: persists `runId`, `campaignId`, `status` as `IN_PROGRESS`,
  `startDate`, `endDate` as null, `playerCount`, `campaignDifficulty`, `scenarioDifficulty`,
  `players` and `scenarios`. It stores no `notes` and no campaign-specific field at creation.
- **Player entry**: persists `playerNumber`, trimmed `playerName`, `heroeId`, `heroeName`,
  `aspects` and `currentHp`. `aspects` is the hero-policy list (one aspect for standard
  heroes, two distinct aspects in catalog order for Spiderwoman, empty for Adam Warlock;
  F032-FR-003). `currentHp` is derived at creation from the hero catalog: printed HP in
  `EXPERT`, null in `NORMAL`.
- **Run identifier counter**: internal metadata, not user data, keyed by campaign, hero and
  aspect segment (including `MULTIASPECT`). It stores the highest number issued, survives
  reloads and deletions, advances on creation, duplication and import, never decreases and is
  not included in backups.
- **Hero catalog**: read-only catalog with `heroeId`, `heroeName`, `heroeAlterEgo` and
  `heroePrintedHp`. Only `heroeId` and `heroeName` are stored in the run.
- **Scenario definition**: the campaign's ordered scenario keys. The first key becomes
  `CURRENT`; every later key becomes `PENDING`.
- **Playable campaign**: a campaign with ordered scenario definitions and a run detail view;
  currently `001` and `004`.
- **Creation draft**: the in-memory form state. It is discarded when the screen is left and is
  never persisted.

## 6. Success criteria *(mandatory)*

- **SC-001**: A 1-player `Normal` run for campaign 001 and a 4-player `Experto` run for campaign
  004 can be created from their run lists and land on their detail views.
- **SC-002**: Every functional requirement has an automated test derived from an acceptance
  scenario, except the visual and interaction checks that are verified manually.
- **SC-003**: An incomplete form (missing name, hero or required aspect, a duplicate Spiderwoman
  aspect pair), a duplicate hero, a future date, an invalid date and an empty hero catalog
  persist nothing and show the specified messages.
- **SC-004**: Player count changes, hero exclusion and restoration, hero-change aspect reset,
  shared aspects and trimmed names behave as specified.
- **SC-005**: The persisted run has `IN_PROGRESS`, null `endDate`, the chosen start date and
  difficulties, sequential player numbers, the correct HP rule, the first scenario `CURRENT`,
  the rest `PENDING`, and no notes or campaign-specific fields.
- **SC-006**: Creation and duplication follow the canonical identifier format; counters survive
  deletions, advance on import, block at `999` and never reuse a reserved number.
- **SC-007**: A failed write keeps the form, shows the error, allows retry and never reports
  success; transient failures retry automatically and repeated submissions create at most one
  run.
- **SC-008**: Cancel and supported navigation discard the draft and persist nothing; playable
  and non-playable campaign entry states are correct.
- **SC-009**: The manual checks at 360, 640 and 1024 pixels pass for layout, campaign theme,
  keyboard order, focus and touch targets.
- **SC-010**: `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` pass,
  and no runtime dependency, router, URL state or second persistence mechanism is introduced.

## 7. Assumptions

- Defaults: one player, `Normal` campaign difficulty, `Normal` scenario difficulty and the
  current date.
- `Cancelar` and any supported navigation discard the draft immediately without a confirmation
  dialog, because nothing is persisted and no stored data is at risk.
- Player names are required and trimmed; duplicate player names are allowed; no new maximum
  length is imposed because the shared contract defines none.
- `Superhéroe` and the aspect selectors have no default value; standard heroes need one aspect,
  Spiderwoman needs two different aspects, and Adam Warlock has no aspect selector (feature 032).
- The hero catalog is bundled static data. "Unavailable" means an empty or missing catalog at
  runtime, not a network request.
- The playable set is `001` and `004`. A future feature that adds ordered scenario definitions
  and a run detail extends it.
- Existing runs with arbitrary identifiers remain valid. The canonical format applies only to
  new runs and does not migrate stored identifiers.
- The counter is internal metadata, not user data and not part of the backup. Import
  reconstructs it from canonical identifiers.
- A failed creation may leave a gap in the sequence; a number is never reused.
- The draft lives only in memory; reloading the page discards it.
- Campaign-specific fields and notes stay absent at creation and are recorded later from the
  run detail.
- Manual visual verification is the acceptance mechanism for layout, theme, keyboard focus and
  touch targets.
- The creation screen reuses the shared form styles and the campaign theme; no new visual
  identity is introduced.
- Returning to the run list after a detail visit reloads the list through the existing screen
  behavior; this feature does not add live list synchronization.

## 8. Dependencies

- `specs/004-run-lifecycle-and-backup/spec.md` for the creation persistence contract, retry
  policy and duplication rules.
- `specs/002-campaign-run-selection/spec.md` for the `Nueva partida` entry boundary.
- `specs/003-selection-visual/spec.md` for the selection visual contract and touch targets.
- `specs/005-campaign-run-detail/spec.md` for the campaign 001 detail destination.
- `specs/010-campaign-004-run-detail/spec.md` and `specs/011-campaign-004-reputation/spec.md`
  for the campaign 004 detail destination.
- `specs/campaigns/data_spec.md` for the RunId format, field rules, HP initialization, unique
  hero rule and date validation.
- `specs/032-hero-aspect-exceptions/spec.md` for the hero aspect policy, `aspects` storage
  shape and `MULTIASPECT` run-ID segment (F032-FR-001–F032-FR-006, F032-FR-010, F032-FR-015;
  D-155–D-159).
- `specs/campaigns/visual_spec.md` for form, button, token, layout and responsive rules.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` and
  `specs/campaigns/001-the-rise-of-red-skull/data_spec.md` for the campaign 001 scenario order
  and fields.
- `specs/campaigns/004-sinister-motives/spec.md` and
  `specs/campaigns/004-sinister-motives/data_spec.md` for the campaign 004 scenario order and
  fields.
- `.sources/data/superheroes/superheroesData.json` for the hero catalog source.
- `.specify/memory/constitution.md` for the test-first, dependency, persistence and language
  rules.

## 9. Out of scope

- Creation for campaigns `002`, `003`, `005`, `006`, `007`, `008` and `010`.
- Placeholder run detail views for those campaigns.
- Notes, initial HP and campaign-specific fields in the creation form.
- Editing or deleting a persisted run's roster, player count or campaign difficulty.
- Manual campaign completion or status overrides.
- A global creation entry outside the run selection screen.
- Draft persistence across reloads or browser back and forward navigation.
- Backup export and import UI; only the identifier-counter reconciliation at the data level is
  included.
- Changes to the backup wire format or schema version.
- Changes to campaign rules, scenario data or source transcriptions.
- A new visual identity or a redesign of existing screens.
- Player avatars, hero pack ownership filters or card scanning.
- Undo after a run is persisted.
- Multi-device or cloud synchronization.
- A router, URL state, runtime dependency or a second persistence mechanism.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-48 | New runs use the shared canonical `RunId` with a persistent per-combination counter. The counter survives deletions, advances on import, never decreases and is not exported; existing identifiers are not migrated. |
| D-49 | Creation is offered only for playable campaigns (`001` and `004`). Every other active campaign shows a disabled `Nueva partida` and an explanatory message. |
| D-50 | A successful creation opens the new run's detail view instead of returning to the run list. |
| D-51 | The creation form contains only the start date, player count, both difficulties and the player roster. Notes and initial HP are absent; `EXPERT` HP is initialized from the hero catalog's printed HP. |
| D-52 | Duplication uses the same canonical identifier generator and counter as creation, so every new run follows the shared contract. |
| D-53 | Validation runs on submit, then live for fields that already failed; `Crear partida` stays enabled until a save is in flight. |
| D-112 | Run creation reuses the shared Spec 003 campaign banner and keeps `Nueva partida` as the single page heading. |
| 2026-09-18 | Aspects are editable between scenarios in all difficulties; creation requires an aspect for every player. |
| 2026-09-20 | Duplicated runs preserve status and all other data; only the identifier and start date change. Hero alter ego and printed HP stay live references from the catalog. |
| D-155–D-159 | Hero aspect policy: `ADWA` has zero aspects and shows `Multiaspecto`, `SPWO` requires two distinct aspects, standard heroes keep one; store `aspects: HeroAspect[]`, reset aspects on hero change and use the `MULTIASPECT` run-ID segment when the first player has zero or two aspects. |

### Feature 032 amendment (2026-12-18)

Aspect controls are hero-policy aware: standard heroes keep one `Aspecto` selector, Adam
Warlock (`ADWA`) has no selector and shows the purple `Multiaspecto` tag, and Spiderwoman
(`SPWO`) requires two selectors `Aspecto 1` and `Aspecto 2` with distinct values, each disabling
the aspect currently chosen in the other selector. Changing the selected hero resets that player's aspect entries; missing selections show
`Selecciona un aspecto.` per empty selector and a duplicate Spiderwoman pair shows
`Selecciona dos aspectos diferentes.`; nothing invalid is persisted. Players store
`aspects: HeroAspect[]` in aspect-catalog order (empty for Adam Warlock), and the
identifier aspect segment is the first player's single aspect or `MULTIASPECT` for zero or
two aspects, with the counter key including that segment; existing five-aspect identifiers
remain valid. See `specs/032-hero-aspect-exceptions/spec.md` (F032-FR-003–F032-FR-006,
F032-FR-010; D-155–D-159).
