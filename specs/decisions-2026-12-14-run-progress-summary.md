# Developer Decisions — 2026-12-14 (Feature 024)

This log records the decisions that define feature 024, the run progress summary. They are
incorporated into `specs/024-run-progress-summary/spec.md` and amend the card and summary field
lists of specs 002, 005 and 022.

| ID | Decision | Rationale |
|---|---|---|
| D-110 | The completed-scenario count is shown as `completed/total` (for example `3/5`) on the per-campaign run cards, the `Mis partidas` cards and the run detail summary, labelled `Escenarios superados`. | One identical read-only field on the three surfaces lets the player compare runs at a glance without entering them, and reuses the existing card vocabulary. |
| D-111 | Only scenario entries with status `SUCCESSFUL` count as completed; the denominator is the number of scenario entries stored in the run. | A failed final scenario is not a completed game, and deriving the total from stored data avoids hardcoding a campaign-specific denominator while keeping legacy or inconsistent runs renderable. |
