# Spec 038 — Data Loss Prevention: Storage Protection and Last Backup Status

**Feature Branch**: `038-data-loss-prevention`

**Created**: 2026-12-21

**Status**: Draft

**Input**: User description: "I would like to explore a way to prevent data loss, taking into account that all data must be saved locally." Decisions from the exploration: support any modern browser and device (desktop and mobile); show only subtle status information, with no banners, badges, reminders or new confirmation flows; do not add a backup file linked to the user's disk; keep browser storage only, with no cloud, accounts or automatic export.

This feature's requirements use the `F038-FR-xxx` namespace. It amends spec 025 (`specs/025-import-export/spec.md`) so the `Copia de seguridad` view shows the storage-protection state and the last successful backup date, and spec 004 (`specs/004-run-lifecycle-and-backup/spec.md`) so locally persisted runs trigger a one-time request for persistent browser storage and app-level metadata is stored alongside runs. All user data remains local to the device; no server, account or remote service is introduced.

## 1. Context and objective

All campaign runs live in the browser's IndexedDB for the application origin (`mc-lcg-campaigntracker`). That storage is best-effort by default: the browser may evict the whole origin under storage pressure without warning, the user may clear site data or use a private window, and data is never shared across browsers, profiles, devices or origins. Backups exist as manual JSON exports in `Copia de seguridad` (spec 025), and the run lifecycle preserves data across deletion, abandonment, import and schema upgrades (specs 004 and 025). However, the application never asks the browser for persistent storage, and the player cannot see whether the browser is protecting the data or when a backup was last exported.

The objective is a small, local-only mitigation and status slice:

- After runs exist, ask the browser once for persistent storage so the origin is exempt from storage-pressure eviction where the browser grants it.
- In `Copia de seguridad`, show a truthful storage-protection status and the date of the last successful export, using European Spanish text and existing view conventions.
- Record app-level local metadata (last successful export date and whether the persistence request was already made) in a separate store of the existing IndexedDB database, upgrading storage schema version 4 to version 5 in place without losing runs or run ID counters.

This feature makes no claim to detect a wipe, prevent user-initiated site-data clearing, or bridge browsers and devices; the JSON backup remains the only cross-browser and cross-device bridge.

## 2. Needs

### Users / actors

- Player with persisted runs who wants the browser to keep the data when the device is low on storage, without extra dialogs or configuration.
- Player opening `Copia de seguridad` who wants to know honestly whether the browser is protecting the data and when a backup was last exported, on desktop and mobile.
- Player whose browser cannot request persistent storage, who must still be able to use every view and action unchanged.
- Campaign contributor (internal developer role) who needs the feature to follow the existing data-access, UI and spec conventions without changing campaign rules, run data or backup format.

### User stories

- **US1 (P1)**: As a player who has persisted runs, I want the application to request persistent storage from the browser once, automatically and without bothering me, so that my data is less likely to be evicted when storage is low.
- **US2 (P1)**: As a player opening `Copia de seguridad`, I want to see whether the browser is protecting my data and when I last exported a backup, so that I understand the real risk and whether a recent backup exists.
- **US3 (P2)**: As a player with existing runs, I want my data and run ID counters to survive the new local metadata storage and to keep being excluded from backups, so that this feature changes nothing about how runs are stored, exported or imported.

## 3. User scenarios and testing

### User Story 1 — Automatic persistent-storage request (Priority: P1)

**Why this priority**: It is the only measure that reduces browser eviction, and it must remain invisible and safe for every flow that saves a run.

**Independent Test**: Inject a fake storage-protection API and drive run persistence and backup-view opening with each state (already persistent, granted, denied, rejected, unavailable) and assert request counts, stored metadata and unchanged operation outcomes.

**Acceptance scenarios**:

