# Spec 046 — Scenario Run Flow

**Feature Branch**: `046-scenario-run-flow`

**Created**: 2026-12-24

**Status**: Draft

**Input**: User description: "The success scenario popup becomes a three-step scenario run flow — setup, victory instructions and player elections — rendered from the rulebook instruction data, with standardized wording and automated decisions, rewards and per-player counts; campaign 001 first."

This feature's requirements use the `F046-FR-xxx` namespace. It reuses the verbatim rulebook instruction source of feature 045 (`specs/045-rulebook-instructions-source-data/spec.md`, shape in `specs/campaigns/source-data.md`), the shared scenario dialog contract of features 029 and 039 (`specs/029-scenario-success-modal/spec.md`, `specs/039-scenario-rewards/spec.md`), and the campaign 001 rule contract (`specs/campaigns/001-the-rise-of-red-skull/spec.md`, C001-FR-01–C001-FR-54). It supersedes the two-step success flow for campaign 001 and introduces the shared runtime for later campaign migrations.

<!-- Canonical project shape: preserve the ten numbered headings. The upstream
     spec-kit section names map onto them: "User Scenarios & Testing" is
     section 3, "Functional Requirements" is 4, "Key Entities" is 5,
     "Success Criteria" is 6 and "Assumptions" is 7. -->

## 1. Context and objective

Feature 045 transcribed the rulebook `Preparación` and `Victoria` instructions of every populated campaign into `.sources/data/campaigns/{NNN}-{name}/rulebookInstructionsData.json`, but nothing in the application reads that data yet. Campaign 001 still renders hand-written static helper paragraphs in the scenario success modal (C001-FR-49–C001-FR-54 in `src/features/campaign-001/ui/decision-controls.ts`) and a hand-maintained reward catalogue (`src/features/campaign-001/data/scenario-rewards.ts`, rendered by `src/features/campaign-001/ui/scenario-rewards.ts` through the two-step modal hooks introduced by features 029 and 039). The instructions exist twice (source data and static copy), only cover the victory side, and cannot compute per-player totals or difficulty-specific wording.

The objective is to turn the rulebook instructions into a data-driven, player-facing flow: pressing `Iniciar escenario` on a `CURRENT` scenario opens a three-step wizard — `Preparación`, `Victoria`, `Elecciones de jugadores` — with an in-memory draft, a single save on `Superado`, standardized bilingual copy authored in an app-side presentation layer, per-difficulty instruction entries, rendered tokens and computed per-player totals, and automation bindings that reuse existing campaign rules. Campaign 001 is the pilot and the only campaign migrated by this feature; its static instruction copy and reward catalogue are replaced by the presentation layer without changing any campaign 001 rule. The shared runtime is built for later per-campaign migrations.

## Clarifications

### Session 2026-12-24

- Q: When deciding whether the wizard should skip a step, does "visible content" mean only the step's rulebook instructions, or anything the step would actually show (instructions plus its recording/election controls)? → A: Instructions only — `Preparación`/`Victoria` render only when at least one difficulty-visible instruction exists; `Elecciones de jugadores` renders only when election choices exist. Recording controls never keep a step open.
- Q: Should the short consequence lines on a `SUCCESSFUL` scenario card follow the same standardized wording and glossary as instructions, or keep the former reward-catalogue phrasing? → A: Standardize them — summary lines are authored in the presentation layer under the same wording standard and glossary as instructions (`Mejora`, curly quotes “ ”, `cada jugador`/`su`).
- Q: When a campaign's presentation data is missing, unmapped or invalid at runtime, what should the player actually see for "fail explicitly"? → A: Typed data-access error; the affected scenario row shows a visible European Spanish error message in place of `Iniciar escenario`, with no wizard, no writes and the rest of the screen usable.
- Q: When a source instruction contains the `{set-icon}` token (a card/encounter set icon lost from the PDF text layer), what should the app actually render? → A: A small decorative inline icon placeholder slot before the card number with a European Spanish accessible label (for example `icono de conjunto`); never the raw token.

## 2. Needs

### Users / actors

