# Implementation Plan — Spec 024

## 1. Technical approach

### Technical context

Vanilla TypeScript 5.8 + Vite, no UI framework and no runtime dependencies. The three affected
surfaces are plain DOM factories: `campaign-run-selection/ui/run-selection-screen.ts`,
`my-runs/ui/my-runs-screen.ts` and `campaign-run-detail/ui/run-detail-screen.ts`. All three already
receive a `CampaignRun` with its `scenarios` map, so the value can be derived at render time without
a repository, persistence or catalog change. Tests use Vitest + jsdom and are co-located with their
sources.

### Constitution check

PASS. The change respects the feature-based architecture: a pure helper in
`run-lifecycle/domain`, DOM usage only in the existing UI factories, and no persistence, router,
campaign rule or dependency change. The helper and the three render changes are test-first. Styling
uses native CSS and the existing tokens. Documents and identifiers are English; the only Spanish
text is the player-facing label `Escenarios superados` and the `x/total` value.

1. Add `src/features/run-lifecycle/domain/run-progress.ts` with one pure function that formats a
   run's completed scenario count as `completed/total`. Completed means `SUCCESSFUL` entries and the
   denominator is the stored entry count. Satisfies F024-FR-002–F024-FR-005, F024-FR-009 and
   F024-FR-011.
2. Render the field in `run-selection-screen.ts` and `my-runs-screen.ts` with
   `data-field="scenarios-completed"` next to the existing fields. Satisfies F024-FR-001,
   F024-FR-006 and F024-FR-010.
3. Render the field in the `run-summary` block of `run-detail-screen.ts`. Satisfies F024-FR-001,
   F024-FR-006 and F024-FR-010.
4. Add the visible label through CSS generated content: the shared card rule in
   `campaign-run-selection.css` and a summary rule in `run-detail.css`. Satisfies F024-FR-007 and the
   mobile requirement without touching markup semantics.
5. Keep the helper free of campaign-specific denominators, so an inconsistent or legacy run renders
   from its own stored entries. Satisfies F024-FR-004 and F024-FR-011.

### Constitution exception

None required. No `any`, no unchecked assertion and no new dependency.

## 2. File layout

- `src/features/run-lifecycle/domain/run-progress.ts` — pure `completed/total` formatter derived from
  `CampaignRun.scenarios`.
- `src/features/run-lifecycle/domain/run-progress.test.ts` — zero, partial, complete, failed, empty
  and non-successful status cases.
- `src/features/campaign-run-selection/ui/run-selection-screen.ts` — add the card field.
- `src/features/campaign-run-selection/ui/run-selection-screen.test.ts` — assert the field and value
  in the card-field contract.
- `src/features/campaign-run-selection/ui/campaign-run-selection.css` — shared card label rule.
- `src/features/my-runs/ui/my-runs-screen.ts` — add the card field.
- `src/features/my-runs/ui/my-runs-screen.test.ts` — assert the field and value on the card.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — add the summary field.
- `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` — assert the summary field.
- `src/features/campaign-run-detail/ui/run-detail.css` — summary label rule.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Progress helper

- Test the formatter with five successful scenarios (`5/5`), three successful plus pending/current
  entries (`3/5`), one failed and four successful (`4/5`), an empty map (`0/0`) and a shortened map
  (`2/2`).
- Implement the pure helper with no DOM or repository access.

### Block 2 — List cards

- Extend the existing card-field tests of `run-selection-screen.test.ts` and
  `my-runs-screen.test.ts` with `data-field="scenarios-completed"` and its value, using literal
  expected values. Cover the read-only statuses on the per-campaign card and an unknown-campaign
  `LOST` run on the `Mis partidas` card.
- Render the field in both card factories, reusing the shared field helper.
- Add the shared card label rule.

### Block 3 — Run detail summary

- Extend `run-detail-screen.test.ts` to assert the summary field for a partially completed run.
- Render the field in the summary block and add its label rule.

### Block 4 — Verification and documentation

- Check off `tasks.md`, confirm the amended specs and decision log match reality, and update them
  if reality diverges.
- Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`.
- Reviewer pass on the final diff and a manual 320 CSS px check.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-110 | The count is shown on the three run surfaces as `completed/total`. |
| D-111 | Only `SUCCESSFUL` entries count; the denominator follows the stored scenario map. |

## 5. Risks and mitigations

- **Fixture denominators.** Existing fixtures store two scenarios, so tests that assert a fixed
  `x/5` must seed five-scenario runs explicitly. The helper tests cover both shapes.
- **Label duplication.** The card label lives in the shared card stylesheet and the detail label in
  its own stylesheet. Scope each rule to its surface and assert the value text in tests.
- **Drifting card contracts.** Two card factories render the same field. The same selector and
  expected value are asserted in both suites so a future field change is caught in both.
- **Accessible name changes.** Adding text changes card content. Existing accessible-name tests must
  keep passing; the fraction is plain text and adds no interactive element.
- **Token compliance.** The new rules use existing spacing, type and colour tokens only, so
  `npm run lint:tokens` keeps passing.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new helper and the three updated UI suites.
- Reviewer pass on the final diff for security, edge cases and unnecessary complexity.
- Manual check at 320 CSS px with a five-scenario run on all three surfaces.
