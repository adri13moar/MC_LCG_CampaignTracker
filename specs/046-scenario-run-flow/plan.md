# Implementation Plan — Spec 046

## 1. Technical approach

### Technical context

- Runtime: browser TypeScript (`ES2020`) built with Vite 7 and the strict settings already in
  `tsconfig.app.json` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`,
  `verbatimModuleSyntax`, `resolveJsonModule`). Native DOM and native CSS with custom properties; no UI
  framework and no new runtime dependencies.
- Persistence: existing IndexedDB `RunRepository` behind the run-detail host. UI and domain modules
  never import browser storage APIs; the wizard holds one in-memory `CampaignRun` draft and delegates
  the single write to the host submission path.
- Source rules: immutable `rulebookInstructionsData.json` under
  `.sources/data/campaigns/{NNN}-{name}/` (feature 045 shape: top-level `campaignId`, `placeholder`,
  `campaignSetup`, `campaignVictory`, `scenarios[]` with `scenarioNumber`, `setup`, `victory` and
  `{ textEnglish, textSpanish, expertOnly }`). The app never writes or edits `.sources`. Campaign 001
  has 32 scenario instructions across 5 scenarios (0 setup in scenario 1), one mixed-difficulty
  instruction (scenario 5 setup index 2), one `{per-player}` token and no `{set-icon}` token; both
  language texts are non-empty. No campaign-level instructions exist for 001.
- Presentation data: app-side per-campaign copy module in the owning campaign feature importing the
  source JSON directly (precedent: `src/features/run-lifecycle/domain/aspect-catalog.ts`), validated
  against source and used by a shared runtime for later campaign migrations. English copy is
  authored and validated but never rendered by this feature; only European Spanish is rendered.
- Testing: Vitest + jsdom, tests colocated as `foo.test.ts`; visual components verified manually.
  Documentation checks run through `npm run verify:docs`.
- No unknown points remain: spec clarifications (2026-12-24) resolve step skipping, summary wording,
  fail-explicit row behavior and `{set-icon}` rendering.

### Constitution check

`PASS` — feature-based layout is preserved with domain rules kept out of UI; static campaign data is
imported directly as a data asset; strict TypeScript and no-`any` policy apply; no runtime dependency
is added; tests are written first from acceptance criteria; specification precedes code; technical
artefacts stay English while only player-facing strings are European Spanish; SOLID is applied
proportionally with campaign-specific copy and bindings inside `campaign-001` and the shared runtime
free of campaign branches.

1. New shared feature module `src/features/scenario-run-flow/` holds the presentation schema, token
   and difficulty resolution, validator, wizard step model, wizard UI and summary renderer
   (F046-FR-001–013, F046-FR-014–027, F046-FR-029–031, F046-FR-037–040).
2. Campaign-owned presentation copy and binding adapter live in `campaign-001` (`data/` for copy and
   source import, `ui/` for controls and mutations) and register through a typed campaign table;
   shared modules never branch on campaign IDs (F046-FR-014, F046-FR-024, F046-FR-040, principle VI).
3. Presentation entries are keyed by `scenarioNumber`, kind (`setup` | `victory`) and printed index;
   a per-campaign `scenarioKey → scenarioNumber` map supplies the real number, so campaign 010's
   205–210 mapping fits later without shared branches (F046-FR-015, F046-FR-040).
4. Copy model keeps standardized Spanish and English per entry and splits a mixed Normal/Expert
   source instruction into two presentation instructions (`difficulty: 'normal'` and
   `difficulty: 'expert'`); single-branch instructions use `both` and `expertOnly` source
   instructions use a single `expert` entry. The renderer shows only the entry matching the active
   difficulty and removes redundant expert wording only for `expertOnly` sources (F046-FR-016–018).
5. Bindings are a closed discriminated union of the nine allowed kinds; each binding references a
   campaign-owned handler id implemented from existing domain mutations. `prose` has no handler; no
   natural-language inference exists anywhere (F046-FR-023, F046-FR-024).
6. Wizard steps are derived from presentation content only: `setup` instructions open the read-only
   `Preparación` step; `victory` instructions and recording bindings belong to `Victoria`; election
   bindings (`playerChoice`, `poolAddition`) belong only to `Elecciones de jugadores`; a step renders
   only when its own instructions (steps 1–2) or choices (step 3) exist (F046-FR-003–006).
7. The wizard is opened from the row action `Iniciar escenario` only for campaigns with a registered
   presentation layer; non-migrated campaigns keep the existing modal (campaigns 002–008) or grid
   (campaign 010). Data access failures render a typed European Spanish row error in place of the
   action instead of opening a wizard (F046-FR-001, F046-FR-035, F046-FR-039).
8. The single save reuses `submitScenarioResult` → `recordCampaignScenarioResult` +
   `reevaluateBasicUpgradeTier` + existing `persist` error path; draft edits never touch the repository
   and the dialog closes on settle while the existing save-error state reports failure (F046-FR-008,
   F046-FR-011, F046-FR-031).
9. `SUCCESSFUL` rows render recorded step-2 values, recorded step-3 choices and authored derived
   consequence lines; non-success rows render no instructions or summaries; the current scenario-5
   engaged-player notice moves from the `CURRENT` row to a derived consequence line (F046-FR-027,
   F046-FR-029, F046-FR-030).
10. Campaign 001 static instruction copy in `decision-controls.ts` and the reward catalogue modules
    are removed; content and behavior pass through presentation data and the binding adapter while
    existing domain rules, persisted fields and legacy upgrade drafts stay untouched (F046-FR-028,
    F046-FR-032–034).

### Step routing and visibility rules

- `Preparación` renders difficulty-visible `setup` instructions and read-only computed values
  (`perPlayerTotal`, `derivedValue`); it never renders persisted inputs. `perPlayerTotal` resolves
  the campaign's persisted base value as the per-player value (campaign 001: Scenario 2
  `delayCountersOnMainScheme`, default `0`), multiplies it by the run's player count for the total
  (every player counts, including a defeated player) and shows the persisted source label, e.g.
  `1 por jugador · total: 4 · contadores de Demora: 1`. A `derivedValue` binding renders as a
  read-only `data-role="scenario-computed-value"` readout (`{label}: {value}`) after the copy, and
  each instruction entry carries at most one binding; campaign 001 uses it on the scenario 5 setup
  index 2 `normal` entry for the Scenario 2 delay counters (`contadores de Demora: X`).
- `Victoria` renders difficulty-visible `victory` instruction copy, all existing outcome recording
  controls (`counter`, `checkbox`, `playerPicker`, including the rescued-ally and removed-ally
  membership pickers), the Expert ending-HP inputs when the extension declares
  `expertHpEditing: 'success-dialog'`, and any in-step validation message.
- Election bindings (`playerChoice`, `poolAddition`) never render in `Victoria` (contract §3); they
  appear only in `Elecciones de jugadores`.
- `Elecciones de jugadores` renders only the per-player election controls of election bindings
  (`playerChoice`, `poolAddition`) for the scenario; the election instruction copy itself stays in
  `Victoria` as victory copy, so no recording control ever appears in step 3 and no election control
  ever appears in step 2.
- Step presence: `Preparación` and `Victoria` require at least one difficulty-visible instruction
  belonging to that step; `Elecciones de jugadores` requires at least one election choice. If no step
  is visible, the wizard still opens with `Superado` as the only gate action and no step heading.
- Primary actions: intermediate rendered steps show `Continuar` (`data-action="next-step"`), the last
  rendered step shows `Superado` (`data-action="wizard-confirm"`), `Atrás` (`data-action="wizard-back"`)
  is omitted on the first rendered step, and `Cancelar` (`data-action="wizard-cancel"`) is always
  present.

### Summary card rules

- Authored summary lines live in the campaign presentation data with a binding id (`recorded` or
  `derivedValue`) and a target scenario reference; the shared renderer resolves values from persisted
  fields only and never writes.
- Campaign 001 consequence lines include the scenario 2 delay-counter line affecting scenario 5
  (`Escenario 5: X fichas de Amenaza por los contadores de Demora`), the Expert engaged-player
  encounter-card line owned by scenario 4, and the scenario 5 campaign-victory line; each renders on
  the `SUCCESSFUL` card of the scenario that records the causing value (its own scenario for the
  victory line).
- Recorded step-2 values continue to come from the existing scenario summary reader; recorded step-3
  values come from persisted per-player election fields through the presentation `recorded` handler.

## 2. File layout

Shared runtime (`scenario-run-flow`):

- `src/features/scenario-run-flow/domain/presentation-types.ts` — presentation layer, scenario,
  instruction, localized copy, difficulty entries, summary line, binding union, adapter port and
  typed validation/access error shapes.
- `src/features/scenario-run-flow/domain/presentation-render.ts` — difficulty-entry selection
  (`both`/`normal`/`expert`), expert-phrase handling, token segmentation for `{per-player}` and
  `{set-icon}`; pure, no DOM.
- `src/features/scenario-run-flow/domain/presentation-validation.ts` — pure validator for
  coverage/order, bilingual copy, glossary banned variants, unknown tokens, binding ids/kinds and
  structural difficulty mapping (complete `normal`+`expert` pairs); issues name campaign, scenario
  number, kind, index and field.
- `src/features/scenario-run-flow/domain/wizard-steps.ts` — ordered step model, visibility/skipping,
  active step navigation and primary-action flags; pure.
- `src/features/scenario-run-flow/ui/scenario-run-registry.ts` — typed campaign table keyed by
  campaign ID and `scenarioNumber`; resolves access as not-migrated, ready or typed error, including
  placeholder campaigns and unmapped/missing/invalid data, with no campaign branches.
- `src/features/scenario-run-flow/ui/scenario-run-wizard.ts` — native themed `<dialog>` shell, step
  headings, focus per step, `Atrás`/`Continuar`/`Cancelar`/`Superado`, ending-HP capture, validation
  and blocked gate handling, single confirm callback, close/focus return.
- `src/features/scenario-run-flow/ui/scenario-run-step-renderer.ts` — renders a step's instruction
  segments (copy + token nodes), `derivedValue` computed-value readouts and delegates binding
  controls/values to the campaign adapter.
- `src/features/scenario-run-flow/ui/scenario-run-summary.ts` — renders read-only `SUCCESSFUL` card
  content (recorded values and derived consequence lines) from presentation data and persisted run.
- `src/features/scenario-run-flow/ui/scenario-run-messages.ts` — visible European Spanish row error
  and accessible label constants for presentation rendering.
- `src/features/scenario-run-flow/ui/scenario-run-wizard.css` — wizard, icon slot and summary styles
  using existing theme tokens only.
- Colocated tests: `presentation-render.test.ts`, `presentation-validation.test.ts`,
  `wizard-steps.test.ts`, `scenario-run-registry.test.ts`, `scenario-run-wizard.test.ts`,
  `scenario-run-step-renderer.test.ts`, `scenario-run-summary.test.ts`.

Campaign 001 pilot:

- `src/features/campaign-001/data/scenario-run-presentation.ts` — direct typed import of
  `rulebookInstructionsData.json`; 33 standardized bilingual entries (32 source instructions) keyed by
  scenario number, kind, index and difficulty; scenario 5 setup index 2 split into `normal` and
  `expert` entries with the `{per-player}` binding on the `expert` entry; authored summary lines and
  scenario number map (1–5).
- `src/features/campaign-001/ui/scenario-run-adapter.ts` — campaign-owned binding handlers reusing
  existing domain mutations (`updateScenarioData`, `addRescuedAlly`, `removeRescuedAlly`,
  `selectRewardUpgrade`, `skipDraftOption`, `reevaluateBasicUpgradeTier`) and recorded/derived
  value resolvers for controls and summaries.
- `src/features/campaign-001/ui/upgrade-election-controls.ts` — per-player TECHNOLOGY and basic
  ALTERATION election selects moved from the deleted reward UI, preserving uniqueness, skip and
  no-selection rules.
- `src/features/campaign-001/ui/decision-controls.ts` — remove static instruction copy
  (C001-FR-49–C001-FR-53 wording) and the scenario-5 engaged notice; keep fieldset legends, control
  labels, validation messages and mutations unchanged.
- Deleted: `src/features/campaign-001/data/scenario-rewards.ts`,
  `src/features/campaign-001/ui/scenario-rewards.ts` and their tests, replaced by presentation data
  and adapter tests.
- `src/features/campaign-001/data/scenario-run-presentation.test.ts` — committed-data coverage,
  wording, glossary, variant, token and summary tests.
- `src/features/campaign-001/ui/scenario-run-adapter.test.ts` — binding mutation reuse, election
  rules and summary value tests.

Shared integration (existing files):

- `src/features/campaign-run-detail/ui/run-detail-screen.ts` — choose wizard vs legacy modal through
  the scenario-run registry; `Iniciar escenario` action for migrated `CURRENT` rows; row error on
  typed access failure; shared summary renderer for migrated `SUCCESSFUL` rows; legacy paths
  unchanged.
- `src/features/campaign-run-detail/ui/campaign-detail-registry.ts` — drop campaign 001 reward
  catalogue wiring; keep the shared legacy contract and other campaign extensions untouched.
- `src/main.ts` — import the wizard stylesheet.
- Affected tests updated: `run-detail-screen.test.ts`, `campaign-detail-registry.test.ts`,
  `campaign-001-ui.test.ts`, `decision-controls.test.ts`, plus campaign 001 run-detail scenario
  suites whose helper copy assertions move to the wizard/presentation tests.

Documentation amendments:

- `specs/029-scenario-success-modal/spec.md` — record campaign 001 supersession by feature 046.
- `specs/039-scenario-rewards/spec.md` — record campaign 001 supersession and reward removal.
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` — note that instruction rendering for
  C001-FR-49–C001-FR-54 moves to the feature 046 presentation layer without changing rules.

