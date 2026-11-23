# Implementation Plan — Spec 007

## 1. Technical approach

1. **Pure seeds first.** Build two campaign-001 runs from fixed IDs and the supplied date in a
   testable module. Never mutate a stored run with the same ID. The rosters and difficulties are
   transcribed from the developer's demo request; all other campaign-001 fields start empty.
2. **Testable page module.** `mountRunPage` receives a repository, tab sync, root element and
   run ID. It renders seed links and a status region, ensures the seed exists, then mounts the
   real `createRunDetailScreen`. Tests use the in-memory repository, so no browser database is
   needed.
3. **Thin browser entry.** `run.html` loads `src/dev/run-page-entry.ts`, which imports the same
   styles as `src/main.ts`, creates the real IndexedDB repository and tab sync, reads the query
   parameter, and calls `mountRunPage`. No production module is changed.
4. **Validation in page.** The `notify` callback writes to the status region; failures are
   reported there and never shown with `window.alert`.

## 2. File layout

- `run.html` — development entry point at the repository root.
- `src/dev/run-page-entry.ts` — browser bootstrap and shared style imports.
- `src/dev/run-page.ts` — `mountRunPage` with seed links, status region and detail lifecycle.
- `src/dev/seed-run.ts` — pure seed builders and `ensureSeedRun`.
- `src/dev/seed-run.test.ts` and `src/dev/run-page.test.ts` — co-located tests.
- `src/features/campaign-run-detail/ui/run-detail.manual-check.md` — new browser access notes.

## 3. Sequencing (TDD)

1. RED tests for seed builders and non-destructive seeding; GREEN implementation.
2. RED tests for page mounting, seed switching, status reporting and disposal; GREEN
   implementation.
3. RED/GREEN for the browser entry only if a behaviour cannot be covered by the page module.
4. Full validation and manual browser checklist.

Each block is committed locally as RED and GREEN.

## 4. Key decisions

- D-29: The development page is isolated from the production entry point; D-20 remains in
  force.
- D-30: Two fresh full-flow demos replace run creation and the intermediate-state seeds for
  functional review. Both start at `scenario1` with no decisions prefilled.
- D-31: Validation and save messages use an `aria-live` region instead of a native dialog.

## 5. Risks and mitigations

- **Seed drift**: seed builders reuse the existing additive field types and are checked with
  the run field validator.
- **Persistence confusion**: the page uses the real repository wrapper, so edits are real;
  the status region and seed links are clearly development-only.
- **Scope creep**: no production module, campaign rule, backup format or dependency changes.
