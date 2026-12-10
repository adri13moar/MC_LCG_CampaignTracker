# Implementation Plan — Spec 012

## 1. Technical approach

### Technical context

TypeScript 5.8 with Vite 7 and Vitest 4 on jsdom. No runtime dependency is added: identifier
generation uses the platform `crypto.randomUUID` only where a non-canonical id is still accepted,
and the counter and creation write use the existing native IndexedDB data-access layer. Storage
gains one object store in a versioned upgrade. Domain logic stays outside the UI; the screen
consumes domain validators and the repository interface. Tests are co-located and written first.

### Constitution check

PASS.

- Architecture fidelity: the creation screen is a new feature folder that depends on the
  existing run-lifecycle domain and data-access layer. It never opens IndexedDB directly.
- Strict typing: the new modules avoid `any`, non-null assertions and unchecked casts; the id
  parser returns a discriminated result.
- Test-first: every block below starts with failing tests derived from an acceptance scenario.
- Dependencies: none added.
- Specification before code: `specs/012-campaign-run-creation/spec.md` is accepted.
- Language: identifiers, comments and tests in English; player-facing strings in European
  Spanish.

1. **Canonical identifier as a pure domain module.** A parser/formatter owns the
   `{campaignId}-{heroeId}-{aspectId}-{NNN}` shape, validates the three-digit bound and returns
   `null` for anything non-canonical, so import and duplication can reuse one rule
   (F012-FR-049–F012-FR-056).
2. **Counter behind a dedicated port.** A `RunIdCounterStore` with `reserve` and `observe`
   isolates allocation from storage. The IndexedDB adapter performs each operation in a single
   readwrite transaction on the counter store, so concurrent tabs serialize and never share a
   number (F012-FR-052, F012-FR-061). The in-memory adapter keeps unit and integration tests
   deterministic.
3. **Storage migration.** `CURRENT_STORAGE_VERSION` becomes 3 and the upgrade adds the
   `run-id-counters` store, with cases for every older version so existing databases keep their
   runs (F012-FR-053).
4. **Creation validates before reserving.** The lifecycle function validates the input, reserves
   a sequence number, rebuilds the run with the canonical id and persists it, checking for an
   existing id first. A failed write leaves a gap instead of reusing a number
   (F012-FR-038–F012-FR-059).
5. **Duplication shares the allocator.** Duplication uses the same reserve/build/persist path and
   rejects a run without players (F012-FR-060, F012-FR-063).
6. **Import advances counters.** The import action observes every merged run's canonical id
   after the merge, which is monotonic and ignores non-canonical ids (F012-FR-055,
   F012-FR-056). Counters are never serialized (F012-FR-062).
7. **Form state and validation in the domain.** A pure module converts the draft into
   `CreateRunInput` and reports field-level error codes plus the first invalid field. The screen
   maps codes to Spanish messages, keeps a `submitted` flag for live revalidation and focuses
   the first invalid control (F012-FR-025–F012-FR-036).
8. **Screen composition over the existing patterns.** The screen mirrors the existing
   selection/detail screens: one `section` element, dataset roles, `applyCampaignTheme`, shared
   CSS tokens and no router. Player sections are rebuilt from state so reducing the count keeps
   the remaining values (F012-FR-008–F012-FR-024, F012-FR-071–F012-FR-078).
9. **Availability is a domain predicate.** A small module lists the playable campaigns; the run
   selection screen disables `Nueva partida` and explains why for the rest
   (F012-FR-002–F012-FR-004).
10. **Navigation stays in `App`.** `App` gains a creation view; the callback wiring owns the
    transition to the new run detail and back to the list. No URL state is introduced
    (F012-FR-047, F012-FR-068).

## 2. File layout

- `src/features/run-lifecycle/domain/run-id.ts` — canonical id parsing, formatting and the
  sequence bound.
- `src/features/run-lifecycle/domain/run-id.test.ts` — parse/format, padding, bounds and
  non-canonical ids.
