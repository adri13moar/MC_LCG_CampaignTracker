# Spec 025 — Import and Export

This feature's requirements use the `F025-FR-xxx` namespace. It specifies the player-facing
backup flow on top of the backup behavioral contract of spec 004 and the wire format of
`specs/campaigns/data_spec.md`: a new `Copia de seguridad` view reachable from the main menu,
the global export delivery (native save dialog, share sheet or download), and the
validate-preview-confirm import flow. It amends spec 021 to add a fourth main-menu entry and
spec 004 to move the user-facing backup surface here (D-112–D-117). Feature 038 adds the
storage-protection and last-backup status block to the backup view (F038-FR-001–F038-FR-005,
F038-FR-011; D-184, D-186, D-187).

## 1. Context and objective

Spec 004 defines how backups are encoded and merged (F004-FR-021–F004-FR-031), and the
repository already contains the backup codec, the merge rules and the action helpers under
`src/features/run-lifecycle/`. However, the application exposes no export or import control:
there is no backup view, no file download, no file chooser and no preview before an import
writes to local data. The player cannot back up or restore runs from the interface.

This spec delivers the missing player-facing slice: a `Copia de seguridad` view opened from a
fourth main-menu card, an `Exportar` action that delivers one JSON file with every persisted
run through the best available browser mechanism (a native save dialog to choose path and name,
the native share sheet for cloud drives and other targets on mobile, or a standard download
fallback), and an `Importar` action that validates the selected file, previews how many runs
would be imported, ignored and discarded, and writes only after explicit confirmation. It
changes no wire format, storage schema, campaign rule or dependency; it reuses the existing
codec, merge semantics and validation messages. Direct cloud-provider integration is not added:
the share sheet delegates to the targets installed on the device (D-116, D-117).

## 2. Needs

### Users / actors

- Player protecting their campaign runs or moving them between devices and browsers.
- Player restoring a backup after reinstalling or clearing browser data.
- Keyboard or screen-reader user who needs the backup actions discoverable, labelled and
  announced.

### User stories

- **US1 (P1)**: As a player I want to open a backup section from the main menu and export one
  JSON file with all my runs, choosing where to save it or sharing it to another app on mobile,
  so that I can keep a copy or move my data to another device.
- **US2 (P1)**: As a player I want to choose a backup file, see how many runs will be imported,
  ignored or discarded, and confirm before my data changes so that an import is predictable.
- **US3 (P2)**: As a player I want an invalid or unsupported file to be rejected with a clear
  message and without touching my local data so that a bad file cannot damage my runs.
- **US4 (P2)**: As a keyboard or screen-reader user I want the backup entry point, actions and
  results reachable and announced so that I can manage backups without a pointing device.

## 3. User scenarios and testing

### User Story 1 — Export all runs from the backup view (Priority: P1)

A fourth main-menu card opens the backup view, which downloads one complete backup file.

**Why this priority**: A downloadable backup is the prerequisite for restoring data, and the
player currently cannot obtain a backup at all.

**Independent Test**: Seed runs for two campaigns, open `Copia de seguridad` from the main menu,
activate `Exportar` and verify the downloaded file name, envelope and run list.

**Acceptance scenarios**:

1. **Given** the main menu, **When** it renders, **Then** it shows the four entries in the order
   `Mis partidas`, `Estadísticas`, `Campañas`, `Copia de seguridad` (F025-FR-001).
2. **Given** the main menu, **When** the player activates `Copia de seguridad`, **Then** the
   backup view opens with the level-one heading `Copia de seguridad` and the trail
   `Inicio › Copia de seguridad` (F025-FR-002).
3. **Given** the backup view, **When** the player activates the `Inicio` level, **Then** the main
   menu is shown with the trail `Inicio` (F025-FR-003).
