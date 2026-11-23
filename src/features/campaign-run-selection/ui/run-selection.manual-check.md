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

## Feature 003 visual checks

- [ ] An active campaign (for example `001`) shows its themed header: campaign gradient, display font, accent border and low-opacity watermark.
- [ ] An unknown or out-of-scope campaign (`101`, `999`) shows the neutral base header with no watermark.
- [ ] The supplied optional `campaignName` and `coverUrl` render in the themed header; omitting them hides the header without affecting the run list.
- [ ] Each run card shows the status pill `En curso`, `Completada`, `Abandonada` or `Derrotada` with the correct theme color; `Abandonada` uses the muted gray token.
- [ ] Aspect chips use the official global colors and the Spanish labels; a run without heroes shows the muted `Sin héroes asignados` placeholder.
- [ ] `Entrar` is visually primary, while `Duplicar` and `Eliminar` are quieter and never look like navigation.
- [ ] The themed `.modal-overlay` / `.modal-content` shell keeps the confirmation readable and scrollable on a 360 px viewport. Note: 002 still injects the synchronous native confirmation; app-level wiring of a themed dialog is future work.
- [ ] Keyboard focus is visible on controls, all touch targets are at least 44 × 44 px, and shimmer/hover/transition motion stops under `prefers-reduced-motion: reduce`.
- [ ] Load and action errors differ visually: load failures use the danger accent, duplicate/delete failures use the warning accent.