- Campaign Tracker player starting or recording a `CURRENT` scenario: needs the scenario setup, victory instructions and recording controls, and player elections in one guided three-step flow.
- Campaign 001 player using `Iniciar escenario`, `Atrás`, `Cancelar` and `Superado`, and reviewing a `SUCCESSFUL` scenario card: needs recorded values and authored derived consequence lines with no instructions on other rows.
- Campaign 001 player with a run persisted before this feature: needs existing stored data and legacy upgrade drafts preserved.
- Maintainer reviewing the presentation layer: needs exact coverage against the immutable `.sources` data, wording-standard and glossary compliance, and fail-fast validation.
- Player of campaigns 002–008 or 010: needs the current modal/grid behavior and `Fallido` handling unchanged.
- Keyboard and screen-reader user: needs the native dialog, per-step focus, step headings and announcements preserved.

### User stories

- **US1 (P1)**: As a player, I want `Iniciar escenario` to open a three-step wizard starting with the read-only `Preparación` step, so that I see the scenario setup, computed totals and derived values before recording the outcome.
- **US2 (P1)**: As a player, I want the `Victoria` step to show the scenario's victory instructions and every outcome recording control, so that I record the whole scenario outcome in the same flow with one save.
- **US3 (P1)**: As a player, I want the `Elecciones de jugadores` step to contain only player election choices, so that decisions are separated from outcome recording.
- **US4 (P1)**: As a player, I want a `SUCCESSFUL` scenario card to show recorded step-2 and step-3 values plus authored derived consequence lines, and non-success rows to show nothing, so that the run stays clean and informative.
- **US5 (P1)**: As a player, I want standardized Spanish instructions with difficulty-correct entries, rendered icons and visible per-player totals, so that the instructions are unambiguous and never show raw tokens.
- **US6 (P1)**: As a campaign 001 player and maintainer, I want campaign 001 migrated to the data-driven presentation with its static copy and reward catalogue removed but behavior preserved, so that there is one source of truth.
- **US7 (P2)**: As a maintainer, I want automated validation of the presentation layer, so that coverage, order, glossary, token, binding and difficulty-variant drift fail fast.
- **US8 (P2)**: As a player of other campaigns or of a `Fallido` scenario, I want the current behavior preserved, so that this feature does not regress campaigns 002–008, 010 or defeat handling.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — `Iniciar escenario` opens the three-step wizard (Priority: P1)

**Why this priority**: It is the entry point that replaces the two-step success flow and defines the whole scenario interaction.

**Independent Test**: Render a campaign 001 run with Scenario 1 `CURRENT`, activate `Iniciar escenario`, and verify step order, read-only step 1, empty-step skipping, `Atrás` draft preservation and `Cancelar`/Escape discard.

**Acceptance scenarios**:

1. **Given** a `CURRENT` campaign 001 scenario row, **When** the row renders, **Then** the primary action is `Iniciar escenario` (not `Superado`) and activates a native accessible `<dialog>` wizard.
2. **Given** the wizard opens, **When** step 1 renders, **Then** it shows the heading `Preparación` with difficulty-filtered, read-only instructions and computed values, and no persisted input controls.
3. **Given** a scenario whose `Preparación` has no difficulty-visible instruction, **When** the wizard opens, **Then** step 1 is skipped and the wizard starts on the first non-empty step.
4. **Given** a scenario with all three steps populated, **When** the wizard renders, **Then** the steps appear in order `Preparación`, `Victoria`, `Elecciones de jugadores`, and only the last non-empty step's primary action is `Superado`.
5. **Given** edits in a later step, **When** `Atrás` is activated, **Then** the previous step renders with all draft edits preserved, and `Atrás` is not rendered on the first rendered step.
6. **Given** edits in any step, **When** `Cancelar` or Escape is used, **Then** the dialog closes and no persistence occurs.
7. **Given** the wizard was closed and reopened for the same scenario, **When** it opens again, **Then** scenario-local random elements restart while choices persisted at the end of previous scenarios remain fixed.

### User Story 2 — `Victoria` records the scenario outcome (Priority: P1)

**Why this priority**: Recording the outcome is the core data entry; it must reuse the existing campaign 001 rules and single-save semantics.

**Independent Test**: Confirm a campaign 001 scenario with step-2 values and verify one persisted run contains the values and `SUCCESSFUL`.

**Acceptance scenarios**:

1. **Given** `Victoria` renders, **Then** it shows the scenario's victory instructions plus all existing outcome recording controls (counts, checkboxes, per-player pickers, engaged/hero-mode players, removed allies, Expert ending HP) using existing domain mutations.
2. **Given** a control edit in `Victoria`, **Then** it mutates only the in-memory draft; no write or re-render of other steps happens before `Superado`.
3. **Given** `Superado` is activated on the last non-empty step with valid values, **Then** exactly one save persists step-2 values, step-3 choices and the scenario result; the dialog closes and the card shows the new state.
4. **Given** invalid values or an in-modal prerequisite, **When** `Superado` is activated, **Then** the existing European Spanish message appears in-step, the dialog stays open and nothing is saved.
5. **Given** an external prerequisite owned outside the modal, **Then** `Superado` is disabled with the existing message visible and as its title.
6. **Given** persistence fails on `Superado`, **Then** the existing save-error state/notification appears, success is not reported, stored data is unchanged and the dialog is removed.

### User Story 3 — `Elecciones de jugadores` holds player choices only (Priority: P1)

**Why this priority**: It separates election controls from outcome recording, which is the main behavioral difference from the current reward step.

**Independent Test**: Confirm campaign 001 Scenario 1 and Scenario 2 upgrade choices in step 3 and verify uniqueness, skip and the absence of election controls in step 2.

**Acceptance scenarios**:

1. **Given** campaign 001 Scenario 1 or Scenario 2 reaches step 3, **Then** only per-player election controls render (TECHNOLOGY / basic ALTERATION upgrades), reusing existing uniqueness and no-selection rules.
2. **Given** a player selects an upgrade already selected by another player, **Then** the duplicate is prevented as before.
3. **Given** a player leaves the no-selection option, **Then** that player's upgrade field remains unassigned on save.
4. **Given** a scenario with no election choices, **Then** step 3 is skipped and `Victoria` is the last rendered step with `Superado`.

### User Story 4 — Scenario card rendering (Priority: P1)

**Why this priority**: The requirement that cards show only rewards/punishments on success removes instruction noise from non-success rows.

**Independent Test**: Verify non-success rows render no instructions or summaries, and `SUCCESSFUL` rows show recorded values plus derived lines.

**Acceptance scenarios**:

1. **Given** a `PENDING`, `CURRENT` or `FAILED` scenario row, **When** it renders, **Then** no instructions and no summaries appear.
2. **Given** a `SUCCESSFUL` row, **Then** it shows the recorded step-2 and step-3 values and authored derived consequence lines with standardized wording and glossary, for example `Escenario 5: X fichas de Amenaza por los contadores de Demora` and, in Expert, the engaged-player encounter-card consequence.
3. **Given** a `SUCCESSFUL` scenario is reverted to `CURRENT`, **When** the wizard reopens, **Then** stored values are pre-filled; reverting to `PENDING` resets per the existing reversion rules and removes the card content.
4. **Given** a terminal run, **Then** scenario cards are read-only with no `Iniciar escenario`, wizard or reversion control.

### User Story 5 — Standardized copy, difficulty entries and tokens (Priority: P1)

**Why this priority**: Consistent wording and correct per-player values are required to render rulebook instructions safely and readably.

**Independent Test**: Render campaign 001 Scenario 5 `Preparación` in Normal and Expert and verify variant selection, per-player total and the absence of raw tokens or banned terms; cover `{set-icon}` rendering with a fixture instruction containing the token.

**Acceptance scenarios**:

1. **Given** a source instruction that mixes Normal and Expert branches, **When** it renders in Normal or Expert difficulty, **Then** only the instruction authored for the active difficulty appears.
2. **Given** an `expertOnly: true` source instruction, **When** the campaign difficulty is Normal, **Then** the instruction is not rendered; in Expert it renders without redundant `en modo Experto` phrasing.
3. **Given** `{per-player}` in the source, **When** rendered, **Then** the UI shows the computed per-player value and total from the persisted base value and the run's player count, plus the persisted source of that base value (for example `1 por jugador · total: 4 · contadores de Demora: 1`), and never the raw token.
4. **Given** `{set-icon}` in the source, **When** rendered, **Then** it renders a small decorative inline icon placeholder slot before the card number with a European Spanish accessible label (for example `icono de conjunto`) and never the raw token.
5. **Given** any rendered instruction, **Then** its wording follows the standard (imperative, condition-first, one action per instruction, final period; `cada jugador`/`su`, Arabic numerals, curly quotes “ ”, uppercase traits) and the normative glossary; `identidad` and `identidad de Héroe` never appear.

