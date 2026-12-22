# TDD Tasks — Spec 029

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to
acceptance scenarios and FRs in `spec.md`. Check items only after the corresponding test/command
has actually run.

## Block 1 — Hero catalog specific-ally field (F029-FR-022)

- [x] T001 `[R]` Extend `src/features/campaign-run-detail/data/hero-catalog.test.ts` to assert
  every catalog entry has `heroeSpecificAlly` as a string array (empty when none; multi-ally
  heroes keep every entry), all 71 entries keep their existing fields, and the source JSON at
  `.sources/data/superheroes/superheroesData.json` has `heroeSpecificAlly` arrays on every
  entry with no leftover numbered fields. Confirm the type/assertion fails before the change.
- [x] T002 `[G]` Add `heroeSpecificAlly: string[]` to `HeroCatalogEntry` and mirror all 71
  entries in `src/features/campaign-run-detail/data/hero-catalog.ts` from the source JSON.
- [x] T003 `[V]` Run the hero catalog suite and `npm run build`.

## Block 2 — Campaign 001 domain: current-only editability and specific-ally removals (F029-FR-016–023)

- [x] T004 `[R]` Extend `src/features/campaign-001/domain/scenario-data.test.ts` with failing
  tests for: `alliesRemovedFromCampaign` accepting up to 4 unique non-empty plain strings
  (`heroName - allyName`) and preserving legacy keys; `readScenarioData` returning `string[]`;
  `updateScenarioData` rejecting edits outside `CURRENT`/`IN_PROGRESS` (including `SUCCESSFUL` and
  terminal runs); `hydraPrisonDefeated` clearing/disabling removals; adapted
  `withdrawnAllyWarnings` for legacy keys and specific-ally names; defaults unchanged.
- [x] T005 `[R]` Add failing tests for a pure specific-ally option helper (derived from run
  players in player order with injected hero lookup): every non-empty list entry produces
  `heroName - allyName` (heroes with two allies produce two options), empty lists/blank
  entries/unknown heroes produce no option, duplicates collapse, labels equal values, and legacy
  stored entries stay listable for removal.
- [x] T006 `[R]` Update `src/features/campaign-001/domain/allies.test.ts`: rescued allies editable
  only while Scenario 3 is `CURRENT` in an `IN_PROGRESS` run, max 4 per player, global uniqueness
  blocked with holder info, count mismatch warning retained, revert to `PENDING` resets arrays.
- [x] T007 `[G]` Implement the domain changes in `src/features/campaign-001/domain/scenario-data.ts`,
  `allies.ts`, `run-fields.ts`, reversion glue and the new specific-ally helper module; type
  removed allies as strings and tighten editability.
- [x] T008 `[V]` Run the campaign 001 domain suites.

## Block 3 — Shared success dialog and run-detail flow contract (F029-FR-001–015)

- [x] T009 `[R]` Add `scenario-success-dialog.test.ts` for the shared modal factory: native
  `<dialog>` attributes/title, option body and message container, `Cancelar`/`Superado` buttons,
  initial focus, focus restoration (connected opener and fallback), Escape/cancel dismissal,
  re-render focus best-effort, disabled confirm with visible/title message, and draft handler
  pass-through. Confirm the tests fail for the missing module.
- [x] T010 `[R]` Extend run-detail tests (start with `run-detail-screen.test.ts`) for: row
  `Superado` enabled/opens dialog; no repository write on option edit/cancel/Escape; confirm
  saves draft options and result once; validation message keeps dialog open/no save; external
  block disables modal confirm with message; save failure shows error state and closes dialog;
  successful rows render `scenario-options-summary` read-only and no inline option controls;
  revert to `CURRENT` reopens pre-filled modal.
- [x] T011 `[R]` Add registry contract tests covering the new section/extension callbacks for at
  least two campaigns (for example 001 and 002) plus an unknown campaign id returning `undefined`
  or explicit failure, and assert 010 has no success dialog path.
- [x] T012 `[G]` Implement `src/features/campaign-run-detail/ui/scenario-success-dialog*` and
  its token-only stylesheet.
- [x] T013 `[G]` Extend `CampaignDetailSection`/`CampaignDetailExtension` in
  `campaign-detail-registry.ts` (`ScenarioOptionsHandlers`, `appendScenarioOptions`,
  `appendScenarioSummary`, `validateScenarioSuccess`) and wire `run-detail-screen.ts` modal
  open/draft/cancel/confirm/validation/summary flow using existing submit paths.
- [x] T014 `[V]` Run the shared dialog, registry and run-detail screen suites.

## Block 4 — Campaign 001 UI: modal editor, summaries, rescued allies and weapons (F029-FR-016–023)

- [x] T015 `[R]` Extend `src/features/campaign-001/ui/decision-controls.test.ts` and
  `campaign-001-ui.test.ts` with failing tests for: player panel has no rescued-ally control and
  run shows no allies/weapons before assignment; Scenario 3 modal per-player rescued allies with
  conflict message/title and count mismatch warning; Scenario 1 modal weapons and summary only
  when assigned; Scenario 4 modal specific-ally options/legacy entries/prison clearing/warnings;
  no option controls inline on `CURRENT`/`SUCCESSFUL`/terminal rows; read-only Spanish summaries
  for Scenarios 1–4; Scenario 5 no options/summary.
