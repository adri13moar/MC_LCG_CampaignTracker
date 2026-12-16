# Implementation Plan — Spec 025

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. Vitest + jsdom for
unit and view tests, with `fake-indexeddb` for persistence integration tests. The backup wire
format and merge rules already live in `src/features/run-lifecycle/domain/backup-codec.ts` and
`src/features/run-lifecycle/domain/backup.ts`; the current `backup-actions.ts` export helper and
immediate-merge import helper will be split into read-only preview and confirmed apply actions.
The new view is a plain DOM factory alongside the other screen modules, wired from `src/App.ts`
through the existing in-memory shell and navigation trail. File reading, browser download and the
native export delivery adapter are injected dependencies of the screen so jsdom tests can
exercise success, cancellation and failure paths without real browser I/O.

### Constitution check

PASS. The change respects the feature-based architecture: backup encoding and merge stay in the
existing `run-lifecycle` data/domain modules, the screen only renders state and dispatches actions,
and no storage access is added outside the data-access layer. Strict typing is preserved with no
`any`, no unsafe assertion and no new dependency. Every block is test-first. The screen uses native
CSS and existing design tokens. Player-facing text is European Spanish and documents and code stay
in English.

1. Add the fourth main-menu entry `Copia de seguridad` and a top-level `backup` shell view with the
   trail `Inicio › Copia de seguridad` and the standard back control. Satisfies F025-FR-001–005
   and amends F021-FR-002/F021-FR-022.
2. Add `src/features/run-lifecycle/ui/backup-screen.ts` with `Exportar` and `Importar` actions, a
   feedback live region and a pending import preview. Satisfies F025-FR-002, F025-FR-006–037.
3. Split backup actions: `exportBackupAction` reads and encodes the latest runs; a read-only
   `previewImportAction` validates and computes merge counts without writing; `confirmImportAction`
   re-evaluates the merge against current local runs, persists only new IDs, advances the ID
   counter and returns the actual outcome. The screen owns the visible messages so success is
   reported only after download or persistence succeeds. Satisfies F025-FR-007–012,
   F025-FR-014–034.
4. Store the pending backup text in the screen closure; cancel, file replacement and navigating
   away discard it without writing, while confirmation re-reads local runs before applying.
   File selection clears the input value after handling and uses a selection token so a slower
   earlier read, preview or error cannot overwrite a newer selection. Satisfies
   F025-FR-014, F025-FR-022–030.
5. Deliver the backup through a small platform-adapter module (`backup-delivery.ts`) with the
   filename `marvel-champions-backup-YYYY-MM-DD.json`: try the native save file picker when
   available, otherwise the Web Share file sheet when `canShare`/`share` support files, otherwise
   the Blob/anchor download fallback. User cancellation aborts without fallback or feedback;
   non-cancellation failures fall through to the next mechanism. Inject `deliverBackupFile`,
   `downloadFile` and `readFile` in screen deps for deterministic tests. Satisfies F025-FR-008–012,
   F025-FR-019, F025-FR-038–F025-FR-041.
6. Wire the view from `src/App.ts`: add `backup` to `ShellView`, handle back to the main menu,
   resolve known campaign ids from the static campaign catalog imported by the App, and pass the
   existing repository, counters and `today` dependencies. The default `today` value comes from
   `localDateStamp(new Date())` in `src/features/run-lifecycle/domain/local-date.ts`, which
   formats the local calendar date as `YYYY-MM-DD` instead of using UTC or ISO conversion.
   Satisfies F025-FR-001–004 and F025-FR-032.
7. Add `src/features/run-lifecycle/ui/backup-screen.css` using existing tokens, imported from
   `src/main.ts`, with mobile-first layout and a live region styled for success and error
   feedback. Satisfies F025-FR-035–037.

### Constitution exception

None required. No `any`, no unchecked assertion and no new dependency.

## 2. File layout

- `src/features/main-menu/ui/main-menu-screen.ts` — add the `open-backup` entry and
  `onSelectBackup` dependency.
- `src/features/main-menu/ui/main-menu-screen.test.ts` — update the four-entry order, labels,
  accessible names and callback contract.