### User Story 6 — Campaign 001 migration (Priority: P1)

**Why this priority**: Campaign 001 is the pilot that proves the shared runtime without regressing any existing rule.

**Independent Test**: Run the existing campaign 001 scenario and run-detail test suites against the data-driven presentation and verify all prior rules still hold.

**Acceptance scenarios**:

1. **Given** campaign 001, **Then** it opts into the three-step flow, and its static instruction copy and reward catalogue are removed while all prior content and behavior are preserved through presentation data.
2. **Given** a campaign 001 run persisted before this feature, **Then** it loads without migration writes and preserves stored scenario fields and legacy open upgrade drafts.
3. **Given** campaigns 002–008 and 010, **Then** they keep their current success modal and campaign 010 grid behavior unchanged.
4. **Given** `Fallido`, **Then** it remains separate from the wizard, appears only on the Expert final scenario where policy allows, and ends the campaign `LOST` as before.

### User Story 7 — Validation of the presentation layer (Priority: P2)

**Why this priority**: Fail-fast validation prevents copy or binding drift from the immutable source.

**Independent Test**: Run the presentation-layer validator against valid campaign 001 data and invalid fixtures for each rejection rule.

**Acceptance scenarios**:

1. **Given** every source instruction of a migrated campaign, **Then** exactly one presentation entry maps to it by scenario number, kind and index in printed order.
2. **Given** a missing, extra or reordered entry, a banned glossary variant, a raw token, an invalid binding or an incomplete `normal`/`expert` split, **Then** validation fails naming campaign, scenario number, kind, index and field.
3. **Given** a placeholder campaign (009 or 102) or an unmapped source, **Then** data access fails explicitly with a typed error and the affected row shows the visible European Spanish error in place of `Iniciar escenario` instead of rendering the wizard or silently falling back.

### User Story 8 — Non-regression of other campaigns (Priority: P2)

**Why this priority**: The shared runtime must not disturb campaigns awaiting their own migration.

**Independent Test**: The existing campaigns 002–008 modal and campaign 010 grid suites stay green.

**Acceptance scenarios**:

1. **Given** a campaign without a presentation layer, **Then** the two-step success modal or campaign 010 grid behavior is unchanged.
2. **Given** a feature 029 or 039 contract not superseded for campaign 001, **Then** it remains satisfied for the other campaigns.

## 4. Functional requirements *(mandatory)*

### Flow and wizard

- **F046-FR-001**: WHEN a `CURRENT` scenario row belongs to a campaign with a presentation layer, THE SYSTEM SHALL render `Iniciar escenario` as its primary action and open the three-step wizard; other rows and campaigns SHALL keep existing actions.
- **F046-FR-002**: WHEN the wizard opens, THE SYSTEM SHALL present steps in order `Preparación`, `Victoria`, `Elecciones de jugadores` inside a native accessible `<dialog>` with a step heading and focus managed per step.
- **F046-FR-003**: WHILE `Preparación` renders, THE SYSTEM SHALL show difficulty-filtered read-only instructions and computed values, and SHALL NOT provide persisted input controls.
- **F046-FR-004**: WHILE `Victoria` renders, THE SYSTEM SHALL show the scenario victory instructions and all existing outcome recording controls, reusing existing domain mutations and rules.
- **F046-FR-005**: WHILE `Elecciones de jugadores` renders, THE SYSTEM SHALL show only player election choices (upgrades, card and pool selections, and equivalent election bindings).
- **F046-FR-006**: WHEN a step would render no visible content, THE SYSTEM SHALL skip it; a step's visible content SHALL mean its difficulty-visible instructions (`Preparación`, `Victoria`) or its player election choices (`Elecciones de jugadores`), and recording controls SHALL NOT keep a step open. WHEN no step has visible content, THE SYSTEM SHALL still open the wizard with no step heading and `Superado` as the only gate action. The primary action on the last rendered step SHALL read `Superado`; `Atrás` SHALL NOT render on the first rendered step.
- **F046-FR-007**: WHEN `Atrás` is activated, THE SYSTEM SHALL return to the previous rendered step preserving all draft edits; WHEN `Cancelar` or Escape is used, THE SYSTEM SHALL close the dialog and discard the draft without persistence.
- **F046-FR-008**: WHEN `Superado` is activated on the last rendered step, THE SYSTEM SHALL validate and persist the draft values and scenario result exactly once through the existing submission path.
- **F046-FR-009**: WHEN the wizard is closed and reopened for a scenario, THE SYSTEM SHALL restart scenario-local randomness and SHALL keep choices persisted by previous scenarios fixed.
- **F046-FR-010**: IF in-modal validation or a prerequisite blocks confirmation, THEN THE SYSTEM SHALL show the existing European Spanish message in-step without saving; IF an external prerequisite blocks, THEN THE SYSTEM SHALL disable `Superado` with the existing message visible and as its title.
- **F046-FR-011**: WHEN persistence fails on `Superado`, THE SYSTEM SHALL preserve the existing save-error behavior, report no success and leave stored data unchanged.
- **F046-FR-012**: THE SYSTEM SHALL keep `Fallido` separate from the wizard, offered only on the Expert final scenario where policy allows, ending the campaign `LOST` unchanged; a terminal run SHALL be fully read-only.
- **F046-FR-013**: WHEN the wizard closes, focus SHALL return to the opener when connected; existing read-only and reversion behavior for `SUCCESSFUL` scenarios SHALL be preserved.