- [x] T016 `[G]` Refactor `src/features/campaign-001/ui/decision-controls.ts` (and summary
  helpers) to render scenario options into the modal draft handlers, render summaries, remove
  rescued allies from player controls, hide weapons/rescued allies per rules, and wire the 001
  section/extension callbacks; remove the terminal Scenario 4 edit exception in the registry.
- [x] T017 `[V]` Run campaign 001 UI tests and the 001 run-detail suites (updating old opaque
  flow expectations as part of T025).

## Block 5 — Campaigns 002 and 003 modal migration (F029-FR-024, F029-FR-025, F029-FR-031)

- [x] T018 `[R]` Extend `campaign-002-section.test.ts` and `run-detail-screen-002.test.ts`:
  modal contains earned units, headhunter, Scenario 4 evasion counters (confirm shows
  `Registra los Contadores de Evasión antes de superar el escenario.` when missing and stays
  open/no save), Expert eliminated players; Scenario 5 no editable options; pincer threat stays
  informational; successful summaries; option editability only while `CURRENT`; no inline option
  controls. Confirm failures.
- [x] T019 `[G]` Refactor `src/features/campaign-002/ui/campaign-002-section.ts` and
  `campaign-002/domain/scenario-data.ts` for modal editor/summary, move evasion validation to
  `validateScenarioSuccess`, remove the 002 wrapper from `scenarioResultGuard`, tighten
  editability.
- [x] T020 `[R]` Extend `campaign-003-section.test.ts` and `run-detail-screen-003.test.ts`:
  modal flag checkboxes, `CURRENT`-only editability, Spanish summary of checked flags or
  `Sin registros de campaña.`, no inline flags, reversion reset behavior. Confirm failures.
- [x] T021 `[G]` Refactor `src/features/campaign-003/ui/campaign-003-section.ts` and
  `campaign-003/domain/flags.ts` for modal editor/summary and editability.
- [x] T022 `[V]` Run campaign 002/003 section and run-detail suites.

## Block 6 — Campaign 004 modal migration (F029-FR-026, F029-FR-031)

- [x] T023 `[R]` Extend `campaign-004` UI/domain tests and `run-detail-screen-004.test.ts` /
  `run-detail-screen-004-reputation.test.ts`: modal contains calculator, condition checkboxes,
  community service select/`Aleatorio`, Scenario 3 nightmare, Scenario 4 villains and Light at
  the End info, Scenario 5 final score/inherited villains; frontier `Reiniciar escenario`/
  `Empezar` remain row actions; confirm applies reputation transition and shows milestone dialog
  once; successful summaries; `CURRENT`-only editability; no inline option controls. Confirm
  failures.
- [x] T024 `[G]` Refactor `src/features/campaign-004/ui/scenario-controls.ts`,
  `campaign-004-reputation.ts` and `campaign-004/domain/*` for draft modal editor, summaries,
  editability, keeping section-level reputation/Osborn/S.H.I.E.L.D. Tech unchanged.
- [x] T025 `[V]` Run campaign 004 suites and the reputation run-detail suite.

## Block 7 — Campaigns 005 and 006 modal migration (F029-FR-027, F029-FR-028, F029-FR-031)

- [x] T026 `[R]` Extend `campaign-005-section.test.ts` and `run-detail-screen-005.test.ts`: modal
  contains defeat, role upgrades/`Aleatorio`, Jubilee controls, captured allies and removed-allies
  note; Scenario 1 role prerequisite leaves row `Superado` enabled and disables modal confirm with
  `Asigna un rol único a cada jugador antes de superar el escenario 1.` visible/title; no inline
  row blocked message; summaries; `CURRENT`-only option editability; section role/matrix/victory
  controls unchanged. Confirm failures.
- [x] T027 `[G]` Refactor `src/features/campaign-005/ui/campaign-005-section.ts` and domain glue
  for modal editor/summary, external block wiring and editability.
- [x] T028 `[R]` Extend `campaign-006-section.test.ts` and `run-detail-screen-006.test.ts`: modal
  has no option controls; Scenario 1 row `Superado` enabled and modal confirm disabled with
  existing Marauder/Morlock messages (visible/title); no inline blocked message; reversion stays;
  section tracks unchanged. Confirm failures.
- [x] T029 `[G]` Refactor `src/features/campaign-006/ui/campaign-006-section.ts` so option
  controls are not rendered inline and modal confirm uses external block; keep section tracks.
- [x] T030 `[V]` Run campaign 005/006 section and run-detail suites.

## Block 8 — Campaigns 007 and 008 modal migration (F029-FR-029–031)

- [x] T031 `[R]` Extend `run-detail-screen-007.test.ts` and `campaign-007-section.test.ts`: no
  row options; allowed `Superado` opens modal with empty options; `scenarioResultOptions` gating
  unchanged; confirm applies outcome/mission behavior; reversion stays. Confirm failures.