4. **Given** runs persisted for several campaigns, **When** the player activates `Exportar`,
   **Then** the system delivers one JSON file using the first available mechanism: a native save
   dialog with suggested filename `marvel-champions-backup-YYYY-MM-DD.json` for the current
   local date and JSON type, otherwise the native share sheet when file sharing is supported,
   otherwise a standard download with that filename (F025-FR-006–F025-FR-010, F025-FR-041).
5. **Given** the native save dialog is shown, **When** the player chooses a path and name and
   confirms, **Then** the JSON file is written there and five exported runs produce
   `Se ha exportado una copia de seguridad con 5 partida(s).` (F025-FR-038, F025-FR-011).
6. **Given** the native save dialog is shown, **When** the player cancels it, **Then** no file
   is written, no share sheet or download starts, and neither success nor error feedback is
   shown (F025-FR-039).
7. **Given** the save dialog is unavailable and the native share sheet is shown, **When** the
   player chooses a share target such as a cloud drive or the device files app and shares,
   **Then** the view shows `Se ha exportado una copia de seguridad con 5 partida(s).`
   (F025-FR-041, F025-FR-011).
8. **Given** the native share sheet is shown, **When** the player cancels it, **Then** no
   download fallback starts and neither success nor error feedback is shown (F025-FR-039).
9. **Given** the save dialog or share sheet cannot open for a reason other than cancellation,
   **When** export continues, **Then** the next available mechanism is tried and the standard
   download remains the final fallback, showing `Se ha iniciado la descarga de la copia de seguridad con N partida(s).` instead of the confirmed export message because the browser's
   download dialog cannot report save or cancel (F025-FR-040, F025-FR-011).
10. **Given** the delivered file, **When** it is inspected, **Then** it has the envelope
   `format`, `schemaVersion`, `exportedAt` and `runs`, contains every persisted run and contains
   no static campaign or scenario definitions (F025-FR-008).
11. **Given** no persisted runs, **When** the player exports, **Then** the action is still
   available, the file contains an empty `runs` array and the message reports zero runs
   (F025-FR-006, F025-FR-011).
12. **Given** another tab added a run after the backup view opened, **When** the player exports,
   **Then** the delivered file includes that run (F025-FR-007).
13. **Given** every available delivery mechanism fails, **When** the failure occurs, **Then**
   the view shows `No se ha podido exportar la copia de seguridad.` and no success message is
   shown (F025-FR-012).

### User Story 2 — Import with preview and confirmation (Priority: P1)

Selecting a valid backup shows the merge outcome and writes only after confirmation.

**Why this priority**: Import changes local data, and the player must be able to see the
outcome before accepting it.

**Independent Test**: Seed local runs, select a backup with new, existing, unknown-campaign and
malformed runs, inspect the preview, cancel once, then confirm and verify local runs and counts.

**Acceptance scenarios**:

1. **Given** the backup view, **When** it renders, **Then** it offers an `Importar` action that
   opens a chooser for a single JSON file (F025-FR-013).
2. **Given** a valid backup with three new runs, two existing local IDs and one invalid run,
   **When** the player selects it, **Then** the preview shows 3 to import, 2 ignored and 1
   discarded, and local runs are not modified yet (F025-FR-014, F025-FR-023, F025-FR-028).
3. **Given** a pending preview, **When** the player activates `Cancelar`, **Then** the preview
   is dismissed, local data is unchanged and no completion message is shown (F025-FR-025).
4. **Given** a pending preview, **When** the player navigates back to the main menu, **Then**
   the preview is discarded and local data is unchanged (F025-FR-026).
5. **Given** the preview is confirmed, **When** the player activates `Confirmar importación`,
   **Then** only the new valid runs are persisted, existing local IDs and local runs absent from
   the backup are untouched, and the ID counter is updated (F025-FR-030, F025-FR-032).
6. **Given** a confirmed import of three new runs, two ignored and one discarded, **When** the
   import finishes, **Then** the preview is dismissed and the view shows
   `Importación completada: 3 importadas, 2 ignoradas y 1 descartada.` with the actual counts
   (F025-FR-031).