### Copy, wording standard and tokens

- **F046-FR-014**: THE SYSTEM SHALL store app-side presentation copy in a per-campaign data module under the owning campaign feature (for campaign 001, `src/features/campaign-001/data/`), importing `.sources/data/campaigns/{NNN}-{name}/rulebookInstructionsData.json` directly through a typed registry (precedent: `src/features/run-lifecycle/domain/aspect-catalog.ts`).
- **F046-FR-015**: EACH source instruction SHALL map by scenario number, kind (`setup` or `victory`) and index, preserving printed order, to exactly one presentation instruction — a single `both` entry, or a complete pair of `normal` and `expert` entries — and the source file SHALL NOT be edited or written by the app.
- **F046-FR-016**: EVERY presentation instruction SHALL have standardized copy in both Spanish and English following the standard: imperative, condition-first, one action per instruction, final period; `cada jugador`/`su` (English `each player`/`their`); Arabic numerals; curly quotes “ ”; uppercase traits.
- **F046-FR-017**: EVERY presentation instruction SHALL comply with the normative glossary below; banned variants (`identidad`, `identidad de Héroe`) SHALL NOT be authored or rendered.
- **F046-FR-018**: WHEN a source instruction mixes Normal and Expert branches, THE SYSTEM SHALL represent it as two separate presentation instructions — one `normal` and one `expert` — and render only the one matching the active difficulty; a source instruction that does not mix branches SHALL be a single `both` instruction; `expertOnly: true` source instructions SHALL be a single `expert` instruction rendered only in Expert runs, and redundant `en modo Experto` phrasing SHALL be dropped only in `expertOnly` instructions.
- **F046-FR-019**: WHEN `{per-player}` appears in a presentation instruction, THE SYSTEM SHALL resolve the bound `perPlayerTotal` value as the campaign binding's persisted base value (for campaign 001, `X` = Scenario 2's persisted `delayCountersOnMainScheme`, `0` when unrecorded), use that base value as the per-player value and base value × the run's player count as the total, and always show both values and the persisted source the base value came from; the player count includes every player in the run, because a defeated player (hero at 0 HP at victory) is excluded only from Victory rewards and remains in the campaign. The raw token SHALL never render.
- **F046-FR-020**: WHEN `{set-icon}` appears in a presentation instruction, THE SYSTEM SHALL render a small decorative inline icon placeholder slot before the card number with a European Spanish accessible label (for example `icono de conjunto`), and SHALL never render the raw token.
- **F046-FR-021**: THE SYSTEM SHALL render European Spanish only; standardized English copy SHALL be authored and validated in the data layer but SHALL NOT be rendered by this feature.
- **F046-FR-022**: THE SYSTEM SHALL NOT introduce any rule absent from the campaign source data or the owning campaign specification.

#### Normative glossary (F046-FR-017)