- [x] T032 `[G]` Adjust `src/features/campaign-007/ui/campaign-007-section.ts` registry wiring for
  the modal flow while preserving mission/overseer sections.
- [x] T033 `[R]` Extend `campaign-008-section.test.ts` and `run-detail-screen-008.test.ts`: modal
  contains Scenario 1–5 options (threat, captives, adaptoid upgrades, surviving thunderbolts,
  guessed mole/extra attempts/evidence); in-modal missing-field messages show on confirm without
  save/close; successful summaries; `CURRENT`-only editability; evidence/secrets/grid sections
  unchanged. Confirm failures.
- [x] T034 `[G]` Refactor `src/features/campaign-008/ui/campaign-008-section.ts` and
  `campaign-008/domain/scenario-fields.ts` for modal editor/summary, move
  `scenarioSuccessBlocked` messages to `validateScenarioSuccess`, remove inline row option
  controls and blocked paragraph, tighten editability.
- [x] T035 `[V]` Run campaign 007/008 section and run-detail suites.

## Block 9 — Test migration, cross-campaign regression and 010 exception (F029-FR-001–035)

- [x] T036 `[G]` Update existing tests that click `[data-action="succeed"]` or expect inline
  scenario controls / editable `SUCCESSFUL` fields across `run-detail-screen.test.ts`,
  `run-detail.integration.test.ts`, `run-detail-screen-002` through `-008`, `-004-reputation`,
  `campaign-001-ui.test.ts`, `src/dev/seeded-run-detail.test.ts` and campaign section tests to
  use the modal confirm flow and summary assertions; add/use a small shared test helper for
  opening and confirming the modal.
- [x] T037 `[R]` Add a 010 regression test asserting its scenario grid and `scenario-completed`
  checkbox remain and no `[data-role="scenario-success-dialog"]` appears; add legacy-run tests
  (no write on load, legacy removed strings preserved, import/export accepts new format).
- [x] T038 `[G]` Update any production normalization/import validation needed for string removed
  allies and confirm 010 unchanged behavior.
- [x] T039 `[V]` Run `npm run test:ci`, `npm run build`, and `npm run lint`; fix failures.

## Block 10 — Documentation amendments and closure (F029-FR-035)

- [x] T040 Amend `specs/campaigns/data_spec.md` with standardized `heroeSpecificAlly: string[]` in Hero Catalog,
  scenario option modal read-only summary rule and note where scenario editability now requires
  the modal while `CURRENT`.
- [x] T041 Amend `specs/campaigns/001-the-rise-of-red-skull/spec.md`,
  `data_spec.md`, `visual_spec.md` and `specs/006-campaign-001-decisions/spec.md` for modal-only
  editing, read-only summaries, rescued allies in Scenario 3 modal, hidden weapons, specific-ally
  `alliesRemovedFromCampaign` strings/legacy policy and removal of the terminal Scenario 4
  exception.
- [x] T042 Add concise amendment notes to affected feature specs (`005-campaign-run-detail`,
  `010-campaign-004-run-detail`, `011-campaign-004-reputation`, `013-campaign-002-run-detail`,
  `014-campaign-003-run-detail`, `015-campaign-005-run-detail`, `016-campaign-006-run-detail`,
  `017-campaign-008-run-detail`, `019-campaign-007-run-detail`) stating the modal flow, read-only
  summaries, blocked-success semantics and unchanged campaign-level tracks.
- [x] T043 Update `specs/README.md` with the `029-scenario-success-modal/` feature row and record
  decisions D-139–D-149 in `specs/decisions-2026-12-17-scenario-success-modal.md` (ensure any
  referenced decision IDs are registered); run `npm run spec:index` if generated blocks change.
- [x] T044 `[V]` Run `npm run verify:docs`, `npm run build`, `npm run lint`, `npm run test:ci`;
  run `@reviewer` over the final diff and address blocking findings.
- [x] T045 `[V]` Record a short manual browser check note for the dialog (open/cancel/Escape/
  confirm/summary/revert at 360 px and desktop, keyboard focus) and confirm 010 unchanged.

## Amendment 2026-12-22 — Step-1 instructions (D-193, C001-FR-49–54)

- [x] T046 `[R]` Add failing tests for the campaign 001 step-1 headings and helper texts in
  `decision-controls.test.ts`, the `ending-hp-instruction` helper in
  `scenario-success-dialog.test.ts`, and the Scenario 1 integration assertion in
  `campaign-001-ui.test.ts`.
- [x] T047 `[G]` Render `fieldset`/`legend` groups and `[data-role="scenario-instruction"]` helper
  paragraphs for Scenarios 1–4, the Expert `[data-role="ending-hp-instruction"]` line, and
  token-only styles in `scenario-success-dialog.css`; omit the removed-allies group when no ally
  option exists.
- [x] T048 `[V]` Run `npm run test:ci` (189 files / 2990 tests), `npm run build`, `npm run lint`
  and `npm run verify:docs`.
