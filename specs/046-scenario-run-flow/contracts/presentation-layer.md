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
  - `difficulty: 'both' | 'normal' | 'expert'` — `both` for an instruction shared by both
    difficulties; a mixed-branch source instruction is split into two entries, `normal` and `expert`;
    an `expertOnly: true` source instruction is a single `expert` entry;
  - `copy: { spanish: string; english: string }`;
  - `binding?: { kind: BindingKind; id: string }` (per entry).
- `BindingKind = 'perPlayerTotal' | 'counter' | 'checkbox' | 'playerPicker' | 'playerChoice' |
  'poolAddition' | 'derivedValue' | 'recorded' | 'prose'`.
- `PresentationSummaryLine`: `{ id, copy: { spanish, english }, binding: { kind: 'recorded' |
  'derivedValue'; id }, targetScenarioNumber? }`.
- `ScenarioRunBindingAdapter`:
  - `bindings`: handler per binding id, declaring its kind;
  - editable kinds expose value read and a mutation `(draft, input) => CampaignRun` implemented from
    existing domain mutations;
  - read-only kinds expose a resolver from persisted run fields (player count is the run's player
    count, including a defeated player); `perPlayerTotal` returns `{ perPlayer, total, sourceLabel }`
    and `derivedValue` returns `{ label, value }`, both labelled in European Spanish;
  - `hasElections(scenarioKey)` for step 3 visibility;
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
| `MISSING_ENTRY`, `EXTRA_ENTRY` | Source instructions and presentation entries match by scenario number, kind and index: one `both` entry, or a complete `normal`+`expert` pair, for every non-`expertOnly` source; one `expert` entry for every `expertOnly` source; duplicate, stray or mixed `both`+split entries in the same group fail `EXTRA_ENTRY`. |
| `OUT_OF_ORDER` | Entries preserve printed source order, with the `normal` entry before the `expert` entry of a split pair. |
| `MISSING_COPY` | Spanish and English copy are non-empty on every entry and summary line. |
| `BANNED_GLOSSARY` | Spanish copy and summary lines contain no `identidad` or `identidad de Héroe`. |
| `INVALID_STYLE` | Spanish copy uses curly quotes `“ ”`, Arabic numerals and terminal sentence punctuation; no straight double quotes. |
| `UNKNOWN_TOKEN` | Only `{per-player}` and `{set-icon}` tokens appear; no malformed or unknown `{...}` tokens. |
| `INVALID_BINDING` | Binding kind is in the allowed set and its `id` exists in the adapter with a matching kind; `{per-player}` requires a `perPlayerTotal` binding; an entry has at most one binding, and a `derivedValue` binding needs no token. |
| `MISSING_VARIANT` | A split source instruction has only one of its `normal`/`expert` entries (the pair is incomplete). |
| `EXPERT_PHRASE` | The `expert` entry of an `expertOnly: true` source instruction contains no redundant expert-mode phrasing. |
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

- `resolveInstructionCopy(entry, difficulty)` returns `{ visible, selectedCopy }`:
  - `visible` is `false` when `entry.difficulty` is `normal` in Expert or `expert` in Normal;
  - `selectedCopy` is `entry.copy`;
  - no raw token survives rendering.
- `tokenizeInstructionText(text)` returns ordered segments of kind `text`, `perPlayerTotal` or
  `setIcon`.
- `perPlayerTotal` segment renders the bound resolver's values as
  `{perPlayer} por jugador · total: {total} · {sourceLabel}: {perPlayer}` (for example
  `1 por jugador · total: 4 · contadores de Demora: 1`), where `perPlayer` is the campaign's persisted
  base value (campaign 001: `delayCountersOnMainScheme`, default `0`), `total` is
  `perPlayer × run.playerCount` (counting every player in the run, including a defeated player), and
  `sourceLabel` is the campaign-owned European Spanish label naming the persisted source; the raw
  token never renders (F046-FR-019).
- `setIcon` segment renders a small inline placeholder element `data-role="set-icon"` with `role="img"`
  and a European Spanish accessible label (for example `icono de conjunto`) before the card number,
  never the raw token (F046-FR-020).
- Rendered instruction containers expose `data-role="scenario-instruction"` and include no raw `{` or
  `}` characters in their text content.