1. **Given** a browser whose storage API is available and reports the origin as not persistent and no local record of a previous persistence request, **When** a run write completes successfully in any flow (creation, edit, status change, duplication or import), **Then** the system calls the persistent-storage request once and records the attempt in local metadata.
2. **Given** the same unprotected state and at least one persisted run, **When** the player opens `Copia de seguridad`, **Then** the system calls the persistent-storage request once and records the attempt, and the protection status reflects the request result without reloading the view.
3. **Given** a browser that reports the origin as already persistent, **When** a run write completes or `Copia de seguridad` opens, **Then** no persistent-storage request is called and the protection status shows the granted state.
4. **Given** a browser with no storage-protection API (for example an insecure context or an older browser), **When** a run write completes or `Copia de seguridad` opens, **Then** no request is attempted, no error is shown and the protection status shows the unavailable state.
5. **Given** the persistent-storage request resolves as not granted, **When** the attempt completes, **Then** the triggering run write or view still succeeds with its normal feedback, no error is surfaced, the attempt is recorded and later writes or view openings do not request again.
6. **Given** the persistent-storage request throws or rejects, **When** the attempt completes, **Then** the failure is treated as not granted with no error surfaced, the triggering operation keeps its normal outcome, and the attempt is recorded so no further automatic request occurs.
7. **Given** the persistent-storage request resolves as granted, **When** the protection status is next read, **Then** it shows the granted state and no further automatic request occurs.
8. **Given** a previous automatic request was recorded and the browser later reports the origin as not persistent again, **When** a run write completes or `Copia de seguridad` opens, **Then** no automatic request is repeated and the protection status shows the non-granted state.
9. **Given** an import that writes runs into an empty store, **When** the import completes, **Then** its counts, messages and stored runs are unchanged and the successful write may trigger the single persistence request under the rule of scenario 1.
10. **Given** a persisted request record exists in local metadata, **When** any number of further run writes and backup-view openings happen, **Then** the storage request is never called automatically again for that origin.

### User Story 2 — Protection status and last backup in `Copia de seguridad` (Priority: P1)

**Why this priority**: It makes the protection state and backup recency visible without adding prompts, nudges or new screens.

**Independent Test**: Render the backup view with each protection state and last-export metadata value, inspect the status block hooks, exact texts and placement; then export, cancel, fail a delivery and import, checking the displayed date and persisted metadata after each action.

**Acceptance scenarios**:

1. **Given** the backup view, **When** it renders with runs or with an empty store, **Then** it contains a `[data-role="backup-status"]` block with the heading `Protección de los datos` and the two fields `[data-field="storage-protection"]` and `[data-field="last-export"]`.
2. **Given** the browser reports the origin as persistent, **When** the protection field renders, **Then** its visible text is `El navegador ha aceptado proteger los datos frente al borrado automático.`.
3. **Given** the browser is available but does not report the origin as persistent, or the persistent-storage request is denied, rejected or fails, or the persisted check rejects, **When** the protection field renders, **Then** its visible text is `El navegador puede borrar los datos si falta espacio en el dispositivo.`.
4. **Given** the storage-protection API is unavailable, **When** the protection field renders, **Then** its visible text is `Este navegador no permite solicitar protección adicional.`.
5. **Given** no successful export has been recorded for this origin, **When** the last-backup field renders, **Then** its visible text is `Última copia de seguridad: nunca`.
6. **Given** a successful export on local date `2026-12-21`, **When** the last-backup field renders, **Then** its visible text is `Última copia de seguridad: 2026-12-21`, using the same local calendar date as the suggested backup filename.
7. **Given** the backup view with a successful export, **When** the player exports again and the success feedback `Se ha exportado una copia de seguridad con N partida(s).` is shown, **Then** the last-backup field shows the current local calendar date immediately.
8. **Given** an exported backup containing zero runs, **When** the success feedback for zero runs is shown, **Then** the last-backup field is updated to the current local calendar date.
9. **Given** a previous recorded export, **When** the player cancels the save dialog or share sheet, or every delivery mechanism fails, **Then** the success feedback is not shown and the last-backup field and stored date keep the previous value.
10. **Given** a previous recorded export, **When** the player imports a backup, confirms a preview, cancels a preview or selects an invalid file, **Then** the last-backup field and stored date are unchanged.
11. **Given** a successful export whose local metadata write fails, **When** the export finishes, **Then** the export success message is still shown, no metadata error is shown and the last-backup field keeps the previous value.
12. **Given** one tab successfully exports a backup, **When** another tab opens `Copia de seguridad` afterwards, **Then** it shows the updated last-backup date.
13. **Given** the backup view opens, **When** the protection state is still being read asynchronously, **Then** the view renders its heading, actions and last-backup field without waiting and remains fully operable; the protection field appears once its state is known.
14. **Given** the backup view at 320 CSS px width with the status block and an import preview, **When** it renders, **Then** there is no horizontal scrolling and the existing focus and heading order remains usable; the status block is non-interactive static content and does not use live or alert regions.
15. **Given** the main menu and any other view, **When** this feature ships, **Then** no banner, badge, reminder, dialog, new menu entry or changed delete confirmation appears, and no export or persistence request starts automatically from the main menu or other views without a run write.
16. **Given** a browser where export must use the standard download fallback, **When** the player exports, **Then** the view shows `Se ha iniciado la descarga de la copia de seguridad con N partida(s).`, does not claim the file was saved, and leaves the last-backup field and stored date unchanged because the browser's download dialog cannot report save or cancel (D-188).