## 3. Sequencing (TDD)

Each block is RED → GREEN → refactor, with tests written and observed failing before the
implementation. Tasks are tracked in `tasks.md`.

### Block 1 — Presentation schema, tokens and validator

- Test difficulty-entry selection (`both`, split `normal`/`expert`, `expertOnly` `expert`),
  expert-phrase handling, `{per-player}` segment resolution and `{set-icon}` segment output;
  validator accepts valid fixtures and rejects missing, extra or reordered entries, incomplete
  `normal`/`expert` pairs, duplicate difficulty entries, missing bilingual copy, banned glossary
  variants, unknown or malformed tokens, unregistered or wrong-kind bindings and redundant expert
  wording; each issue names campaign, scenario number, kind, index and field.
- Implement `presentation-types.ts`, `presentation-render.ts` and `presentation-validation.ts`.

### Block 2 — Scenario-run registry and explicit access errors

- Test lookup by campaign and `scenarioKey → scenarioNumber`, ready/not-migrated outcomes, typed
  errors for placeholder campaigns, unmapped scenario numbers, missing entries and invalid
  presentation data, and acceptance of a synthetic campaign 010 mapping 205–210 without shared
  campaign branches.
- Implement `scenario-run-registry.ts` and `scenario-run-messages.ts`.