- `src/features/run-lifecycle/data/run-id-counter.ts` — `RunIdCounterStore` port, the sequence
  error and the in-memory adapter.
- `src/features/run-lifecycle/data/run-id-counter.test.ts` — reserve, saturation, monotonic
  observe and in-memory behavior.
- `src/features/run-lifecycle/data/indexeddb-run-id-counter.ts` — IndexedDB adapter with one
  readwrite transaction per operation.
- `src/features/run-lifecycle/data/indexeddb-run-id-counter.test.ts` — persistence across
  connections, monotonic observe and concurrent reserve.
- `src/features/run-lifecycle/data/indexeddb-migrations.ts` — schema version 3 and the counter
  store upgrade.
- `src/features/run-lifecycle/data/migrations.integration.test.ts` — existing-run preservation
  across the new upgrade.
- `src/features/run-lifecycle/domain/lifecycle.ts` — creation and duplication through the
  counter with the existence guard and the no-player rejection.
- `src/features/run-lifecycle/domain/lifecycle.test.ts` — creation and duplication behavior with
  in-memory stores.
- `src/features/run-lifecycle/data/creation.integration.test.ts` — real IndexedDB creation,
  counter persistence and failure gaps.
- `src/features/run-lifecycle/data/tab-sync.integration.test.ts` — concurrent creation from two
  repositories.
- `src/features/run-lifecycle/ui/backup-actions.ts` — counter observation after an import merge.
- `src/features/run-lifecycle/data/backup.integration.test.ts` — counter advance after import.
- `src/features/campaign-run-creation/domain/playable-campaigns.ts` — playable campaign set.
- `src/features/campaign-run-creation/domain/playable-campaigns.test.ts` — 001/004 positive and
  the rest negative.
- `src/features/campaign-run-creation/domain/creation-form.ts` — draft state helpers, hero
  option filtering, validation codes and `CreateRunInput` assembly.
- `src/features/campaign-run-creation/domain/creation-form.test.ts` — required fields, dates,
  duplicate heroes, count changes, trimming and HP derivation.
- `src/features/campaign-run-creation/ui/run-creation-screen.ts` — the creation screen.
- `src/features/campaign-run-creation/ui/run-creation-screen.test.ts` — defaults, player
  sections, hero exclusion, validation display, focus, retry, cancel and saving lock.
- `src/features/campaign-run-creation/ui/run-creation.css` — screen layout on shared tokens.
- `src/features/campaign-run-selection/ui/run-selection-screen.ts` — disabled `Nueva partida`
  and the unavailable message.
- `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` — playable and
  non-playable entry states.
- `src/App.ts` — creation view, counter dependency and navigation.
- `src/App.test.ts` — creation entry, successful detail transition and cancel.
- `src/dev/preview.ts` — updated dependencies for the in-memory counter.
- `src/main.ts` — creation stylesheet import.
- `specs/012-campaign-run-creation/tasks.md` — task log.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Canonical identifiers and counters

- Test the id parser and formatter, including `001`–`999`, zero padding, non-canonical ids and
  out-of-range sequences.
- Implement `run-id.ts`.
- Test the counter port: sequential reserve, saturation at `999` without consuming, monotonic
  `observe`, ignored non-canonical ids and in-memory parity.
- Test the IndexedDB adapter across connections and with concurrent reserves.
- Implement `run-id-counter.ts`, `indexeddb-run-id-counter.ts` and the version 3 migration.

### Block 2 — Creation and duplication through the allocator

- Test creation with an in-memory counter and repository: canonical id, first player
  combination, validation before reservation, existing-id guard and exhausted sequence.
- Test duplication: canonical id, preserved data, no-player rejection and no overwrite.
- Implement the lifecycle changes and update the integration suites that pass a fixed id.
- Test a real IndexedDB creation plus a failed write leaving a gap.
- Test two repositories creating for the same combination without collision.