7. **Given** a valid backup with an empty `runs` array, **When** it is selected and confirmed,
   **Then** the preview shows zero in all three counts and the import completes with no data
   change (F025-FR-027).
8. **Given** a backup containing the same new run ID twice, **When** it is previewed and
   confirmed, **Then** the first occurrence is imported and the later duplicate is counted as
   discarded (F025-FR-028).
9. **Given** the same backup is selected again after a successful import, **When** it is
   previewed, **Then** zero runs are offered for import, every valid run is counted as ignored
   and confirmation writes nothing (F025-FR-029).
10. **Given** another tab created a run with the same ID as a run in the pending preview,
    **When** the player confirms, **Then** that run is ignored, the final counts reflect the
    confirmation-time merge and no local run is overwritten (F025-FR-030, F025-FR-031).
11. **Given** persistence fails while confirming, **When** the failure is reported, **Then** no
    completion message is shown, the error is surfaced and the preview remains available for
    retry; runs already written are not duplicated on retry (F025-FR-033).
12. **Given** an import completed in one tab, **When** another tab is open, **Then** it observes
    the imported runs through multi-tab synchronization (F025-FR-034).

### User Story 3 — Invalid files are rejected safely (Priority: P2)

Invalid or unsupported files produce a specific message and never reach local data.

**Why this priority**: Most import failures are file-format mistakes, and the player needs a
recoverable explanation without risking data.

**Independent Test**: Select files that are malformed JSON, another format, a newer schema
version and a broken envelope; verify each message and an unchanged store.

**Acceptance scenarios**:

1. **Given** a file that is not valid JSON, **When** it is selected, **Then** the view shows
   `El archivo de copia de seguridad no contiene JSON válido.`, no preview appears and local data
   is unchanged (F025-FR-015).
2. **Given** a JSON file whose `format` is not the backup format, **When** it is selected,
   **Then** the view shows `El archivo no es una copia de seguridad de Marvel Champions.`
   (F025-FR-016).
3. **Given** a backup with an unsupported `schemaVersion`, **When** it is selected, **Then** the
   view shows `La versión del archivo de copia de seguridad no es compatible.` (F025-FR-017).
4. **Given** a backup with a missing or malformed envelope field, **When** it is selected,
   **Then** the view shows `La estructura del archivo de copia de seguridad no es válida.`
   (F025-FR-018).
5. **Given** a selected file that cannot be read, **When** the read fails, **Then** the view
   shows `No se ha podido leer el archivo de copia de seguridad.` (F025-FR-019).
6. **Given** a valid envelope with a run referencing an unknown campaign, **When** it is
   selected, **Then** the file is not rejected and the run counts as discarded in the preview
   (F025-FR-021).
7. **Given** a pending preview or a previous error, **When** the player selects another file,
   **Then** the previous state is discarded before the new file is validated (F025-FR-022).
8. **Given** a validation error, **When** the player inspects local storage and the run ID
   counter, **Then** neither has changed (F025-FR-015–F025-FR-019).

### User Story 4 — Orientation, accessibility and mobile use (Priority: P2)

The new destination and its actions fit the existing shell and remain usable on small screens
and with assistive technology.

**Why this priority**: The backup view extends the main menu and navigation shell, so it must
preserve their established focus, announcement, trail and mobile contracts.

**Independent Test**: Navigate to the backup view using only the keyboard, run an export and an
import with a screen reader, and inspect the layout at 320 CSS px.

**Acceptance scenarios**:

1. **Given** the main menu, **When** the player reaches `Copia de seguridad` by keyboard, **Then**
   it is operable with Enter or Space and shows a visible focus indicator (F025-FR-036).
2. **Given** the backup view opens, **When** the view change completes, **Then** keyboard focus
   moves to the start of the view content and the trail `Inicio › Copia de seguridad` is
   announced (F025-FR-004).
3. **Given** an export or import message appears, **When** it is rendered, **Then** it is visible
   text exposed in a live status or alert region so assistive technology announces it
   (F025-FR-035).