### User Story 3 — Local metadata and storage upgrade (Priority: P2)

**Why this priority**: The new metadata must persist across reloads without touching run data, counters or backup files.

**Independent Test**: Upgrade a version 4 database seeded with runs and counters, verify all records survive and metadata reads and writes work; export a backup and inspect its envelope; import a backup and verify metadata is untouched.

**Acceptance scenarios**:

1. **Given** an IndexedDB database at storage schema version 4 with runs and run ID counters, **When** the application opens it, **Then** it upgrades in place to schema version 5, every run and counter is preserved unchanged, and the metadata store is available; databases at version 1, 2 or 3 still upgrade to version 5 preserving runs.
2. **Given** a fresh database or an upgraded database with no metadata, **When** metadata is read, **Then** the last backup is reported as never exported and the persistence request as not recorded, without writing on load.
3. **Given** metadata exists, **When** the page reloads, **Then** the stored last backup date and persistence request record persist.
4. **Given** a backup is exported, **When** its JSON is inspected, **Then** it keeps the existing version 2 envelope and contains no last-backup date, persistence request record or other app metadata.
5. **Given** a backup is imported, **When** the import completes, **Then** local metadata is unchanged.
6. **Given** stored metadata, **When** runs are created, edited, duplicated, abandoned, reverted or deleted, **Then** metadata is unchanged; deleting every run keeps the last-backup date and the persistence request record.
7. **Given** the browser's site data for the origin, **When** the user clears it, **Then** metadata is removed with the runs; after that reset the backup view reports `Última copia de seguridad: nunca` and the next persistence request may be attempted once, with no claim that the wipe is detected.

### Edge cases

- The persisted check resolves after the view has already rendered: the rest of the view and its actions are usable throughout.
- The persisted check rejects or the request rejects: treated as not granted with no error surfaced.
- The browser reports persistent storage already granted: no request is called.
- The persistence request record is stored even when the request is denied, so no repeat automatic prompt happens on later runs or view openings.
- Local metadata key missing: never exported and not requested; no write on load.
- Multiple tabs: an export in one tab updates the shared metadata for views opened later; live refresh of an already open backup view in another tab is not required.
- Metadata write failure after a successful export: the export message stays and the previous date remains.
- Zero-run export: counts as a successful export for the last-backup date.
- Vintage schema versions 1–4 all upgrade in place to version 5 with runs and counters preserved.
- Private-browsing window where the API exists but storage is transient: the browser-reported result drives the status; no special detection is added.

