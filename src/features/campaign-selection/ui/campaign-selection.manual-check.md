# Manual verification checklist — Campaign selection

Scope: 001 non-functional requirements and the visual contract boundary with feature 003.
Automated tests cover catalog loading, active-scope filtering, ordering, card data, selection
and retry behavior; this checklist covers responsive layout and details that need a human judge.

## Mobile viewport (360 px wide)

- [ ] The campaign grid uses one column and shows no horizontal scrolling.
- [ ] Each card keeps its cover slot, campaign name and optional description without clipping.
- [ ] Cards remain selectable when the cover asset is absent and the name placeholder is shown.
- [ ] Card touch targets are at least 44 × 44 px.
- [ ] The retry button in the load-error state is fully visible and tappable.

## Responsive breakpoints

- [ ] Between 640 px and 1023 px the grid uses two columns.
- [ ] At 1024 px and wider the grid uses four columns.
- [ ] Card order stays `001`, `002`, `003`, `004`, `005`, `006`, `007`, `008`, `010` at every width.

## Loading, empty and error states

- [ ] While the static catalog loads, three skeleton placeholders appear and no cards do.
- [ ] With no active campaigns, `No hay campañas disponibles.` appears and no grid does.
- [ ] A failed load shows `No se pudo cargar las campañas.` with `Reintentar`; retry recovers on the same screen.

## Catalog and interaction scenarios

- [ ] Only the nine active campaigns appear; 009+102 and 101 are absent.
- [ ] Spanish campaign names match the static catalog exactly, including `Próxima Evolución` and `No temeré ningún mal`.
- [ ] A card selection invokes the run-selection boundary for that campaign; refresh still returns to campaign selection (D-04).
- [ ] No campaign creation, editing, deletion, search or filtering control is exposed.

## Feature 003 visual checks

- [ ] The campaign grid uses the neutral base theme; no `data-campaign` attribute is present on the screen root.
- [ ] Cover images and cover placeholders share the same 1:1 aspect slot, so a missing asset does not shift the grid.
- [ ] Each missing cover shows the deterministic campaign-color gradient and the Spanish campaign name.
- [ ] Keyboard focus is visible on every card and on the retry button; mouse hover does not leave a sticky ring.
- [ ] Skeleton shimmer and card hover transitions stop completely when `prefers-reduced-motion: reduce` is active.
- [ ] The campaign-specific display font stacks are declared; if the identity font is unavailable, the fallback stack remains readable (font assets are not bundled yet).
