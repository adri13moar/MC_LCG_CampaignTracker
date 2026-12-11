# Developer Decisions — 2026-12-11 (Feature 020)

This log records the decisions that define feature 020, the navigation shell. They are
incorporated into `specs/020-navigation-shell/spec.md` and preserve the in-memory navigation
contract of D-04 and D-20 (no router, no URL deep links, no browser history entries).

| ID | Decision | Rationale |
|---|---|---|
| D-90 | The application gains a persistent navigation shell composed of a back control and a read-only trail (`Campañas › <campaign name> › Partida`). The trail levels are not interactive and the URL is never modified. | The run list has no return path today, and the only way out of a run detail sits below the notes and scenario list. A visible hierarchy fixes both without reopening the no-router decision. |
| D-91 | Every view change moves keyboard focus to the deterministic start of the new view and announces the current trail to assistive technology. | Replacing the whole view discards focus onto the document body, which loses the player's position. Focus plus an announcement restores orientation without new navigation state. |
| D-92 | The return control is available in every non-root view state, including loading, empty, error, not-found, unsupported and inconsistent. Run creation keeps its existing `Cancelar` action as its return control and gets no second control. | No state may trap the player. Creation already exposes an explicit exit, so duplicating it would add a redundant control rather than a new capability. |
| D-93 | Returning to a previously visited screen shows it at the top with its default sort. Navigation state is not retained beyond the active view. | Restoring scroll and sort would add per-view memory that the in-memory navigation model does not otherwise have. Predictable reset matches the existing screen factories. |
| D-94 | The shell back control is the only return control on run detail. The existing bottom action row keeps only the status actions (`Abandonar` or `Reabrir`) and no longer duplicates `Volver`. | Scenario reversion already has its own per-scenario controls (`Reabrir escenario`, `Revertir a pendiente`); the bottom button was navigation, and keeping it beside status actions invites misreads and forces a full scroll to leave. |