## 4. Functional requirements

### Backup view status block

- **F038-FR-001**: THE SYSTEM SHALL render, whenever `Copia de seguridad` is open and regardless of the number of persisted runs, a non-interactive status block `[data-role="backup-status"]` inside the view content (after the export/import actions and before any pending import preview) with a level-two heading `Protección de los datos` and the fields `[data-field="storage-protection"]` and `[data-field="last-export"]`; it SHALL add no new main-menu entry, banner, badge, dialog, reminder or confirmation change.
- **F038-FR-002**: THE SYSTEM SHALL render the protection field text from the browser-reported state as follows: `El navegador ha aceptado proteger los datos frente al borrado automático.` when the origin is persistent; `Este navegador no permite solicitar protección adicional.` when the storage-protection API is unavailable; and `El navegador puede borrar los datos si falta espacio en el dispositivo.` when the origin is not persistent, the persisted check fails, or a persistence request is denied, rejected or fails.
- **F038-FR-003**: WHEN `Copia de seguridad` opens, THE SYSTEM SHALL read the current storage-protection state and the stored last-backup date without blocking the view or its actions; the protection field SHALL render once its state is known, and the last-backup field SHALL render immediately from stored metadata.
- **F038-FR-004**: THE SYSTEM SHALL render the last-backup field as `Última copia de seguridad: nunca` when no successful export is recorded, otherwise `Última copia de seguridad: YYYY-MM-DD` using the local calendar date of the last successful export, the same date used by the suggested filename F025-FR-009.
- **F038-FR-005**: THE SYSTEM SHALL keep the status block as static visible text in European Spanish with heading-level semantics, outside any live status or alert region, preserving the existing focus, trail, keyboard and 320 CSS px mobile contracts of spec 025.

### Automatic persistent-storage request

- **F038-FR-006**: WHEN a run write completes successfully in any flow (creation, edit, status change, duplication or import), or WHEN `Copia de seguridad` opens with at least one persisted run, IF the storage-protection API is available, the origin is not reported persistent and no persistence request is recorded in local metadata, THEN THE SYSTEM SHALL call the persistent-storage request once; the request SHALL NOT delay, block or alter the triggering operation or its success or error feedback.
- **F038-FR-007**: WHEN a persistent-storage request is issued, THE SYSTEM SHALL record the attempt in local metadata regardless of the outcome (granted, denied, rejected or failed), and SHALL NOT issue another automatic request while that record exists; WHEN the origin is already persistent or the API is unavailable, THE SYSTEM SHALL NOT issue a request.
- **F038-FR-008**: A denied, rejected or failed persistent-storage request SHALL NOT surface an error, change stored data or change the outcome or feedback of the triggering operation; the protection field SHALL continue to report the browser-reported state.
- **F038-FR-009**: WHEN `Copia de seguridad` opens and triggers an automatic persistence request, THE SYSTEM SHALL update the protection field to reflect the request result once it resolves, without reloading the view.

### Local metadata and persistence

- **F038-FR-010**: THE SYSTEM SHALL store app-level local metadata (the last successful backup local date and whether a persistence request was recorded) in a dedicated store of the existing IndexedDB database, separate from runs and run ID counters, behind the existing data-access layer; the storage schema version SHALL become `5` with an in-place upgrade from versions 1–4 preserving every run and run ID counter, and reading missing metadata SHALL perform no writes.
- **F038-FR-011**: THE SYSTEM SHALL update the stored last-backup date exactly when the confirmed export success feedback of F025-FR-011 is shown after a native save-dialog write or share-sheet completion (including a zero-run export); a cancelled save dialog or share sheet, the standard download fallback whose save or cancel outcome cannot be confirmed, a failed export, a metadata write failure, an import or a backup-view open SHALL NOT update it; WHEN the local metadata write fails after a successful export, its error SHALL NOT hide or replace the export success message.
- **F038-FR-012**: THE SYSTEM SHALL exclude app-level local metadata from exported backups, SHALL keep the backup schema version `2` with no new envelope or run fields, and SHALL leave local metadata unchanged on import and on every run lifecycle operation, including deleting all runs.
- **F038-FR-013**: THE SYSTEM SHALL write technical documents, identifiers, comments and test names in English and player-facing text in European Spanish; SHALL add no runtime dependency; SHALL leave campaign definitions, rules, run shape and existing screens other than the backup view unchanged; and SHALL preserve offline behavior for every flow this feature touches.

