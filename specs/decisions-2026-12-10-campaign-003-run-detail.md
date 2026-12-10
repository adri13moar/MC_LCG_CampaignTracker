# Developer Decisions — 2026-12-10 (Feature 014)

This log records the decisions that define feature 014, the campaign 003 run detail and narrative
flags. They are incorporated into `specs/014-campaign-003-run-detail/spec.md` and apply the campaign
003 contract of `specs/campaigns/003-the-mad-titans-shadow/`.

| ID | Decision | Rationale |
|---|---|---|
| D-61 | The nine campaign 003 narrative flags are optional booleans on the scenario entries. A missing flag reads as `false`, toggling persists an explicit boolean, and reading never writes a default back. | The campaign data contract distinguishes "not recorded yet" from a recorded `false`. Optional additive fields keep legacy and imported runs valid without a schema migration. |
| D-62 | The shared result policy gains `losesOnExpertFinalDefeat`. Campaign 003 sets it to `false`, so an Expert final defeat stays a retryable `FAILED`; campaigns 001, 002 and 004 keep the existing `LOST` outcome. | Campaign 003 defines no campaign-defeat condition. Expressing the difference as policy data avoids a new `campaignId` literal and keeps the shared progression function honest. |
| D-63 | Campaign 003 flag editability follows scenario status, not run status: flags stay editable for `CURRENT` and `SUCCESSFUL` scenarios after the run becomes `COMPLETED` or `ABANDONED`. Notes stay editable in every 003 status. Every other terminal control remains disabled. | This is the explicit 003 data contract: the campaign log is corrected after the fact. It is a declared campaign override of the shared read-only presentation and is scoped to campaign 003. |
| D-64 | Campaign 003 joins the playable set. Creation writes no campaign fields; the flags start absent and the readers expose `false`. | Feature 012 gates creation on a working detail (D-49) and keeps campaign fields out of the form (D-51). The domain initializes only the common scenario statuses. |
| D-65 | Campaign 003 implements `Reabrir escenario` (last successful, flags preserved) and `Revertir a pendiente` (cascade reset to `false`), mirroring the 001/002 frontier pattern. | The campaign rules define `SUCCESSFUL → CURRENT` and `SUCCESSFUL/CURRENT → PENDING` transitions, which need a reachable UI action. The last-successful guard preserves the one-active-scenario invariant. |