4. **Given** a 320 CSS px viewport, **When** the backup view renders with a pending preview and a
   message, **Then** no horizontal scrolling appears and every action remains operable
   (F025-FR-037).
5. **Given** the backup view, **When** the player inspects it, **Then** there is no generic Save
   button and no export or import runs automatically (F025-FR-005).

### Edge cases

- A backup containing the same run ID more than once: the first occurrence is imported when the
  ID is new, and later duplicates are discarded and counted.
- A backup whose runs are all ignored or all discarded: the preview still shows the three counts
  and confirmation completes with zero imported.
- A valid backup with no runs: the preview shows zero in all three counts and confirmation
  completes without writing.
- A backup with a newer schema version: rejected in full before any preview.
- A backup with one invalid run and several valid runs: the valid runs remain importable.
- A file read error: reported with its message and no preview.
- Selecting a second file while a preview or an error is shown: the previous state is replaced.
- Local data changes in another tab between preview and confirmation: the merge is recomputed at
  confirmation, IDs already present are ignored and final counts match the actual result.
- Storage full during confirmation: error surfaced, no success message, preview kept for retry,
  and no duplicated writes on retry.
- Exporting with an empty store: valid empty backup file and a message reporting zero runs.
- Cancelling the save dialog or share sheet: export ends silently; no fallback starts and no
  success or error message is shown.
- Browser without a native save dialog or file sharing: the standard download is used and the
  view shows `Se ha iniciado la descarga de la copia de seguridad con N partida(s).` without
  claiming that the file was saved or updating the last-backup date.
- Save dialog or share sheet fails to open for a non-cancellation reason: the next available
  mechanism is tried.
- Mobile device without installed cloud apps: the share sheet still offers the targets provided
  by the operating system, such as saving to local files.
- Leaving the view with a pending preview: discarded without writing.
- Opening the backup view in two tabs and importing in one: the other tab observes the imported
  runs.

## 4. Functional requirements

### Entry point and navigation

- **F025-FR-001**: THE SYSTEM SHALL present the main-menu entries in the order `Mis partidas`,
  `Estadísticas`, `Campañas`, `Copia de seguridad`, amending F021-FR-002.
- **F025-FR-002**: WHEN the player activates `Copia de seguridad`, THE SYSTEM SHALL show the
  backup view with the level-one heading `Copia de seguridad` and the trail
  `Inicio › Copia de seguridad`.
- **F025-FR-003**: THE SYSTEM SHALL provide an activatable `Inicio` trail level in the backup view
  that returns to the main menu with the trail `Inicio`.
- **F025-FR-004**: WHEN the backup view opens, THE SYSTEM SHALL move keyboard focus to the start
  of the view content and announce the active trail.
- **F025-FR-005**: THE SYSTEM SHALL NOT trigger export or import automatically, and SHALL NOT
  provide a generic Save button.

### Export

- **F025-FR-006**: THE SYSTEM SHALL show an `Exportar` action in the backup view whenever the
  view is open, including when no runs are persisted.
- **F025-FR-007**: WHEN the player activates `Exportar`, THE SYSTEM SHALL read every persisted
  run of every campaign at that moment, including changes made in other tabs.
- **F025-FR-008**: WHEN exporting, THE SYSTEM SHALL produce one JSON backup file conforming to
  the envelope of `specs/campaigns/data_spec.md` (`format`, supported `schemaVersion`,
  `exportedAt` in ISO 8601 UTC and `runs`), containing only user data and no static campaign or
  scenario definitions.
- **F025-FR-009**: THE SYSTEM SHALL propose the filename
  `marvel-champions-backup-YYYY-MM-DD.json` using the current local calendar date; when a save
  dialog is shown, the player SHALL be able to change the path and file name.