### Block 3 — Campaign 001 presentation data

- Test the committed 33 entries cover the 32 source instructions in printed order, carry standardized
  Spanish and English copy with curly quotes/glossary compliance/final punctuation, expose the
  `normal` and `expert` entries for scenario 5 setup index 2 with the `{per-player}` binding on the
  `expert` entry, keep `expertOnly` sources as single Expert-only entries, and author the scenario
  2, scenario 4 and scenario 5 summary lines.
- Implement `src/features/campaign-001/data/scenario-run-presentation.ts` and register it.

### Block 4 — Campaign 001 binding adapter and step routing

- Test each binding kind reuses the existing mutation and rules: counter (delay counters), checkbox
  (experimental weapons, Hydra Prison, hero mode and engaged players), player picker (rescued allies,
  removed allies), player choice (TECH and basic ALTERATION upgrades: uniqueness, skip, no
  selection), read-only `perPlayerTotal`/`derivedValue` and `recorded`/prose values; test that election
  bindings route only to step 3 and that empty steps derive from instructions/elections only.
- Implement `scenario-run-adapter.ts`, `upgrade-election-controls.ts` and wire campaign 001 in the
  registry.

### Block 5 — Shared wizard shell

- Test opening the native accessible dialog, step order/headings/skipping, first-step focus, `Atrás`
  draft preservation and first-step omission, `Superado` only on the last rendered step, `Continuar`
  on intermediate steps, `Cancelar` and Escape discard without writes, reopen draft restart, single
  confirm call, in-step validation message, external gate disabled with message and title, confirm
  failure close behavior, focus return to opener, and read-only/terminal no-wizard states.
