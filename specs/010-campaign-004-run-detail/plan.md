# Implementation Plan — Spec 010

## 1. Technical approach

1. **Campaign definitions first.** Transcribe the five campaign 004 scenarios into a typed
   module under `src/features/campaign-004/domain/` using `campaignData.json` as the only source
   for keys, order and Spanish labels. Add a small registry in the shared detail domain that
   resolves `campaignId` to an ordered definition; campaign 001 keeps its existing definition
   and tests.
2. **One result engine, two policies.** Extract the scenario-result rules into a policy-driven
   pure function. Campaign 001 keeps its current behavior (only the Expert final defeat is
   allowed). Campaign 004 adds a policy where the final defeat is `LOST` in Expert and a
   retryable `FAILED` in Normal, while scenarios 1–4 reject defeat. Keep the campaign 001
   wrapper so existing call sites and tests stay valid.
3. **Explicit screen dispatch.** Replace the unconditional campaign 001 scenario list with a
   registry lookup. A missing definition renders an unsupported state, never another campaign's
   labels. Campaign 004 rows expose success, the final defeat and retry actions; no campaign 004
   decision controls are added here.
4. **Reuse the shared contracts.** HP, aspects, notes, read mode, repository saves, retries and
   tab sync come from features 004 and 005 unchanged. Gate the campaign 001 tier
   re-evaluation by `campaignId` so a 004 save never enters 001 rules. Align the shared scenario
   status and aspect labels with the common contract; this is the only accepted 001 text change.
5. **Preview and manual checks.** Extend the existing `preview.html` with campaign 004 one-player
   Expert and four-player Normal demos, using the real IndexedDB repository, retry policy and tab
   sync. The preview stays outside the production entry point and no second harness is created.

## 2. File layout

- `src/features/campaign-004/domain/scenarios.ts` — typed campaign 004 scenario definitions and
  label lookup.
- `src/features/campaign-run-detail/domain/scenario-definitions.ts` — registry from campaign ID
  to ordered scenario definitions; unknown campaigns resolve to `undefined`.
- `src/features/campaign-run-detail/domain/scenario-progress.ts` — policy-driven result engine,
  campaign 001 wrapper and campaign 004 wrapper; HP capture and next-scenario initialization.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — registry dispatch, 004 result and
  retry actions, shared label alignment, campaign 001 tier gate.
- `src/features/campaign-run-detail/ui/run-detail.css` — only if the 004 rows need a small
  responsive adjustment; reuse existing tokens and classes otherwise.
- `src/dev/seed-run.ts` — campaign 004 one-player Expert and four-player Normal seed builders.
- `src/dev/preview.ts` — two additive campaign 004 demo options.
- Co-located tests: `src/features/campaign-004/domain/scenarios.test.ts`,
  `src/features/campaign-run-detail/domain/scenario-definitions.test.ts`,
  `src/features/campaign-run-detail/domain/scenario-progress.test.ts`,
  `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`,
  `src/dev/seed-run.test.ts`, `src/dev/seeded-run-detail.test.ts`.

No changes to `src/features/run-lifecycle/domain/campaign-run.ts`, the backup codec, the
IndexedDB schema or the service worker are planned. `ScenarioEntry` already accepts the
campaign-specific fields that feature 011 will add.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with the tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Definitions and result policies

- Test the campaign 004 definition against `campaignData.json`: five keys, source order and the
  exact Spanish labels, including `Duende Veneno`.
- Test the registry: resolves 001 and 004, rejects unknown IDs, reports missing or extra keys.
- Test the policy engine for 001 parity: success, completion, Expert final `LOST`, invalid key,
  `PENDING` result.
- Test 004: success progression, completion, Expert final `LOST`, Normal final `FAILED` with
  `IN_PROGRESS`, rejection of defeat on scenarios 1–4, and `FAILED` → `CURRENT` retry.
- Implement the definition module, registry and engine; keep the 001 wrapper and tests green.

### Block 2 — Screen, results and lifecycle

