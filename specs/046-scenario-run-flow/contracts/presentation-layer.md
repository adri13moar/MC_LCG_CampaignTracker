# Contract — Presentation Layer and Campaign Adapter

This contract defines the app-side presentation data shape, validation surface and data-access
results. It is implemented by `src/features/scenario-run-flow/` and per-campaign modules such as
`src/features/campaign-001/data/scenario-run-presentation.ts`.

## 1. Registration

- The scenario-run registry is a typed table keyed by campaign ID. Each entry is one of:
  - `registered`: a presentation layer plus a campaign-owned UI adapter;
  - `placeholder`: explicitly fails data access for placeholder campaigns (009 and 102);
  - absent: campaign is not migrated and keeps its current modal or grid behavior.
- Shared modules read this table only; no `if (campaignId === ...)` branches are permitted
  (F046-FR-040).
- A registered layer exposes `scenarioKey → scenarioNumber`; instructions are keyed by
  `(scenarioNumber, kind, index)`. Campaign 001 supplies numbers 1–5; a later campaign 010 layer can
  supply 205–210 without shared changes.

## 2. Presentation data shape (TypeScript-level)

- `PresentationLayer`: `{ campaignId, source, presentation, adapter }`.
- `ScenarioPresentation`: `{ scenarioNumbers, instructions, summaries }`.
- `PresentationInstructionEntry`:
  - `scenarioNumber: number`, `kind: 'setup' | 'victory'`, `index: number`;
  - `expertOnly: boolean` (mirrors source);
  - `copy: { spanish: string; english: string }`;
  - `expertCopy?: { spanish: string; english: string }` required when source mixes branches;
  - `binding?: { kind: BindingKind; id: string }`.
- `BindingKind = 'perPlayerTotal' | 'counter' | 'checkbox' | 'playerPicker' | 'playerChoice' |
  'poolAddition' | 'derivedValue' | 'recorded' | 'prose'`.
- `PresentationSummaryLine`: `{ id, copy: { spanish, english }, binding: { kind: 'recorded' |
  'derivedValue'; id }, targetScenarioNumber? }`.
- `ScenarioRunBindingAdapter`:
  - `bindings`: handler per binding id, declaring its kind;
  - editable kinds expose value read and a mutation `(draft, input) => CampaignRun` implemented from
    existing domain mutations;
  - read-only kinds expose a resolver from persisted run fields (player count is the run's active
    hero count unless a campaign rule explicitly excludes a player);
  - `hasElections(scenarioKey, difficulty)` for step 3 visibility;
  - `resolveSummaryLines(run, scenarioKey, difficulty)` for `SUCCESSFUL` cards.
- Adapters never persist, never mutate their input run and never alter campaign rules
  (F046-FR-024, F046-FR-028).

## 3. Validation contract

`validatePresentation(campaignId, source, presentation, adapter)` returns
`PresentationValidationIssue[]`; an empty list means valid. Each issue carries `campaignId`,
`scenarioNumber` (when applicable), `kind` (when applicable), `index` (when applicable), `field`,
`code` and an English message (F046-FR-037, F046-FR-038).

Rejection rules:

| Code | Rule |
|---|---|
| `MISSING_ENTRY`, `EXTRA_ENTRY` | Source instructions and presentation entries match exactly by scenario number, kind and index. |
| `OUT_OF_ORDER` | Entries preserve printed source order. |
| `MISSING_COPY` | Spanish and English copy are non-empty on every entry and summary line. |
| `BANNED_GLOSSARY` | Spanish copy and summary lines contain no `identidad` or `identidad de Héroe`. |
| `INVALID_STYLE` | Spanish copy uses curly quotes `“ ”`, Arabic numerals and terminal sentence punctuation; no straight double quotes. |
| `UNKNOWN_TOKEN` | Only `{per-player}` and `{set-icon}` tokens appear; no malformed or unknown `{...}` tokens. |
| `INVALID_BINDING` | Binding kind is in the allowed set and its `id` exists in the adapter with a matching kind; `{per-player}` requires a `perPlayerTotal` binding. |
| `MISSING_VARIANT` | A source instruction mixing Normal and Expert branches has both base and `expertCopy` variants. |
| `EXPERT_PHRASE` | `expertOnly: true` entries contain no redundant expert-mode phrasing. |
| `PLACEHOLDER_SOURCE` | Placeholder source campaigns cannot register a renderable layer. |

Validator contract is pure and deterministic; source data is passed in, never imported by the shared
module.

## 4. Data-access contract

`resolveScenarioPresentation(campaignId, scenarioKey)` returns one of:

- `{ status: 'not-migrated' }` — active campaign without a registered layer; existing modal/grid
  behavior continues.
- `{ status: 'ready', scenarioNumber, entries, summaries, adapter, difficulty }` — validated
  scenario access for the active difficulty.
- `{ status: 'error', error: PresentationAccessError }` — typed failure:
  - `PLACEHOLDER_CAMPAIGN` (009, 102);
  - `UNKNOWN_CAMPAIGN` (not active, not placeholder and not registered);
  - `UNMAPPED_SCENARIO` (`scenarioKey` absent from `scenarioNumbers`);
  - `MISSING_ENTRY` (source scenario absent or presentation lacks its entry);
  - `INVALID_PRESENTATION` (validation issues for this campaign/scenario).

On `error`, the scenario row renders the visible European Spanish message from
`scenario-run-messages.ts` in place of `Iniciar escenario`, does not open a wizard, performs no write
and leaves the rest of the screen usable (F046-FR-039).

## 5. Token rendering contract

- `resolveInstructionCopy(entry, difficulty)` returns `{ visible, variants, selectedCopy }`:
  - `visible` is `false` for `expertOnly` entries in Normal difficulty;
  - `selectedCopy` is `expertCopy` in Expert when present, otherwise `copy`;
  - no raw token survives rendering.
- `tokenizeInstructionText(text)` returns ordered segments of kind `text`, `perPlayerTotal` or
  `setIcon`.
- `perPlayerTotal` segment renders the computed per-player value and total from the bound resolver,
  formatted as current European Spanish copy (for example `1 por jugador · total: 4`), never the raw
  token (F046-FR-019).
- `setIcon` segment renders a small inline placeholder element `data-role="set-icon"` with `role="img"`
  and a European Spanish accessible label (for example `icono de conjunto`) before the card number,
  never the raw token (F046-FR-020).
- Rendered instruction containers expose `data-role="scenario-instruction"` and include no raw `{` or
  `}` characters in their text content.
