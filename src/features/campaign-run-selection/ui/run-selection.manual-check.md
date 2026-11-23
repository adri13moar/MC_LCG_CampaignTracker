# Manual verification checklist — Campaign run selection

Scope: 002 non-functional requirements and the visual contract boundary with feature 003.
Automated tests cover filtering, sorting, action state and retry behavior; this checklist
covers visual and interaction details that need a human judge.

## Mobile viewport (360 px wide)

- [ ] The run list stays in a single column and shows no horizontal scrolling.
- [ ] Each run card shows the ISO start date, player count, `Normal` or `Experto` difficulty, hero names and aspect chips without clipping.
- [ ] The sort field selector, direction toggle and `Nueva partida` button keep separate touch targets of at least 44 × 44 px.
- [ ] Card actions `Entrar`, `Duplicar` and `Eliminar` are visually distinct and do not overlap (D-13).
- [ ] The deletion confirmation stays fully visible and scrollable, including the generic backup warning.

## Loading, empty and error states

- [ ] While the list loads, skeleton placeholders are visible and no stale cards remain.
- [ ] With no runs for the campaign, `Aún no hay partidas` and `Nueva partida` are visible and no cards appear.
- [ ] A failed load shows `No se pudo cargar las partidas.` with `Reintentar`; retry recovers on the same screen.
- [ ] A failed duplication shows `No se pudo duplicar la partida. Inténtalo de nuevo.` with `Reintentar` and retries that same duplication.
- [ ] A failed deletion shows `No se pudo eliminar la partida. Inténtalo de nuevo.` with `Reintentar` and re-asks confirmation before retrying.

## Interaction scenarios

- [ ] A campaign with runs from several campaigns displays only its own runs.
- [ ] The sort field defaults to `Fecha` and the direction to `Descendente`; changing either reorders the cards without a visible reload.
- [ ] `Nueva partida` in both the toolbar and the empty state triggers the new-run boundary; this screen persists nothing by itself.
- [ ] Duplicating creates a new run with today's date and preserves all other data; the list refreshes and the duplicate is visible.
- [ ] Deleting after the backup-only recovery warning removes the run; deleting the last run shows the empty state without navigation.
- [ ] Only `Entrar` navigates; the card body, `Duplicar` and `Eliminar` never navigate.
