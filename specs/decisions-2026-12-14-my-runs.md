# Developer Decisions — 2026-12-14 (Feature 022)

This log records the decisions that define feature 022, `Mis partidas`. They are incorporated
into `specs/022-my-runs/spec.md` and keep the in-memory navigation contract of D-04 and D-20.

| ID | Decision | Rationale |
|---|---|---|
| D-99 | The `Mis partidas` entry reserved by the main menu becomes available and opens a cross-campaign list of every stored run. | The per-campaign list cannot answer the most frequent question once the player has several campaigns: which run do I continue? |
| D-100 | The list is flat, ordered by start date descending, with the run identifier ascending as the tie-breaker and the campaign name on every card. | One predictable order keeps the view simple and avoids a second sorting UI; the campaign name supplies the context that grouping would otherwise provide. |
| D-101 | Two single-select filters, `Estado` and `Campaña`, combine with AND and default to `Todas`; the campaign options are limited to campaigns that have runs. | Two native selects are the smallest control set that satisfies the request and stay usable on mobile and with assistive technology. |
| D-102 | Each card shows campaign name, status, start date, player count, hero names, aspects and campaign difficulty, reusing the per-campaign placeholders and status labels. | Reusing the existing summary avoids inventing a second card vocabulary and lets the player recognise a run before entering it. |
| D-103 | Opening a run from this view keeps the spec 020 return path: the shell back control returns to that campaign's run list and shows the campaign-based trail. | The origin of the entry is not part of the hierarchy contract; reusing the existing return target avoids adding navigation state and keeps one back behaviour. |