## 5. Key entities

- **Storage protection status**: derived, never persisted, browser-reported view of the origin's storage-protection state, mapped to one of granted, not granted (best effort) or unavailable. The status block shows one line for it and never claims protection against user-requested clearing, private windows or switching browser or device.
- **App-level local metadata**: a small local record in the existing IndexedDB database, separate from runs, containing the last successful backup local calendar date (`YYYY-MM-DD`, optional) and whether an automatic persistent-storage request was recorded (optional). It is never part of any Campaign Run, never included in a backup and is removed when the browser clears site data for the origin.
- **Backup status block**: the non-interactive `[data-role="backup-status"]` region in the `Copia de seguridad` view, with the `Protección de los datos` heading and the `storage-protection` and `last-export` fields.
- **Persistence request**: the one-time per-origin call to the browser's persistent-storage operation, triggered after run persistence or backup-view opening when runs exist, gated by the local metadata record and independent of the triggering operation's outcome.

## 6. Success criteria

- SC-001: Every F038-FR has automated tests that fail for the intended reason before the implementation and pass after it, including request-count, persisted-outcome and protection-state assertions with injected browser-storage fakes.
- SC-002: The backup view renders the exact three protection messages, the `nunca` and dated last-backup texts, and the documented hooks and placement for a granted, not-granted, rejected, unavailable and never-exported state.
- SC-003: Exporting through the native save dialog or share sheet updates the stored and displayed last-backup date when the confirmed success feedback appears, including a zero-run export, while cancel, the standard download fallback, delivery failure, import and metadata write failure leave it unchanged; an export from another tab is visible when the view opens again.
- SC-004: A successful run write or backup-view open issues at most one automatic persistence request per origin while no record exists, records the attempt for every outcome, never repeats it once recorded, and never changes or delays the triggering operation's feedback.
- SC-005: An IndexedDB database at version 4 with runs and counters upgrades in place to version 5 preserving every run and counter, verified by an integration test; missing metadata reads without writes; backups stay at schema version `2` and contain no metadata; import and run lifecycle operations leave metadata unchanged.
- SC-006: `npm run test:ci`, `npm run lint`, `npm run build` and `npm run verify:docs` pass; no runtime dependency is added.
- SC-007: Manual checks confirm the status block at 320 CSS px without horizontal scrolling, keyboard and screen-reader reading of the heading and fields, existing focus behavior on view entry, a real browser upgrade from version 4 preserving runs, and real-browser protection states matching the specifications.

## 7. Assumptions

- The Storage API (persistent storage request and query) is a browser capability that depends on secure contexts and varies in grant policy: Chromium and Safari decide silently, while Firefox may prompt the user; the application reports the browser-reported result and never requires a specific outcome.
- An automatic request is acceptable as a result of run persistence or opening the backup view; no manual "request protection" control is added because the chosen scope is subtle status only.
- "Successful export" means the moment the confirmed success feedback of F025-FR-011 is shown
  after a native save-dialog write or share-sheet completion; the standard download fallback
  cannot observe whether the browser saved or cancelled the file, so it shows the
  download-started message and does not count as a successful export; cancelled or failed
  deliveries are not successful exports (D-188).
