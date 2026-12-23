# Spec 045 — Rulebook Instructions Source Data

**Feature Branch**: `045-rulebook-instructions-source-data`

**Created**: 2026-12-23

**Status**: Draft

**Input**: User description: "Create JSON files with the scenario preparation (`Preparación`) and victory (`Victoria`) instructions transcribed verbatim from the campaign rulebooks, in English and Spanish."

This feature defines one `rulebookInstructionsData.json` per campaign source folder, holding the campaign-level setup and victory instructions plus the per-scenario setup and victory instructions, transcribed verbatim from the rulebook PDFs in English and Spanish. The shape is documented in `specs/campaigns/source-data.md` and validated by `npm run lint:data` (see `scripts/check-source-data.mjs`).

<!-- Canonical project shape: preserve the ten numbered headings. -->

## 1. Context and objective

Each campaign source folder under `.sources/data/campaigns/{NNN}-{name}/` contains `rulebook_en.pdf` and `rulebook_es.pdf` (or only one of them). The rulebooks print, per campaign, campaign-level preparation and victory instructions, and per scenario, preparation and victory instructions. Today the repository transcribes only the campaign sheets into `campaignData.json` and auxiliary catalogs; the rulebook instruction prose is not stored as versioned JSON, so later features that render the setup and victory steps would have to reopen the PDFs or retype copy.

The objective is one JSON file per campaign folder, `.sources/data/campaigns/{NNN}-{name}/rulebookInstructionsData.json`, whose steps are verbatim transcriptions of the printed setup and victory instructions in both languages. Campaign rules prose (market, reputation, registration, resistance and equivalent systems) is out of scope. Campaign `003` is the extraction-quality pilot; its conventions are reviewed before the remaining extractable campaigns are transcribed. Campaigns `009`, `010` and `102` have no `scenarioNumber` in their `campaignData.json`; their scenario entry mapping is confirmed with the developer before those files are written.

Source availability (verified):

- Campaigns `002`–`010`: both rulebook PDFs have text layers.
- Campaign `001`: the English rulebook is image-only (no text layer); the Spanish rulebook has a text layer.
- Campaigns `101` and `102`: only a Spanish rulebook exists.

## Clarifications

### Session 2026-12-23

- Q: How are steps paired and stored? → A: One instruction object per printed step, holding `textEnglish` and `textSpanish` together, plus `expertOnly`.
- Q: How are expert-only steps represented? → A: The printed markers (`Expert Campaign Only:`, `Sólo en modo Experto:`, `Modo Experto:` variants) are stripped from the text; the boolean `expertOnly` carries the flag.
- Q: When both books are available and they disagree, or a step appears in only one? → A: Extraction stops and the conflict is surfaced to the developer one by one; no side is silently chosen.
- Q: When the English source is missing? → A: `textEnglish` is the empty string `""`, never `null`; this is not a conflict when the campaign has no English text layer.
- Q: How are scenario entries keyed? → A: `scenarioNumber` joins back to `campaignData.json`; no names are duplicated. Campaigns `009`, `010` and `102` have no scenario numbers and their mapping is confirmed separately.
- Q: How is campaign `010` mapped, given it has no `scenarioNumber` in `campaignData.json`? → A: The five scenarios use their main scheme numbers `205`–`209`, and the Kingpin finale uses `210` (developer-confirmed).
- Q: What about campaigns `009` and `102`? → A: Their rulebooks are competitive scenario packs with no campaign mode or campaign instructions, so their files stay placeholders with empty arrays.
- Q: Do campaign-level setup procedures printed in the campaign rules populate `campaignSetup`? → A: Yes. For example `008` "Preparing the Evidence" and `010` "Campaign Setup" are stored in `campaignSetup` as separate instruction objects per printed step.
- Q: How is the printed per-player icon represented? → A: The PDF text layer cannot express it, so it is stored as the `{per-player}` token inside the otherwise verbatim text (for example `1{per-player} threat`).
- Q: Are run-creation steps (such as recording hero identity in the campaign log) stored? → A: No. The app captures hero identity when the run is created, so that step is omitted from scenario 1 setup.
- Q: How are missing set icons represented? → A: Where the text layer lost the card or encounter set icon printed before a card number, the `{set-icon}` token marks its position, for example `({set-icon}183)`.
- Q: Can English text be filled in for `001`, `101` or `102`? → A: Yes. The `""` allowance for those campaigns is a fallback for the missing English text layer, not a requirement; non-empty English is accepted once transcribed from the printed book.

