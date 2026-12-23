# Plan 045 — Rulebook Instructions Source Data

## 1. Technical approach

### Technical context

The feature transcribes printed setup and victory instructions from the rulebook PDFs into one static JSON file per campaign folder. Extraction uses `pdftotext` (plain, no `-layout`) on `rulebook_en.pdf` and `rulebook_es.pdf`; steps are segmented by the printed `Setup`/`Preparación` and `Victory`/`Victoria` blocks, expert markers are stripped into the `expertOnly` boolean, and only whitespace/line-wrap cleanup is applied to the stored text. Campaign `003` is the pilot; the remaining extractable campaigns are transcribed after it.

### Constitution check

Follows the project constitution: test-first, spec before code, minimal reversible changes, no new runtime dependencies, English technical artefacts and values verbatim in their source language.

## 2. File layout

- `specs/045-rulebook-instructions-source-data/spec.md` — this feature spec.
- `specs/campaigns/source-data.md` — documents the new `rulebookInstructionsData.json` shape.
- `scripts/check-source-data.mjs` — extended to validate the new files.
- `.sources/data/campaigns/{NNN}-{name}/rulebookInstructionsData.json` — one per campaign folder (added per campaign as extraction is reviewed).

## 3. Sequencing (TDD)

### Block 1 — Data contract and lint extension

- [ ] RED: add failing checks for the new file shape in the `lint:data` flow.
- [ ] GREEN: extend `scripts/check-source-data.mjs` with the schema and cross-check rules.
- [ ] Update `specs/campaigns/source-data.md` with the new shape.

### Block 2 — Pilot extraction (campaign 003)

- [ ] Extract campaign 003 setup and victory steps from both rulebook text layers; write `.sources/data/campaigns/003-the-mad-titans-shadow/rulebookInstructionsData.json`; surface any conflicts.

### Block 3 — Remaining extractable campaigns

- [ ] Extract campaigns `002`, `004`, `005`, `006`, `007`, `008` and `101` (with `textEnglish: ""` for `101`).
- [ ] Confirm the scenario entry mapping for campaigns `009`, `010` and `102` with the developer, then write those files.

## 4. Decisions applied

- Steps are paired: one instruction object holds `textEnglish`, `textSpanish` and `expertOnly`.
- Expert markers are stripped from the text and carried by `expertOnly`; disagreements and one-book-only steps are conflicts surfaced to the developer.
- Missing English text is `""`, never `null`; this applies to campaigns `001`, `101` and `102`.
- Campaigns `009`, `010` and `102` have no `scenarioNumber`; their `scenarios` array stays empty until the mapping is confirmed.

## 5. Risks and mitigations

- PDF text extraction noise (image-only pages, two-column layout) may split or merge steps; mitigate by segmenting on printed block headings and bullet markers, and by reviewing campaign `003` as the pilot.
- EN/ES copy drift would create conflicts; mitigate by stopping and asking the developer instead of guessing.