- Test 004 entry: header, summary, five ordered rows, no stored mutation, `Volver`.
- Test 004 results: success, completion, Expert defeat, Normal defeat and retry; no success on
  `PENDING`/`FAILED`; no reversion controls in this feature.
- Test unsupported campaign state, not-found, load retry and save failure.
- Test terminal read-only and the `Abandonar`/`Reabrir` paths for 004.
- Implement the registry dispatch, 004 actions, error messages and shared label alignment.

### Block 3 — Players, HP, aspects and notes

- Test 004 Expert HP: field visibility, printed HP, clamping, invalid-value rejection, `endingHp`
  capture and next-scenario initialization for 1–4 players.
- Test 004 Normal: HP hidden and `currentHp` null.
- Test aspects and notes persistence, the 2000-character limit, and immutability of hero, player
  count and difficulty.
- Test terminal read-only for the player panel and tab-sync reload.
- Adjust the shared code only where it is still campaign 001-specific (the tier re-evaluation
  gate); do not create a second player panel.

### Block 4 — Preview and manual verification

- Test the 004 seed builders and the preview option wiring with in-memory doubles.
- Implement the seeds and the two preview options using the persisted repository.
- Manually verify 360, 640 and 1024 pixels, keyboard focus, touch targets, reload persistence,
  tab sync, terminal states and the unsupported-campaign state.
- Confirm the preview is still excluded from the production entry point and that the service
  worker behavior is unchanged.

### Block 5 — Documentation and validation

- Update `specs/README.md` with the feature 010 row and the new decisions log.
- Register D-38, D-39 and D-40 for campaign 004 in `specs/campaigns/campaign-index.json` and
  regenerate the campaign artefacts.
- Run `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci`.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-38 | Failure is limited to `scenario5`; Expert becomes `LOST`, Normal stays retryable `FAILED`. |
| D-39 | The screen, progression, results and retry are here; reversion and reputation are feature 011. |
| D-40 | The single `preview.html` page gains campaign 004 demos; no second harness. |
| D-19, D-20, D-21 | Campaign 001 detail slice, in-memory navigation and Expert HP are reused as-is. |
| D-22, D-23 | Notes and the campaign 001 deferred mechanics remain untouched. |
| D-29, D-30 | One development preview page and fresh full-flow demos remain in force. |
| 2026-09-18 | Aspects stay editable between scenarios in both difficulties. |

## 5. Risks and mitigations

- **Campaign 001 regression in the shared engine.** The result function is used by 001 today.
  Keep a 001 wrapper with the existing name and behavior, and run the full 001 domain and screen
  suites before and after the extraction.
- **Silent mislabeling of other campaigns.** A 004 run currently renders 001 labels because the
  screen iterates a fixed 001 list. The registry plus an explicit unsupported state removes the
  fallback instead of guessing.
- **Failure rules generalized by accident.** The 004 policy allows defeat only on `scenario5`;
  tests must reject defeat on scenarios 1–4 in both difficulties. Do not turn the policy into a
  per-campaign rules engine.
- **Normal failure confused with `LOST`.** The Expert path sets `LOST` and `endDate`; the Normal
  path keeps `IN_PROGRESS` and null `endDate`. Both need separate tests.
- **Retry data reset owned by the wrong feature.** Feature 010 changes `FAILED` back to `CURRENT`; feature 011 clears the campaign 004 scenario data at the start of the retry (D-47). Document the hand-off in both plans so stale data cannot slip through.
- **Shared label changes.** Aligning `Actual`/`Fallido` and `Agresión` touches 001 text. It is a
  contract correction, not a rule change; verify no 001 test depends on the old strings and
  record the change in the feature 010 spec.
- **Preview churn on a completed feature.** The 004 demos are additive to the single page and do
  not alter the two 001 demos. Keep the preview-only boundary and avoid importing preview code
  from production.
- **Creation flow still missing.** A 004 run is only reachable through seeds or the preview until
  a common creation feature exists. Do not smuggle a creation form into this feature.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new 004 domain and screen tests and the
  existing 001 suites.
- Manual browser checks from `tasks.md` for the preview demos, responsive layout, keyboard focus,
  persistence across reload and terminal read mode.
