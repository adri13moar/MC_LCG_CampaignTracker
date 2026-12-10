# Implementation Plan — Spec 013

## 1. Technical approach

### Technical context

- TypeScript + Vite with native DOM rendering; no framework, router or URL state. Navigation stays
  in `App.ts` ephemeral view state (D-04, D-20).
- Persistence uses the existing `RunRepository` over IndexedDB. Campaign 002 fields are additive
  and optional, so no schema migration, backup version bump or new store is required (D-58, D-59).
- Campaign 002 contracts: `specs/campaigns/002-galaxys-most-wanted/spec.md` (`002 FR-1`–`002 FR-24`),
  its `data_spec.md` and `visual_spec.md`, and the source JSON under
  `.sources/data/campaigns/002-galaxys-most-wanted/`.
- The shared detail screen (`src/features/campaign-run-detail/ui/run-detail-screen.ts`) already
  dispatches campaign 001 and 004 through literal `campaignId` branches; feature 013 adds a third
  branch and a dedicated section module instead of a generic campaign engine (constitution I).
- Testing is Vitest + jsdom with co-located `*.test.ts`. Domain logic is tested directly; UI tests
  mount the screen against `InMemoryRunRepository`, a manual tab-sync fake and an injected `today`
  string.

### Constitution check

PASS. Feature-based layout is preserved (new `campaign-002` feature plus small edits to the shared
detail, registry, playable set and backup validator). Business rules live in pure domain modules;
the UI only collects values and persists one returned run per mutation. No runtime dependency,
router, second persistence mechanism or IndexedDB schema change is introduced. Tests are written
before implementation for every requirement. Documents and code stay in English, player-facing
labels in European Spanish. Campaign behavior is not generalized into a shared rule engine; only a
two-entry result policy replaces hard-coded `'004'` literals.

1. **Contract first, derived data second, mutations third, UI last.** Additive field types,
   typed scenario definitions, transcribed catalogs, defaults and import validation come before any
   screen work, so every later block can be tested against a stable contract (F013-FR-054–F013-FR-057,
   F013-FR-069–F013-FR-071).
2. **One default source.** Optional fields are read through helpers that fill documented defaults.
   Creation and import do not write campaign defaults (D-59), keeping created, imported and older
   runs identical (F013-FR-066, F013-FR-070).
3. **Derived, never persisted.** Unit totals, Headhunter count and encounter set, Pincer Maneuver
   threat and the normalized Power Gem value are computed on every render from stored data and the
   transcribed catalogs (F013-FR-026–F013-FR-029, F013-FR-040–F013-FR-047, F013-FR-053).
4. **One mutation, one save.** Every campaign 002 domain mutation returns `{ ok: true, run }` or a
   typed error. The section module calls the existing `persist` path, which uses `withRetry` and the
   repository; failures keep the previous state and expose the shared retry state
   (F013-FR-025).
5. **Reuse the established detail composition.** `createCampaign002Section` mirrors the campaign 004
   section: a run-level element, per-player controls and per-scenario controls mounted from the
   existing loops. No new extension registry is introduced (F013-FR-071, F013-FR-075).
6. **Explicit result policy.** A small `scenario-policies.ts` module replaces the two
   `campaignId === '004'` literals with a per-campaign policy (`allowNormalFinalDefeat`,
   `allowsRetry`). Campaign 002 enables both; campaign 001 keeps the current behavior; unknown
   campaigns keep the strict default (F013-FR-016, F013-FR-017).
7. **Reversion preserves the one-active-scenario invariant.** `Reabrir escenario` is offered only
   for the last `SUCCESSFUL` scenario; it reopens it with data preserved and demotes any later
   `CURRENT` or `FAILED` scenario. `Revertir a pendiente` resets the target and every later scenario
   and reopens the target as `CURRENT`, mirroring the campaign 001 two-action pattern with campaign
   002 resets (D-56, F013-FR-018–F013-FR-021).
8. **Playability is a set change plus a registry entry.** `002` joins `PLAYABLE_CAMPAIGN_IDS` and
   the scenario registry. `App.ts` already derives creation scenario keys from the registry and
   opens the detail after creation, so no new navigation code is needed (F013-FR-064–F013-FR-068).

## 2. File layout

- `src/features/campaign-002/domain/run-fields.ts` — optional run, player and scenario field types,
  documented defaults and read helpers; `hasPowerGemControl` normalization (D-60).
- `src/features/campaign-002/domain/scenarios.ts` — scenario keys, order and Spanish labels from
  `campaignData.json`.
- `src/features/campaign-002/data/catalogs.ts` — typed transcription of the 28 market cards, the 9
  galactic artifacts and the Headhunter encounter-set labels.
- `src/features/campaign-002/domain/units.ts` — per-player earned, spent and available units,
  earned-unit changes with the reduction guard, market card purchase and refund.
- `src/features/campaign-002/domain/scenario-data.ts` — Headhunter count and encounter set,
  evasion counter clamping, Pincer Maneuver threat, eliminated players and the scenario 4 success
  guard.
- `src/features/campaign-002/domain/collection.ts` — artifact eligibility and uniqueness,
  collection entries and Power Gem selection and gating.
