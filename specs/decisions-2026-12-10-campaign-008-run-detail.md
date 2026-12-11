# Developer Decisions — 2026-12-10 (Feature 017)

This log records the decisions that define feature 017, the campaign 008 run detail. They apply the
approved 2026-12-10 campaign resolutions.

| ID | Decision | Rationale |
|---|---|---|
| D-76 | `scenarios` is the only persisted scenario map; the typed `scenario1`…`scenario5` interfaces are compile-time views. | The campaign contract declared two storage shapes; one authoritative map prevents divergent status copies and matches the shared detail model. |
| D-77 | Evidence is not a gate for marking scenarios 1–4 successful. The reveal slot stays available while the scenario is `CURRENT` or `SUCCESSFUL`. | The campaign files contradicted themselves; the approved resolution removes the gate and keeps evidence as deduction input. |
| D-78 | Creation initializes the hidden mole truth through an injectable RNG and persists it with the new run. | The mole must be random, immutable and identical across tabs; generating on read would be non-deterministic. An injectable RNG keeps tests deterministic. |
| D-79 | Scenario 1–4 completion requires their specific field (threat, captives, at least one Adaptoid upgrade, explicit survivors). Scenario 5 requires the mole accusation and all prior successes. | The data contract defines these required fields; evidence is explicitly excluded by D-77. |
| D-80 | The deduction grids and mole reveal are derived from revealed evidence and never persisted. Reveal happens at exactly one remaining row or a failed accusation and is permanent. | The contract defines grid state as 100% derived and the reveal as permanent (`moleRevealed`). |
| D-81 | Reversion clears the scenario's evidence, copies the previous secrets on a full revert, cascades scenario 5, and returns the campaign to `IN_PROGRESS` unless abandoned. | The approved resolutions align reversion with the common contract while preserving evidence revocation and the explicit-abandonment rule. |
| D-85 | Losing scenario 5 against Baron Zemo in an `EXPERT` run ends the campaign as `LOST` and sets `endDate`. | Developer decision 2026-12-10: the Expert campaign is failed when the players lose the final scenario against Zemo. |
| D-86 | A `NORMAL` scenario 5 defeat sets the scenario to `FAILED`, keeps the campaign `IN_PROGRESS`, and is retryable (`FAILED` → `CURRENT`). | Developer decision 2026-12-10: Normal mode is retryable; only Expert ends the campaign. |
