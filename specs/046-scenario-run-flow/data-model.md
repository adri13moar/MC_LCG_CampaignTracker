# Data Model — Feature 046 Scenario Run Flow

Design entities for the shared runtime and the campaign 001 pilot. No new persisted fields or
IndexedDB schema changes are introduced (F046-FR-028); all new structures are static presentation
data or in-memory wizard state.

## 1. Entities

### RulebookInstructionSource (existing, read-only)

Immutable entry from `.sources/data/campaigns/{NNN}-{name}/rulebookInstructionsData.json`
(feature 045):

| Field | Type | Notes |
|---|---|---|
| `campaignId` | three-digit string | Matches campaign folder and campaign registry. |
| `placeholder` | boolean | `true` for placeholder campaigns; app data access fails explicitly. |
| `campaignSetup`, `campaignVictory` | instruction array | Campaign-level instructions; empty for 001; out of scope for rendering in this feature. |
| `scenarios[].scenarioNumber` | positive integer | Real source number, not derived from `scenarioKey`. |
| `scenarios[].setup`, `scenarios[].victory` | instruction array | Printed order. |
| `textEnglish`, `textSpanish` | string | Verbatim source; never edited by the app. |
| `expertOnly` | boolean | Source difficulty marker. |

Source facts for campaign 001: 32 scenario instructions (scenario 1: 0 setup, 3 victory; scenario 2:
4 setup, 3 victory; scenario 3: 4 setup, 2 victory; scenario 4: 4 setup, 4 victory; scenario 5: 7
setup, 1 victory), non-empty English and Spanish text in all 32 entries, 0 campaign-level entries.

### LocalizedCopy

| Field | Type | Validation |
|---|---|---|
| `spanish` | string | Required non-empty; standardized European Spanish; obey wording rules and glossary; final sentence punctuation; no banned variants or unknown tokens. |
| `english` | string | Required non-empty; standardized English; authored and validated, never rendered by this feature. |

### PresentationInstructionEntry

| Field | Type | Validation |
|---|---|---|
| `scenarioNumber` | positive integer | Must match a source scenario number present in the owning campaign's instruction source. |
| `kind` | `'setup' \| 'victory'` | Must match the source array. |
| `index` | non-negative integer | Must match a source index; entries cover every source instruction in printed order. |
| `difficulty` | `'both' \| 'normal' \| 'expert'` | `both` for a single entry used in Normal and Expert runs; `normal` and `expert` as a complete pair when the source instruction mixes Normal and Expert branches; `expert` as a single entry when the source instruction is `expertOnly: true`. |
| `copy` | `LocalizedCopy` | Standardized copy for this entry; required. |
| `binding` | `PresentationBinding` (optional) | Absent for pure prose; `prose` may also be explicit for clarity. |

Notes:

- `{per-player}` may appear only when the entry has a `perPlayerTotal` binding.
- `{set-icon}` may appear in any instruction; it renders an inline icon slot and never raw text.
- Banned glossary variants: `identidad`, `identidad de Héroe` (standard: `Superhéroe`, hero form as
  `Héroe`/`forma de Héroe`). Standardized copy uses the normative glossary terms, Arabic numerals,
  curly quotes `“ ”` and uppercase trait names.
- Entries covering `expertOnly: true` source instructions use `difficulty: 'expert'` and exclude
  redundant `en modo Experto` phrasing in authored copy.
- A split source instruction has both a `normal` entry and an `expert` entry for the same
  `(scenarioNumber, kind, index)`; each entry carries its own copy, token occurrences and optional
  binding.
- Each entry carries at most one binding; `{per-player}` requires a `perPlayerTotal` binding, while
  a `derivedValue` binding has no inline token and renders the computed readout.

### PresentationBinding

Closed union of nine kinds (F046-FR-023):

