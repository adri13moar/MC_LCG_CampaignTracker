# Implementation Plan — Spec 029

## 1. Technical approach

### Technical context

Vanilla TypeScript + Vite, no UI framework and no runtime dependencies. Screens are plain DOM
factories; tests use Vitest + jsdom and are co-located with their source. Existing run detail
renders campaign sections through `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`
and `run-detail-screen.ts`. Each campaign section currently renders scenario-row options through
`appendScenarioControls` and persists changes immediately through its own `commit`/`apply` path.

This feature introduces one shared success dialog and refactors each campaign section to expose
scenario-option rendering as a draft-capable editor plus a read-only summary renderer. All
scenario-option domain rules stay pure and in their campaign domains; no persistence, DOM or
browser API is added to domain modules.

### Contract and dialog design

1. **Shared dialog module** (`src/features/campaign-run-detail/ui/scenario-success-dialog*`):
   - Builds a native `<dialog>` with `data-role="scenario-success-dialog"`, `aria-modal="true"`,
     `aria-labelledby` pointing to a unique title id, title naming the scenario (for example
     `Superado — {scenarioName}`), option body container, message container
     (`[data-role="scenario-success-message"]` with an inner `[data-role="success-blocked"]` when a
     message is present), and footer buttons `Cancelar` (`data-action="cancel-success"`) and
     `Superado` (`data-action="confirm-success"`).
   - Reuses the native dialog lifecycle pattern already used by the campaign 004 milestone dialog:
     `showModal()` with `open` attribute fallback, `cancel` event prevention and Escape keydown
     dismissal, focus restoration to the opener when connected and the breadcrumb/view-content
     fallback otherwise.
   - Owns draft lifecycle externally: the caller passes an `onConfirm` callback and
     `isConfirmDisabled` state; opening does not write; cancel/Escape/dialog close discards the
     draft; confirm closes only after the host flow resolves.
   - Handles focus: on open focuses the first option control (or `Cancelar` when no option
     controls); when option body re-renders after a draft edit, best-effort focus is restored to
     the matching control by role/field/key so keyboard editing remains usable.
   - Styles use existing tokens only in a co-located stylesheet (native dialog, responsive
     full-width on narrow screens, footer button row, max-height with internal scrolling on small
     viewports). Visual verification is manual; tests assert DOM/ARIA/draft behavior.

2. **Extension contract additions** in
   `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`:
   - `ScenarioOptionsHandlers`: `{ apply(nextRun: CampaignRun): void; notify(message: string): void }`.
     `apply` updates the modal draft and re-renders the modal option body; `notify` displays a
     Spanish validation message without closing or writing.
   - `CampaignDetailSection` gains:
     - `appendScenarioOptions?(container, run, scenarioKey, handlers)` — renders editable option
       controls for that scenario into the modal body using the supplied draft handlers instead of
       the section's immediate persistence.
     - `appendScenarioSummary?(container, run, scenarioKey)` — renders the read-only Spanish
       summary for a `SUCCESSFUL` scenario into the summary container.
   - `CampaignDetailExtension` keeps `isSuccessBlocked(run, scenarioKey)` to mean an **external**
     block (campaign section prerequisite): the run-detail screen opens the modal from the row,
     disables the modal confirm button, displays the returned message inside the modal and sets it
     as the confirm title. Existing 005 role message and 006 Marauder/Morlock messages move here
     unchanged.
   - New `validateScenarioSuccess?(run, scenarioKey): string | undefined` checks **in-modal**
     prerequisites against the draft on confirm. 002 Scenario 4 evasion counters and 008
     Scenarios 3–5 move here; existing Spanish messages are reused. Result validity for 007
     (`scenarioResultOptions`, `scenarioResultGuard`) stays as is.
   - Existing `submitScenarioResult` extensions are invoked with the draft run on confirmation so
     campaign post-success actions (001 upgrade drafts, 004 reputation transition/milestones, 007
     outcome/mission assignment) remain single-source and save once. Default path calls
     `recordCampaignScenarioResult(draft, key, 'SUCCESSFUL', today)` and persists.

3. **Run detail flow** in `src/features/campaign-run-detail/ui/run-detail-screen.ts`:
   - The row `[data-action="succeed"]` is always enabled when `Superado` is offered by
     `scenarioResultOptions` (never disabled by `isSuccessBlocked`); clicking opens the modal with
     `draft = structuredClone(state.run)`.
   - Row rendering no longer appends option controls; it calls the extension's row content for
     informational notices/reversion controls and, when `SUCCESSFUL`, creates a
     `[data-role="scenario-options-summary"]` element filled by `appendScenarioSummary`.
   - Modal confirm flow: compute external block from `isSuccessBlocked(draft, key)`; if present
     the confirm button is disabled and the message shown. Otherwise on click run
     `validateScenarioSuccess(draft, key)` (and result guard if applicable); on message show it
     inside the modal and keep the draft open without saving. On success call the existing submit
     flow with `draft`; close the dialog after completion (also on save failure, which shows the
     existing save-error state). Draft option changes re-render only the modal body.
   - `appendScenarioControls` loses inline option rendering; per-campaign sections keep only
     row-level informational notices/reversion transitions there (or move those into row content
     as appropriate). Campaign-level section rendering stays untouched.

