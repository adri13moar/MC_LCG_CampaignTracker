# Implementation Plan — Spec 030

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite with no runtime dependencies. Run detail is a plain DOM factory in
`src/features/campaign-run-detail/ui/run-detail-screen.ts`, extended per campaign through
`src/features/campaign-run-detail/ui/campaign-detail-registry.ts`. The shared scenario success
modal lives in `src/features/campaign-run-detail/ui/scenario-success-dialog.ts`. Domain Expert HP
rules live in `src/features/campaign-run-detail/domain/scenario-progress.ts` and already expose
`setPlayerHp`, `recordCampaignScenarioResult`, ending HP capture and next-scenario initialization.

This feature makes the success modal the Expert HP editor for campaigns 001–008, turns the hero
panel HP into read-only carried value text, and reinforces the scenario card ending HP display.
No persisted shape changes: the modal edits the existing draft run's player `currentHp` values and
the existing capture path stores them as `endingHp` and initializes the next scenario.

### Domain and dialog design

1. **Expert HP helpers** in `src/features/campaign-run-detail/domain/scenario-progress.ts`:
   - Prepare the modal draft from a run and scenario key: when the scenario already has stored
     `endingHp` (for example a `SUCCESSFUL` scenario reverted to `CURRENT`), each player's draft
     `currentHp` starts from that stored ending HP; otherwise it keeps the carried `currentHp`;
     when the carried value is missing, it falls back to the hero's printed HP. Values are capped
     to printed HP through the existing `setPlayerHp`/cap behavior, with injected hero lookup.
   - Resolve raw modal HP inputs (string per player) to a draft run: empty, non-integer or
     missing values return the existing `INVALID_HP` error; unknown heroes return `UNKNOWN_HERO`;
     valid integers are clamped to 0..printed HP via `setPlayerHp`. The result is a cloned run
     whose players' `currentHp` are ready for the existing capture path.
   - Keep direct `recordCampaignScenarioResult` behavior that captures `endingHp` from
     `currentHp`, preserving campaign rule tests and campaign-specific domain paths.
2. **Shared dialog** in `src/features/campaign-run-detail/ui/scenario-success-dialog.ts`:
   - Accept an optional Expert ending HP configuration from the host: enabled flag, hero lookup,
     and an error-message formatter. When enabled, render a `HP al final` fieldset inside the
     dialog body before the campaign option controls, with one number input per player
     (`data-role="ending-hp-input"`, `data-player`) labelled with player number and hero name.
   - Keep raw input values in dialog-local state (initialized from the prepared draft players'
     `currentHp`) so campaign option edits that re-render the body preserve typed HP values.
   - On confirm, resolve the raw HP inputs first; on error show the mapped Spanish message inside
     the modal (`Los puntos de vida no son válidos.` or `No se encontró el héroe en el catálogo.`)
     and stay open without saving. On success replace the draft with the resolved run before
     running the existing external-block/validation/confirm sequence, so the campaign submit path
     saves ending HP and the scenario result in one write.
   - Cancel, Escape, save-failure, focus restoration and confirmation behavior stay unchanged.
3. **Run detail flow** in `src/features/campaign-run-detail/ui/run-detail-screen.ts`:
   - Open the modal with the prepared Expert draft when the run is Expert; pass the Expert HP
     ending fieldset configuration only when the run is Expert and the campaign extension declares
     the success-dialog HP mode. Normal runs open the modal with no HP fieldset.
   - For Expert runs of campaigns using the success-dialog HP mode, the player panel renders
     `[data-role="current-hp"]` as read-only Spanish text showing the carried HP (no input) and
     keeps the read-only printed HP. Normal runs keep hiding the HP value.
   - Scenario rows render `[data-role="ending-hp"]` for Expert `SUCCESSFUL` scenarios with stored
     `endingHp`, sorted by ascending player number and formatted `HP al final: J1 10, J2 9`.
4. **Extension capability** in
   `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`:
   - Add a required Expert HP editing mode field to `CampaignDetailExtension` (for example
     `expertHpEditing: 'success-dialog' | 'inline'`).
   - Declare `'success-dialog'` on campaigns 001–008 and `'inline'` on campaign 010 so shared UI
     never branches on campaign identifiers and campaign 010 keeps its existing editable input.
5. **Campaign-specific compatibility**: campaign 001 obligation HP restoration continues to update
   carried `currentHp` to printed HP; the prepared modal draft then prefills from it. Campaign
   004/007 post-success behaviors continue running against the resolved draft passed to their
   existing submit extensions. Existing reversion/retry clearing and preservation rules remain.

### Constitution check

No persisted schema or backup changes, no new dependencies, domain stays free of DOM/storage
imports, shared code uses registry capabilities, Spanish labels reuse existing quoted messages,
and English documents/code/tests are preserved.

