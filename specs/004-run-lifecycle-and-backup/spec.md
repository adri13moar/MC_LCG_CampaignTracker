# Spec 004 — Campaign Run Lifecycle & Backup/Import

## 1. Context and objective

The application records campaign runs. AGENTS.md defines operational rules for run
creation, entry, duplication, abandonment, deletion, status reversion, and JSON
backup/export/import, but none of the feature specs encode them as a contract:
Spec 002 covers the run selection screen, Spec 003 its visuals, and the campaign
contracts (`specs/campaigns/data_spec.md`) define the data model and status
transitions. This spec fills the documented gap (C4 in
`specs/campaigns/pending.md`) by specifying the functional behavior of the run
lifecycle operations and the backup/import flows that these screens trigger.

## 2. Needs

### Users / Actors

- Marvel Champions LCG player managing their campaign runs and their own data.

### User Stories

- H1: As a player I want to create a run that is only saved once all required
  data is valid, so that partial or invalid runs are never persisted.
- H2: As a player I want to cancel creation at any time so that nothing is
  persisted.
- H3: As a player I want to enter any run to view it without changing its state.
- H4: As a player I want to duplicate a run so that I can replay the same setup.
- H5: As a player I want to abandon a run so that I can end it clearly without
  deleting it.
- H6: As a player I want to change a run's status, including moving it back to
  In Progress, to recover an abandoned, lost, or completed run.
- H7: As a player I want to delete a run I no longer need.
- H8: As a player I want to export and import my data as JSON backups so that I
  do not lose it and can move it between devices.

## 3. Requirements

### Functional Requirements (acceptance criteria in EARS)

Creation:

- RF-1: THE SYSTEM SHALL persist a campaign run only after all required creation
  data has been provided and validated.
- RF-2: WHEN the user cancels the creation of a run, THE SYSTEM SHALL abort the
  flow WITHOUT persisting any run data.
- RF-3: WHEN a new run is created, THE SYSTEM SHALL set its status to
  `IN_PROGRESS` ("En progreso").
- RF-4: WHEN a new run is created, THE SYSTEM SHALL default its start date to the
  current date and allow the user to edit it (a future date is rejected).

Entry:

- RF-5: THE SYSTEM SHALL provide an "Entrar" action for every run, regardless of
  its status.
- RF-6: WHEN the user presses "Entrar", THE SYSTEM SHALL open the run's view
  WITHOUT changing its status, end date, or any scenario data (pure navigation).
- RF-7: WHILE the entered run's status is `IN_PROGRESS`, THE SYSTEM SHALL allow
  the players to interact with the campaign gameplay from the run view.
- RF-8: WHILE the entered run's status is not `IN_PROGRESS`, THE SYSTEM SHALL
  present its data in read mode and only allow the status selector and the
  management actions defined in this spec.

Status management:

- RF-9: THE SYSTEM SHALL allow changing a run's status according to the
  transition table in the common campaign data contract, including reverting
  `ABANDONED`, `LOST`, or `COMPLETED` to `IN_PROGRESS`.
- RF-10: WHEN a run's status reverts to `IN_PROGRESS` via the status selector,
  THE SYSTEM SHALL apply the common reversion rules (end date cleared; scenario
  statuses adjusted per the common contract).
- RF-11: WHEN the user requests to abandon a run, THE SYSTEM SHALL ask for
  explicit confirmation describing the consequences (non-successful scenarios
  become `PENDING`; end date is set to today).
- RF-12: IF the user confirms the abandonment, THEN THE SYSTEM SHALL set the
  status to `ABANDONED` and apply the common abandonment rules.
- RF-13: IF the user cancels the abandonment confirmation, THEN THE SYSTEM SHALL
  NOT modify the run.

Duplication:

- RF-14: WHEN the user requests to duplicate a run, THE SYSTEM SHALL create a new
  independent run with a NEW run ID.
- RF-15: WHEN duplicating a run, THE SYSTEM SHALL set the new run's start date to
  the current date.
- RF-16: WHEN duplicating a run, THE SYSTEM SHALL deep-copy ALL other run data
  verbatim: players (names, heroes, aspects, current HP), difficulties, scenario
  statuses, campaign-specific scenario data, end date, and status (developer
  decision 2026-09-20: duplicates preserve the source status).
