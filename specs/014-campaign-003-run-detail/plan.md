# Implementation Plan — Spec 014

## 1. Technical approach

### Technical context

- TypeScript + Vite with native DOM rendering; no framework, router or URL state. Navigation stays
  in `App.ts` ephemeral view state (D-04, D-20).
- Persistence uses the existing `RunRepository` over IndexedDB. Campaign 003 adds no new run or
  player fields: the nine flags live on the existing scenario entries, so no schema migration or
  backup version bump is required (D-61).
- Campaign 003 contracts: `specs/campaigns/003-the-mad-titans-shadow/spec.md` (`003 FR-1`–`003 FR-8`),
  its `data_spec.md` and `visual_spec.md`, and `campaignData.json`.
- The shared detail screen already dispatches 001, 002 and 004 through literal `campaignId`
  branches; feature 014 adds the 003 branch and a per-scenario checkbox module without a generic
  campaign engine.
- Testing is Vitest + jsdom with co-located `*.test.ts`; the screen is mounted against
  `InMemoryRunRepository` with an injected `today` and a manual tab-sync fake.

### Constitution check

PASS. The feature lives in a new `campaign-003` feature folder and reuses the shared detail,
lifecycle, registry, playable set and backup validator. Business rules stay in pure domain modules;
the UI only renders flags and persists returned runs. No runtime dependency, router, second
persistence mechanism or IndexedDB schema change is introduced. Tests precede implementation for
every requirement. Documents and code stay in English, player-facing labels in European Spanish.
The only shared generalization is one new policy field (`losesOnExpertFinalDefeat`), justified by
the campaign no-defeat rule and kept declarative.

1. **Contract first.** Typed scenario definitions, the nine flag definitions and optional readers
   come before UI work, so later blocks test against a stable shape (F014-FR-007, F014-FR-026–F014-FR-029).
2. **Flags are optional on disk.** A missing flag reads as `false`; toggling writes an explicit
   boolean; reversion writes `false` (D-61, F014-FR-029, F014-FR-031).
3. **Editability follows scenario status, not run status.** Checkboxes are enabled for `CURRENT` and
   `SUCCESSFUL` scenarios, including after `COMPLETED`/`ABANDONED`; all other flags are disabled
   (D-63, F014-FR-030). Notes stay editable for 003 in every status (F014-FR-034).
4. **No defeat condition.** Extend the result policy with `losesOnExpertFinalDefeat`; 003 sets it to
   `false` so an Expert final defeat stays a retryable `FAILED` (D-62, F014-FR-015).
5. **Two reversion actions.** `Reabrir escenario` preserves flags and demotes later in-progress
   attempts; `Revertir a pendiente` resets flags to `false` and replays the target (D-65,
   F014-FR-017–F014-FR-019).
6. **One mutation, one save, serialized.** The checkbox module queues mutations so a rapid second
   toggle cannot persist from a stale run, mirroring the feature 013 hardening (F014-FR-025).
7. **Playability is a set change plus a registry entry.** `003` joins `PLAYABLE_CAMPAIGN_IDS` and
   the registry; `App.ts` already derives creation keys and opens the detail (F014-FR-035–F014-FR-039).

## 2. File layout

- `src/features/campaign-003/domain/scenarios.ts` — scenario keys, order and Spanish labels.
- `src/features/campaign-003/domain/flags.ts` — the nine flag definitions, optional readers, the
  toggle mutation and the reset helper.
- `src/features/campaign-003/domain/reversion.ts` — reopen and reset actions with flag resets and
  the last-successful predicate.
- `src/features/campaign-003/domain/validation.ts` — campaign 003 backup validation.
- `src/features/campaign-003/ui/campaign-003-section.ts` — checkbox groups, reversion actions,
  typed error messages and the serialized save queue.
- `src/features/campaign-003/ui/campaign-003.css` — checkbox layout using existing tokens.
- `src/features/campaign-run-detail/domain/scenario-policies.ts` — `losesOnExpertFinalDefeat`.
- `src/features/campaign-run-detail/domain/scenario-progress.ts` — pass the full policy to the shared
  result function.
- `src/features/campaign-run-detail/domain/scenario-definitions.ts` — 003 registry entry.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — 003 section mount, result/retry,
  notes override and terminal handling.