4. **Per-campaign refactors**: extract each section's option-control DOM builders so the same
   builders run inside the modal against draft handlers, and add read-only summary builders.
   Domain mutation functions continue returning next-run results or errors; the modal adapter
   computes against the draft. Sections stop exposing scenario option controls inline. In-modal
   prerequisite validation is wired through `validateScenarioSuccess`; external blocks stay via
   `isSuccessBlocked` (005, 006). 008 reclassifies its missing-field messages from row block to
   in-modal validation. 001 moves rescued-ally UI out of `appendPlayerControls` into the Scenario
   3 modal and hides weapons/rescued allies as decided. 006 and 007 have no scenario-row options;
   their modal body is empty.

5. **Campaign 001 domain/data changes**:
   - `HeroCatalogEntry` in `src/features/campaign-run-detail/data/hero-catalog.ts` gains
     `heroeSpecificAlly: string[]`; all 71 entries mirror
     `.sources/data/superheroes/superheroesData.json` (standardized array per hero, `[]` when
     none, including heroes with two allies). Tests assert the field exists, the list shape
     holds and multi-ally heroes mirror the source.
   - `ScenarioDataView.alliesRemovedFromCampaign` and `updateScenarioData` switch to plain string
     arrays (`heroName - allyName`), max 4 unique non-empty strings; legacy rescued-ally key
     strings are preserved. A pure helper derives the options from the run's players and a
     hero-catalog lookup: `player` order, `heroeName` from catalog/player, trimmed non-empty
     entries of `heroeSpecificAlly` (one option per entry), value/label
     `${heroName} - ${allyName}`, duplicates collapsed, no option when the list is empty or an
     entry is blank. Legacy stored values not in the derived options remain visible and
     removable in the editor.
   - `withdrawnAllyWarnings` adapts to string entries: legacy key maps to its rescued ally name;
     new entries compare the ally-name suffix with assigned rescued ally Spanish names; messages
     keep the existing wording. `hydraPrisonDefeated` still clears/disables removals and warns.
   - 001 scenario editability becomes `CURRENT` only (and `IN_PROGRESS` for the modal path);
     `isScenarioDataEditable`, `updateScenarioData`, rescued-ally editability and the terminal
     Scenario 4 exception are updated accordingly. Pure helpers stay in
     `src/features/campaign-001/domain/` and accept catalog lookup as a port/parameter for tests.
   - Summaries are built in the 001 UI layer from stored values and Spanish catalog labels:
     Scenario 1 weapons only when assigned; Scenario 2 delay counters; Scenario 3 rescued count
     and per-player assigned allies only when assigned; Scenario 4 prison/hero-mode/engaged/removed
     allies with warnings. Scenario 5 has no summary.

6. **Campaign summaries and data editability**: for campaigns 002–008, successful summary blocks
   list recorded scenario options with Spanish labels and values; empty/default recorded values
   that were part of the scenario controls render as recorded (003 flags show checked flags or
   `Sin registros de campaña.`). Scenario option editability becomes `CURRENT`-only in UI and
   domain mutation guards (campaigns previously allowing `SUCCESSFUL` edits, such as 002/003/
   004/005/008, are tightened). Campaign-level section controls keep their existing gates.

7. **Tests**: add shared dialog tests, extension contract tests across at least two campaigns
   plus an unknown campaign id, campaign domain/UI tests for draft editing, blocked success,
   summaries, 001 allies/weapons/removal rules and hero catalog field. Migrate existing tests that
   click `[data-action="succeed"]` to open the modal and confirm with
   `[data-action="confirm-success"]`; update expectations that assumed inline controls or
   `SUCCESSFUL` editability. Add a 010 regression assertion that no dialog appears.

### Constitution check

PASS. Domain modules stay pure (catalog lookup injected for specific allies; mutations return
next runs; no repository calls in campaign domains). Shared behavior is added through the existing
campaign registry instead of branching on campaign ids; campaign 010 is excluded via its existing
`includeScenarioList: false`/own section behavior without shared-code campaign switches. UI depends
on domain contracts; persistence stays in the run-detail host and existing submit path. No new
runtime dependency, no IndexedDB schema change, no URL/history change, strict TypeScript and
test-first delivery. Spanish player-facing text is quoted; technical documents remain English.