- **F025-FR-010**: WHEN the player activates `Exportar`, THE SYSTEM SHALL deliver the generated
  JSON file using the first available mechanism in this order: a native save file dialog with
  the suggested filename and JSON type; a native share sheet when file sharing is supported; a
  standard browser download with the filename. The backup view SHALL remain open and local data
  SHALL NOT change.
- **F025-FR-011**: WHEN the file has been saved through the native save dialog or shared
  through the native share sheet, THE SYSTEM SHALL show
  `Se ha exportado una copia de seguridad con N partida(s).`, where N is the number of exported
  runs. WHEN the export falls back to the standard browser download, whose save or cancel
  outcome cannot be confirmed, THE SYSTEM SHALL instead show
  `Se ha iniciado la descarga de la copia de seguridad con N partida(s).` and SHALL NOT show the
  confirmed export message.
- **F025-FR-012**: IF a delivery mechanism fails for a reason other than player cancellation
  and no fallback succeeds, THEN THE SYSTEM SHALL show
  `No se ha podido exportar la copia de seguridad.` and SHALL NOT report success.
- **F025-FR-038**: WHEN a native save file dialog is available, THE SYSTEM SHALL open it with
  the suggested filename and JSON file type and SHALL write the backup JSON only after the
  player confirms the chosen path and name.
- **F025-FR-039**: IF the player cancels the native save dialog or the native share sheet, THEN
  THE SYSTEM SHALL abort the export WITHOUT starting another mechanism and SHALL NOT show
  success or error feedback.
- **F025-FR-040**: IF the native save dialog or native share sheet cannot open for a reason
  other than player cancellation, THEN THE SYSTEM SHALL continue with the next available
  mechanism, ending with the standard browser download as the final fallback.
- **F025-FR-041**: WHEN a native share sheet is available and selected, THE SYSTEM SHALL offer
  the backup JSON file named per F025-FR-009 through the platform file-sharing contract so the
  player can choose a share target available on the device, such as a cloud drive or local
  files app.

### Import selection and validation

- **F025-FR-013**: THE SYSTEM SHALL show an `Importar` action in the backup view that opens a
  file chooser accepting a single JSON backup file.
- **F025-FR-014**: WHEN the player selects a file, THE SYSTEM SHALL read it and validate its
  JSON syntax, backup format, schema version and envelope structure before showing a preview or
  modifying local data.
- **F025-FR-015**: IF the file is not valid JSON, THEN THE SYSTEM SHALL show
  `El archivo de copia de seguridad no contiene JSON válido.`, SHALL NOT show a preview and SHALL
  NOT modify local data.
- **F025-FR-016**: IF the file is not a backup format, THEN THE SYSTEM SHALL show
  `El archivo no es una copia de seguridad de Marvel Champions.`, SHALL NOT show a preview and
  SHALL NOT modify local data.
- **F025-FR-017**: IF the backup schema version is not supported, THEN THE SYSTEM SHALL show
  `La versión del archivo de copia de seguridad no es compatible.`, SHALL NOT show a preview and
  SHALL NOT modify local data.
- **F025-FR-018**: IF the backup envelope structure is invalid, THEN THE SYSTEM SHALL show
  `La estructura del archivo de copia de seguridad no es válida.`, SHALL NOT show a preview and
  SHALL NOT modify local data.
- **F025-FR-019**: IF the selected file cannot be read, THEN THE SYSTEM SHALL show
  `No se ha podido leer el archivo de copia de seguridad.`, SHALL NOT show a preview and SHALL
  NOT modify local data.
- **F025-FR-020**: Validation failures SHALL NOT modify local runs, the run ID counter or any
  persisted data.
- **F025-FR-021**: WHEN a valid backup contains a run with an invalid shape or an unknown
  campaign, THE SYSTEM SHALL NOT reject the file and SHALL count that run as discarded in the
  preview, consistent with F004-FR-029 and F004-FR-030.
- **F025-FR-022**: WHEN the player selects a new file, THE SYSTEM SHALL discard any previous
  preview or error before validating the new file.

