# Implementation Plan — Spec 020

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. Views are plain DOM
factories mounted by `src/App.ts` into a single root element. Tests use Vitest + jsdom and are
co-located with their sources. Navigation state stays in memory (D-04, D-20): no router, no URL,
no history entries. Styling uses native CSS with the existing tokens. The shell must work in
jsdom for tests, so focus, live-region text and scroll position are asserted through standard
DOM APIs.

### Constitution check

PASS. Feature-based module (`navigation-shell`), domain logic separated from DOM, no persistence
access, strict typing with no escape hatches, tests written before code, no new dependency, all
player-facing text in European Spanish and project documents in English. Spec 020 exists and its
decisions are recorded in `specs/decisions-2026-12-11-navigation-shell.md`.

1. Add a `navigation-shell` feature with a pure trail builder (`domain/trail.ts`) and a DOM
   factory (`ui/navigation-shell.ts`) that owns the header (back control plus readonly trail), the
   `main` content region and a polite live region. Satisfies F020-FR-001, F020-FR-002,
   F020-FR-017, F020-FR-018.
2. Mount the shell once in `App` and replace only the content region per navigation, keeping
   `data-view` on the app root for the existing tests. Back targets are derived from the active
   view, not from a stack. Satisfies F020-FR-003–F020-FR-006 and F020-FR-016.
3. After every view change, reset scroll to the top, focus the content region with
   `preventScroll`, update the live region with the trail text and mark the last trail level as
   current. Satisfies F020-FR-009–F020-FR-011.
4. Resolve the campaign display name before mounting a deeper view, reusing the catalog lookup
   already performed for the run selection. When the name is unavailable, render the resolvable
   levels only. Satisfies F020-FR-012.
5. Remove the screen-owned return controls from the run detail (action row, error, not-found,
   unsupported and inconsistent states) and drop its `onBack` dependency. The shell is the single
   return control; the action row keeps only the status action. Satisfies F020-FR-006,
   F020-FR-007, F020-FR-008. Update the dev preview harness to the new screen contract.
6. Do not persist anything new and do not touch the URL; reload behavior is already correct.
   Satisfies F020-FR-013–F020-FR-015.

## 2. File layout

- `src/features/navigation-shell/domain/trail.ts` — trail level types, per-view trail builder and
  flat announcement text; no DOM.
- `src/features/navigation-shell/domain/trail.test.ts` — every view maps to the expected trail,
  missing campaign name omits the level, leaf labels and announcement text.
- `src/features/navigation-shell/ui/navigation-shell.ts` — shell factory: header with back control
  and readonly trail, `main` content region, live region, `setView` and `focusContent`.
- `src/features/navigation-shell/ui/navigation-shell.test.ts` — rendered structure, back callback,
  accessible names, current level, live-region text, no back on the root view.
- `src/features/navigation-shell/ui/navigation-shell.css` — sticky header, trail layout, back
  control, visually hidden live region, mobile touch target.
- `src/App.ts` — shell instance, view-to-trail mapping, back routing, content mounting, scroll and
  focus after navigation, metadata resolution reuse.
- `src/App.test.ts` — integration coverage of return paths, root without back, focus, scroll reset,
  announcement, unreachable catalog and no history entries.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — remove internal return controls and
  the `onBack` dependency from all states.
- `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` and the per-campaign detail
  suites — replace back assertions with action-row and absence assertions.
- `src/dev/preview.ts`, `src/dev/seeded-run-detail.ts` — adapt to the screen contract without
  `onBack`.
- `src/main.ts` — import the shell stylesheet.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Shell and trail

- Test the trail builder for all four views, the missing-name case and announcement text.
- Implement `trail.ts`.
- Test the shell DOM: header, back control, readonly trail, current level, live region, root view
  without back, callback firing.
- Implement `navigation-shell.ts` and its stylesheet.

### Block 2 — App integration

- Test back from the run selection and from the run detail, no back on campaign selection, focus on
  the content region, scroll reset, announcement text and repeated activation.
- Wire the shell into `App`, removing the per-screen mounting duplication.
- Test the catalog-failure trail fallback.

### Block 3 — Run detail single return control

- Test that the detail action row contains only the status action and that no screen state renders
  its own return control.
- Remove the internal controls and `onBack` from the detail screen; update the dev harness and the
  existing detail suites.

### Block 4 — Verification and documentation

- Manual browser pass at mobile, tablet and desktop widths, keyboard-only pass and screen-reader
  pass.
- Update `specs/020-navigation-shell/tasks.md`, the spec if reality diverges, and run the gates.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04 | No router, URL segment or history entry; the shell works on in-memory state only. |
| D-20 | The run detail keeps a return path, now owned by the shell. |
| D-90 | Shell is a back control plus a readonly trail; the trail is rendered from App state. |
| D-91 | Focus moves into the content region and the trail is announced after each view change. |
| D-92 | The return control is rendered for every non-root view state; creation keeps only `Cancelar`. |
| D-93 | Each navigation remounts the target view, so scroll and sort reset by construction. |
| D-94 | The run detail action row loses its `Volver`; only `Abandonar` or `Reabrir` remains. |

## 5. Risks and mitigations

- **Wide test-fixture churn.** Removing `onBack` touches every detail suite and two dev harness
  files. Compile first, then update fixtures mechanically; the TypeScript build is the checklist.
- **Lost return path in unusual states.** The detail screen currently renders its own back in
  error, not-found, unsupported and inconsistent states. Remove those only after App-level tests
  prove the shell back is present in those same states.
- **Focus fighting the scroll reset.** Focusing a region can scroll it into view. Reset scroll
  first and focus with `preventScroll`, then assert both in jsdom.
- **Live region not announced.** Create the live region once when the shell mounts and only update
  its text afterwards; do not re-create it per navigation.
- **Duplicate campaign name.** The run selection and detail headers already show the campaign
  name, which now also appears in the trail. Keep the trail visually secondary; confirm in the
  manual pass.
- **Sticky header overlapping content.** Verify with long detail pages and the PWA update banner
  present; adjust offsets with tokens rather than hard-coded values.
- **Async catalog lookup.** Mounting only after the name resolves keeps one announcement, but a
  failed lookup must still mount the view with a shorter trail and a working back control.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new shell suites and the affected details.
- Manual browser checks in `tasks.md`: responsive widths, keyboard-only round trip, screen-reader
  announcement, sticky behavior with a long run detail, and reload at depth.