## 2. File layout

- Shared dialog and CSS (new):
  - `src/features/campaign-run-detail/ui/scenario-success-dialog*` — dialog factory and styles,
    co-located tests.
  - `src/features/campaign-run-detail/ui/run-detail-screen.ts` — row succeed button opens modal,
    summary container, modal confirm/validation/submit orchestration.
  - `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` — new extension/section
    contract properties, 005/006 external blocks, 002/008 in-modal validation wiring, 001
    reversion/summary wiring.
  - `src/features/campaign-run-detail/data/hero-catalog.ts` — `heroeSpecificAlly: string[]` field.
  - `.sources/data/superheroes/superheroesData.json` — standardized `heroeSpecificAlly` arrays
    for all 71 entries (`[]` when none, both entries for two-ally heroes).
- Campaign 001:
  - `src/features/campaign-001/ui/decision-controls*` — modal option editor rendering + summary
    rendering; rescued allies removed from player panel; weapon/summary visibility rules.
  - `src/features/campaign-001/domain/scenario-data.ts`, `allies.ts`, `run-fields.ts`,
    `reversion.ts`, plus a specific-ally option helper module — string removed allies,
    CURRENT-only editability, legacy preservation, option derivation.
  - Co-located domain/UI tests and `src/features/campaign-run-detail/ui/run-detail-screen.test.ts`,
    `src/features/campaign-001/ui/campaign-001-ui.test.ts`.
- Campaigns 002–008 sections:
  - `src/features/campaign-002/ui/campaign-002-section.ts` and `campaign-002/domain/scenario-data.ts`
  - `src/features/campaign-003/ui/campaign-003-section.ts` and `campaign-003/domain/flags.ts`
  - `src/features/campaign-004/ui/scenario-controls.ts` and `campaign-004-reputation.ts`,
    `campaign-004/domain/*`
  - `src/features/campaign-005/ui/campaign-005-section.ts` and `campaign-005/domain/roles.ts`
  - `src/features/campaign-006/ui/campaign-006-section.ts` and `campaign-006/domain/run-fields.ts`
  - `src/features/campaign-007/ui/campaign-007-section.ts` and `campaign-007/domain/outcome.ts`
  - `src/features/campaign-008/ui/campaign-008-section.ts` and `campaign-008/domain/scenario-fields.ts`
  - Their co-located section tests and `src/features/campaign-run-detail/ui/run-detail-screen-*.test.ts`
    suites, including `run-detail-screen-004-reputation.test.ts` and
    `src/dev/seeded-run-detail.test.ts`.
- Documentation:
  - `specs/029-scenario-success-modal/spec.md`, `plan.md`, `tasks.md`.
  - `specs/decisions-2026-12-17-scenario-success-modal.md`.
  - Amendments in `specs/campaigns/data_spec.md`,
    `specs/campaigns/001-the-rise-of-red-skull/spec.md`,
    `specs/campaigns/001-the-rise-of-red-skull/data_spec.md`,
    `specs/campaigns/001-the-rise-of-red-skull/visual_spec.md`,
    `specs/006-campaign-001-decisions/spec.md`, affected feature specs (005, 010, 011, 013–017,
    019) and `specs/README.md`.
- Verification: `npm run verify:docs`, `npm run build`, `npm run lint`, `npm run test:ci`, plus a
  manual browser check note for the dialog at mobile and desktop widths.

## 3. Sequencing (TDD)

1. **Hero catalog field (RED → GREEN)**: extend the catalog contract test and source data, then
   implement `heroeSpecificAlly` in the catalog type/entries.
2. **Campaign 001 domain (RED → GREEN)**: write failing tests for specific-ally options,
   string/legacy removed-ally reading and updates, CURRENT-only editability, rescued-ally
   uniqueness/maximum, adapted warnings and reversion defaults; implement the pure helpers and
   updated `scenario-data.ts`/`allies.ts`/`run-fields.ts`.
3. **Shared dialog + run-detail flow (RED → GREEN)**: write failing tests for the dialog lifecycle
   (open, focus, Escape/cancel, confirm disabled/message, single persist, save failure), draft
   cancel isolation, summary rendering and row succeed button behavior; implement
   `scenario-success-dialog`, registry contract additions and `run-detail-screen` integration.
4. **Campaign 001 UI (RED → GREEN)**: failing tests for rescued allies in the Scenario 3 modal
   and hidden player panel, weapon visibility, specific-ally removals, legacy entries, and
   read-only summaries; implement the 001 option editor/summary rendering and remove inline
   controls.
