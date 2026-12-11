# Implementation Plan — Spec 017

## 1. Technical approach

- Additive optional 008 run fields; no schema or backup version change.
- `campaign-008` domain: catalogs (9 evidence cards, 27 grid rows, 10 Thunderbolts, 5 scenarios),
  fields/readers, mole truth and grid derivation, evidence pool/reveal, remaining secrets, scenario
  fields, reversion and validation.
- Creation initializes the hidden truth through an injectable RNG in `createRun`.
- Run-level section: accumulated evidence, secrets matrix, deduction grids, scenario-specific
  controls and the mole outcome; scenario rows expose reversion actions and required-field gates.
- Shared result policy uses the permissive Normal retry and strict Expert defeat for Zemo (008 FR-26/FR-27).

## 2. File layout

- `src/features/campaign-008/domain/catalogs.ts` — evidence, grids, Thunderbolts, scenarios.
- `src/features/campaign-008/domain/run-fields.ts` — types/readers/defaults.
- `src/features/campaign-008/domain/mole.ts` — truth generation, grid derivation, reveal.
- `src/features/campaign-008/domain/evidence.ts` — reveal, scenario 5 additions, pool and removal.
- `src/features/campaign-008/domain/secrets.ts` — matrix clamp/copy.
- `src/features/campaign-008/domain/scenario-fields.ts` — required field setters and checks.
- `src/features/campaign-008/domain/reversion.ts` — evidence/secrets/scenario 5 cascade.
- `src/features/campaign-008/domain/creation.ts` — initial run fields.
- `src/features/campaign-008/domain/validation.ts` — import validation.
- `src/features/campaign-008/ui/campaign-008-section.ts` and `.css`.
- Screen, registry, backup codec, playable set, creation, seeds/preview and tests.

## 3. Sequencing (TDD)

1. Catalogs, fields, truth/grids, evidence, secrets, scenario fields, validation.
2. Reversion and creation initializer.
3. Section UI and detail integration.
4. Playability, creation, import round trip.
5. Preview, manual verification and docs.

## 4. Decisions applied

| ID | Effect |
|---|---|
| D-76 | Single scenario map. |
| D-77 | Evidence not a success gate. |
| D-78 | Truth initialized at creation with an injectable RNG. |
| D-79 | Required fields and scenario 5 accusation gate. |
| D-80 | Derived grids and permanent reveal. |
| D-81 | Reversion and `ABANDONED` precedence. |
| D-85 | Expert Zemo defeat sets `LOST` and `endDate` (008 FR-26). |
| D-86 | Normal Zemo defeat is retryable and keeps `IN_PROGRESS` (008 FR-27). |

## 5. Risks and mitigations

- **Grid fidelity.** Transcribe all 27 rows from the JSON and test row elimination and thresholds.
- **Hidden truth.** Never render it before `moleRevealed`; test the UI and validation.
- **Creation atomicity.** Initialize before reserving/persisting; a failed write must persist nothing.
- **Reversion cascade.** Test scenario 5 demotion, evidence returns and secrets copy.

## 6. Verification

All gates plus a browser pass for evidence, grids, mole reveal, scenario fields, secrets, creation
and responsive layout.