- `src/features/navigation-shell/domain/trail.ts` — add `'backup'` to `ShellView` and the
  `Copia de seguridad` top-level trail branch.
- `src/features/navigation-shell/domain/trail.test.ts` — cover the backup trail and its root.
- `src/features/navigation-shell/ui/navigation-shell.ts` — show the back control for the backup
  view.
- `src/features/navigation-shell/ui/navigation-shell.test.ts` — cover back visibility for the
  backup view.
- `src/App.ts` — add the `backup` view, main-menu handler, back handling and screen dependencies.
- `src/App.test.ts` — cover the fourth menu entry, backup navigation, trail, focus, back control,
  and update affected main-menu tests.
- `src/features/run-lifecycle/domain/local-date.ts` — local calendar `YYYY-MM-DD` stamp used
  as the App's default `today` dependency and export filename date.
- `src/features/run-lifecycle/domain/local-date.test.ts` — cover zero-padding and local calendar
  getters instead of UTC or ISO conversion.
- `src/features/run-lifecycle/ui/backup-actions.ts` — split into export, preview and confirm
  actions without premature notifications; expose validation error message mapping.
- `src/features/run-lifecycle/ui/backup-actions.test.ts` — new action-level tests for export,
  preview no-write behavior, confirm writes, counters and error mapping.
- `src/features/run-lifecycle/ui/backup-screen.ts` — new backup view factory with export,
  import, preview, confirmation, feedback and pending-state management.
- `src/features/run-lifecycle/ui/backup-screen.test.ts` — new jsdom tests for rendering, export,
  validation errors, preview, cancel, confirmation, retry and live feedback.
- `src/features/run-lifecycle/ui/backup-delivery.ts` — platform export delivery adapter: native
  save file picker, Web Share file sheet and Blob/anchor download fallback.
- `src/features/run-lifecycle/ui/backup-delivery.test.ts` — save-dialog, share-sheet,
  cancellation, non-cancellation fallthrough and download-fallback tests.
- `src/features/run-lifecycle/ui/backup-screen.css` — new view styling using design tokens.
- `src/main.ts` — import `backup-screen.css`.
- `src/features/run-lifecycle/data/backup.integration.test.ts` — update import flow tests to use
  preview and confirm actions; cover roundtrip, idempotent re-import, failure/retry and counters.
- `src/features/run-lifecycle/data/tab-sync.integration.test.ts` — add or confirm multi-tab
  coverage for the confirmed import flow.
- `src/features/run-lifecycle/ui/run-lifecycle.manual-check.md` — update manual checks for the
  backup view, preview, feedback and mobile layout.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Main menu entry and navigation shell

- Test the four main-menu entries and the new `onSelectBackup` handler.
- Test the `backup` trail and back-control visibility in the navigation shell.
- Implement the menu entry, shell view and trail.

### Block 2 — Backup view and export

- Test the backup view rendering, export download, filename, envelope, latest runs, empty store,
  export failure and live feedback.
- Test the refactored export action returns JSON without reporting success early.
- Implement the screen shell, export path, default download/read helpers and CSS.
- Wire the view into `App.ts`, including back navigation, focus, trail and duplicate-activation
  guard.

### Block 3 — Import validation and error feedback

- Test the `Importar` action and file chooser contract, invalid JSON, wrong format, unsupported
  version, malformed envelope and unreadable-file messages with no preview or mutation.
- Test that previous previews/errors are discarded when a new file is selected and that per-run
  invalid or unknown-campaign runs are counted as discarded rather than rejecting the file.
- Test the read-only preview action does not write runs or advance counters.
- Implement validation, error mapping, file selection/reading and error states.

### Block 4 — Import preview, confirmation and persistence

- Test preview counts and labels, confirm/cancel actions, empty backups, duplicate incoming IDs,
  re-import idempotence, confirmation-time re-merge after other-tab changes, persistence failure
  with retry and no duplication, counter updates and multi-tab visibility.