## 2. Needs

### Users / actors

- Feature implementer transcribing the rulebook setup and victory instructions into static JSON.
- Maintainer reviewing transcribed copy for verbatim fidelity and conflict handling.
- Future application features that consume the instructions for the player.
- Automated validation (`npm run lint:data`) that must accept intentional empty English strings and reject malformed or misleading data.

### User stories

- **US1 (P1)**: As a maintainer, I want the campaign-level and per-scenario setup and victory instructions transcribed verbatim into one JSON file per campaign, so that later features can render them without reopening the PDFs.
- **US2 (P1)**: As a builder of player-facing views, I want each step paired in English and Spanish with an `expertOnly` flag, so that localized instructions and Normal/Expert visibility can be rendered from one data object.
- **US3 (P1)**: As a maintainer, I want conflicts between the English and Spanish books surfaced instead of silently resolved, so that no campaign rule is invented or altered.
- **US4 (P2)**: As a maintainer, I want campaigns without an English text layer to store `""` for `textEnglish`, so the Spanish steps can be filled in later without losing the pairing.

## 3. User scenarios and testing *(mandatory)*

### User Story 1 — Verbatim campaign instruction data (Priority: P1)

For every extractable campaign folder, `rulebookInstructionsData.json` contains the campaign-level setup and victory steps and the per-scenario setup and victory steps, each step stored once with both languages in the same object.

**Independent Test**: Inspect campaign `003`'s file against both rulebooks; confirm every in-scope step appears once, in printed order, with identical wording apart from allowed whitespace cleanup, and that campaign-level rules prose is absent.

**Acceptance scenarios**:

1. **Given** campaign `003` with both rulebook text layers, **When** its file is read, **Then** `campaignSetup`, `campaignVictory` and scenarios `1`–`5` contain the setup and victory steps transcribed from the rulebooks in printed order.
2. **Given** any stored instruction, **When** its text is compared with its source PDF, **Then** punctuation, casing, accents and wording are identical after collapsing line wraps and whitespace.
3. **Given** campaign-level rules prose such as market, reputation, registration or resistance rules, **When** the file is inspected, **Then** that prose is absent.
4. **Given** a printed step wrapped over several PDF lines, **When** it is stored, **Then** it is one string with line breaks collapsed to single spaces.
5. **Given** two separately printed numbered or paragraph steps, **When** they are stored, **Then** they are separate instruction objects in printed order.

### User Story 2 — Bilingual pairing and expert-only steps (Priority: P1)

Each step pairs its English and Spanish text in one instruction object. Expert-only markers are removed from the text and represented by `expertOnly`.

**Independent Test**: Read campaign `003`'s file and verify every step has `textEnglish`, `textSpanish` and `expertOnly`; compare each Expert-marked step against both books.

**Acceptance scenarios**:

1. **Given** a step marked `Expert Campaign Only:` in English and `Sólo en modo Experto:` or `Modo Experto:` in Spanish, **When** it is stored, **Then** both markers are stripped and `expertOnly` is `true`.
2. **Given** a step unmarked in both books, **When** it is stored, **Then** `expertOnly` is `false`.
3. **Given** both books present where only one marks the step, **When** extraction encounters it, **Then** extraction stops and asks the developer; no boolean is guessed.
4. **Given** a campaign with only one extractable book, **When** a step is stored, **Then** `expertOnly` follows that book.
5. **Given** a stored instruction, **When** its text begins with a known expert marker, **Then** `npm run lint:data` reports it as an error.