5. **Campaigns 002–008 (RED → GREEN, one campaign per cycle)**: for each campaign write failing
   modal/summary/blocked-success tests against its section and run-detail screen, then move its
   option rendering to the modal editor and add its summary and validation/external block wiring;
   tighten `SUCCESSFUL` editability in its domain rules.
6. **Existing test migration and regression gate**: update all old succeed-clicking tests to the
   modal flow, remove assertions expecting inline option controls, add cross-campaign contract
   tests (at least two campaigns plus unknown id) and the 010 no-dialog assertion; run
   `npm run test:ci`.
7. **Refactor and review**: simplify shared helpers, ensure focus handling and duplicate code
   across campaign editors are minimal, run `@reviewer` over the diff.
8. **Documentation closure**: amend the specs and README/decision log, run `npm run verify:docs`
   and all validation commands.

## 4. Decisions applied

- **D-139** shared modal for 001–008, 010 excluded.
- **D-140** draft-only edits, single confirm persist, cancel discard.
- **D-141** read-only summaries after success, revert to edit.
- **D-142** row `Superado` always opens modal; in-modal validation vs external disabled confirm.
- **D-143** 001 rescued allies per player in Scenario 3 modal, hidden until assigned.
- **D-144** 001 Scenario 1 weapons hidden until assigned.
- **D-145** 001 Scenario 4 removals as `heroName - allyName` specific-ally strings (one per
  non-empty `heroeSpecificAlly` entry) with legacy preservation.
- **D-146** hero catalog `heroeSpecificAlly: string[]` standardized field.
- **D-147** campaign-level tracks and informational notices stay in place; transitions stay on
  rows.
- **D-148** 001 terminal Scenario 4 edit exception removed.
- **D-149** 001 Scenario 4 options derive from the run's players' heroes, not the entire catalog.

## 5. Risks and mitigations

- **Draft rerender losing focus or duplicate listeners.** Re-render only the modal option body
  from the updated draft, bind listeners on the newly created controls, and restore focus by
  control identity. Tests cover editing twice in a row in the same modal.
- **Campaign controls are wired to immediate saves.** Extract pure/draft adapters rather than
  calling section `commit`/`deps.save` from the modal; tests assert no repository write or
  notification occurs before confirm. Sections must not keep a stale `currentRun` cache after
  modal edits; confirmation passes the complete draft to the submit path.
- **Atomic confirm vs campaign post-success side effects.** 001 upgrade draft opening, 004
  reputation transition/milestone events and 007 outcome/mission assignment must run from the
  same single submit path with the draft; tests assert one save and preserved post-success
  behavior.
- **Read-only after success conflicts with previous specs/tests.** Amend 001/002/003/004/005/008
  editability contractors and update tests that edited `SUCCESSFUL` fields or expected inline
  disabled inputs to expect summaries and modal editing after reversion.
- **Legacy `alliesRemovedFromCampaign` strings.** Reading must not drop unknown strings; modal
  editor must show them for removal, summaries display them unchanged, and import/export
  validation accepts both old keys and new `heroName - allyName` strings. Tests cover legacy
  fixtures.
- **Heroes with empty lists or blank specific-ally entries.** The source standardizes every hero
  to `heroeSpecificAlly: string[]` (`[]` when none; some heroes have two entries); Scenario 4
  must create one option per non-empty entry and collapse duplicates. Tests cover multi-entry,
  empty, blank, duplicate and missing hero-catalog entries.
- **Blocked message classification drift.** Keep a single extension contract: `isSuccessBlocked`
  disables the modal confirm (005, 006), `validateScenarioSuccess` displays on confirm (002, 008),
  and `scenarioResultOptions`/`scenarioResultGuard` keep 007 result availability. Tests assert
  the row `Superado` is never disabled while the modal message is present.
- **Summary drift / empty-state ambiguity.** Build summaries from the same stored read helpers
  used by the editor; tests cover non-default values, defaults, empty flags, 001 hidden
  weapon/ally summary, mismatch warnings and legacy entries.
- **Modal styling in jsdom.** jsdom does not run layout/dialog backdrop; tests assert DOM and ARIA
  contracts and manual browser verification covers mobile/desktop rendering and focus trapping.
- **Test suite migration breadth.** Many run-detail tests click succeed directly; update them in
  one pass with a shared helper and keep per-campaign assertions focused on modal behavior.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, campaign data and generated
  index.
- `npm run build` — strict TypeScript and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite including dialog unit tests, all campaign sections and
  run-detail screens, integration tests, backup/import and seeded-run tests.
- Manual browser check at 360 and desktop widths: open modal from a current scenario, cancel with
  `Cancelar`/Escape, edit and confirm, verify read-only summary, revert to reopen pre-filled, check
  keyboard focus restoration and the 010 unchanged grid.