| `kind` | Purpose | Handler requirement |
|---|---|---|
| `perPlayerTotal` | Computed per-player value and total shown read-only in `Preparación`. | Resolver returns the persisted base value (campaign 001: Scenario 2 `delayCountersOnMainScheme`, default `0`) as the per-player value, base value × the run's player count (every player in the run, including a defeated player) as the total, and the campaign-owned Spanish label naming the persisted source. |
| `counter` | Numeric recording control in `Victoria`. | `getValue` and mutation wrapper over existing domain mutation. |
| `checkbox` | Boolean or per-player membership recording control in `Victoria`. | `getValue` and mutation wrapper. |
| `playerPicker` | Per-player selection recording control in `Victoria`. | Selection/uniqueness over existing domain rules. |
| `playerChoice` | Per-player election control in `Elecciones de jugadores`. | Uniqueness, skip and no-selection over existing rules. |
| `poolAddition` | Per-player pool election control in `Elecciones de jugadores`. | Pool membership over existing rules. |
| `derivedValue` | Computed read-only value from persisted outcomes (`Preparación` or summary line). | Resolver over persisted run fields returning `{ label, value }` with a campaign-owned European Spanish label; on a `Preparación` instruction it renders as a read-only `data-role="scenario-computed-value"` readout (`{label}: {value}`) after the instruction copy and needs no inline token. |
| `recorded` | Read-only recorded value shown on a `SUCCESSFUL` card. | Resolver over persisted run fields. |
| `prose` | Text only, no control or computed value. | None; no inference is permitted. |

Each non-prose binding carries `{ kind, id }` where `id` resolves in the campaign-owned binding
handler table. The shared validator rejects unknown kinds and handler ids that are not registered
with the matching kind.

### ScenarioPresentation

| Field | Type | Notes |
|---|---|---|
| `scenarioNumbers` | `Readonly<Record<string, number>>` | Maps `scenarioKey` to source `scenarioNumber`; campaign 001 uses 1–5; a future campaign 010 layer supplies 205–210 without shared branches. |
| `instructions[scenarioNumber].setup` | `PresentationInstructionEntry[]` | Printed order. |
| `instructions[scenarioNumber].victory` | `PresentationInstructionEntry[]` | Printed order. |
| `summaries[scenarioNumber]` | `PresentationSummaryLine[]` | Optional authored read-only lines for `SUCCESSFUL` cards. |

### PresentationSummaryLine

| Field | Type | Notes |
|---|---|---|
| `id` | string | Stable identifier for DOM `data-*` attributes and tests. |
| `copy` | `LocalizedCopy` | Standardized player-facing copy; same wording/glossary rules as instructions. |
| `binding` | `PresentationBinding` | `recorded` or `derivedValue` binding id; no `prose` lines for numeric consequences. |
| `targetScenarioNumber` | positive integer (optional) | Target scenario referenced by cross-scenario consequence lines. |

### PresentationLayer

| Field | Type | Notes |
|---|---|---|
| `campaignId` | `ActiveCampaignId` | Must match registry key. |
| `source` | `RulebookInstructionsSource` | Imported JSON used for coverage/order validation and not mutated. |
| `presentation` | `ScenarioPresentation` | Authored entries and summaries. |
| `adapter` | `ScenarioRunBindingAdapter` (UI-side registration) | Campaign-owned handler table implementing bindings and recorded values. |

### ScenarioRunBindingAdapter

| Member | Contract |
|---|---|
| `bindings` | `Readonly<Record<string, CampaignBindingHandler>>`; each handler declares its `kind`, resolves values from a run, and for editable kinds applies mutations returning a `CampaignRun` draft. A `perPlayerTotal` resolver returns `{ perPlayer, total, sourceLabel }` where `perPlayer` is the persisted base value, `total` is `perPlayer × run.playerCount` and `sourceLabel` names the persisted source in European Spanish. |
| `hasElections(scenarioKey)` | Returns whether election choices exist for the scenario (used for step 3 visibility). |
| `resolveSummaryLines(run, scenarioKey, difficulty)` | Returns resolved `recorded`/`derivedValue` values for authored summary lines. |

Handlers reuse existing domain rules and mutations; they never persist, never mutate their input
run and never invent rules.

### PresentationValidationIssue