### User Story 3 — Empty text and conflicts (Priority: P1)

Missing English text is an explicit empty string only where the source is absent or image-only. Disagreements between books are never silenced.

**Independent Test**: Validate a fixture for campaign `001` allowing empty English text and a fixture for campaign `002` rejecting it; stage a one-book-only step and confirm extraction asks instead of writing.

**Acceptance scenarios**:

1. **Given** campaign `001`, `101` or `102` and a populated instruction with no extractable English source, **When** it is stored, **Then** `textEnglish` is `""` and `textSpanish` is the transcribed Spanish text.
2. **Given** campaign `002`–`010` with both text layers, **When** an instruction has `textEnglish` `""` or `textSpanish` `""`, **Then** `npm run lint:data` reports an error.
3. **Given** both books present and a step appears in only one, **When** extraction reaches it, **Then** extraction stops and asks the developer; the step is not written with an empty side.
4. **Given** both books present and the two texts disagree, **When** extraction reaches the step, **Then** the conflict is reported to the developer and no side is chosen automatically.
5. **Given** a step whose Spanish text is whitespace-only, **When** it is stored, **Then** `npm run lint:data` reports an error.

### User Story 4 — Validation of the data contract (Priority: P2)

`npm run lint:data` accepts valid files and fails for every invalid case listed in the functional requirements.

**Independent Test**: Run `npm run lint:data` on the committed files and on invalid fixtures covering every rejection rule.

**Acceptance scenarios**:

1. **Given** campaign `001`, `101` or `102` and a populated instruction with no English source, **When** lint runs, **Then** it accepts `textEnglish: ""`.
2. **Given** a file with a wrong `campaignId`, missing top-level key, non-boolean `placeholder`, wrong field type, `null` text, whitespace-only text, duplicate `scenarioNumber`, unknown `scenarioNumber` or scenario set mismatch, **When** lint runs, **Then** lint reports the exact file and field.
3. **Given** a placeholder file with a non-empty instruction array, **When** lint runs, **Then** it reports an error.

## 4. Functional requirements *(mandatory)*

### Data file and schema

- **F045-FR-001**: Every campaign folder in `specs/campaigns/campaign-index.json` SHALL contain `.sources/data/campaigns/{NNN}-{name}/rulebookInstructionsData.json`; a missing file SHALL fail `npm run lint:data`.
- **F045-FR-002**: The file top level SHALL be a JSON object with exactly `campaignId`, `placeholder`, `campaignSetup`, `campaignVictory` and `scenarios`.
- **F045-FR-003**: `campaignId` SHALL be a three-digit string equal to the folder prefix, the `campaignId` and `sourceDataFolder` entry in `specs/campaigns/campaign-index.json`, and the `campaignId` in the folder's `campaignData.json`.
- **F045-FR-004**: `placeholder` SHALL be a boolean.
- **F045-FR-005**: When `placeholder` is `true`, `campaignSetup` and `campaignVictory` SHALL be `[]` and every scenario entry SHALL have `setup: []` and `victory: []`.
- **F045-FR-006**: When `placeholder` is `false`, the file SHALL contain at least one instruction object across `campaignSetup`, `campaignVictory` or a scenario's `setup` or `victory`; an entirely empty non-placeholder file SHALL be an error.
- **F045-FR-007**: `campaignSetup` and `campaignVictory` SHALL be arrays of instruction objects; each MAY be empty.
- **F045-FR-008**: `scenarios` SHALL be an array of objects with exactly `scenarioNumber`, `setup` and `victory`. `scenarioNumber` SHALL be a positive integer, unique across the array, and the array SHALL be ordered by ascending `scenarioNumber`. `setup` and `victory` SHALL be arrays of instruction objects and MAY be empty.
- **F045-FR-009**: Each instruction object SHALL have exactly `textEnglish` (string), `textSpanish` (string) and `expertOnly` (boolean). No other fields are allowed.
- **F045-FR-010**: At least one of `textEnglish` or `textSpanish` SHALL contain a non-whitespace character; a whitespace-only string is invalid; `null` is invalid; a missing key is invalid.
- **F045-FR-011**: `textSpanish` SHALL be non-empty for every instruction; `textEnglish` SHALL be non-empty for campaigns `002`–`010`; `textEnglish` MAY be exactly `""` only for campaigns `001`, `101` and `102`.
- **F045-FR-012**: Every non-empty text string SHALL be trimmed and SHALL NOT contain line breaks, tabs or repeated whitespace; only single spaces between words are stored.
- **F045-FR-013**: No stored text SHALL start with a known expert marker (`Expert Campaign Only:`, `Sólo en modo Experto:`, `Modo Experto:`).