### Block 3 — Creation form domain

- Test defaults, player count changes, hero option filtering, trimming, HP derivation and the
  validation codes with the first invalid field.
- Implement `creation-form.ts` and `playable-campaigns.ts`.

### Block 4 — Creation screen

- Test rendering, defaults, player sections and the campaign theme.
- Test validation display, the submitted flag, live revalidation and focus on the first invalid
  control.
- Test hero exclusion, shared aspects, reduced player counts and preserved values.
- Test submit success, in-flight lock, failure message, retry and cancel.
- Test the empty catalog state and the live region.
- Implement the screen and its stylesheet, then mount the stylesheet in `main.ts`.

### Block 5 — Navigation and availability

- Test the run selection screen disabling `Nueva partida` for non-playable campaigns and
  showing the message, with the playable campaigns unaffected.
- Test `App` opening the creation view, landing on the new detail and returning on cancel.
- Implement the selection change, the `App` view and the preview dependency update.

### Block 6 — Import reconciliation

- Test that importing canonical ids advances the counter, non-canonical ids do not and no
  counter is exported.
- Implement the observation in the import action and update the affected suites.

### Block 7 — Verification and documentation

- Run `npm run test:ci`, `npm run build`, `npm run lint` and `npm run verify:docs`.
- Complete the manual checks at 360, 640 and 1024 pixels, keyboard order, focus, touch targets
  and reload persistence, and record them in the manual checklist.
- Mark the tasks and register the feature in `specs/README.md`.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-48 | The counter is a separate object store, not user data; it is migrated in version 3 and never serialized in the backup. |
| D-49 | `playable-campaigns.ts` owns the availability predicate; the run selection screen consumes it. |
| D-50 | `App` navigates to the run detail after creation, reusing the existing detail view. |
| D-51 | The form excludes notes and HP; the domain derives `currentHp` from the hero catalog. |
| D-52 | Duplication reuses the creation allocator instead of an injected id. |
| D-53 | The screen keeps a `submitted` flag and validates on submit, then live. |
| 2026-09-20 | Duplicated runs keep status and data; only id and start date change. |

## 5. Risks and mitigations

- **Counter and run written separately.** A crash between reserve and put leaves a gap. This is
  intentional and allowed by F012-FR-059; the invariant is "never reuse", not "no gaps".
- **Transaction serialization assumptions.** IndexedDB serializes readwrite transactions on the
  same store. The adapter must not read and write in separate transactions, or two tabs could
  receive the same number. Tests cover concurrent reserves.
- **Schema upgrade blocking.** A second tab with an open connection can block the version bump.
  The existing `onversionchange` close handler and the blocked error path stay unchanged.
- **Existing tests assume an injected id.** The `newRunId` dependency disappears from lifecycle,
  screen and App signatures. Every call site and fixture is updated in the same block that
  changes the contract.
- **Hero catalog drift.** Only `heroeId` and `heroeName` are persisted, so a catalog edit changes
  the displayed alter ego and HP of existing runs. The creation flow must read printed HP live
  and never store it.
- **Duplicate hero race.** Exclusion is computed from form state, and the domain validator
  re-checks duplicates on submit. A corrupt state cannot persist duplicates.
- **Progress lost on count reduction.** Reducing the player count discards removed sections by
  design. The remaining sections keep their values; the screen rebuilds rather than resetting
  all state.
- **Double submission.** The in-flight flag disables the action and ignores repeated submits;
  the content is re-validated immediately before persisting.
- **Feature growth.** Notes, initial HP, placeholder details for other campaigns and backup UI
  are explicitly out of scope and must not leak into this feature.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new identifier, counter, form, screen and
  navigation suites and the existing lifecycle, backup and detail suites.
- Manual browser checks: creation at 360, 640 and 1024 pixels, campaign theme, keyboard order,
  focus on the first invalid control, touch targets, cancel, failure retry, reload persistence
  and the canonical id visible in the run list.
