# Developer Decisions — 2026-11-23 (Feature 005)

This log records the decisions that open feature 005. They are incorporated into
`specs/005-campaign-run-detail/spec.md` and do not modify campaign rules.

| ID | Decision | Rationale |
|---|---|---|
| D-19 | Implement the first campaign run detail view for `001-the-rise-of-red-skull`. | Campaign 001 has complete source data and is the anchor campaign. |
| D-20 | Wire the `Entrar` action through `onEnterRun` to an in-memory application state, provide an explicit `Volver` action, and introduce no router. | Preserves D-04, keeps navigation state ephemeral, and avoids inventing URL semantics. |
| D-21 | Include Expert current HP, printed-HP lookup, ending-HP capture, and carry-over in the first slice. | These are common campaign rules and affect the stored run; deferring them would require a breaking data correction later. |
| D-22 | Persist `Notas de campaña` as optional run data, capped at 2000 characters, and preserve it in duplication and backup flows. | The field is defined by campaign 001 FR-41; keeping it in the run avoids a parallel storage path. |
| D-23 | Defer the campaign-001 upgrade, ally, obligation, and scenario-data drafts to a later feature. | The common progress flow, Expert defeat, and notes deliver a usable vertical slice without reinterpreting detailed campaign mechanics. |