| Standard Spanish | English | Banned / note |
|---|---|---|
| `Superhéroe` | identity | Never `identidad`, `identidad de Héroe` |
| `Héroe` | hero form | `forma de Héroe` allowed |
| `alter ego` | alter-ego | Lowercase |
| `carta de aumento` | boost card | Corrected from previous attachment usage |
| `accesorio` | attachment | Corrected from previous `carta de aumento` usage |
| `Plan principal` / `Plan secundario` | main scheme / side scheme | |
| `mazo de Encuentros` / `carta de Encuentro` | encounter deck / encounter card | |
| `Villano` / `Esbirro` | villain / minion | |
| `Mejora` / `Entorno` / `Perfidia` | upgrade / environment / treachery | |
| `hoja de campaña` / `reserva de la campaña` | campaign log / campaign pool | |
| `zona de victoria` | victory display | |
| `Amenaza` / `Vida` / `Daño` | threat / hit points / damage | |
| `ficha de Aceleración` / `contador de Demora` | acceleration token / delay counter | |
| `carta de Jugador` / `Apoyo` / `Aliado` / `Evento` / `Obligación` | player card / support / ally / event / obligation | |

### Bindings and automation

- **F046-FR-023**: THE PRESENTATION SCHEMA SHALL allow only these bindings: `perPlayerTotal`, `counter`, `checkbox`, `playerPicker`, `playerChoice`, `poolAddition`, `derivedValue`, `recorded`, `prose`; `prose` SHALL be text only, and no runtime natural-language inference is permitted.
- **F046-FR-024**: EACH binding SHALL reuse existing domain mutations and rules; no binding SHALL alter campaign rules.
- **F046-FR-025**: COMPUTED values in `Preparación` (per-player totals and derived values from prior persisted outcomes) SHALL be read-only, derived only from persisted run data, and shown with a European Spanish label naming the persisted source; an instruction entry SHALL carry at most one binding.
- **F046-FR-026**: PLAYER election bindings SHALL reuse existing uniqueness, skip and tier rules (for example campaign 001 TECHNOLOGY and basic ALTERATION upgrades).
- **F046-FR-027**: SUCCESSFUL cards SHALL compute authored derived consequence lines from persisted fields (one line per consequence, authored per campaign in the presentation data), for example `Escenario 5: X fichas de Amenaza por los contadores de Demora` and the Expert engaged-player encounter-card consequence; these summary lines SHALL be authored as standardized player-facing copy complying with the wording standard (F046-FR-016) and the normative glossary (F046-FR-017).
- **F046-FR-028**: PERSISTED fields SHALL remain the existing campaign scenario and per-player fields; no new persisted reward fields or schema changes are required.

### Cards, persistence and migration

- **F046-FR-029**: WHEN a scenario row is not `SUCCESSFUL`, THE SYSTEM SHALL render no instructions and no summaries.
- **F046-FR-030**: WHEN a scenario row is `SUCCESSFUL`, THE SYSTEM SHALL render recorded step-2 and step-3 values plus the authored derived consequence lines defined in F046-FR-027, read-only.
- **F046-FR-031**: ONE `Superado` activation SHALL persist step-2 values, step-3 choices and the scenario result in a single save.
- **F046-FR-032**: CAMPAIGN 001 SHALL opt into the three-step flow; its static instruction copy in `src/features/campaign-001/ui/decision-controls.ts` and its reward catalogue (`src/features/campaign-001/data/scenario-rewards.ts`, `src/features/campaign-001/ui/scenario-rewards.ts`) SHALL be removed while content and behavior are preserved through presentation data, with the summary wording standardized per F046-FR-027, F046-FR-016 and F046-FR-017.
- **F046-FR-033**: ALL existing campaign 001 rules (experimental weapons, delay counters, rescued allies, Hydra Prison, hero mode, engaged players, removed allies, upgrades, Expert ending HP, defeated-player exclusion, superior-tier rule) SHALL be preserved.
- **F046-FR-034**: RUNS persisted before this feature SHALL load without migration writes, preserving stored scenario fields and legacy open upgrade drafts.
- **F046-FR-035**: CAMPAIGNS 002–008 and 010 SHALL keep their current two-step modal and campaign 010 grid behavior unchanged until their own migration feature.
- **F046-FR-036**: FEATURES 029 and 039 requirements superseded for campaign 001 SHALL be amended; the campaign specifications remain the rule contracts and the presentation layer SHALL NOT invent rules.

### Validation and data integrity