### Import preview and confirmation

- **F025-FR-023**: WHEN a valid backup passes validation, THE SYSTEM SHALL show a preview with
  the counts of runs that will be imported, ignored and discarded, using the terms `importadas`,
  `ignoradas` and `descartadas`, without modifying local data or advancing the run ID counter.
- **F025-FR-024**: THE SYSTEM SHALL offer `Confirmar importación` and `Cancelar` actions for a
  pending preview, and SHALL NOT write to local data before `Confirmar importación` is
  activated.
- **F025-FR-025**: WHEN the player activates `Cancelar`, THE SYSTEM SHALL dismiss the preview
  without modifying local data and without showing a completion message.
- **F025-FR-026**: WHEN the player leaves the backup view with a pending preview, THE SYSTEM
  SHALL discard the preview without modifying local data.
- **F025-FR-027**: WHEN a valid backup contains no runs, THE SYSTEM SHALL show zero in all three
  counts and allow confirmation to complete without modifying local data.
- **F025-FR-028**: THE SYSTEM SHALL compute the preview with the merge rules of F004-FR-027 to
  F004-FR-030: local run IDs already present are ignored; new IDs are imported; local runs
  absent from the backup remain untouched; duplicate incoming IDs keep the first occurrence and
  discard later ones; invalid or unknown-campaign runs are discarded.
- **F025-FR-029**: WHEN a backup whose valid runs are already present locally is selected, THE
  SYSTEM SHALL preview zero imports and confirmation SHALL write nothing.

### Import application

- **F025-FR-030**: WHEN the player activates `Confirmar importación`, THE SYSTEM SHALL
  re-evaluate the merge against the current local runs before writing, persist only runs with new
  IDs and SHALL NOT overwrite or delete existing local runs.
- **F025-FR-031**: WHEN all intended writes succeed, THE SYSTEM SHALL dismiss the preview and
  show `Importación completada: X importadas, Y ignoradas y Z descartadas.` with the actual
  counts from the confirmation-time merge.
- **F025-FR-032**: WHEN runs are imported, THE SYSTEM SHALL update the run ID counter so future
  generated IDs do not collide with imported identifiers; the counter is not part of a backup.
- **F025-FR-033**: IF persistence fails while confirming an import, THEN THE SYSTEM SHALL NOT
  show a completion message, SHALL surface the error and SHALL keep the pending import available
  for retry; runs already persisted remain and retrying SHALL NOT duplicate them.
- **F025-FR-034**: WHEN an import succeeds, THE SYSTEM SHALL make the imported runs observable
  in other open tabs through multi-tab synchronization.

### Feedback, accessibility and mobile

- **F025-FR-035**: THE SYSTEM SHALL expose export and import success and error messages as
  visible text in the backup view inside a live status or alert region for assistive technology,
  keeping the current message until the next action or navigation.
- **F025-FR-036**: THE SYSTEM SHALL keep the `Copia de seguridad` entry and every backup action
  operable by keyboard with Enter or Space and a visible focus indicator.
- **F025-FR-037**: THE SYSTEM SHALL keep the backup view usable at 320 CSS px width without
  horizontal scrolling and with touch targets of at least 44 by 44 CSS px.

### Non-functional requirements

- Player-facing labels and messages are in European Spanish; code and documentation are in
  English.
- Mobile-first layout reusing the existing design tokens and shell styles; no new visual
  identity.
- Offline-first: export and import work without network access using browser platform APIs; no
  runtime dependency is added. Export delivery relies on platform capabilities only, with no
  cloud provider SDK; available save dialogs and share targets depend on the browser and device.
- Persistence and multi-tab behavior follow F004-FR-032 and F004-FR-033.

## 5. Key entities

- **Backup view**: main-menu destination titled `Copia de seguridad`, with trail
  `Inicio › Copia de seguridad`, the `Exportar` and `Importar` actions, an optional pending
  import preview and a feedback region.