- The local backup date is the same local calendar date already used to build `marvel-champions-backup-YYYY-MM-DD.json`, supplied by the existing date source.
- App-level metadata belongs to the application origin and is wiped with everything else; the feature does not detect a wipe and does not prevent clearing site data, private browsing or changing browser, profile, device or origin.
- The existing IndexedDB database can add a store in a version 5 upgrade transaction without disturbing runs or counters, following the versioned upgrade pattern of spec 008 and spec 004.
- No backup wire-format change is needed because metadata is not user campaign data; the backup schema version stays `2`.
- The three protection messages are the complete player-facing wording for this feature; the backup view keeps its existing heading, actions, feedback and preview behavior.

## 8. Dependencies

- `specs/004-run-lifecycle-and-backup/spec.md` for run persistence, immediate-write semantics, failure handling and storage schema history, amended by this feature.
- `specs/025-import-export/spec.md` for the `Copia de seguridad` view, export delivery mechanisms and success feedback, amended by this feature.
- `specs/008-pwa-offline-install/spec.md` for offline behavior and versioned IndexedDB upgrades.
- `specs/decisions-2026-12-21-data-loss-prevention.md` for D-184–D-187.
- `src/features/run-lifecycle/data/indexeddb-migrations.ts` for the versioned upgrade chain and storage schema version.
- `src/features/run-lifecycle/data/run-repository.ts`, `src/features/run-lifecycle/data/indexeddb-run-repository.ts` and `src/features/run-lifecycle/data/run-id-counter.ts` for the existing data-access layer and counters.
- `src/features/run-lifecycle/ui/backup-screen.ts` and `src/features/run-lifecycle/ui/backup-actions.ts` for the backup view, export feedback and import confirmation.
- `src/features/run-lifecycle/ui/backup-delivery.ts` for the export delivery result that determines a successful export.
- `src/features/run-lifecycle/domain/backup-codec.ts` and `specs/campaigns/data_spec.md` for the unchanged version 2 backup envelope.
- Existing run-lifecycle, backup and IndexedDB migration Vitest suites plus the documentation validation commands.

## 9. Out of scope

- Cloud storage, user accounts, remote synchronization or any network-dependent persistence.
- A backup file linked to the user's disk or any file-system access API.
- Automatic, scheduled or pre-delete exports, reminders, banners, badges, toasts or new confirmation flows.
- A manual control to request persistent storage.
- Detecting that a wipe happened, reporting data as lost, or showing a first-run versus wiped-store difference.
- Changing the backup wire format, `schemaVersion`, run fields, run validation, import merge rules or export delivery mechanisms.
- Showing storage usage, quota estimates or a history of backups.
- Changing campaign definitions, rules, screens or navigation outside the `Copia de seguridad` status block.
- Backup encryption, compression or retention of multiple backup versions.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-184 | Data-loss prevention stays local to browser storage: no cloud, accounts or linked disk file; no automatic export; only subtle status in `Copia de seguridad` with no banner, badge, reminder, dialog or delete-confirmation change. |
| D-185 | Request persistent browser storage automatically once per origin after a successful run write or when `Copia de seguridad` opens with persisted runs, gated by a local metadata record, ignoring already-persistent or unavailable states, and never surfacing errors or retrying after an attempt is recorded. |
| D-186 | Show the storage-protection state and the last successful export date in a `Protección de los datos` status block in `Copia de seguridad`, with the three fixed protection messages and the `nunca` or `YYYY-MM-DD` last-backup text updated only on successful export feedback. |
| D-187 | Store last-backup date and persistence-request record as app-level local metadata in a new IndexedDB store via an in-place version 4 → 5 storage upgrade preserving runs and counters; keep metadata out of backups and imports and keep backup schema version `2`. |
| D-188 | The standard download fallback shows `Se ha iniciado la descarga de la copia de seguridad con N partida(s).` instead of the confirmed export message and does not update the last-backup date, because the browser's download dialog cannot report whether the player saved or cancelled it; only a native save-dialog write or share-sheet completion confirms an export. |

Full rationale is recorded in `specs/decisions-2026-12-21-data-loss-prevention.md`.