- RF-17: IF duplication fails (e.g. storage full), THEN THE SYSTEM SHALL report
  the error and allow the user to retry.

Deletion:

- RF-18: WHEN the user requests to delete a run, THE SYSTEM SHALL ask for
  confirmation and warn that recovery is only possible from a backup.
- RF-19: IF the user confirms the deletion, THEN THE SYSTEM SHALL permanently
  delete the run.
- RF-20: IF deletion fails, THEN THE SYSTEM SHALL report the error and allow the
  user to retry.

Export (backup):

- RF-21: THE SYSTEM SHALL export all persisted user data (all runs of all
  campaigns) into a single JSON backup file.
- RF-22: THE SYSTEM SHALL include a format schema version inside the backup file.
- RF-23: THE SYSTEM SHALL include in the backup ONLY user data; static campaign
  and scenario definitions are NOT included.

Import (restore):

- RF-24: THE SYSTEM SHALL validate the backup file structure and schema version
  BEFORE modifying any local data.
- RF-25: IF the backup file is not valid JSON, THEN THE SYSTEM SHALL reject the
  import and inform the user, WITHOUT modifying local data.
- RF-26: IF the backup schema version is not supported, THEN THE SYSTEM SHALL
  reject the import and inform the user, WITHOUT modifying local data.
- RF-27: WHEN importing, THE SYSTEM SHALL merge by Campaign Run ID: runs whose ID
  already exists locally are ignored; runs with new IDs are imported.
- RF-28: WHEN importing, THE SYSTEM SHALL leave local runs not present in the
  backup untouched.
- RF-29: IF a run in the backup refers to a campaign not defined in the
  application, THEN THE SYSTEM SHALL discard that run and inform of the number
  of discarded runs.
- RF-30: IF a run in the backup is invalid (schema mismatch), THEN THE SYSTEM
  SHALL discard that run and inform of the number of discarded runs; valid runs
  are still imported.
- RF-31: THE SYSTEM SHALL report, after a completed import, how many runs were
  imported, ignored, and discarded.

Persistence:

- RF-32: THE SYSTEM SHALL persist lifecycle and data changes immediately; there is
  no generic Save button.
- RF-33: IF persistence fails, THEN THE SYSTEM SHALL NOT report the data as
  saved, SHALL surface the error, and SHALL automatically retry transient
  failures.

## 4. Rules and Constraints

### Non-Functional Requirements

- All user-facing messages and labels are in European Spanish (e.g. "Entrar",
  "Abandonar", "Eliminar", "Exportar", "Importar").
- Lifecycle and backup/import flows are responsive and optimized for mobile use.
- Backup files are self-contained JSON and do not depend on the application's
  internal persistence schema.
- Run-management behavior must stay consistent across open tabs (multi-tab
  synchronization per the common contract).

### Edge Cases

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

### Out of Scope

- The run creation form/screen UI (defined in a separate future spec; this spec
  defines its persistence contract).
- The gameplay/run detail screen layout (future spec); this spec defines the
  lifecycle actions that run inside it.
- Editing static campaign/scenario definitions.
- Cross-device or cloud synchronization (no backend; offline-first persistence).
- Overwriting existing local data on import (import is non-destructive by
  design).
- Undo for deletions beyond restore from a backup.
- The versioned JSON backup wire format (schema details belong to the common
  data contract; this spec only sets behavior).

## 5. Closure

### Completion Criteria

- All RFs verified: unit tests for lifecycle rules (creation validation gate,
  duplication deep copy, status reversion application, import merge/ignore/
  discard rules, export serialization) and integration tests for the
  export→import roundtrip (including re-import idempotence).
- Manual demo of: create → cancel (nothing persisted), create → enter, duplicate
  (new ID + source status preserved), abandon (confirmation + effects), status
  revert (`ABANDONED`/`LOST`/`COMPLETED` → `IN_PROGRESS`), delete (confirmation +
  backup warning), export all data, and import merging by run ID with discarded
  runs reported.

### Open Questions

- [RESOLVED (2026-09-20)] Filename convention for exported backup files:
  `marvel-champions-backup-YYYY-MM-DD.json`.
- [RESOLVED (2026-09-20)] JSON field structure and `schemaVersion` numbering
  defined in the common data contract (`specs/campaigns/data_spec.md` →
  "Backup/Export Wire Format"); this spec references that contract.