- **Backup file**: the versioned JSON envelope defined in `specs/campaigns/data_spec.md`, with
  suggested filename `marvel-champions-backup-YYYY-MM-DD.json`; it contains only user runs.
- **Export destination mechanism**: the platform route used to deliver the backup file, in
  order: native save dialog (path and name chosen by the player), native share sheet (target
  chosen by the player, such as a cloud drive or local files), or standard download fallback.
- **Import preview**: the counts of `importadas`, `ignoradas` and `descartadas` computed from a
  validated backup against the local runs; held in memory only and discarded on cancel,
  navigation away or replacement.
- **Import outcome**: the actual counts reported after confirmation and persistence.
- **Main-menu entry**: the fourth card `Copia de seguridad` added to the main menu of spec 021.
- **Run ID counter**: existing persistent counter advanced from imported runs, never stored in a
  backup.

## 6. Success criteria

- Every F025-FR is covered by an automated test that fails before the implementation and passes
  after it.
- Exporting a seeded store, clearing it and importing the file restores the identical set of
  runs, verified by an integration test.
- Re-importing the same backup previews zero imports, counts every valid run as ignored, and
  writes nothing on confirmation.
- Every invalid-file case shows its exact message and leaves local runs and the run ID counter
  unchanged, verified by integration tests.
- A pending preview never writes to storage or advances the counter before `Confirmar
  importación`; `Cancelar` and navigating away leave the data unchanged.
- A persistence failure during confirmation reports no success, preserves the pending import for
  retry and does not duplicate already written runs.
- Export delivery is verified for a native save dialog, the native share sheet, cancellation
  of each, a failed native mechanism falling through, and the download fallback.
- Export after a change in another tab includes that change, and a confirmed import is observed
  by other open tabs.
- Keyboard-only and screen-reader manual checks cover the new main-menu entry, the backup view,
  a pending preview and the feedback messages; a manual check at 320 CSS px shows no horizontal
  scrolling.
- `npm run build`, `npm run lint`, `npm run test:ci` and `npm run verify:docs` pass.

## 7. Assumptions

- `Copia de seguridad` is the player-facing name for the backup destination, appended as the
  fourth main-menu card after `Campañas` (D-112).
- The backup wire format, `schemaVersion`, run validation and merge rules remain those of
  `specs/campaigns/data_spec.md` and spec 004; no format change is needed.
- Export always covers every persisted run; no per-run export exists, and spec 004 is amended so
  the run view no longer offers export (D-114).
- The filename date uses the current local calendar date in `YYYY-MM-DD` form.
- Native save dialogs and file sharing depend on browser support: the save dialog is used when
  available, the share sheet when file sharing is available (typically on mobile), and the
  standard download otherwise (D-116, D-117).
- Share targets such as Google Drive or OneDrive are provided by the operating system and the
  apps installed on the device; the application does not integrate those providers directly.
- When the standard download fallback is used, the browser manages the download location and
  the application cannot detect whether the player saved or cancelled the browser's download
  dialog or whether a backup file exists (D-11, D-188). The fallback therefore shows the
  download-started message and never claims a confirmed export or updates the last-backup
  date.
- The preview is advisory: the merge is recomputed at confirmation against the latest local
  state, so the final counts may differ from the preview if another tab changed local runs in
  between.
- The file is read as UTF-8 JSON text, one file at a time; drag-and-drop is not required.
- Known campaign identifiers come from the static campaign catalog used by the existing backup
  codec.
- The existing validation messages of `backup-actions.ts` are reused, with the added read and
  export failure messages defined above.
- No backend, cloud storage or automatic backup exists.

## 8. Dependencies

- `specs/004-run-lifecycle-and-backup/spec.md` for the backup behavioral contract and merge
  rules, amended by this spec.
- `specs/021-main-menu/spec.md` for the main menu and shell navigation, amended by this spec.
- `specs/020-navigation-shell/spec.md` for the trail, activatable levels, focus and announcement
  contracts.
