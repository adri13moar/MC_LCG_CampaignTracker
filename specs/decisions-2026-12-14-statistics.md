# Developer Decisions — 2026-12-14 (Feature 023)

This log records the decisions that define feature 023, `Estadísticas`. They are incorporated
into `specs/023-statistics/spec.md` and keep the in-memory navigation contract of D-04 and D-20.

| ID | Decision | Rationale |
|---|---|---|
| D-104 | The `Estadísticas` entry reserved by the main menu becomes available; every main-menu entry now has a destination and the `Próximamente` state disappears. | The last reserved section must become a real destination for the menu contract to be complete. |
| D-105 | The dashboard covers the whole stored history; there is no time range and no filter. | A first read-only overview stays simple and cheap; date ranges can be added later if the history grows. |
| D-106 | The panel contains global figures, a per-campaign run-status table, player-count/hero/aspect/difficulty tables and the five latest started runs. | These sections answer the overall, comparative and configuration questions with data the run already stores. |
| D-107 | The completion rate is completed divided by completed plus abandoned plus lost, rounded to a whole percentage, and shown as `—` when no run is closed. | Runs in progress are not outcomes; excluding them keeps the rate meaningful and the empty case explicit. |
| D-108 | Sections are tables and lists with fixed orders; there are no charts and no sorting controls. | Tables are accessible, dependency-free and verifiable; fixed orders avoid adding interaction to a read-only view. |
| D-109 | Recent activity lists the five runs with the latest start dates, ordered descending with the run identifier as tie-breaker. | Start date is the only reliable timestamp stored for every run and keeps the section deterministic. |
