# TDD Tasks — Spec 045

Legend: `[R]` red test, `[G]` green implementation, `[V]` verification. All IDs map to the acceptance scenarios and FRs in `spec.md`. Check items only after the corresponding test/command has actually run.

## Block 1 — Data contract and lint extension (F045-FR-001–F045-FR-013, F045-FR-024)

- [x] T001 `[R]` Add `lint:data` checks (red) for the new `rulebookInstructionsData.json` files: existence, top-level shape, `campaignId`, `placeholder`, instruction object fields/types, scenario set match and duplicates.
- [x] T002 `[G]` Extend `scripts/check-source-data.mjs` to validate the new files (green).
- [x] T003 `[G]` Document the new shape in `specs/campaigns/source-data.md`.

## Block 2 — Pilot extraction (campaign 003) (F045-FR-015–F045-FR-017, F045-FR-022)

- [x] T004 `[R]` Review campaign 003's rulebook steps in both languages and record the EN/ES conflicts (one disagreement asked and resolved with the developer).
- [x] T005 `[G]` Extract campaign 003 setup and victory steps from both rulebook text layers and write `.sources/data/campaigns/003-the-mad-titans-shadow/rulebookInstructionsData.json`.

## Block 3 — Remaining extractable campaigns (F045-FR-001–F045-FR-023)

- [x] T006 `[R]` Review campaigns `001`, `002`, `004`, `005`, `006`, `007`, `008` and `101` against their rulebook text layers (`001`, `101`: Spanish only, `textEnglish: ""`).
- [x] T007 `[G]` Extract the remaining extractable campaigns and write their `rulebookInstructionsData.json` files.
- [x] T008 `[R]` Confirm the scenario mapping for campaigns `009`, `010` and `102` with the developer.
- [x] T009 `[G]` Write `010`'s file with the confirmed `205`–`210` mapping (encoded in the validator); keep `009` and `102` as placeholders because their rulebooks have no campaign mode.

## Dependencies and execution order

Block 1 (lint) before Block 2 (pilot); Block 2 before Block 3.

## Parallel opportunities

None (extraction is sequential per campaign).

## Implementation strategy

Data extraction is manual from the PDFs; the code work is the lint extension and the spec documentation.