- `specs/campaigns/data_spec.md` for the backup envelope and per-run wire format.
- `specs/decisions-2026-12-14-import-export.md` for D-112–D-115.
- `specs/decisions-2026-12-15-export-destination.md` for D-116–D-117.
- `specs/decisions-2026-12-11-main-menu.md` for D-96, amended by D-112.
- `src/features/run-lifecycle/domain/backup-codec.ts` for encoding, decoding and run validation.
- `src/features/run-lifecycle/domain/backup.ts` for merge rules and outcomes.
- `src/features/run-lifecycle/ui/backup-actions.ts` for the current export and import helpers,
  extended by the preview/confirmation split.
- `src/features/run-lifecycle/ui/backup-screen.ts` for the backup view and
  `src/features/run-lifecycle/ui/backup-delivery.ts` for export delivery.
- `src/features/run-lifecycle/data/run-repository.ts` and
  `src/features/run-lifecycle/data/run-id-counter.ts` for persistence and counter updates.
- `src/features/main-menu/ui/main-menu-screen.ts` for the fourth menu entry.

## 9. Out of scope

- Changing the backup wire format, `schemaVersion`, run fields or validation rules.
- Per-run export or exporting a single run from the run detail view.
- Overwriting, replacing or deleting local runs on import.
- Undo for deletions beyond restoring from a backup.
- Drag-and-drop file selection, multiple file selection or non-JSON export formats.
- Backup encryption, password protection or compression.
- Cloud synchronization, remote storage, scheduled or automatic backups, and reminders to back
  up.
- Direct integration with cloud providers such as Google Drive or OneDrive, including their
  SDKs, authentication or provider-specific UI; sharing uses the operating system share sheet.
- Remembering the last save directory or pre-selecting a default folder beyond the browser's
  own picker behavior.
- Detecting whether a backup file exists.
- Changing campaign or scenario definitions or any campaign rule.
- Reordering or removing existing main-menu entries.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-112 | `Copia de seguridad` becomes the fourth main-menu card, after `Campañas`, amending D-96 and spec 021. |
| D-113 | Import validates the file, previews imported/ignored/discarded counts and writes only after explicit confirmation; invalid files are rejected immediately. |
| D-114 | Export always produces one file with all persisted runs; no per-run export, and spec 004's run view no longer offers export. |
| D-115 | Spec 025 owns the player-facing export/import view and flow; spec 004 retains the backup behavioral contract and references this spec. |
| D-116 | Export opens the native save dialog with the suggested filename and JSON type when available, letting the player choose path and name; cancelling aborts without fallback or feedback. |
| D-117 | When the save dialog is unavailable and file sharing is supported, export opens the native share sheet with the JSON file (Drive, OneDrive, local files, etc.); cancelling aborts without fallback or feedback, and otherwise the download fallback remains. |
| D-188 | Because the standard download fallback cannot observe whether the browser's folder explorer saved or cancelled the file, it shows `Se ha iniciado la descarga de la copia de seguridad con N partida(s).` instead of the confirmed export message; the last-backup date updates only for a native save-dialog write or share-sheet completion. |
| D-11 | No runtime detection of backup existence is performed. |

### Feature 038 amendment (2026-12-21)

The backup view gains a non-interactive `Protección de los datos` status block with the
browser-reported storage-protection state (granted, best effort or unavailable) and the last
successful backup date (`nunca` or `YYYY-MM-DD`). The last-backup date updates exactly when
the confirmed export success feedback of F025-FR-011 is shown, including zero-run exports, and
never on cancel, delivery failure, metadata write failure, import or the standard download
fallback whose save or cancel outcome cannot be confirmed (D-188). The block adds no new entry
point, banner, reminder or confirmation change and keeps the existing view behavior, focus,
trail and mobile contracts. See `specs/038-data-loss-prevention/spec.md` (F038-FR-001–F038-FR-005,
F038-FR-011; D-184, D-186, D-187, D-188).
