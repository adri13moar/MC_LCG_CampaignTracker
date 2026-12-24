# Research — Feature 046 Scenario Run Flow

Phase 0 consolidated findings. Every unknown from the technical context is resolved by the spec,
the 2026-12-24 developer decisions (D-202–D-210) and the repository patterns inspected below.

## R-01 — Where the shared runtime lives

- **Decision**: Add a `src/features/scenario-run-flow/` feature module with `domain/` and `ui/`
  layers. Campaign-specific copy and bindings stay in the owning campaign feature
  (`src/features/campaign-001/data/` and `ui/`).
- **Rationale**: The constitution requires campaign rules in campaign features and shared flows in
  shared modules without campaign branches. A dedicated feature matches the existing
  `campaign-run-detail` / `run-lifecycle` layout and keeps the wizard usable by later campaigns.
- **Alternatives considered**: Extending `campaign-run-detail` directly (mixes shared flow with
  run-detail host concerns and campaign UI imports); adding campaign-001-only modules (blocks later
  migrations and contradicts F046-FR-014/040).

## R-02 — Source import and registry keying

- **Decision**: Each migrated campaign owns a presentation data module that imports its
  `rulebookInstructionsData.json` directly (precedent: `aspect-catalog.ts` imports the aspects JSON).
  A typed registry table maps campaign IDs to registration status (`registered` or `placeholder`);
  registered layers expose a `scenarioKey → scenarioNumber` map and instructions keyed by
  `scenarioNumber`, `kind` and `index`.
- **Rationale**: `resolveJsonModule` is already enabled, and a direct typed import avoids runtime
  fetch and offline issues. Keying by real `scenarioNumber` lets campaign 010 use its confirmed
  205–210 mapping later with no shared-module branches (F046-FR-040). Placeholder entries for 009 and
  102 make their failure explicit and typed (F046-FR-039) instead of falling back to the legacy modal.
- **Alternatives considered**: Keying by `scenarioKey` (cannot represent 010's non-sequential source
  numbering cleanly); parsing the JSON at runtime through `fetch` (breaks offline simplicity and test
  determinism); branching on `campaignId` in shared modules (prohibited by principle VI).

## R-03 — Presentation copy schema and difficulty entries

- **Decision**: One entry per `(scenarioNumber, kind, index, difficulty)` holds `difficulty`
  (`both`, `normal` or `expert`) and a localized copy (`spanish`, `english`); both languages are
  mandatory. A mixed-branch source instruction is split into two separate presentation instructions
  (`normal` and `expert`), a single-branch instruction uses `both`, and an `expertOnly: true` source
  instruction is a single `expert` entry that never renders in Normal runs and drops redundant expert
  wording.
- **Rationale**: The source arrays carry one object per printed step with only `expertOnly` and the
  two texts; nothing marks which steps mix Normal and Expert branches. Declaring the split
  structurally in the presentation data lets the validator enforce complete `normal`+`expert` pairs
  without guessing branches from free prose, and each split entry carries its own tokens and binding
  (F046-FR-015–018). Campaign 001 has one mixed-branch step (scenario 5 setup index 2) and no
  campaign-level entries.
- **Alternatives considered**: A single entry with an optional `expertCopy` (rejected: requiring it
  forced prose inference, and keyword matching false-positives on `expertOnly` entries mentioning
  "expert campaign set"); translating source files at build time (prohibited: `.sources` is
  immutable).

## R-04 — Tokens `{per-player}` and `{set-icon}`

- **Decision**: Presentation copy may contain only the two documented tokens. A pure segment parser
  splits copy into text and token segments. `{per-player}` requires a `perPlayerTotal` binding and
  renders the computed per-player figure and total from persisted run data; `{set-icon}` renders an
  inline icon placeholder element with a European Spanish accessible label before the card number.
  The validator rejects any other `{...}` token and malformed tokens; renderer tests assert no raw
  token text reaches the DOM.
- **Rationale**: F046-FR-019/020 require computed totals and an accessible icon slot, never raw
  tokens. Campaign 001 contains one `{per-player}` (scenario 5 setup index 2) and no `{set-icon}`;
  the set-icon path is covered by a fixture instruction test as the clarification requires.
- **Alternatives considered**: Stripping tokens during authoring (loses the insertion point and
  makes totals static); automatic natural-language inference from the surrounding text (prohibited by
  F046-FR-023).

## R-05 — Binding model

- **Decision**: The binding union has the nine allowed kinds from F046-FR-023. Each binding carries
  `kind` and an `id` resolved against a campaign-owned handler table; handlers wrap existing domain
  mutations or value resolvers. `prose` is copy-only and has no handler.