- Implement `wizard-steps.ts`, `scenario-run-wizard.ts`, `scenario-run-step-renderer.ts` and the CSS
  import.

### Block 6 — Campaign 001 integration, card summaries and copy removal

- Test `CURRENT` campaign 001 rows show `Iniciar escenario` and open the wizard with scenario 1
  starting on `Victoria`, wizard confirmation persists one run with step-2/3 values and `SUCCESSFUL`,
  Expert ending HP is captured in `Victoria`, invalid values keep the dialog open with the existing
  message, external/persistence failure paths preserve current behavior, non-success rows render no
  instructions or summaries, `SUCCESSFUL` rows render recorded step-2/3 values and derived consequence
  lines, reversion to `CURRENT` pre-fills from stored data, terminal runs stay read-only, `Fallido`
  and campaigns 002–008/010 suites stay green, and invalid presentation data shows the row error
  without opening a wizard or writing.
- Implement the run-detail integration, shared summary renderer, remove campaign 001 static
  instruction copy and reward catalogue modules, drop campaign 001 reward wiring, and update affected
  tests.

### Block 7 — Documentation amendments and closure checks

- Amend feature 029, feature 039 and campaign 001 specification notes for campaign 001 supersession
  without changing campaign rules; ensure `validate` tests cover `.sources` immutability assumptions.
- Run the full verification set and record manual browser checks separately.

## 4. Decisions applied

