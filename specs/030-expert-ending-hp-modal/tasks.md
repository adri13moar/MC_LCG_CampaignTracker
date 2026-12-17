# TDD Tasks — Spec 030

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to
acceptance scenarios and FRs in `spec.md`. Check items only after the corresponding test/command
has actually run.

## Block 1 — Expert ending HP domain helpers (F030-FR-005–007, FR-014)

- [x] T001 `[R]` Extend `src/features/campaign-run-detail/domain/scenario-progress.test.ts` with
  failing tests for modal draft preparation and raw HP resolution: preserved `endingHp` takes
  precedence over carried `currentHp`; carried `currentHp` is used when no ending HP exists;
  missing carried HP falls back to printed HP; raw inputs resolve to a cloned run with clamped
  values (negative to 0, over-printed to printed HP), reject empty/decimal/non-integer input with
  `INVALID_HP` and unknown heroes with `UNKNOWN_HERO`, support multiple players, and capture into
  `scenarios[key].endingHp` plus next scenario `currentHp` through `recordCampaignScenarioResult`.
  Confirm failures before implementation.
- [x] T002 `[G]` Implement the Expert HP draft preparation and raw input resolution helpers in
  `src/features/campaign-run-detail/domain/scenario-progress.ts` using the existing hero lookup,
  `setPlayerHp` cap semantics and capture path; preserve direct `recordCampaignScenarioResult`
  behavior.
- [x] T003 `[V]` Run the scenario-progress domain suite.

## Block 2 — Shared success dialog Expert HP fieldset (F030-FR-004–009, FR-014)

- [x] T004 `[R]` Extend `src/features/campaign-run-detail/ui/scenario-success-dialog.test.ts` and
  `src/features/campaign-run-detail/ui/run-detail-screen.test.ts` with failing tests for: Expert
  modal renders a `HP al final` fieldset with one numeric `[data-role="ending-hp-input"]` per
  player labelled with player number and hero name, prefilled from preserved `endingHp` or carried
  HP; option re-renders preserve typed HP values; `Cancelar`/Escape discard HP edits without
  persistence; confirming stores clipped HP and result in one write and initializes next scenario
  carried HP; empty/decimal input shows `Los puntos de vida no son válidos.` inside the modal
  without closing/saving; Normal modal omits the fieldset and stores no `endingHp`; save failure
  leaves stored HP/endingHp unchanged and closes the dialog; campaign 001 obligation restoration
  prefills the modal; Expert scenarios without campaign options (for example 006/007) still show
  the HP fieldset. Confirm failures.
- [x] T005 `[G]` Implement the Expert HP fieldset, raw-value state, validation messaging and
  confirm-time draft resolution in `src/features/campaign-run-detail/ui/scenario-success-dialog.ts`;
  prepare the modal draft and pass the Expert HP configuration from
  `src/features/campaign-run-detail/ui/run-detail-screen.ts`; keep Normal, focus, Escape, cancel and
  save-error behavior unchanged.
- [x] T006 `[V]` Run the shared dialog and run-detail screen suites.

## Block 3 — Read-only hero HP and extension capability (F030-FR-001–003, FR-012)

- [x] T007 `[R]` Extend `src/features/campaign-run-detail/ui/campaign-detail-registry.test.ts`,
  `run-detail-screen.test.ts` and `run-detail-screen-010.test.ts` with failing tests for: the
  registry exposes the explicit Expert HP editing mode for at least campaigns 001 and 002
  (`success-dialog`), campaign 010 (`inline`) and an unknown campaign id; Expert runs of
  campaigns 001–008 render `[data-role="current-hp"]` as read-only non-input text showing carried
  HP with no HP input in the player entry and keep printed HP; Normal runs hide the HP value;
  campaign 010 Expert keeps its editable HP input. Confirm failures.
- [x] T008 `[G]` Add the required Expert HP editing mode capability to
  `CampaignDetailExtension` for all active campaigns in
  `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` (001–008 `success-dialog`,
  010 `inline`); render read-only carried HP text in `run-detail-screen.ts` for
  `success-dialog` Expert campaigns and keep the inline editor for `inline` campaigns.
- [x] T009 `[V]` Run registry, run-detail screen and campaign 010 suites.

## Block 4 — Scenario card ending HP and cross-campaign migration (F030-FR-010–014)

- [x] T010 `[R]` Update/add assertions across the run-detail suites
  (`run-detail-screen.test.ts`, `run-detail-screen-002.test.ts` through `-010.test.ts`,
  `run-detail-screen-004-reputation.test.ts` and relevant campaign UI suites) for sorted compact
  `HP al final: J1 10, J2 9` scenario-card text fed by modal values, Expert-only rendering, and
  migrate existing Expert tests from editable `current-hp` input / modal confirm without HP to the
  new HP-aware modal flow, including reversion prefill and obligation prefill; add coverage that
  campaign-specific post-success behavior still runs with resolved HP. Confirm failures where the
  behavior is not yet implemented.
- [x] T011 `[G]` Sort scenario-card `endingHp` entries by ascending player number in
  `src/features/campaign-run-detail/ui/run-detail-screen.ts` and fix any production wiring revealed
  by the migrated suites.
  - Note: the sorting test already passed because JavaScript orders integer-like object keys
    ascending; the explicit `.sort(([a], [b]) => Number(a) - Number(b))` makes the ascending
    player-number order intentional.
- [x] T012 `[V]` Run `npm run test:ci` and resolve failures.

## Block 5 — Documentation and closure (F030-FR-015)

- [x] T013 Amend `specs/campaigns/data_spec.md` (Expert HP hero-sheet read-only value and modal
  ending HP entry rule, scenario-card ending HP), affected run-detail specs
  (`specs/005-campaign-run-detail/spec.md`, `specs/010-campaign-004-run-detail/spec.md`,
  `specs/018-campaign-010-run-detail/spec.md`), `specs/README.md` feature/decision rows, and run
  `npm run verify:docs`.
- [x] T014 `[V]` Run `npm run verify:docs`, `npm run build`, `npm run lint` and
  `npm run test:ci`; run `@reviewer` over the final diff and address blocking findings; record a
  short manual browser verification note for the Expert hero panel, modal HP fields and scenario
  card ending HP at narrow and desktop widths.

### Verification note

- `npm run verify:docs`, `npm run build`, `npm run lint` and `npm run test:ci` all passed
  (141 test files, 1648 tests).
- `@reviewer` reviewed the final diff with no blocking findings.
- Manual browser check on `preview.html` with the campaign 001 Expert 1-player seeded run at
  desktop and 360 px confirmed:
  - the hero panel shows the read-only `HP actual: 10` value;
  - successful scenario cards show `HP al final: J1 10`;
  - the success modal shows the `HP al final` fieldset with the
    `J1 — Spiderman (Peter Parker)` input prefilled at `10`;
  - there is no horizontal overflow at 360 px;
  - `Cancelar` discards the dialog.
