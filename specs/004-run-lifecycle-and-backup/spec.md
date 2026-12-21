# Spec 004 — Campaign Run Lifecycle & Backup/Import

This feature’s requirements use the `F004-FR-xxx` namespace. Older plans and tasks
cite `FR-...` without a namespace; map them by numeric suffix.

## 1. Context and objective

The application records campaign runs. AGENTS.md defines operational rules for run
creation, entry, duplication, abandonment, deletion, status reversion, and JSON
backup/export/import, but none of the feature specs encode them as a contract:
Spec 002 covers the run selection screen, Spec 003 its visuals, and the campaign
contracts (`specs/campaigns/data_spec.md`) define the data model and status
transitions. This spec fills the documented gap (C4 in
`specs/campaigns/clarification-campaigns.md`) by specifying the functional behavior of the run
lifecycle operations and the backup/import contract. The player-facing backup view, export
download and validate-preview-confirm import flow are specified by
`specs/025-import-export/spec.md` (D-115); this spec retains the behavioral rules those flows
reuse.

## 2. Needs

### Users / actors

- Marvel Champions LCG player managing their campaign runs and their own data.

### User stories

- H1 (US1, P1): As a player I want to create a run that is only saved once all required
  data is valid, so that partial or invalid runs are never persisted.
- H2 (US2, P1): As a player I want to cancel creation at any time so that nothing is
  persisted.
- H3 (US3, P1): As a player I want to enter any run to view it without changing its state.
- H4 (US4, P1): As a player I want to duplicate a run so that I can replay the same setup.
- H5 (US5, P1): As a player I want to abandon a run so that I can end it clearly without
  deleting it.
- H6 (US6, P2): As a player I want to change a run's status, including moving it back to
  In Progress, to recover an abandoned, lost, or completed run.
- H7 (US7, P1): As a player I want to delete a run I no longer need.
- H8 (US8, P1): As a player I want to export and import my data as JSON backups so that I
  do not lose it and can move it between devices.

## 3. User scenarios and testing

### User Story 1 — Create a run (Priority: P1)

**Independent test**: Submit a complete creation form and verify one persisted run; cancel a
second creation and verify the store is unchanged.

**Acceptance scenarios**:

1. **Given** incomplete creation data, **When** the player tries to save, **Then** no run is persisted (F004-FR-001).
2. **Given** a valid creation form, **When** the player confirms, **Then** the run is persisted as `IN_PROGRESS` with an editable start date (F004-FR-003, F004-FR-004).
3. **Given** an open creation flow, **When** the player cancels, **Then** nothing is persisted (F004-FR-002).

### User Story 2 — Enter and review a run (Priority: P1)

**Independent test**: Enter runs in every status and verify the state is unchanged.

**Acceptance scenarios**:

1. **Given** any run, **When** the player activates `Entrar`, **Then** its view opens without changing status, end date or scenario data (F004-FR-005, F004-FR-006).
2. **Given** a non-`IN_PROGRESS` run, **When** it opens, **Then** data is read-only except for the allowed lifecycle actions (F004-FR-008).

### User Story 3 — Duplicate a run (Priority: P1)

**Independent test**: Duplicate a run and compare every field except ID and start date.

**Acceptance scenarios**:

1. **Given** an existing run, **When** the player duplicates it, **Then** a new ID and today's start date are used and every other field is deep-copied (F004-FR-014…F004-FR-016).
2. **Given** a storage failure, **When** duplication fails, **Then** the error is reported and retry is offered (F004-FR-017).

### User Story 4 — Abandon or revert a run (Priority: P1)

**Independent test**: Abandon a run and revert it; verify end date and scenario statuses.

**Acceptance scenarios**:

1. **Given** an `IN_PROGRESS` run, **When** the player confirms abandonment, **Then** the status becomes `ABANDONED` and the common abandonment rules apply (F004-FR-011, F004-FR-012).
2. **Given** an `ABANDONED`, `LOST` or `COMPLETED` run, **When** the player reverts it, **Then** the common reversion rules apply and the end date is cleared (F004-FR-009, F004-FR-010).
3. **Given** an open abandonment confirmation, **When** the player cancels, **Then** the run is unchanged (F004-FR-013).

### User Story 5 — Delete a run (Priority: P1)

**Independent test**: Confirm and cancel deletion; verify persistence and warning.

**Acceptance scenarios**:

1. **Given** a run, **When** deletion is requested, **Then** a confirmation warns that recovery requires a backup (F004-FR-018).
2. **Given** a confirmed deletion, **When** persistence succeeds, **Then** the run is permanently removed (F004-FR-019).
3. **Given** a deletion failure, **When** the error is reported, **Then** retry is offered (F004-FR-020).

### User Story 6 — Export and import backups (Priority: P1)

The player-facing entry point and the preview/confirmation flow are defined by
`specs/025-import-export/spec.md`.

**Independent test**: Export, wipe, import, and re-import the same file; verify run counts.

**Acceptance scenarios**:

1. **Given** local runs, **When** the player exports, **Then** one versioned JSON file contains all runs and no static definitions (F004-FR-021…F004-FR-023).
2. **Given** a valid backup, **When** import runs, **Then** new IDs are added, existing IDs ignored and local runs preserved (F004-FR-027, F004-FR-028).
3. **Given** an invalid file, unsupported version, unknown campaign or invalid run, **When** import runs, **Then** local data is untouched and the affected runs are rejected or discarded with counts (F004-FR-024…F004-FR-031).
4. **Given** a completed import, **When** it finishes, **Then** imported, ignored and discarded counts are reported (F004-FR-031).

### User Story 7 — Persist immediately and synchronize (Priority: P1)

**Independent test**: Edit a run in one tab and observe the other tab.

**Acceptance scenarios**:

1. **Given** a lifecycle or data change, **When** the player makes it, **Then** it is persisted immediately with no generic Save button (F004-FR-032).
2. **Given** a persistence failure, **When** the write fails, **Then** success is never reported, the error is surfaced and transient failures are retried (F004-FR-033).
3. **Given** two open tabs, **When** one mutates a run, **Then** the other observes the change through multi-tab synchronization.

### Edge cases

- A backup that is valid JSON but contains no runs: the import completes and
  reports zero runs imported.
- A backup containing the same run ID more than once: the first occurrence is
  imported and later duplicates are discarded and counted.
- A backup whose schema version is newer than the application supports: the
  import is rejected without modifying local data.
- Storage full during import or duplication: error reported with retry option.
- Deleting the last run of a campaign: the run screen shows the empty state and
  the "new run" action (Specs 002/003).
- Import, deletion, duplication, or abandonment performed in one tab must be
  reflected in other open tabs.
- After a deletion, run ID auto-increment continues without reusing deleted IDs
  (uniqueness guaranteed by the common contract).
- A version 1 backup whose players carry a legacy `aspect`: valid runs convert to `aspects`
  on import and merge non-destructively.
- A migrated legacy Spiderwoman player with one stored aspect remains readable and valid as
  an incomplete legacy pair; Adam Warlock stores an empty `aspects` array.
- An IndexedDB database at schema version 3 upgrades in place to version 4 without losing
  run data.
- A first player with zero or two aspects yields a `MULTIASPECT` run identifier that parses
  and advances the corresponding counter.

## 4. Functional requirements

### Creation

- **F004-FR-001**: THE SYSTEM SHALL persist a campaign run only after all required creation
  data has been provided and validated, including each player's hero aspect policy.
- **F004-FR-002**: WHEN the user cancels the creation of a run, THE SYSTEM SHALL abort the
  flow WITHOUT persisting any run data.
- **F004-FR-003**: WHEN a new run is created, THE SYSTEM SHALL set its status to
  `IN_PROGRESS` ("En curso").
- **F004-FR-004**: WHEN a new run is created, THE SYSTEM SHALL default its start date to the
  current date and allow the user to edit it (a future date is rejected).

### Entry

- **F004-FR-005**: THE SYSTEM SHALL provide an "Entrar" action for every run, regardless of
  its status.
- **F004-FR-006**: WHEN the user presses "Entrar", THE SYSTEM SHALL open the run's view
  WITHOUT changing its status, end date, or any scenario data (pure navigation).
- **F004-FR-007**: WHILE the entered run's status is `IN_PROGRESS`, THE SYSTEM SHALL allow
  the players to interact with the campaign gameplay from the run view.
- **F004-FR-008**: WHILE the entered run's status is not `IN_PROGRESS`, THE SYSTEM SHALL
  present its data in read mode. In this mode THE SYSTEM SHALL allow reverting
  to `IN_PROGRESS` (F004-FR-009, F004-FR-010), duplicating (F004-FR-014–F004-FR-016) and
  deleting (F004-FR-018–F004-FR-020). `Abandonar` SHALL NOT be offered because it is only valid
  from `IN_PROGRESS`, and gameplay interaction SHALL remain disabled (F004-FR-007). Backup
  export is offered from the `Copia de seguridad` view defined by spec 025 (D-114).

