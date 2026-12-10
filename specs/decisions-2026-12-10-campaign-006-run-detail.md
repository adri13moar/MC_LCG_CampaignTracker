# Developer Decisions — 2026-12-10 (Feature 016)

This log records the decisions that define feature 016, the campaign 006 run detail. They are
incorporated into `specs/016-campaign-006-run-detail/spec.md` and apply the campaign 006 contract.

| ID | Decision | Rationale |
|---|---|---|
| D-72 | Marauder selections persist immediately; only the scenario 1 `SUCCESSFUL` transition is hard-blocked until exactly three unique Marauders and `savedMorlocks` 1–4 exist. | This resolves the clarification note about "before saving" under the project's immediate-persistence model. A save gate is impossible; a transition gate is honest and observable. |
| D-73 | `playerSideSchemes` is a fixed six-row tuple read as complete defaults when absent; the first mutation persists the six rows. Display labels come from a UI lookup, not stored text. | The campaign contract fixes six rows and derives their labels. Readers keep legacy runs valid without a migration; persisting the complete table makes later edits unambiguous. |
| D-74 | Campaign 006 exposes `Reabrir escenario` (last successful) and `Revertir a pendiente` (any successful). A full revert applies the campaign defaults: unachieved assigned side schemes lock with their assignment preserved, achieved ones reset to null/false, Hope damage resets, and the scenario 2 draw resets. A reopen does not lock or reset. | BR-5 distinguishes the two reversions; without explicit actions the campaign's lock/reset rules are unreachable. The shared abandonment path is not extended because it is a generic lifecycle operation; the feature records this limitation. |
| D-75 | The scenario 2 randomizer uses an injectable RNG, draws once per attempt, is disabled until three Marauders are selected, and resets the draw when scenario 1 or 2 reverts. | The contract requires a once-per-attempt draw with a deterministic test path. An injected `random()` avoids mocking globals. |
