# Developer Decisions — 2026-12-09 (Feature 010)

This log records the decisions that define feature 010, the campaign 004 run detail. They are
incorporated into `specs/010-campaign-004-run-detail/spec.md` and `plan.md`; they implement the
campaign 004 contract and the shared run-detail contract without changing either.

| ID | Decision | Rationale |
|---|---|---|
| D-38 | Allow a defeat to be recorded only on `scenario5`. In Expert it makes the run `LOST`; in Normal it leaves a retryable `FAILED` scenario and the run stays `IN_PROGRESS`. Scenarios 1–4 have no defeat action. | Campaign 004 defines only the final defeat, and it explicitly keeps the Normal final defeat retryable. Recording failures for earlier scenarios would invent a campaign rule. |
| D-39 | Feature 010 owns the screen, scenario progression, result recording and retry. Scenario status reversion from `SUCCESSFUL` to `CURRENT` or `PENDING`, and the reputation recalculation, belong to feature 011. | Reverting a completed scenario without recalculating the reputation track would leave the campaign in an inconsistent state. Keeping both in feature 011 makes the reputation engine the single owner of that transition. |
| D-40 | Extend the single `preview.html` page with campaign 004 demos instead of creating a second harness. The two campaign 001 demos remain unchanged. | The project already consolidated development review into one page (D-29, D-30). A second harness would duplicate navigation and drift from the production screen. |