- **F046-FR-037**: THE VALIDATOR SHALL enforce coverage, ordering, glossary compliance, absence of banned variants and raw tokens, binding validity and the structural difficulty mapping (one `expert` entry per `expertOnly` source instruction; otherwise one `both` entry or a complete `normal`+`expert` pair).
- **F046-FR-038**: VALIDATION errors SHALL identify the campaign, scenario number, kind, index and failing field.
- **F046-FR-039**: DATA ACCESS SHALL fail explicitly with a typed error for placeholder campaigns (009 and 102), missing presentation entries or unsupported scenario mappings; no silent fallback SHALL occur. The affected scenario row SHALL render a visible European Spanish error message in place of `Iniciar escenario`, SHALL NOT open the wizard or write data, and SHALL leave the rest of the screen usable.
- **F046-FR-040**: THE REGISTRY SHALL key scenarios by `scenarioNumber` and accommodate campaign 010's mapping 205–210 without hard-coded campaign branches in shared modules.

### Non-functional

- **F046-FR-041**: ALL new player-facing labels, instructions and messages SHALL be European Spanish; technical documents, identifiers and tests SHALL be English; `npm run lint:lang` SHALL pass.
- **F046-FR-042**: THE IMPLEMENTATION SHALL use strict TypeScript, no new runtime dependencies, no UI framework, native CSS with custom properties and Vitest with jsdom, preserving offline behavior.

## 5. Key entities

- **Rulebook instruction source step**: immutable entry in `rulebookInstructionsData.json` (`textEnglish`, `textSpanish`, `expertOnly`) at campaign, setup or victory level; never written by the app.
- **Presentation instruction entry**: app-side per-campaign entry keyed by scenario number, kind (`setup` or `victory`), index and difficulty (`both`, `normal` or `expert`), holding standardized `copy` (`spanish`/`english`) and an optional binding; a mixed-difficulty source instruction is represented by a `normal` entry and an `expert` entry, and every entry is validated against source.
- **Binding**: one of `perPlayerTotal`, `counter`, `checkbox`, `playerPicker`, `playerChoice`, `poolAddition`, `derivedValue`, `recorded`, `prose`; reuses existing domain mutations and returns next state.
- **Scenario run wizard**: native `<dialog>` with ordered steps `Preparación`, `Victoria`, `Elecciones de jugadores`, skipping empty steps, holding one in-memory draft and performing one save.
- **Scenario draft**: in-memory copy of the Campaign Run used by the wizard; discarded on cancel; persisted once on `Superado`.
- **Scenario card summary**: read-only `SUCCESSFUL` row content with recorded step-2/3 values and derived consequence lines; absent on non-success rows.

## 6. Success criteria *(mandatory)*

- SC-001: Every acceptance scenario across US1–US8 has automated tests written before production changes.
- SC-002: A campaign 001 scenario completed through the wizard persists exactly one run containing step-2 values, step-3 choices and `SUCCESSFUL`; `Cancelar` and Escape write nothing.
- SC-003: No static instruction copy or reward catalogue remains for campaign 001; all prior 001 rules and content pass through presentation data.
- SC-004: Every rendered instruction maps to source, shows no raw tokens or banned variants, renders only the entry for the active difficulty, and computes per-player values from persisted campaign fields with totals as per-player value × the run's player count, showing the persisted source.
- SC-005: Non-success scenario rows render no instructions or summaries; `SUCCESSFUL` rows show recorded step-2/3 values and derived consequence lines read-only.
- SC-006: The validator accepts committed data and rejects every invalid fixture with precise errors; placeholder and unmapped data fail explicitly.
- SC-007: Campaigns 002–008 and 010 and `Fallido` behavior remain green in the existing suites.
- SC-008: `npm run build`, `npm run lint`, `npm run test:ci`, `npm run lint:lang`, `npm run lint:data` and `npm run verify:docs` pass.

## 7. Assumptions

- All stored rulebook instructions have non-empty English and Spanish text; standardized English copy is authored from `textEnglish` and validated, but not rendered by this feature.
- Campaign 001 is the pilot; other campaigns keep their current flows until their own migration features.
- Placeholder campaigns 009 and 102 have no campaign mode and are excluded until follow-up work.
- Campaign 010's scenario number mapping 205–210 is the developer-confirmed mapping from feature 045 and is accommodated by the registry key without per-campaign branches in shared modules.
- Existing campaign scenario and per-player fields are sufficient; no new persisted fields are needed and no export/import compatibility constraint applies in this development environment.
- Existing dialog accessibility, offline behavior and error-message patterns from features 029, 036 and 039 are reused.
- For per-player totals, the run's number of players is the run's player count. A defeated player (hero at 0 HP at victory) is excluded only from Victory rewards; they remain in the campaign and still count in scenario setup totals.
- The presentation layer is the only new copy source for migrated campaigns; campaign specifications remain the rule contract.

