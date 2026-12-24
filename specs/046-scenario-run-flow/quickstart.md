# Quickstart — Feature 046 Scenario Run Flow

Validation guide for the shared three-step scenario run flow and the campaign 001 pilot. Data shapes
and rules live in `specs/046-scenario-run-flow/data-model.md` and
`specs/046-scenario-run-flow/contracts/presentation-layer.md`; UI behavior lives in
`specs/046-scenario-run-flow/contracts/scenario-run-wizard.md`.

## Prerequisites

- Node.js and npm installed; repository dependencies present (`npm install` when needed).
- Branch `046-scenario-run-flow` checked out.
- A campaign 001 run with Scenario 1 `CURRENT` for manual checks (`npm run dev`, open the app,
  create or load such a run). No `.sources` file is modified by any step.

## Automated validation

1. Presentation and wizard suites (fast loop):

   ```
   npm run test:ci
   ```

   Expected: all tests pass, including `presentation-render`, `presentation-validation`,
   `wizard-steps`, `scenario-run-registry`, `scenario-run-wizard`, `scenario-run-step-renderer`,
   `scenario-run-summary`, campaign 001 presentation/adapter suites, and the existing campaign
   run-detail and campaign suites for 002–008/010.

2. Type, lint and documentation gates:

   ```
   npm run build
   npm run lint
   npm run verify:docs
   ```

   Expected: `build` compiles strict TypeScript and bundles; `lint` reports no errors;
   `verify:docs` passes language, spec structure, visual token, source data and generated campaign
   index checks (including the new English feature documents and wizard stylesheet tokens).

## Validation scenarios (automated)

| Scenario | Steps | Expected outcome | Reference |
|---|---|---|---|
| S1 — Entry and step order | Render a campaign 001 run with Scenario 1 `CURRENT`; activate `Iniciar escenario`. | Native dialog opens; Scenario 1 starts on `Victoria` (no setup instructions); steps render in order; `Atrás` is absent on the first rendered step and `Superado` appears only on the last rendered step. | US1; F046-FR-001–007 |
| S2 — Single save | Record step-2 values (for example experimental weapons and Expert ending HP) and step-3 upgrades; activate `Superado`. | Exactly one repository write contains step-2 values, step-3 choices and `SUCCESSFUL`; the dialog closes and the card updates. | US2; F046-FR-008, F046-FR-031; SC-002 |
| S3 — Cancel and learn draft preservation | Edit values in a later step, press `Atrás`, inspect values, then press `Cancelar` or Escape. | `Atrás` shows preserved draft edits; `Cancelar`/Escape closes with zero writes and stored data unchanged. | US1; F046-FR-007 |
| S4 — Elections isolation | Step through campaign 001 Scenario 1 and Scenario 2. | Step 3 renders only per-player upgrade select controls with uniqueness and `No seleccionar`; step 2 has no election controls; scenarios 3–5 skip step 3. | US3; F046-FR-005–006, F046-FR-026 |
| S5 — Difficulty entries and totals | Render campaign 001 Scenario 5 `Preparación` in Normal and Expert. | Normal shows the `normal` threat entry with the computed delay-counter readout (`contadores de Demora: X`); Expert shows the separate `expert` entry with computed per-player value, total and persisted source (for example `1 por jugador · total: 4 · contadores de Demora: 1`); no raw `{per-player}` text; `expertOnly` entries render only in Expert without redundant expert phrasing. | US5; F046-FR-018–019, F046-FR-025 |
| S6 — Set-icon fixture | Render a fixture instruction containing `{set-icon}`. | Inline placeholder element with European Spanish accessible label (`icono de conjunto`) appears before the card number; raw token never appears. | US5; F046-FR-020 |
| S7 — Cards | Inspect non-success and `SUCCESSFUL` scenario rows, then revert a `SUCCESSFUL` scenario to `CURRENT` and `PENDING`. | Non-success rows show no instructions or summaries; `SUCCESSFUL` rows show recorded step-2/3 values and derived consequence lines; reopening on `CURRENT` pre-fills stored values; `PENDING` reset removes card content; terminal runs are read-only. | US4; F046-FR-029–030, F046-FR-013 |
| S8 — Validator | Run presentation validation against committed campaign 001 data and fixtures missing/reordering entries, using banned terms (`identidad`, `identidad de Héroe`), unknown tokens, invalid bindings or incomplete `normal`/`expert` pairs. | Committed data validates clean; every invalid fixture fails with issues naming campaign, scenario number, kind, index and field. | US7; F046-FR-037–038 |
| S9 — Fail explicitly | Resolve presentation access for placeholder campaigns (009, 102), an unmapped scenario key and a missing/invalid entry. | Typed access error is returned; the affected row shows the visible European Spanish error in place of `Iniciar escenario`, opens no wizard, writes nothing and leaves the rest of the screen usable. | US7; F046-FR-039 |
| S10 — Persistence failure | Confirm `Superado` with a failing repository. | Existing save-error notification/state appears; no success is reported; stored data is unchanged; the dialog is removed. | US2; F046-FR-011 |
| S11 — Non-regression | Run existing campaigns 002–008 modal suites, campaign 010 grid suite and `Fallido` scenarios. | Current behavior stays green; `Fallido` remains outside the wizard and ends the campaign `LOST` as before. | US6, US8; F046-FR-012, F046-FR-035 |
| S12 — Legacy runs | Load a campaign 001 run persisted before this feature, including an open upgrade draft. | Loads without migration writes; stored scenario fields and legacy open draft are preserved. | US6; F046-FR-034 |

## Manual browser checks

Visual components are verified manually and reported separately from automated results.

1. Start `npm run dev` and open the app in a browser at desktop width and a narrow mobile width.
2. Enter a campaign 001 run and exercise `Iniciar escenario` across scenarios 1–5:
   - read-only `Preparación` layout and computed values;
   - `Victoria` controls and Expert ending-HP inputs;
   - `Elecciones de jugadores` select layout and uniqueness;
   - focus movement between steps, Tab order, Escape discard and focus return to the row action.
3. Confirm a scenario and check the `SUCCESSFUL` card summary layout, then revert to `CURRENT` and
   `PENDING` and verify the card and pre-filled wizard values.
4. Verify the error row layout by temporarily forcing a typing-safe invalid/absent presentation entry
   in a local branch (do not commit), confirming the message replaces `Iniciar escenario` and the
   rest of the screen remains usable.
