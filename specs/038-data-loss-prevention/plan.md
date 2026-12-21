# Implementation Plan — Spec 038

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite with no UI framework and no runtime dependencies. Persistence uses native IndexedDB behind the existing data-access layer; the new `app-metadata` store is added to the same `mc-lcg-campaigntracker` database through the existing versioned upgrade chain in `src/features/run-lifecycle/data/indexeddb-migrations.ts`, raising `CURRENT_STORAGE_VERSION` from `4` to `5`. Styling uses native CSS custom properties validated by `npm run lint:tokens`. Tests use Vitest + jsdom and `fake-indexeddb`; the UI suite injects in-memory metadata and storage-protection fakes, while the IndexedDB upgrade and persistence behavior are covered by integration suites.

The browser Storage API (`navigator.storage.persisted()` / `navigator.storage.persist()`, secure-context availability) is reached only through a narrow injected port so tests stay deterministic and the domain/data split holds. Missing metadata reads perform no writes; unavailable APIs, denied requests, rejected promises and metadata write failures never surface errors or change the triggering operation. All unresolved points are settled by the spec and D-184–D-187; no `NEEDS CLARIFICATION` remains.

1. **Protection state and player-facing text live in pure domain helpers.** `domain/storage-protection.ts` defines `StorageProtectionState` (`granted`, `not-granted`, `unavailable`) plus `protectionMessage(state)` with the three exact European Spanish texts of F038-FR-002 and `lastBackupMessage(date)` producing `Última copia de seguridad: nunca` or `Última copia de seguridad: YYYY-MM-DD` (F038-FR-004). The backup view renders these formatters instead of duplicating strings.
2. **A narrow storage-protection port wraps the browser API.** `data/storage-protection.ts` exposes `StorageProtection { available; isPersisted(); requestPersist() }`, `createBrowserStorageProtection()` (checks secure context and the presence of both Storage API methods, then delegates calls) and `resolveStorageProtectionState(protection)` which maps `available === false` to `unavailable`, a persisted check to `granted`/`not-granted`, and any rejected check to `not-granted` (F038-FR-002, edge cases).
3. **App-level metadata has its own port and IndexedDB store.** `data/local-metadata.ts` defines `LocalMetadata { lastBackupDate?: string; persistenceRequested: boolean }`, `EMPTY_LOCAL_METADATA`, the `LocalMetadataRepository` port (`read`, `recordLastBackup`, `recordPersistenceRequest`) and `InMemoryLocalMetadataRepository`. `data/indexeddb-local-metadata.ts` implements the port against a dedicated `app-metadata` object store keyed by a single `app` record; reads decode missing or partial records without writing, and each write is a read-modify-write transaction that preserves the other field. The schema upgrade creates the store whenever `oldVersion < 5`, so upgrades from versions 0–4 add it once without touching runs or run ID counters (F038-FR-010, F038-FR-012).
4. **One policy gates the one-time-per-origin persistence request.** `data/persistence-policy.ts` exports `requestPersistentStorageAfterWrite(deps)` and `openStorageProtection(deps, hasRuns)` over the metadata and protection ports. Both skip when the API is unavailable or the origin is already persisted; when not persisted they skip if the metadata record exists (or cannot be read), otherwise issue `requestPersist()` once, record the attempt regardless of granted/denied/rejection, swallow every error, and never throw. `openStorageProtection` returns the resulting state (`granted` if the request resolved true, otherwise `not-granted`; `unavailable` when unsupported) and only triggers the request when `hasRuns` is true, satisfying F038-FR-006, F038-FR-007, F038-FR-008 and F038-FR-009.
5. **Run writes trigger the policy through a dedicated repository decorator.** `data/persistent-storage-run-repository.ts` wraps `RunRepository`: after a successful `put` it starts the injected request callback without awaiting it and without letting a rejection escape; `delete`, `get` and `getAll` pass through untouched. `App` composes it around `notifyingRunRepository(new IndexedDbRunRepository(), tabSync)` so creation, edit, status change, duplication and import persistence all trigger the single request while their outcomes and feedback stay unchanged (F038-FR-006–F038-FR-008).
6. **The backup view renders the static status block and records successful exports.** `BackupScreenDeps` gains `metadata` and `storageProtection`. `backup-screen.ts` inserts a non-live `[data-role="backup-status"]` section with the `h2` `Protección de los datos`, `[data-field="last-export"]` and, once known, `[data-field="storage-protection"]`, after the actions and before the file input and pending import preview. The last-export field shows the metadata value independently of the protection read; the protection field is inserted when `openStorageProtection` resolves, using the repository's current run count for `hasRuns`. On export success (including zero runs) `handleExport` records `deps.today` and updates the field only after a non-cancelled delivery; the metadata write has its own try/catch so a failure leaves the previous date and the existing success message intact. Import, cancel and delivery failure never touch metadata (F038-FR-001–F038-FR-005, F038-FR-009, F038-FR-011). `App` passes the new dependencies from its resolved defaults (F038-FR-013).

### Constitution check