### Transcription scope and semantics

- **F045-FR-014**: In-scope content is limited to campaign-level setup, campaign-level victory, per-scenario setup and per-scenario victory instructions. Campaign rules prose and auxiliary card text SHALL NOT be transcribed.
- **F045-FR-015**: Text SHALL be transcribed verbatim from the rulebook text layers in English and Spanish. Only line-wrap and whitespace cleanup is permitted; wording, punctuation, casing, accents and symbols SHALL NOT be normalized, corrected or translated. Icons the text layer cannot express SHALL be stored as tokens: `{per-player}` for the printed per-player icon and `{set-icon}` for a card or encounter set icon printed before a card number.
- **F045-FR-016**: Each stored instruction SHALL pair the English and Spanish versions of the same printed step in one object. Both languages SHALL be in the same object, not in parallel arrays.
- **F045-FR-017**: Steps SHALL preserve printed order within each array. A wrapped printed step SHALL be one object; separately printed steps SHALL be separate objects.
- **F045-FR-018**: `expertOnly` SHALL be `false` when neither book marks the step; `true` only if the available book(s) mark it; a marker disagreement between two available books SHALL be treated as a conflict.
- **F045-FR-019**: Missing English text SHALL be stored as `""`, never `null`. This allowance SHALL apply only where the English source has no extractable text; an instruction from a campaign with both text layers SHALL NOT use `""`.
- **F045-FR-020**: When both books are available and a step appears in only one, or the texts or expert markers disagree, the implementer SHALL stop and surface each conflict to the developer one by one. Extraction SHALL NOT silently select one side, drop the step or write `""`.
- **F045-FR-021**: In campaigns `001`, `101` and `102`, where the English book has no text layer, absence of English text SHALL NOT be reported as a missing-step conflict; English text is `""` by source limitation and Spanish text is extracted from the Spanish text layer.
- **F045-FR-022**: Campaign `003` SHALL be transcribed first as the pilot. Its conflicts, if any, SHALL be resolved with the developer and its conventions reviewed before transcribing the remaining extractable campaigns.
- **F045-FR-023**: For campaigns `009` and `102`, which have no campaign mode in their rulebooks, the `scenarios` array SHALL be empty and the file SHALL stay a placeholder. For campaign `010`, which has no `scenarioNumber` in `campaignData.json`, `scenarios` SHALL use the developer-confirmed mapping `205`–`209` for the five scenarios and `210` for the Kingpin finale; no other scenario number SHALL be invented.

### Scenario numbering

- **F045-FR-024**: For campaigns whose `campaignData.json` has a `scenarioData` array, the set of `scenarioNumber` values in `scenarios` SHALL exactly equal the `scenarioData[].scenarioNumber` set, with no duplicates and no unknown numbers.
- **F045-FR-025**: `scenarioNumber` values SHALL NOT duplicate campaign or scenario names; names are not stored in this file.

### Documentation and lint extension