- **Rationale**: Reusing existing mutations keeps campaign rules unchanged (F046-FR-024) and avoids
  the shared module importing campaign domain modules. A registry of handler ids gives the validator
  a concrete validity check (F046-FR-037, F046-FR-038) without inventing a rule engine.
- **Alternatives considered**: A generic expression interpreter (inference machinery with no current
  caller); embedding campaign field names in shared types (leaks campaign specifics across layers).

## R-06 — Wizard integration with the run detail screen

- **Decision**: For a campaign registered with a ready presentation layer, `CURRENT` rows render
  `Iniciar escenario` and open the wizard; non-migrated campaigns keep the current modal
  (campaigns 002–008) or grid (campaign 010). A typed access failure renders a visible European
  Spanish row error in place of the action. The wizard reuses `prepareScenarioSuccessDraft` on open
  and `submitScenarioResult` on `Superado`.
- **Rationale**: Reusing the prepared draft and host submission path preserves Expert HP
  initialization, the existing single-save semantics, the save-error state and reversion behavior
  (F046-FR-008, F046-FR-011, F046-FR-013). The existing two-step dialog and its tests remain valid
  for non-migrated campaigns.
- **Alternatives considered**: Changing `openScenarioSuccessDialog` in place (risks regressions in
  campaigns 002–008 and loses the distinct three-step wizard contract).

## R-07 — Step routing and skipping

- **Decision**: `setup` instructions render in `Preparación`; `victory` instruction copy renders in
  `Victoria`; recording bindings render controls in `Victoria`; election bindings (`playerChoice`,
  `poolAddition`) render controls only in `Elecciones de jugadores`. Step visibility is instructions
  only for steps 1–2 and election choices only for step 3 (clarification 2026-12-24). When no step is
  visible the wizard still opens with `Superado` as the only gate action and no step heading.
- **Rationale**: Matches F046-FR-003–006 and the clarification that recording controls never keep a
  step open. Campaign 001 scenario 1 has no setup instructions, so `Preparación` is skipped; scenarios
  1 and 2 have election choices while scenarios 3–5 do not.
- **Alternatives considered**: Putting election controls inside `Victoria` (violates US3's
  separation); counting recording controls as step content (violates the clarification).

## R-08 — Summary card wording and placement

- **Decision**: Derived consequence lines are authored in the campaign presentation layer with
  `recorded`/`derivedValue` bindings and a target scenario reference. Each line renders on the
  `SUCCESSFUL` card of the scenario that records the causing value; the scenario 5 campaign-victory
  line stays on scenario 5. Non-success rows render no instructions or summaries, and the current
  scenario-5 engaged-player notice moves off the `CURRENT` row.
- **Rationale**: F046-FR-027/029/030 and the clarification require standardized wording/glossary for
  summary lines and no content on non-success rows. Campaign 001 examples: scenario 2 delay counters
  produce the scenario 5 threat line, and scenario 4 engaged players produce the Expert encounter-card
  line.
- **Alternatives considered**: Keeping the reward catalogue's phrasing (rejected by the
  clarification); leaving the current-row notice in place (rejected by F046-FR-029).

## R-09 — Campaign 001 migration boundaries

- **Decision**: Remove `src/features/campaign-001/data/scenario-rewards.ts`,
  `src/features/campaign-001/ui/scenario-rewards.ts`, their tests, the static instruction paragraphs
  in `decision-controls.ts` and campaign 001 reward wiring in the detail registry. Keep control
  legends/labels, validation messages, domain rules and persisted fields unchanged. Leave the shared
  legacy dialog contract untouched for other campaigns.
- **Rationale**: F046-FR-028 and F046-FR-032–036 require removing duplicated copy and the reward
  catalogue while preserving behavior, persisted fields and legacy upgrade drafts. Domain mutations
  are already well tested and reused by the adapter.
- **Alternatives considered**: Rewriting `decision-controls.ts` controls as part of this feature
  (unnecessary churn and regression risk); removing shared legacy dialog hooks (broader amendment
  than spec requires while other campaigns still depend on current modal behavior).

## R-10 — Validation enforcement points

- **Decision**: The validator is a pure domain module invoked with the source and layer. Campaign
  data tests assert committed data is valid and invalid fixtures are rejected. Runtime registry
  lookup validates and returns typed errors per scenario; the row renders the error message. No new
  npm script is added.
- **Rationale**: The source JSON is validated by `npm run lint:data` (feature 045); presentation copy
  is TypeScript app data covered by Vitest, which already runs in `npm run test:ci`, and runtime
  lookup keeps failures typed and user-visible (F046-FR-037–039).
- **Alternatives considered**: Extending `scripts/check-source-data.mjs` to parse TypeScript
  presentation modules (fragile and outside `lint:data`'s source-data scope); validating only at
  module import (would break the whole screen instead of one row).