PASS. The feature follows the existing feature-based architecture: player-facing message formatting and the state type stay in `domain/`, browser and IndexedDB access stay behind ports in `data/`, and the backup view composes them through injected dependencies. Domain code imports no browser storage API or UI module. Strict typing is preserved with narrow interfaces, no `any` and no type escapes; no runtime dependency is added. Every production change is preceded by failing tests derived from the spec acceptance criteria, with integration tests for the schema upgrade, metadata persistence and backup isolation. The spec and decision log were written before code; documentation and identifiers stay in English and player-facing text in European Spanish (F038-FR-013). No exceptions or deviations are required.

## 2. File layout

- `src/features/run-lifecycle/domain/storage-protection.ts` — new pure protection state type and message formatters (`protectionMessage`, `lastBackupMessage`).
- `src/features/run-lifecycle/domain/storage-protection.test.ts` — exact three protection texts and `nunca` / dated last-backup texts.
- `src/features/run-lifecycle/data/local-metadata.ts` — new local metadata shape, `LocalMetadataRepository` port and `InMemoryLocalMetadataRepository`.
- `src/features/run-lifecycle/data/local-metadata.test.ts` — in-memory metadata reads, partial updates and field preservation.
- `src/features/run-lifecycle/data/indexeddb-local-metadata.ts` — new IndexedDB metadata repository on the `app-metadata` store.
- `src/features/run-lifecycle/data/indexeddb-local-metadata.integration.test.ts` — missing-read no-write, persistence across reopen, partial writes and metadata write failure propagation.
- `src/features/run-lifecycle/data/indexeddb-migrations.ts` — schema version `5`, `app-metadata` store creation for upgrades from 0–4.
- `src/features/run-lifecycle/data/migrations.integration.test.ts` — version 4 → 5 and versions 1–3 → 5 upgrades preserving runs and counters and exposing the metadata store.
- `src/features/run-lifecycle/data/storage-protection.ts` — new storage-protection port, browser adapter and state resolver.
- `src/features/run-lifecycle/data/storage-protection.test.ts` — availability detection, persisted/request delegation, state mapping and rejection handling.
- `src/features/run-lifecycle/data/persistence-policy.ts` — new once-per-origin request policy for run writes and backup-view opening.
- `src/features/run-lifecycle/data/persistence-policy.test.ts` — request-count, metadata-record and outcome assertions for available/granted/denied/rejected/already-persistent/unavailable states and repeated writes.
- `src/features/run-lifecycle/data/persistent-storage-run-repository.ts` — new `RunRepository` decorator triggering the request after a successful `put`.
- `src/features/run-lifecycle/data/persistent-storage-run-repository.test.ts` — trigger only on successful `put`, non-blocking and failure-isolated behavior, pass-through operations and `delete` non-trigger.
- `src/features/run-lifecycle/data/data-loss-prevention.integration.test.ts` — real IndexedDB metadata with fake protection: single request across repeated writes, persisted record after reload, backup schema version 2 without metadata, import and run lifecycle leaving metadata untouched.
- `src/features/run-lifecycle/ui/backup-screen.ts` — render the status block, trigger protection resolution on open and update last-backup metadata on successful export.
- `src/features/run-lifecycle/ui/backup-screen.test.ts` — status block hooks/placement/texts, async non-blocking render, export/cancel/failure/import/metadata-failure date behavior, no live region.
- `src/features/run-lifecycle/ui/backup-screen.css` — non-interactive status block layout and wrapping with existing design tokens at 320 CSS px.
- `src/App.ts` — resolve metadata and storage-protection defaults, compose the run repository decorator and pass the new backup dependencies.
- `src/App.test.ts` — injected metadata/protection fakes in the test helper and backup-view wiring/request-on-open assertions.
- `src/features/run-lifecycle/ui/backup-data-protection.manual-check.md` — manual browser verification record for 320 CSS px, semantics, version 4 upgrade and real protection states.
- `specs/038-data-loss-prevention/tasks.md` — generated task list and completion tracking in the implementation phase.

## 3. Sequencing (TDD)

Each block follows RED → GREEN → refactor, with tests written and observed failing before the implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Storage schema v5 and local metadata store

- Test `storage-protection.ts` message formatters and `local-metadata.test.ts` in-memory semantics.
- Test `indexeddb-local-metadata.integration.test.ts`: missing metadata reads without writing, `recordLastBackup` and `recordPersistenceRequest` persist across reopen and preserve each other, failures propagate.
- Extend `migrations.integration.test.ts` with version 4 seeded with runs and counters upgrading in place to version 5 with every record and counter preserved, versions 1–3 still upgrading to 5 with runs preserved, and the metadata store available after upgrade; extend `backup.integration.test.ts`/`data-loss-prevention.integration.test.ts` for backup isolation.
- Implement `domain/storage-protection.ts`, `data/local-metadata.ts`, `data/indexeddb-local-metadata.ts` and the version 5 upgrade with `app-metadata` store creation.
- Refactor shared transaction/record validation helpers only where existing patterns already call for them.

### Block 2 — Storage-protection port, once-per-origin policy and run-write trigger