- **F045-FR-026**: `specs/campaigns/source-data.md` SHALL be updated to document `rulebookInstructionsData.json`: file location, full shape, field semantics, empty-string allowance, expert-marker semantics, conflict handling and validation rules.
- **F045-FR-027**: `scripts/check-source-data.mjs` SHALL be extended to validate every rule in F045-FR-001–F045-FR-013 and F045-FR-024, including missing files, invalid JSON, wrong top-level shape, wrong `campaignId`, non-boolean `placeholder`, placeholder content, empty non-placeholder files, field type errors, both-language empty objects, whitespace-only text, invalid empty-string allowance, scenario set mismatch, duplicate scenario numbers and non-ascending scenario order.
- **F045-FR-028**: Lint errors SHALL identify the file path and the failing field or scenario index, following the existing `lint:data` message style.
- **F045-FR-029**: Existing `lint:data` checks for `campaignData.json` and the player aspect catalog SHALL continue to pass unchanged.

## 5. Key entities

- **Rulebook instructions data**: One static `rulebookInstructionsData.json` per campaign folder, versioned as source input and never written by the application.
- **Instruction object**: One printed setup or victory step, with paired `textEnglish` and `textSpanish` and an `expertOnly` boolean.
- **Campaign instruction array**: Ordered `campaignSetup` or `campaignVictory` list at file top level.
- **Scenario instruction entry**: Object with `scenarioNumber`, `setup` and `victory`, joining back to `campaignData.json` without names.
- **Expert marker**: Printed prefix indicating an Expert-only step; stripped from stored text and represented by `expertOnly`.

Illustrative shape (strings are non-normative examples, not rulebook copy):

```json
{
  "campaignId": "003",
  "placeholder": false,
  "campaignSetup": [
    {
      "textEnglish": "Example English campaign setup step.",
      "textSpanish": "Ejemplo de paso de preparación de la campaña.",
      "expertOnly": false
    }
  ],
  "campaignVictory": [
    {
      "textEnglish": "Example English campaign victory step.",
      "textSpanish": "Ejemplo de paso de victoria de la campaña.",
      "expertOnly": true
    }
  ],
  "scenarios": [
    {
      "scenarioNumber": 1,
      "setup": [
        {
          "textEnglish": "Example English scenario setup step.",
          "textSpanish": "Ejemplo de paso de preparación del escenario.",
          "expertOnly": false
        }
      ],
      "victory": []
    }
  ]
}
```

Field semantics:

| Field | Type | Semantics |
|---|---|---|
| `campaignId` | string | Three-digit campaign identifier matching folder, manifest and `campaignData.json`. |
| `placeholder` | boolean | `true` only for an intentional empty skeleton; `false` for populated data. |
| `campaignSetup` | instruction[] | Campaign-level setup steps in printed order; may be empty. |
| `campaignVictory` | instruction[] | Campaign-level victory steps in printed order; may be empty. |
| `scenarios` | object[] | Scenario entries; for campaigns with `scenarioData`, the number set matches `campaignData.json`. |
| `scenarioNumber` | positive integer | Unique key joining to `campaignData.json`; no names duplicated. |
| `setup` | instruction[] | Scenario setup steps in printed order; may be empty. |
| `victory` | instruction[] | Scenario victory steps in printed order; may be empty. |
| `textEnglish` | string | Verbatim English text; `""` only where the English source has no extractable text. |
| `textSpanish` | string | Verbatim European Spanish text; non-empty for every stored step. |
| `expertOnly` | boolean | Whether the step is Expert-only according to the books; the marker is stripped from the text. |

## 6. Success criteria *(mandatory)*

- SC-001: All campaign folders have a valid `rulebookInstructionsData.json`; campaigns `001`, `101` and `102` store their Spanish steps with `textEnglish: ""`.
- SC-002: Campaign `003` was extracted first as the pilot, reviewed against both books, and its transcribed wording matches the PDFs except for permitted whitespace cleanup.
- SC-003: Every extracted step is paired in one instruction object with English and Spanish text; no campaign rules prose is included.
- SC-004: Expert markers are removed from text and reflected in `expertOnly`; no step contradicts the marker rule, and every conflict encountered was asked about and recorded rather than guessed.
- SC-005: `npm run lint:data` accepts the committed files and fails for every invalid case listed in the functional requirements, with clear file and field errors.
- SC-006: `specs/campaigns/source-data.md` documents the new file shape, field semantics, empty-string allowance, expert-marker semantics and validation.
- SC-007: `npm run lint:data`, `npm run verify:docs`, `npm run test:ci`, `npm run lint` and `npm run build` pass.
- SC-008: No existing source data, PDF, application contract, persistence or backup artifact is modified.