| Field | Type |
|---|---|
| `campaignId` | string |
| `scenarioNumber` | positive integer (when applicable) |
| `kind` | `'setup' \| 'victory'` (when applicable) |
| `index` | non-negative integer (when applicable) |
| `field` | string naming the failing field, e.g. `spanish`, `english`, `binding`, `difficulty`, `scenarioNumber`, `order` |
| `code` | stable rejection code (e.g. `MISSING_ENTRY`, `EXTRA_ENTRY`, `OUT_OF_ORDER`, `BANNED_GLOSSARY`, `UNKNOWN_TOKEN`, `INVALID_BINDING`, `MISSING_VARIANT`, `EXPERT_PHRASE`) |
| `message` | English diagnostic text |

### PresentationAccessError

Typed failure returned by registry lookup instead of silent fallback:

| Code | Condition |
|---|---|
| `PLACEHOLDER_CAMPAIGN` | Campaign is registered as placeholder (009, 102). |
| `UNMAPPED_SCENARIO` | `scenarioKey` has no `scenarioNumber` in the campaign layer. |
| `MISSING_ENTRY` | Source scenario exists but a presentation entry is missing, or the scenario is absent from the source. |
| `INVALID_PRESENTATION` | Validation issues exist for the campaign/scenario. |
| `UNKNOWN_CAMPAIGN` | Campaign ID is neither active/migrated nor known placeholder. |

### ScenarioRunWizardState (in memory)

| Field | Type | Notes |
|---|---|---|
| `draft` | `CampaignRun` | Fresh `structuredClone` from `prepareScenarioSuccessDraft`; never persisted until `Superado`. |
| `steps` | `WizardStep[]` | Ordered visible steps from `setup`, `victory`, `players`; computed from difficulty-visible instructions and election choices. |
| `currentIndex` | number | Index into visible steps; `0` when steps exist. |
| `endingHpRaw` | `Record<number, string>` | Expert ending-HP input text kept in memory and resolved on confirmation. |
| `confirming` | boolean | Prevents duplicate confirm calls and cancel/escape during confirmation. |

### ScenarioDraft

In-memory copy of the Campaign Run held by the wizard. Discarded on `Cancelar`/Escape; persisted once
on `Superado` through the existing host submission path. Opening the wizard always prepares a fresh
draft from stored data so draft-local/random state restarts while choices persisted at the end of
previous scenarios remain fixed.

### ScenarioCardSummary

Read-only content of a `SUCCESSFUL` row: recorded step-2 values, recorded step-3 choices and authored
derived consequence lines. Absent on `PENDING`, `CURRENT` and `FAILED` rows.

## 2. Relationships

- A campaign has at most one `PresentationLayer`; a layer maps one or more `scenarioNumbers` to
  `ScenarioPresentation` entries and one source file.
- Each `PresentationInstructionEntry` maps to one `RulebookInstructionSource` step by
  `(campaignId, scenarioNumber, kind, index)`; a split step maps to a `normal` and an `expert` entry.
- Each `PresentationBinding` resolves through exactly one campaign-owned handler, which delegates to
  existing domain mutations or read-only resolvers over persisted fields.
- The wizard owns one `ScenarioDraft`; bindings return updated drafts and never repository writes.
- A `ScenarioCardSummary` is computed from the persisted run and the presentation layer; it shares
  the same wording/glossary rules as instruction copy.

## 3. Validation rules (mapped to requirements)

1. Coverage in printed order per scenario number, kind and index: each source instruction has one
   `both` entry, or a complete `normal`+`expert` pair, and each `expertOnly` source instruction has
   one `expert` entry (F046-FR-015).
2. Every entry has non-empty standardized Spanish and English copy; `english` is validated but never
   rendered (F046-FR-016, F046-FR-021).
3. Banned glossary variants (`identidad`, `identidad de Héroe`) are rejected in Spanish copy and
   summary lines; straight quotes and unknown tokens are rejected (F046-FR-017, F046-FR-037).
4. Difficulty mapping is structural: an `expertOnly: true` source instruction has exactly one
   `difficulty: 'expert'` entry, and any other source instruction has either one `difficulty: 'both'`
   entry or a complete `normal` + `expert` pair; a half pair fails `MISSING_VARIANT`, duplicates or
   stray difficulty entries fail `EXTRA_ENTRY`, entries for `expertOnly` sources exclude redundant
   expert wording, and neither copy nor validator guesses a branch from source prose (F046-FR-018).