- Test `storage-protection.test.ts` with injected fake Storage API shapes: unavailable without secure context or methods, delegation to `persisted`/`persist`, granted/not-granted mapping, rejected checks mapping to `not-granted`.
- Test `persistence-policy.test.ts`: no request when unavailable, already persistent or metadata record present; exactly one request when not persistent without a record; attempt recorded for granted, denied and rejected outcomes; no error surfaced; repeated writes and backup opens never request again; `openStorageProtection` returns the update-protected status when `hasRuns` is true and does not request with zero runs; request result updates the returned state.
- Test `persistent-storage-run-repository.test.ts`: successful `put` triggers once without delaying or changing the `put` result, a rejecting callback does not fail `put`, `delete` does not trigger and reads/deletes pass through.
- Implement `data/storage-protection.ts`, `data/persistence-policy.ts` and `data/persistent-storage-run-repository.ts`.
- Add the IndexedDB+fake-protection integration case proving a single request record persists across repeated writes and survives reload.

### Block 3 — Backup view status block, export date and App wiring

- Extend `backup-screen.test.ts` with injected in-memory metadata and fake protection: status block exists with `Protección de los datos`, `storage-protection` and `last-export` hooks and placement after actions and before a preview; each protection state renders its exact message; `nunca` and dated last-backup texts; last-backup field renders without waiting for protection; protection field appears after its async read; successful export updates stored and displayed date immediately, including zero runs; cancelled save/share, delivery failure, import preview/confirm/cancel, invalid file and metadata write failure leave the date unchanged and keep the export success message; status block has no `role="status"`/`aria-live`/alert semantics and the view stays operable.
- Extend `App.test.ts` to supply metadata/protection fakes and assert the backup view receives them and opens with persisted runs triggering the single request under the policy.
- Implement the status block, protection resolution on open, export metadata update and the `App.ts` composition/defaults; update `backup-screen.css` using only declared tokens.
- Run `npm run lint:tokens` and confirm existing backup/navigation tests stay green.

### Block 4 — Validation, manual browser checks and documentation closure

- Run `npm run test:ci`, `npm run lint`, `npm run build` and `npm run verify:docs`.
- Perform the manual checks in `backup-data-protection.manual-check.md`: status block at 320 CSS px without horizontal scrolling, heading and field reading with keyboard/screen reader, preserved focus/trail behavior, a real browser upgrade from schema version 4 preserving runs, and real-browser protection states matching the three messages.
- Check off completed items in `tasks.md` and report any untested/manual items separately from automated results.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-184 | Scope stays local to browser storage: only the `Copia de seguridad` status block and the automatic persistence request; no cloud, accounts, linked disk file, banner, badge, reminder, dialog, delete-confirmation change or wipe detection. |
| D-185 | The single automatic persistent-storage request is triggered after a successful run write or when `Copia de seguridad` opens with persisted runs, gated by the metadata record and by availability/already-persistent checks; every outcome is recorded and errors never surface. |
| D-186 | The non-interactive `Protección de los datos` status block uses the three fixed protection messages and the `nunca` / `YYYY-MM-DD` last-backup text, read on open and updated only when export success feedback is shown. |
| D-187 | Metadata lives in a new IndexedDB `app-metadata` store via the in-place version 4 → 5 upgrade preserving runs and counters; backups stay schema version `2` and exclude metadata, and imports and run lifecycle operations leave metadata unchanged. |

## 5. Risks and mitigations

- **Schema upgrade damaging runs or counters.** The upgrade only creates the new `app-metadata` store when `oldVersion < 5` and never rewrites existing stores; version 1–4 → 5 integration tests seed and compare every run and counter.
- **Repeated requests or browser prompts.** A single policy checks availability, persisted state and the metadata record before requesting; the attempt is recorded for every outcome; repeated-write and backup-open tests assert the call count stays at one.
- **Persistence side effects leaking into user flows.** The run-write trigger runs through a fire-and-forget decorator and every policy/metadata error is swallowed; the export metadata write is caught separately so the success message survives; tests cover rejecting request callbacks and failing metadata writes.
- **Browser API variance and rejections.** Availability is checked through the injected port (secure context plus both methods); a rejected persisted check or request maps to `not-granted`; real-browser checks record granted, not-granted and unavailable behavior without requiring a specific grant outcome.
- **Status block breaking mobile, focus or accessibility contracts.** It is a static, non-live section placed inside the existing view order with an `h2`, wrapping text and token-only CSS; automated structure assertions plus the manual 320 CSS px/keyboard check guard it.
- **App and UI tests hitting real IndexedDB.** `AppDeps` and `BackupScreenDeps` receive explicit ports; the test helpers inject in-memory metadata and fake protection so jsdom suites stay deterministic while fake-indexeddb covers the real store.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new suites and the affected migration, backup, run-lifecycle and App suites.
- Manual browser checks recorded in `src/features/run-lifecycle/ui/backup-data-protection.manual-check.md`: 320 CSS px layout, heading/field semantics, focus/trail preservation, version 4 storage upgrade and real-browser protection states.