## 7. Assumptions

- The PDF text layers are the transcription source for campaigns with both books; for `001`, `101` and `102` the Spanish text layer is the only extractable source.
- Campaign `003` is the extraction-quality pilot; its results calibrate the transcription and conflict-handling conventions for the remaining campaigns.
- Whitespace cleanup means collapsing PDF line wraps and whitespace to single spaces and trimming ends only; it does not alter content.
- Card and scenario names inside instruction text stay exactly as printed; they are not synchronized with the title-case convention used by auxiliary catalogs.
- A populated instruction may legitimately be empty in the English text only for campaigns `001`, `101` and `102`.
- This feature creates data and validation only; rendering the instructions in the application is deferred to a later feature.

## 8. Dependencies

- `specs/campaigns/source-data.md` — shape documentation to extend.
- `scripts/check-source-data.mjs` — validation script to extend.
- `specs/campaigns/campaign-index.json` — campaign manifest and folder cross-check.
- Campaign `campaignData.json` files, in particular the `003` file and the `twoSided`/`nonLinear` files for `009`, `010` and `102`.
- Rulebook source PDFs under `.sources/data/campaigns/`, including the `003` rulebooks.
- Campaign `003` contract: `specs/campaigns/003-the-mad-titans-shadow/spec.md`.
- Repository language and spec checks invoked by `npm run verify:docs`.

## 9. Out of scope

- Rendering the setup or victory instructions in any UI.
- Transcribing campaign rules prose (market, reputation, registration, resistance, campaign log and equivalent prose).
- Translating, rewriting or normalizing rulebook wording.
- OCR or image transcription of the image-only campaign `001` English rulebook.
- Changing `campaignData.json`, auxiliary catalogs, card data or PDFs.
- Inventing scenario numbers for campaigns `009`, `010` and `102`.
- Persisted user data, backup format, IndexedDB schema or runtime dependencies.
- Application code under `src/`.

## 10. Developer decisions applied

| Decision | Effect on this spec |
|---|---|
| 1 | Transcribe verbatim in both languages; only PDF whitespace and line-wrap cleanup is allowed. No wording normalization. |
| 2 | Scope is campaign-level setup and victory plus per-scenario setup and victory; campaign rules prose is excluded. |
| 3 | Add one `rulebookInstructionsData.json` per campaign folder, documented in `specs/campaigns/source-data.md` and validated by `npm run lint:data`. |
| 4 | Top-level `campaignId`, `placeholder`, `campaignSetup`, `campaignVictory` and `scenarios`; instruction objects pair `textEnglish`, `textSpanish` and `expertOnly`; `scenarioNumber` joins to `campaignData.json` without duplicating names. |
| 5 | Expert markers are stripped and represented by `expertOnly`: true only when the available book(s) mark the step; conflict on disagreement; single available book controls the value; no marker means false. |
| 6 | Missing English text is `""`, never `null`; Spanish is extracted normally where a Spanish text layer exists; the `""` allowance applies only to campaigns `001`, `101` and `102`. |
| 7 | With both books available, a step present in only one, or the texts or expert markers disagree, is a conflict surfaced to the developer, not a silent `""`. |
| 8 | Content disagreement, expert-marker disagreement and one-book-only steps are surfaced one by one; extraction never silently picks a side. |
| 9 | Campaigns `009`, `010` and `102` have no scenario numbers; their `scenarios` array stays empty until the mapping is confirmed. |
| 10 | Campaign `003` is the extraction-quality pilot. |
