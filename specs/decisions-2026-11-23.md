# Developer Decisions — 2026-11-23 (Features 005–007)

This log records the decisions that opened features 005, 006 and 007. They are
incorporated into the corresponding `spec.md`/`plan.md` files and do not change
campaign rules beyond the campaign-001 contract already specified.

| ID | Decision | Rationale |
|---|---|---|
| D-19 | Implement the first campaign run detail view for `001-the-rise-of-red-skull`. | Campaign 001 has complete source data and is the anchor campaign. |
| D-20 | Wire the `Entrar` action through `onEnterRun` to an in-memory application state, provide an explicit `Volver` action, and introduce no router. | Preserves D-04, keeps navigation state ephemeral, and avoids inventing URL semantics. |
| D-21 | Include Expert current HP, printed-HP lookup, ending-HP capture, and carry-over in the first slice. | These are common campaign rules and affect the stored run; deferring them would require a breaking data correction later. |
| D-22 | Persist `Notas de campaña` as optional run data, capped at 2000 characters, and preserve it in duplication and backup flows. | The field is defined by campaign 001 FR-41; keeping it in the run avoids a parallel storage path. |
| D-23 | Defer the campaign-001 upgrade, ally, obligation, and scenario-data drafts to a later feature. | The common progress flow, Expert defeat, and notes deliver a usable vertical slice without reinterpreting detailed campaign mechanics. |
| D-24 | Deliver the full deferred campaign-001 scope in feature 006: catalogs, additive data contract, drafts, allies, obligations, scenario data and reversion. | A single additive feature keeps the campaign-001 contract coherent and avoids several partial migrations of the same persisted shape. |
| D-25 | Store explicit draft state on the run; a skip is not the same as a pending turn. | The campaign rules distinguish an unresolved turn from a deliberate skip, and the UI must not infer one from the other. |
| D-26 | Restore obligation HP before capturing ending HP. | Ending HP is the post-resolution value; restoring afterwards would persist an incorrect carry-over value. |
| D-27 | Apply the full FR-34 cascade, including forced reversion of later completed scenarios. | Partial cascades leave later scenarios `SUCCESSFUL` while their prerequisites no longer hold. |
| D-28 | Legacy runs render placeholders and defaults without write-back. | Prevents a read of an old run from silently mutating persisted data during schema evolution. |
| D-29 | Use a single development preview page; D-20 in-memory production navigation remains in force. | Gives one place to inspect the full flow without introducing a router or changing production navigation. |
| D-30 | Use two fresh full-flow demos instead of run-creation and intermediate-state fixtures. | Fresh demos exercise the real persistence path end to end; static fixtures hide integration defects. |
| D-31 | Validation and save messages use an `aria-live` region instead of a native dialog or console-only output. | Keeps feedback accessible and non-blocking while remaining consistent with the application shell. |
| D-32 | Run selection previews keep their in-memory fixtures; only the two run detail demos use real persistence. | Read-only previews do not need a persisted run, and limiting writes to the demos keeps the dev store predictable. |
