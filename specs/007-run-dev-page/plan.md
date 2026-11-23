# Implementation Plan — Spec 007

## 1. Technical approach

1. **Pure seeds first.** Build two campaign-001 runs from fixed IDs and the supplied date in a
   testable module. Never mutate a stored run with the same ID. The rosters and difficulties are
   transcribed from the developer's demo request; all other campaign-001 fields start empty.
2. **Reusable seeded detail.** A small `mountSeededRunDetail` helper owns the non-destructive
   seeding, mounts the real `createRunDetailScreen` and writes notifications into a supplied
   `aria-live` element. It accepts a repository and tab sync so tests use in-memory doubles.
3. **One preview page.** `preview.ts` keeps only the selection screens and two detail options.
   Its detail options call the helper with a real `IndexedDbRunRepository` wrapped by
   `notifyingRunRepository` and the shared `createTabSync` instance. The old in-memory
   decision fixtures and the separate `run.html` entry point are deleted.
4. **Lifecycle safety.** `preview.ts` disposes the previously mounted detail before switching
   options and clears the status region.

## 2. File layout

- `preview.html` — the only development entry point at the repository root.
- `src/dev/preview.ts` — trimmed toolbar and preview mounting.
- `src/dev/seeded-run-detail.ts` — reusable seeded detail helper.
- `src/dev/seeded-run-detail.test.ts` — co-located helper tests.
- `src/dev/seed-run.ts` and `src/dev/seed-run.test.ts` — pure demo builders and their tests.
- `src/features/campaign-run-detail/ui/run-detail.manual-check.md` — browser access notes.

Deleted: `run.html`, `src/dev/run-page.ts`, `src/dev/run-page.test.ts`,
`src/dev/run-page-entry.ts`, `src/dev/run-page.css`.

## 3. Sequencing (TDD)

1. RED tests for the seeded detail helper; GREEN implementation.
2. Rewire `preview.ts` to the requested options and remove the obsolete files.
3. Full validation and manual browser checklist.

Each step is committed locally with RED and GREEN commits kept separate.

## 4. Key decisions

- D-29: A single development preview page is used; D-20 (in-memory production navigation) remains
  in force.
- D-30: Two fresh full-flow demos replace run creation and the intermediate-state fixtures.
- D-31: Validation and save messages use an `aria-live` region instead of a native dialog or
  console-only output.
- D-32: Run selection previews keep their in-memory fixtures; only the two run detail demos use
  real persistence.

## 5. Risks and mitigations

- **Seed drift**: seed builders reuse the existing additive field types and are checked with
  the run field validator.
- **Stale subscriptions**: the preview disposes the active detail handle before mounting another
  option.
- **Scope creep**: no production module, campaign rule, backup format or dependency changes.