## 2. File layout

- `specs/030-expert-ending-hp-modal/spec.md`, `plan.md`, `tasks.md`
- `specs/decisions-2026-12-17-expert-ending-hp-modal.md`
- `specs/README.md`
- `specs/campaigns/data_spec.md`
- `specs/005-campaign-run-detail/spec.md`, `specs/010-campaign-004-run-detail/spec.md`,
  `specs/018-campaign-010-run-detail/spec.md`
- `src/features/campaign-run-detail/domain/scenario-progress.ts` and its test
- `src/features/campaign-run-detail/ui/scenario-success-dialog.ts` and its test
- `src/features/campaign-run-detail/ui/run-detail-screen.ts` and shared/per-campaign run-detail
  tests (`run-detail-screen.test.ts`, `run-detail-screen-002.test.ts` through `-010.test.ts`,
  `run-detail-screen-004-reputation.test.ts`)
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` and its test
- `src/features/campaign-001` test coverage for obligation prefill as needed
- `src/features/campaign-run-detail/ui/scenario-success-test-helpers.ts` if the shared modal
  test helper needs HP-aware confirmation

## 3. Sequencing (TDD)

1. **Domain helpers**: extend `scenario-progress.test.ts` first for prepared modal draft prefill
   (preserved `endingHp`, carried HP, printed HP fallback, clamping) and raw HP input resolution
   (empty/decimal errors, negative clamp, over-max cap, unknown hero, multi-player, capture into
   `endingHp` and next `currentHp`), confirm failure, then implement in `scenario-progress.ts`.
2. **Shared dialog and run-detail confirmation**: extend `scenario-success-dialog.test.ts` and
   `run-detail-screen.test.ts` first for Expert `HP al final` fieldset, prefill, cancel/no-write,
   validation message, clamping, single persisted write, Normal omission, save failure and
   reversion prefill; then implement dialog rendering/confirmation and run-detail draft prep.
3. **Hero panel and registry capability**: extend `campaign-detail-registry.test.ts`,
   `run-detail-screen.test.ts` and `run-detail-screen-010.test.ts` first for read-only Expert HP
   text in campaigns 001–008, Normal hidden HP, campaign 010 unchanged editable HP, and explicit
   extension mode coverage for multiple campaigns plus unknown id; then add the extension field
   and update player-panel rendering.
4. **Scenario card and cross-campaign migration**: update/add scenario row assertions for sorted
   compact `HP al final` text from modal values and migrate existing run-detail/campaign tests that
   interact with modal confirmation, hero HP inputs or ending HP; implement the sort and fix any
   wiring revealed; run the full suite.
5. **Documentation and closure**: amend the shared contract, affected run-detail specs, README
   feature/decision rows, run `npm run verify:docs`, `npm run build`, `npm run lint`,
   `npm run test:ci`, and have `@reviewer` check the final diff.

## 4. Decisions applied

- **D-150**: Expert hero-panel `HP actual` becomes read-only text showing carried HP.
- **D-151**: Expert success modal owns per-player ending HP input, prefilled from preserved
  `endingHp` or carried HP, clamped 0..printed HP, persisted in the single scenario-success write.
- **D-152**: Scenario cards keep the compact `HP al final: J1 10, J2 9` format in ascending
  player order, Expert only.
- **D-153**: Campaign 010 keeps its inline Expert HP editing and grid; an explicit extension
  capability encodes the modal-vs-inline mode.
- **D-154**: No persisted schema or backup changes; reversion, retry, campaign 001 obligation
  restoration and campaign post-success flows keep their semantics.

## 5. Risks and mitigations

- **Clamping vs rejection semantics**: existing HP rules clamp negative and over-printed values;
  only empty/non-integer/unknown-hero input is an error. Tests cover both boundaries explicitly.
- **Reversion prefill source**: reopened scenarios may have preserved `endingHp` while carried
  `currentHp` reflects a later scenario. The prepared draft prioritizes stored scenario `endingHp`
  before carried `currentHp`.
- **Campaign option re-renders**: campaign option handlers re-render the dialog body; dialog-local
  raw HP values keep typed input across those re-renders, and confirm resolves them against the
  latest draft.
- **Campaign 010 regression**: capability is explicit and contract-tested for active campaigns and
  unknown ids; 010's existing Expert editable HP test remains.
- **Test migration breadth**: many run-detail suites render Expert players and confirm the modal;
  update tests in a focused block and run the full suite before documentation closure.

## 6. Verification

Run `npm run test:ci`, `npm run build`, `npm run lint`, and `npm run verify:docs` after
implementation. Manually check in the browser at narrow and desktop widths that the Expert hero
panel HP is read-only, the modal shows the per-player HP fields, closing/cancelling leaves data
unchanged, and a successful Expert scenario card shows the compact ending HP line.