- `src/features/campaign-002/domain/reversion.ts` — reopen and reset actions with campaign 002
  field resets and the one-active-scenario invariant.
- `src/features/campaign-002/domain/validation.ts` — campaign 002 backup validation.
- `src/features/campaign-002/ui/campaign-002-section.ts` — run-level section (Headhunter summary,
  artifacts, collection, Power Gem), per-player unit and market controls, per-scenario controls and
  reversion actions, with typed error messages.
- `src/features/campaign-002/ui/campaign-002.css` — layout and states using existing tokens.
- `src/features/campaign-run-detail/domain/scenario-policies.ts` — per-campaign final-defeat and
  retry policy.
- `src/features/campaign-run-detail/domain/scenario-definitions.ts` — `002` registry entry.
- `src/features/campaign-run-detail/domain/scenario-progress.ts` — read the policy instead of the
  `'004'` literals.
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — 002 section mount, player and
  scenario hooks, result guard, reversion and error mapping.
- `src/features/run-lifecycle/domain/campaign-run.ts` — merge the optional campaign 002 player and
  run fields.
- `src/features/run-lifecycle/data/backup-codec.ts` — run the 002 validator during import.
- `src/features/campaign-run-creation/domain/playable-campaigns.ts` — add `002`.
- `src/dev/seed-run.ts` and `src/dev/preview.ts` — campaign 002 early, Expert and terminal demos.
- `src/main.ts` — import the campaign 002 stylesheet.
- Co-located `*.test.ts` files next to every domain and UI module, plus updates to:
  `src/features/campaign-run-detail/domain/scenario-definitions.test.ts` (unsupported campaign moves
  from `002` to `003`), `src/features/campaign-run-detail/ui/run-detail-screen-004.test.ts` (same
  move), `src/features/campaign-run-creation/domain/creation-form.test.ts` and
  `playable-campaigns.test.ts` (playable set), and preview/seed tests.

No IndexedDB schema version, backup envelope, service worker or creation form change is planned.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Campaign contract, catalogs and import validation

- Test the optional field readers with missing and complete data, the normalization of an unknown
  Power Gem hero, and the additive typing on runs and players.
- Test the five scenario keys, order and Spanish labels, and the registry returning 002 definitions
  while campaign 003 stays unsupported.
- Test the transcription: 28 unique market cards with unit costs, 9 artifacts with exactly 4
  victory side-schemes, and the 5 Headhunter labels.
- Test the validator: accepted shapes, rejected negative or fractional units, out-of-range evasion,
  duplicate artifacts, cross-player duplicate cards, unknown catalog ids and unknown players; and a
  no-op for other campaigns.
- Test the backup codec accepting valid 002 runs, rejecting invalid ones and preserving extra
  fields.
- Implement the field module, scenario definitions, catalog transcription, validator and codec
  registration; extend the run types.

### Block 2 — Derived units, Headhunter, evasion, artifacts and Power Gem

- Test unit totals for 1–4 players in Normal and Expert, including elimination exclusion, spent and
  available values, negative availability after reversion and catalog-driven costs.
- Test the Headhunter count (scenarios 1–4 only), the five cumulative thresholds and the
  informational scenario 5 value.
- Test evasion clamping to 0–3, the required-before-success guard and the `3 - counters` threat,
  including the `—` case.
- Test artifact eligibility (6–9), uniqueness, dropdown availability; collection trimming and empty
  rejection; Power Gem gating, preservation, reset and unknown-hero normalization.
- Implement the pure modules. No persistence in this block.

### Block 3 — Mutations, result policy and reversion

- Test earned-unit editing in `CURRENT`, `SUCCESSFUL` and `FAILED` (and rejection in `PENDING`),
  the reduction guard message, the automatic-reversion exemption and blocking further purchases
  while availability is negative.
- Test market card purchase, insufficient units, global uniqueness, refund and the empty-pool case.
- Test Headhunter, evasion, eliminated-player, artifact, collection and Power Gem mutations,
  including terminal rejection and invalid input.
- Test the result policy: Normal final defeat is allowed for 002 and retryable, Expert final defeat
  sets `LOST`, campaign 001 behavior is unchanged, and an unknown campaign keeps the strict
  default.
- Test reversion: reopen preserves data and demotes later scenarios, reset cascades with 002
  resets, `scenario4` reset clears evasion and Power Gem, the frontier restrictions hold, and the
  one-active-scenario invariant survives.
- Implement the mutation functions, the policy module and the reversion module; update
  `scenario-progress.ts`.

### Block 4 — Campaign 002 section UI

- Test the player panel: three read-only unit values, the market card dropdown with global
  disabling, cost display, add and remove, and the empty-pool message.
- Test the run-level section: Headhunter count and encounter-set labels, artifact dropdown and list,
  collection entries, Power Gem gating and unknown-hero display.
- Test scenario controls: earned units editable by status, Headhunter checkbox in all five rows,
  evasion only on scenario 4, eliminated players only in Expert, derived threat only on scenario 5,
  and reversion buttons by status.
- Test read-only and terminal behavior for every 002 control, error messages and focus behavior.
- Implement the section module and stylesheet.

