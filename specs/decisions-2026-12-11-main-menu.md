# Developer Decisions — 2026-12-11 (Feature 021)

This log records the decisions that define feature 021, the main menu. They are incorporated
into `specs/021-main-menu/spec.md` and preserve the in-memory navigation contract of D-04 and
D-20 (no router, no URL deep links, no browser history entries).

| ID | Decision | Rationale |
|---|---|---|
| D-95 | The application gains a main menu as its new root view, preceding the campaign selection. The player lands on `Inicio` after a reload, the campaign selection gains a shell back control to the menu, and the navigation trail starts at `Inicio`. | The campaign list should not double as the root once the application has more than one top-level section. A single root keeps the hierarchy predictable without introducing a router. |
| D-96 | The main menu presents three action cards in the order `Mis partidas`, `Estadísticas`, `Campañas`. Only `Campañas` is navigable in this iteration; it opens the existing campaign selection unchanged. | The order matches the developer's priority: the player's runs and statistics are the primary daily entry points, while the campaign catalog remains the path to start a run. |
| D-97 | `Mis partidas` and `Estadísticas` are rendered as disabled cards with a visible and accessible `Próximamente` state and no destination. They stay reachable by keyboard so assistive technology can perceive their state, and they cannot be enabled without a specification that defines their destination. | Showing the future sections keeps the menu stable, while disabling them prevents a missing feature from looking broken and avoids inventing content before its spec exists. |
| D-98 | Spec 020 is amended as part of this feature: the trail root becomes `Inicio`, the campaign selection gains a back control, the main menu has none, and reloading lands on the main menu. | Leaving the navigation shell contract at `Campañas` as root would contradict the new hierarchy and produce two incompatible specifications. |