## 8. Dependencies

- `specs/045-rulebook-instructions-source-data/spec.md` and `specs/campaigns/source-data.md` (immutable rulebook instruction source shape).
- `specs/029-scenario-success-modal/spec.md`, `specs/030-expert-ending-hp-modal/spec.md` and `specs/039-scenario-rewards/spec.md` (shared modal contracts being superseded for campaign 001).
- `specs/campaigns/001-the-rise-of-red-skull/spec.md` (C001-FR-01–C001-FR-54 rule contract).
- Campaign 001 modules: `src/features/campaign-001/ui/decision-controls.ts`, `src/features/campaign-001/data/scenario-rewards.ts`, `src/features/campaign-001/ui/scenario-rewards.ts` and `src/features/campaign-001/domain/run-fields.ts`.
- Shared run-detail modules: `src/features/campaign-run-detail/domain/scenario-progress.ts`, `src/features/campaign-run-detail/ui/scenario-success-dialog.ts`, `src/features/campaign-run-detail/ui/run-detail-screen.ts` and `src/features/campaign-run-detail/ui/campaign-detail-registry.ts`.
- Direct JSON import precedent: `src/features/run-lifecycle/domain/aspect-catalog.ts`.
- Data validation tooling: `scripts/check-source-data.mjs` and `npm run lint:data`.

## 9. Out of scope

- Migrating campaigns 002–008 or 010 to the three-step flow; they keep their current modal/grid behavior.
- Implementing the campaign 008 and 010 `Iniciar campaña` campaign-setup flow and its scenario-1 gating; it is deferred to a follow-up feature (contract recorded: reuse the wizard shell with `campaignSetup` instructions and existing evidence/randomizer logic, disable `Iniciar escenario` for scenario 1 until campaign setup is completed once).
- Campaign-level `campaignSetup` and `campaignVictory` rendering outside that follow-up feature.
- Editing, regenerating or translating `.sources` data, PDFs or verbatim transcripts.
- Rendering English UI copy.
- New persisted reward fields or schema changes; backend calls; new UI frameworks or runtime dependencies.
- Automatic victory/defeat calculation or any new campaign rule.

## 10. Developer decisions applied

| ID | Effect on this spec |
|---|---|
| D-202 | `Iniciar escenario` on `CURRENT` rows opens the three-step wizard `Preparación` → `Victoria` → `Elecciones de jugadores`; empty steps auto-skip; the last rendered step's primary action is `Superado`; `Atrás` preserves the draft; `Cancelar` and Escape discard; one save on `Superado`. |
| D-203 | `Preparación` is read-only with computed values; reopening restarts scenario-local randomness while prior persisted choices stay fixed. |
| D-204 | Non-success scenario cards render nothing; `SUCCESSFUL` cards show recorded step-2/3 values plus authored derived consequence lines. |
| D-205 | App-side per-campaign presentation layer validated 1:1 against immutable verbatim source; standardized Spanish and English copy with glossary and banned variants; `.sources` never edited. |
| D-206 | Mixed-difficulty instructions split into two presentation instructions (`normal` and `expert`); `expertOnly` steps visible only in Expert; `{per-player}` and `{set-icon}` rendered, never raw. |
| D-207 | Allowed bindings: `perPlayerTotal`, `counter`, `checkbox`, `playerPicker`, `playerChoice`, `poolAddition`, `derivedValue`, `recorded`, `prose`; reuse existing mutations; no runtime natural-language inference; persisted fields remain scenario fields. |
| D-208 | Migration scope: shared runtime plus campaign 001 pilot; remove campaign 001 static instruction copy and reward catalogue; other campaigns unchanged; campaign 008/010 campaign-start flow deferred. |
| D-209 | `Fallido` unchanged (Expert final scenario, `LOST`); persistence failure keeps existing error behavior. |
| D-210 | Automated validation (coverage/order, glossary, banned variants, raw tokens, bindings, difficulty-entry pairing) with explicit failure for unmapped or placeholder data; direct typed JSON import and `scenarioNumber` registry keying including campaign 010 mapping 205–210. |
