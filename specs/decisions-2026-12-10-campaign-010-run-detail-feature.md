# Developer Decisions — 2026-12-10 (Feature 018)

This log records the decisions that define feature 018, the campaign 010 run detail.

| ID | Decision | Rationale |
|---|---|---|
| D-84 | A scenario requires an assigned villain before `attemptState` can leave `NONE` and before it can be marked completed. | The campaign setup assigns a villain to every scenario before it is attempted; allowing an attempt or completion without one would leave the log incomplete and contradict the villain pool flow. |

D-82 and D-83 are recorded in `specs/decisions-2026-12-10-campaign-010-run-detail.md` and are applied
by this feature.