- Test confirmation writes only new IDs and never overwrites or deletes local runs.
- Implement the confirm action and the pending preview state machine in the screen.
- Update integration tests to exercise preview → confirm and the failure/retry path.

### Block 5 — Validation and documentation

- Update the manual checklist and confirm specs 004/021, spec 025 and the decision log match the
  implementation.
- Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`.
- Reviewer pass and manual 320 CSS px / browser download and file-picker check.

### Block 6 — Native export destination (D-116, D-117)

- Test the delivery adapter: save-picker success/cancellation/non-cancellation failure, share
  sheet success/cancellation/unsupported files, and download fallback; test that screen export
  reports success only after delivery completes, stays silent on cancellation and reports the
  error when the final mechanism fails.
- Implement the delivery adapter and wire it into the backup screen export path with injected
  dependencies for tests.
- Update the manual checklist and plan for the save dialog, share sheet and cancellation
  behavior, run the documentation, build, lint and test validations, and leave the real-browser
  save dialog and mobile share sheet check for manual verification.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-112 | The fourth main-menu card `Copia de seguridad` opens the new backup view. |
| D-113 | Import validates, previews counts and writes only after explicit confirmation. |
| D-114 | Export is always a global all-runs JSON download; no per-run export is added. |
| D-115 | Spec 025 owns the view and flow; spec 004 keeps the backup behavioral contract. |
| D-116 | Export opens the native save dialog with suggested filename and JSON type when available; cancellation aborts without fallback or feedback. |
| D-117 | Export falls back to the native share sheet with the JSON file when available, then to standard download; cancellation aborts without fallback or feedback. |
| D-11 | No backup existence detection or reminder is added. |

## 5. Risks and mitigations

- **Existing tests assert three main-menu entries.** Update `main-menu-screen.test.ts`,
  `App.test.ts` and any navigation-shell expectations in the same block, and assert the full
  four-entry order so the new contract is explicit.
- **Immediate-merge action tests.** `backup.integration.test.ts` still calls the old
  `importBackupAction`. Replace those calls with the preview/confirm flow while preserving the
  F004 roundtrip, idempotence, discard and counter invariants.
- **False success reporting.** The current export helper notifies before download generation and
  the import helper notifies inside the writer. Move message ownership to the screen and report
  success only after the download or all writes complete; failure tests assert no success text.
- **Race between preview and confirmation.** Another tab can change local runs between preview and
  confirm. Recompute the merge from the current repository at confirmation; never overwrite or
  delete existing IDs, and report actual confirmation-time counts.
- **Partial import failure.** If a write fails midway, keep the pending backup for retry, do not
  show completion counts, and rely on merge-by-ID to avoid duplicates on the next attempt.
- **jsdom file and download APIs.** Inject `readFile`, `downloadFile` and `deliverBackupFile`
  through screen deps so tests cover deterministic success, cancellation and failure paths; keep
  the browser defaults in a single small helper and verify the native save dialog and mobile
  share sheet manually in a browser.
- **Local-date filename drift.** Derive the default `today` value through `localDateStamp` in
  `local-date.ts` using local calendar getters and keep the `YYYY-MM-DD` stamp in the injected
  `today` dependency so the filename is deterministic in tests and does not shift with UTC near
  midnight.
- **Stale or repeated file selections.** Reset the hidden file input value after handling a
  selection so choosing the same file again fires `change`, and tag each selection so a slower
  earlier read or preview cannot replace a newer selection's state or feedback.
- **Catalog identifiers for validation.** Resolve known campaign ids from the static campaign
  catalog imported by the App rather than duplicating the identifier list; keep export
  independent of catalog loading.
- **Accessibility and mobile layout.** Use a persistent live region for feedback, keep keyboard
  focus and visible focus indicators, and verify the new CSS stays within existing tokens and the
  320 CSS px layout.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new screen, action and integration suites
  and the updated main-menu, trail, navigation-shell and App suites.
- Reviewer pass on the final diff for security, edge cases and unnecessary complexity.
- Manual browser check of the file picker, native save dialog, mobile share sheet, cancellation
  and download fallback, plus a 320 CSS px layout and keyboard / screen-reader pass on the
  backup view.