| ID | Effect on this plan |
|---|---|
| D-202 | Wizard entered from `Iniciar escenario` with ordered steps, empty-step skipping, `Superado` only on the last rendered step, draft preservation on `Atrás`, discard on `Cancelar`/Escape and one save on `Superado`. |
| D-203 | `Preparación` is read-only with computed values; each open prepares a fresh draft so draft-local/random state restarts while persisted choices stay fixed. |
| D-204 | Non-success cards render nothing; `SUCCESSFUL` cards render recorded step-2/3 values and authored derived consequence lines read-only. |
| D-205 | Per-campaign app-side presentation layer imports the immutable source JSON, validates 1:1 and enforces standardized bilingual copy and banned glossary variants without editing `.sources`. |
| D-206 | Mixed-branch instructions split into two presentation instructions (`normal` and `expert`), `expertOnly` steps render only in Expert, and `{per-player}`/`{set-icon}` render as computed values/icon slots, never raw tokens. |
| D-207 | Binding schema is limited to the nine allowed kinds with campaign-owned handlers reusing existing mutations; persisted fields remain scenario/per-player fields. |
| D-208 | Shared runtime plus campaign 001 pilot only; remove campaign 001 static instruction copy and reward catalogue; other campaigns keep current flows and campaign 008/010 campaign-start flow stays deferred. |
| D-209 | `Fallido` behavior, terminal read-only state and save-error handling remain unchanged; confirm failure reports no success and leaves stored data untouched. |
| D-210 | Automated validation with precise error fields (including difficulty-entry pairing), explicit typed errors for placeholder/unmapped/invalid data, direct typed JSON import and `scenarioNumber`-keyed registry supporting campaign 010 mapping 205–210 without shared campaign branches. |

## 5. Risks and mitigations

- **Copy drift from immutable source.** The validator plus a committed-data test compare every
  instructional entry against source by scenario number, kind and index, enforcing order and
  bilingual copy; `.sources` files are never touched.
- **Campaign 001 rule regression.** Domain mutations are reused unchanged and existing campaign 001
  suites stay in the verification set; only rendering/copy moves, with affected copy assertions
  updated deliberately.
- **Reward catalogue removal breaking shared wiring.** Campaign 001 reward wiring is removed in the
  same block that replaces it with the presentation adapter; the legacy modal contract remains for
  other campaigns and its suite stays green.
- **Runtime validation breaking the screen.** Access returns typed errors per scenario; only the
  affected row shows the error message and the rest of the screen stays usable, with no writes and
  no wizard.
- **Step skipping or routing mistakes.** Visibility and routing are pure functions tested against
  empty setup (scenario 1), election scenarios (scenarios 1 and 2), no-election scenarios (3–5) and
  the no-visible-steps edge case; recording controls never keep a step open.
- **Accidental persistence before confirmation.** Draft edits stay in the wizard closure, tests
  assert zero repository writes before `Superado` and exactly one after, and cancel/reopen tests
  assert stored data and prior scenario choices are unchanged.
- **Save failure reporting success.** Confirmation reuses the host submission/persist error path;
  tests with a failing repository assert the notification and error state appear, the dialog is
  removed and stored data is unchanged.
- **Accessibility regressions.** The wizard reuses `openThemedDialog`, per-step focus capture/restore
  and opener focus return; tests assert dialog modality, step heading announcement, disabled gate
  title/message and the `{set-icon}` accessible label.
- **Placeholder or unmapped data silently falling back.** Registry returns explicit typed errors for
  placeholder campaigns, unmapped scenario numbers, missing entries and invalid data; tests cover
  each rejection and verify no wizard opens.
- **Scope creep into other campaigns and speculative abstraction.** Registry returns not-migrated for
  campaigns 002–008 and 010, and the binding adapter surface exposes only the nine documented kinds
  with current callers.

## 6. Verification

- `npm run verify:docs` — documentation structure, language, tokens, data and generated index
  (includes `lint:lang` for the new English technical documents and `lint:tokens` for new CSS).
- `npm run build` — TypeScript project references and production bundle.
- `npm run lint` — ESLint.
- `npm run test:ci` — full Vitest suite, including the new presentation/wizard/adapter suites and the
  affected campaign 001 and run-detail suites, plus non-regression suites for campaigns 002–008/010.
- Manual browser checks (reported separately from automated results): `npm run dev` and walk
  campaign 001 scenarios 1–5 through the three-step wizard at desktop and mobile widths, checking
  step skipping, computed values, focus movement and return, Escape/Cancelar discard, the
  `Preparación` read-only rendering, Expert ending HP fields, and `SUCCESSFUL` card summaries.
  Verify `{set-icon}` rendering with a temporary test fixture only (campaign 001 source contains no
  set-icon token).