### Status management

- **F004-FR-009**: THE SYSTEM SHALL allow changing a run's status according to the
  transition table in the common campaign data contract, including reverting
  `ABANDONED`, `LOST`, or `COMPLETED` to `IN_PROGRESS`. The user-facing status
  selector SHALL offer only `ABANDONED` and reversion to `IN_PROGRESS`;
  `COMPLETED` and `LOST` SHALL be set only by campaign-rule outcomes, as
  defined in `AGENTS.md`.
- **F004-FR-010**: WHEN a run's status reverts to `IN_PROGRESS` via the status selector,
  THE SYSTEM SHALL apply the common reversion rules (end date cleared; scenario
  statuses adjusted per the common contract).
- **F004-FR-011**: WHEN the user requests to abandon a run, THE SYSTEM SHALL ask for
  explicit confirmation describing the consequences (non-successful scenarios
  become `PENDING`; end date is set to today).
- **F004-FR-012**: IF the user confirms the abandonment, THEN THE SYSTEM SHALL set the
  status to `ABANDONED` and apply the common abandonment rules.
- **F004-FR-013**: IF the user cancels the abandonment confirmation, THEN THE SYSTEM SHALL
  NOT modify the run.

### Duplication

- **F004-FR-014**: WHEN the user requests to duplicate a run, THE SYSTEM SHALL create a new
  independent run with a NEW run ID.
- **F004-FR-015**: WHEN duplicating a run, THE SYSTEM SHALL set the new run's start date to
  the current date.
- **F004-FR-016**: WHEN duplicating a run, THE SYSTEM SHALL deep-copy ALL other run data
  verbatim: players (names, heroes, `aspects` arrays, current HP), difficulties, scenario
  statuses, campaign-specific scenario data, end date, and status (developer
  decision 2026-09-20: duplicates preserve the source status).
- **F004-FR-017**: IF duplication fails (e.g. storage full), THEN THE SYSTEM SHALL report
  the error and allow the user to retry.

### Deletion

- **F004-FR-018**: WHEN the user requests to delete a run, THE SYSTEM SHALL ask for
  confirmation and warn that recovery is only possible from a backup.
- **F004-FR-019**: IF the user confirms the deletion, THEN THE SYSTEM SHALL permanently
  delete the run.
- **F004-FR-020**: IF deletion fails, THEN THE SYSTEM SHALL report the error and allow the
  user to retry.

### Export (backup)

The player-facing `Exportar` action and download flow are defined by
`specs/025-import-export/spec.md` (D-114, D-115).

- **F004-FR-021**: THE SYSTEM SHALL export all persisted user data (all runs of all
  campaigns) into a single JSON backup file.
- **F004-FR-022**: THE SYSTEM SHALL include a format schema version inside the backup file.
- **F004-FR-023**: THE SYSTEM SHALL include in the backup ONLY user data; static campaign
  and scenario definitions are NOT included.
- **F004-FR-034**: THE SYSTEM SHALL export backup schema version 2, storing each player's
  `aspects` array and no `aspect` field (F032-FR-012; D-155).

### Import (restore)

The player-facing file selection, preview and confirmation flow is defined by
`specs/025-import-export/spec.md` (D-113, D-115).

- **F004-FR-024**: THE SYSTEM SHALL validate the backup file structure and schema version
  BEFORE modifying any local data.
- **F004-FR-025**: IF the backup file is not valid JSON, THEN THE SYSTEM SHALL reject the
  import and inform the user, WITHOUT modifying local data.
- **F004-FR-026**: IF the backup schema version is not supported (the current import accepts
  versions 1 and 2), THEN THE SYSTEM SHALL reject the import and inform the user, WITHOUT
  modifying local data.
- **F004-FR-027**: WHEN importing, THE SYSTEM SHALL merge by Campaign Run ID: runs whose ID
  already exists locally are ignored; runs with new IDs are imported.
- **F004-FR-028**: WHEN importing, THE SYSTEM SHALL leave local runs not present in the
  backup untouched.
- **F004-FR-029**: IF a run in the backup refers to a campaign not defined in the
  application, THEN THE SYSTEM SHALL discard that run and inform of the number
  of discarded runs.