- `src/features/run-lifecycle/data/backup-codec.ts` — run the 003 validator during import.
- `src/features/campaign-run-creation/domain/playable-campaigns.ts` — add `003`.
- `src/dev/seed-run.ts` and `src/dev/preview.ts` — campaign 003 early, mid and terminal demos.
- `src/main.ts` — import the 003 stylesheet.
- Co-located `*.test.ts` files plus updates to the policy, registry, playable-set, creation, App and
  preview suites.

No IndexedDB schema version, backup envelope, service worker or creation form change is planned.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Campaign contract and import validation

- Test the five keys, order and Spanish labels, and the registry returning 003 definitions.
- Test all nine flag definitions, missing-flag defaults, explicit toggles, independent flags and the
  flag lookup by scenario.
- Test the validator accepting optional booleans, rejecting non-boolean flags and ignoring other
  campaigns, and the backup codec preserving flags through a round trip.
- Implement the definitions, readers, validator and codec registration.

### Block 2 — Result policy without LOST

- Test the policy for 001/002/003/004, the 003 Expert final defeat staying `IN_PROGRESS`, the 003
  Normal final defeat, retry and the unchanged 001/002/004 behavior.
- Implement the third policy field and pass the full policy through `scenario-progress`.

### Block 3 — Flag mutation and reversion

- Test toggling while `CURRENT`/`SUCCESSFUL` (including terminal runs), rejection in `PENDING`/
  `FAILED`, preservation on retry/reopen, reset to `false` on cascade, the last-successful frontier
  and the one-active-scenario invariant.
- Implement the flag mutation, reset helper and reversion actions.

### Block 4 — Campaign 003 section UI

- Test the checkbox groups, labels, disabled states, terminal editability and one-save-per-toggle.
- Test the reversion buttons, confirmation and queue serialization.
- Implement the section module and stylesheet.

### Block 5 — Detail screen integration

- Test entry/render/no mutation, the 003 unsupported boundary move, persistence and failed writes,
  tab sync, Normal/Expert defeat, retry, reversion, terminal flag editing and notes editing.
- Implement the dispatch, notes override, result/retry policy and section mount.

### Block 6 — Playability, creation and import round trip

- Test the playable set, availability message, canonical creation, five scenario keys, absent flags,
  duplication and export/import preservation.
- Implement the playable set and fixture updates.

### Block 7 — Preview, manual verification and documentation

- Test the three 003 seeds and the seeded detail mount.
- Add preview options, record the manual checklist, update the index and decision log, and run every
  gate.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04, D-20 | Navigation remains ephemeral; no router or URL state. |
| D-29, D-30 | 003 demos live in the single development preview page. |
| D-45 | Completion is automatic on the fifth success. |
| D-48, D-52 | 003 identifiers use the canonical format and counter. |
| D-49 | 003 becomes playable because this feature adds its detail and scenarios. |
| D-51 | Creation keeps the common roster form; 003 flags are not part of it. |
| D-53 | Creation validation is unchanged. |
| D-61 | Flags are optional booleans; absent reads `false`; toggles persist explicit booleans. |
| D-62 | `losesOnExpertFinalDefeat: false` for 003; `LOST` stays unreachable. |
| D-63 | Flag and notes editability follows the 003 campaign contract, not the shared terminal lock. |
| D-64 | 003 joins the playable set; creation writes no campaign fields. |
| D-65 | Reopen and reset actions mirror the 001/002 frontier pattern. |

## 5. Risks and mitigations

- **Shared policy regression.** Extending the policy could change 001/002/004. Mitigation: keep the
  strict default, add `losesOnExpertFinalDefeat` to the existing entries, and run the full 001/002/004
  progress suites.
- **Terminal editability divergence.** 003 deliberately keeps flags and notes editable after
  completion, unlike 001/002/004. Mitigation: scope the exception to `campaignId === '003'` in the
  notes input and to the 003 section for flags; test 001, 002 and 004 remain disabled.
- **Stale toggle race.** Two rapid toggles could write from the same run. Mitigation: serialize
  mutations and compute each from the latest saved run, as in feature 013.
- **Explicit `false` vs absent.** The contract distinguishes "not recorded" from "recorded false".
  Mitigation: readers default to `false`, mutations write booleans, and tests assert the stored shape
  after toggle and after reset.
- **Flag drift from the source.** Labels and keys come from the data contract. Mitigation: one
  definition list, a test that every flag maps to a known scenario, and UI tests asserting exact
  labels.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new 003 suites and the updated policy,
  registry, playable-set, creation, App and preview suites.
- Manual browser checks: 003 creation and detail, checkbox toggles in every status, retry,
  reversion, completion, 360/640/1024 layout, theme, keyboard and touch targets.