### Block 5 — Detail screen integration

- Test that entering a 002 run renders the header, summary, player panel, 002 section and five
  scenario rows without mutating the stored run.
- Test that every 002 control persists once through the repository, that the screen re-renders with
  the saved run, that a failed write keeps the previous state and shows the save error, and that
  tab sync reloads and recomputes derived values.
- Test the scenario 4 success block, the final defeat, retry, reversion and terminal read-only.
- Test that a run for campaign 003 still renders the unsupported state and no 002 labels appear.
- Implement the dispatch, persistence, result guard, error mapping and read-only wiring; update the
  campaign 004 test to use an unsupported campaign.

### Block 6 — Playability, creation and import round trip

- Test `isPlayableCampaign('002')` and the updated playable list; test that the run selection screen
  enables `Nueva partida` for 002 without the unavailable message and still disables it for 003.
- Test creation of a 002 run: canonical `002-{heroeId}-{aspect}-{NNN}` identifier, five scenario
  keys, default statuses and defaults exposed by the readers, and opening the detail.
- Test duplication preserving 002 fields and the counter behavior, plus export/import preserving
  fields and accepting the run.
- Implement the playable set expansion and any creation fixture updates.

### Block 7 — Preview, manual verification and documentation

- Test the three 002 seed builders (early, Expert with units and purchases, terminal `LOST`) and
  the preview option mapping with in-memory doubles.
- Add the preview options using the persisted repository and keep production entry untouched.
- Record the manual checklist: 360/640/1024 pixels, theme, keyboard order, focus, touch targets,
  validation messages, reversion confirmation, reload persistence and tab sync.
- Update `specs/README.md`, the decision log and the campaign index; run the documentation gates.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-04, D-20 | Navigation remains ephemeral; no router or URL state. |
| D-29, D-30 | 002 demos live in the single development preview page, outside production entry. |
| D-45 | Completion stays automatic on the fifth success; no manual completion control. |
| D-48, D-52 | 002 identifiers use the canonical format and the existing counter for creation and duplication. |
| D-49 | 002 becomes playable because this feature adds its detail and ordered scenarios. |
| D-51 | Creation keeps the common roster form; campaign 002 fields are not part of it. |
| D-53 | Creation validation is unchanged. |
| D-54 | One feature delivers detail, rules and playability. |
| D-55 | Only `scenario5` offers defeat; Expert → `LOST`, Normal → retryable `FAILED`. |
| D-56 | Two reversion actions, with the reopen restricted to the last successful scenario. |
| D-57 | 002 joins the playable set; defaults come from the domain, not the form. |
| D-58 | Catalogs are typed transcriptions; the existing 002 theme tokens are reused. |
| D-59 | Creation writes no campaign 002 fields; readers supply defaults. |
| D-60 | Unknown Power Gem hero is normalized on read and persisted with the next mutation. |

## 5. Risks and mitigations

- **Screen dispatch growth.** `run-detail-screen.ts` already branches on `campaignId`. Mitigation:
  keep every 002-specific decision inside `campaign-002-section.ts` and the 002 domain modules, and
  limit the screen to one mount, one player hook, one scenario hook and one result-preparation
  branch. Do not introduce a plugin registry.
- **Silent loss of scenario data on abandonment.** `abandonRun` replaces non-successful scenario
  entries with `{ status: 'PENDING' }`. Mitigation: 002 defaults are derived, and a test asserts
  that abandoning and reopening a 002 run yields the documented defaults and no stale values.
- **Reversion creating two `CURRENT` scenarios.** Mitigation: enforce the last-successful rule for
  `Reabrir escenario`, demote later non-pending scenarios in the same mutation, and test the
  invariant after both actions.
- **Negative available units after a reset.** The cascade is exempt from the guard. Mitigation:
  derive and display the negative value, block purchases and show the refund instruction; test the
  full reset → refund → purchase cycle.
- **Transcription drift.** Typed catalogs duplicate source JSON by design. Mitigation: tests assert
  the counts, unique identifiers, eligibility split and representative costs, and the card names
  used by the UI; a later correction only touches `catalogs.ts` and recomputes existing runs.
- **Stale tests asserting 002 is unsupported.** `scenario-definitions.test.ts` and
  `run-detail-screen-004.test.ts` treat `002` as the unsupported example. Mitigation: move those
  assertions to `003` in the first block and add the 002 registry test in the same change.
- **Write-on-load temptation.** FR-053 normalizes an unknown Power Gem hero. Mitigation: normalize
  in the reader and persist with the next mutation (D-60); test that opening a run performs no
  write.
- **Alert fatigue from optional catalogs.** The campaign 002 spec references catalogs that are
  transcribed, not fetched. Mitigation: the transcription is static, so no catalog-unavailable
  state is introduced.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index.
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new campaign 002 suites and the updated
  registry, playable set, detail, backup and preview suites.
- Manual browser checks from the feature checklist: 002 creation and detail, unit earn/spend/refund,
  reversion, Expert defeat, terminal read-only, reload persistence, tab sync, 360/640/1024 layout,
  theme, keyboard order and touch targets.