- **F004-FR-030**: IF a run in the backup is invalid (schema mismatch or a player whose
  `aspects` violate the hero aspect policy under D-160 rules), THEN THE SYSTEM SHALL
  discard that run and inform of the number of discarded runs; valid runs are still
  imported.
- **F004-FR-031**: THE SYSTEM SHALL report, after a completed import, how many runs were
  imported, ignored, and discarded.
- **F004-FR-035**: WHEN importing a valid version 1 backup, THE SYSTEM SHALL convert each
  legacy player `aspect` to `aspects` before validation and merge: `[aspect]` for standard
  heroes and legacy Spiderwoman players, and `[]` for Adam Warlock; persisted validation
  accepts a migrated single-aspect Spiderwoman player as an incomplete legacy pair and
  continues to discard invalid runs without modifying local data (F032-FR-012; D-160).

### Persistence

- **F004-FR-032**: THE SYSTEM SHALL persist lifecycle and data changes immediately; there is
  no generic Save button.
- **F004-FR-033**: IF persistence fails, THEN THE SYSTEM SHALL NOT report the data as
  saved, SHALL surface the error, and SHALL automatically retry transient
  failures.
- **F004-FR-036**: THE SYSTEM SHALL upgrade an IndexedDB database from storage schema version
  3 to version 4 in place, converting each stored player's legacy `aspect` to `aspects` by
  the D-160 rules and preserving every other run field (F032-FR-011; D-155).
- **F004-FR-037**: WHEN creating, duplicating or importing a run whose first player has zero
  or two aspects, THE SYSTEM SHALL use `MULTIASPECT` as the run identifier's aspect segment,
  include that segment in the persistent counter key and keep existing five-aspect
  identifiers valid (F032-FR-010; D-155).

### Non-functional requirements

- All user-facing messages and labels are in European Spanish (e.g. "Entrar",
  "Abandonar", "Eliminar", "Exportar", "Importar").
- Lifecycle and backup/import flows are responsive and optimized for mobile use.
- Backup files are self-contained JSON and do not depend on the application's
  internal persistence schema.
- Run-management behavior must stay consistent across open tabs (multi-tab
  synchronization per the common contract).

## 5. Key entities

- **Campaign Run**: The persisted playthrough whose lifecycle this spec governs.
- **Backup envelope**: The versioned JSON file with `format`, `schemaVersion` (current `2`),
  `exportedAt` and `runs`; players store `aspects` and version 1 backups convert on import.
- **Import result**: The imported, ignored and discarded run counts reported after a merge.
- **Status transition**: A permitted change between `IN_PROGRESS`, `COMPLETED`, `ABANDONED` and `LOST`.

## 6. Success criteria

- **SC-001**: 100% of F004-FR-001–F004-FR-020 have unit tests covering the success path and
  every documented failure path, written before the corresponding production
  logic.
- **SC-002**: 100% of F004-FR-032–F004-FR-033 failure paths have tests asserting that no
  success state is reported and that transient failures are retried.
- **SC-003**: Importing an exported backup into an empty store yields the same set
  of runs as the source store, verified by an integration test.
- **SC-004**: Re-importing the same backup into the same store adds zero runs on the
  second import, verified by an integration test.
- **SC-005**: 100% of invalid-input cases (invalid JSON, unsupported schema version,
  unknown campaign, invalid run, duplicate run ID) are rejected or discarded
  with counts that match F004-FR-024–F004-FR-031, verified by tests.
- **SC-006**: Any lifecycle or backup mutation performed in one tab (creation,
  duplication, abandonment, status change, deletion, import) is observable in
  every other open tab, verified by the multi-tab integration scenario.
- **SC-007**: The manual demo completes all eight user stories with no
  deviation from the stated completion criteria.
- **SC-008**: The lifecycle and backup flows pass the responsive mobile checklist
  recorded in `src/features/run-lifecycle/ui/run-lifecycle.manual-check.md`
  (see SC-007), following the mobile-first constraints of the shared visual
  contract.
- **SC-009**: Run creation followed by immediate persistence is verified by an
  integration test against the IndexedDB adapter, including the failure path that
  reports no success (F004-FR-001, F004-FR-032, F004-FR-033).
- **SC-010**: A database created with storage schema version 1 upgrades to the
  current version without losing any run data, verified by an integration test.