5. `{per-player}` requires a `perPlayerTotal` binding; `{set-icon}` renders an accessible inline
   slot; only these tokens are allowed; an entry has at most one binding, and a `derivedValue`
   binding needs no token and renders a read-only computed readout (F046-FR-019, F046-FR-020,
   F046-FR-025).
6. Binding kinds are limited to the nine allowed kinds and every `id` resolves in the campaign
   adapter with a matching kind (F046-FR-023, F046-FR-024).
7. Summary lines use `recorded`/`derivedValue` bindings and the same copy rules (F046-FR-027).
8. Presentation data, entries and summaries are static data assets; `.sources` files are never
   edited (F046-FR-014, F046-FR-015, F046-FR-022).
9. Placeholder campaigns, missing entries, unmapped scenario mappings and invalid data produce typed
   `PresentationAccessError` values; no silent fallback (F046-FR-039, F046-FR-040).

## 4. State transitions

Scenario row with a ready presentation layer:

| From | Event | To | Persistence |
|---|---|---|---|
| `CURRENT` | Activate `Iniciar escenario` | Wizard open with fresh draft, first visible step | None |
| Wizard step | `Continuar` / `Atrás` | Next/previous rendered step; draft and ending-HP raw values preserved | None |
| Wizard open | Control edit | In-memory draft updated via existing mutation; only active step re-rendered | None |
| Wizard open | `Cancelar` or Escape (not confirming) | Dialog closed, draft discarded, focus returns to opener | None |
| Wizard open | `Superado` (last rendered step) | Validate in-modal prerequisites/gates; on failure show in-step message and stay open | None |
| Wizard open, valid | `Superado` | Existing submission path records `SUCCESSFUL` and step-2/3 values in one save; dialog removed on settle | One repository write |
| Wizard open, save fails | `Superado` | Existing save-error notification/state; dialog removed; stored data unchanged | Failed write, no change |
| `SUCCESSFUL` | Reopen via reversion to `CURRENT` | Row becomes `CURRENT`; wizard opens with stored values pre-filled per existing reversion rules | Existing reversion write |
| `SUCCESSFUL` | Revert to `PENDING` | Existing reversion rules reset values; card summary removed | Existing reversion write |
| Terminal run (`COMPLETED`, `LOST`, `ABANDONED`) | Row renders | Read-only; no `Iniciar escenario`, wizard or reversion controls | None |

Step model invariant: a step's visibility depends only on its own content (difficulty-visible
instructions for steps 1–2, election choices for step 3); recording controls never keep a step open.

## 5. Campaign 001 pilot mapping summary

- 32 source instructions covered by 33 presentation entries: 19 `setup` (scenario 1 none; scenarios
  2–4 four each; scenario 5 seven) and 13 `victory` (scenario 1 three; scenario 2 three; scenario 3
  two; scenario 4 four; scenario 5 one). Every entry is `difficulty: 'both'` except the split pair and
  the `expertOnly` sources, which are single `difficulty: 'expert'` entries.
- Mixed-difficulty instruction: scenario 5 setup index 2 becomes two entries — `normal` (the Normal
  threat sentence without `{per-player}`, carrying a `derivedValue` binding for the Scenario 2 delay
  counters rendered as the read-only computed readout `contadores de Demora: X`) and `expert` (the
  Expert instruction using `{per-player}` with a `perPlayerTotal` binding).
- Token inventory: one `{per-player}` (scenario 5 setup index 2); zero `{set-icon}` tokens in
  campaign 001 (covered by a fixture test).
- Summary lines authored for campaign 001: scenario 2 delay-counter consequence targeting scenario 5
  (`Escenario 5: X fichas de Amenaza por los contadores de Demora`), scenario 4 Expert engaged-player
  encounter-card consequence targeting scenario 5, and scenario 5 campaign-victory line.
- Recorded `SUCCESSFUL` content: existing step-2 scenario fields plus step-3 per-player upgrade
  selections read through `recorded` handlers.
- Scenario numbers: `scenario1` → 1 through `scenario5` → 5.
- No campaign-level instructions are rendered by this feature.