## 7. Assumptions

- Static campaign and scenario definitions already exist and are not part of a backup.
- The browser provides IndexedDB and cross-tab notification mechanisms.
- A backup is self-contained; the application imports it without network access.
- The export filename convention is `marvel-champions-backup-YYYY-MM-DD.json`.
- The JSON field structure, `schemaVersion` numbering (current version `2` with player
  `aspects`; version 1 remains importable) belong to the common data contract
  (`specs/campaigns/data_spec.md` → "Backup/Export Wire Format").

## 8. Dependencies

- `specs/campaigns/data_spec.md` for run shape, status transitions and the backup wire format.
- `specs/032-hero-aspect-exceptions/spec.md` for the hero aspect policy, legacy aspect conversion
  and `MULTIASPECT` run-ID segment (F032-FR-010–F032-FR-012, F032-FR-015; D-155, D-160).
- Spec 002 for run-selection entry points.
- Spec 003 for the visual contract of lifecycle actions.
- `specs/025-import-export/spec.md` for the player-facing backup view, export download and
  validate-preview-confirm import flow.
- The IndexedDB data-access layer and its versioned upgrade transactions.

## 9. Out of scope

- The run creation form/screen UI (specified in
  `specs/012-campaign-run-creation/spec.md`; this spec defines its persistence contract).
- The gameplay/run detail screen layout (future spec); this spec defines the
  lifecycle actions that run inside it.
- Editing static campaign/scenario definitions.
- Cross-device or cloud synchronization (no backend; offline-first persistence).
- Overwriting existing local data on import (import is non-destructive by
  design).
- Undo for deletions beyond restore from a backup.
- The player-facing backup screen and its preview/confirmation workflow (specified in
  `specs/025-import-export/spec.md`; this spec keeps the behavioral backup contract).
- The versioned JSON backup wire format (schema details belong to the common
  data contract; this spec only sets behavior).

## 10. Developer decisions applied

| ID | Decision |
|---|---|
| D-03 | Show skeleton placeholders while the run list loads. |
| D-11 | Deletion warns about backups without detecting whether one exists. |
| D-113 | Import previews imported/ignored/discarded counts and writes only after explicit confirmation; the flow lives in spec 025. |
| D-114 | Export always covers all persisted runs; no per-run export, and the run read mode no longer offers export. |
| D-115 | Spec 025 owns the player-facing export/import view and flow; this spec keeps the backup behavioral contract. |
| 2026-09-20 | Duplicated runs preserve the source run's status; only ID and start date change. |
| D-155, D-160 | Players store `aspects: HeroAspect[]`; backup schema version 2 exports `aspects`, valid v1 backups convert on import, IndexedDB version 4 migrates legacy aspects and `MULTIASPECT` is the run-ID segment for zero or two aspects. |
| D-185, D-187 | A successful run write requests persistent browser storage once per origin; app metadata lives in a dedicated IndexedDB store via schema version 4 → 5, excluded from backups, backup schema version unchanged. |

### Feature 032 amendment (2026-12-18)

Player data stores `aspects: HeroAspect[]` instead of `aspect`; backup schema version 2
exports `aspects`, and a valid version 1 backup converts on import (`[aspect]` for standard
heroes and legacy Spiderwoman players, `[]` for Adam Warlock) while invalid runs are still
discarded without touching local data. IndexedDB schema version 4 migrates version 3 runs in
place preserving all other data, and run identifiers use the `MULTIASPECT` aspect segment for
a first player with zero or two aspects while existing five-aspect identifiers remain valid.
The backup wire format stays defined by `specs/campaigns/data_spec.md`. See
`specs/032-hero-aspect-exceptions/spec.md` (F032-FR-010–F032-FR-012; D-155, D-160).

### Feature 038 amendment (2026-12-21)

The persistence rules gain a local-only data-loss prevention slice: a successful run write
requests persistent browser storage once per origin (gated by a local metadata record), and
the `Copia de seguridad` view shows storage protection and last-backup status. App-level
local metadata (last successful backup local date and persistence-request record) is stored
in a dedicated store of the existing IndexedDB database; the storage schema version becomes
`5` with an in-place upgrade from versions 1–4 preserving every run and run ID counter.
Metadata is excluded from backups and imports, and the backup schema version remains `2`.
See `specs/038-data-loss-prevention/spec.md` (F038-FR-006–F038-FR-012; D-185, D-187).
