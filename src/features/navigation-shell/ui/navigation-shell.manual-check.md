# Manual verification checklist — Navigation shell

> Superseded by feature 027: the activatable trail replaced the `Volver` back control and the read-only trail. The feature 020 results below are historical and kept unchanged; see `src/features/navigation-shell/ui/trail-navigation.manual-check.md` for the feature 027 pass.

Scope: feature 020, the persistent navigation shell (back control, read-only trail, focus and
announcement on view change). Automated tests cover the trail builder, the shell rendering, the
App return paths, focus, scroll reset, the async repeated-back guard and every detail state. This
checklist records the visual, keyboard and assistive-technology pass that a browser must confirm.

## Automated verification already performed

- [x] `npm run test:ci` — 118 files and 1003 tests passed, including the navigation shell, App,
  run detail and dev harness suites.
- [x] `npm run build` — TypeScript project references and the Vite production build passed.
- [x] `npm run lint` and `npm run lint:tokens` passed; 25 stylesheets use only declared tokens.
- [x] `npm run verify:docs` passed; 12 campaigns are consistent.

## Runtime browser verification (2026-12-11)

Chrome was driven through Chrome DevTools against the local dev server (`http://localhost:5222/`).
Firefox was not tested.

- At 390x844, campaign selection showed the trail `Campañas` and no `Volver` control.
- Selecting campaign `001` showed `Campañas › La Tiranía de Cráneo Rojo` with `Volver` in the
  sticky header.
- `Nueva partida` showed `Campañas › La Tiranía de Cráneo Rojo › Nueva partida`, no `Volver`,
  and kept `Crear partida` and `Cancelar`.
- Creating a run opened the detail with `Campañas › La Tiranía de Cráneo Rojo › Partida`,
  `Volver` in the header and an action row containing only `Abandonar`.
- With the long detail page scrolled to 600 px, the shell stayed at the viewport top
  (`getBoundingClientRect().top === 0`).
- At 768x1024 and 1280x800, `scrollWidth` equalled `clientWidth` and the header stayed at the
  top; no horizontal scrolling appeared at any tested width.
- The shell button inherits the global 44x44 CSS px touch target from
  `src/features/shared-theme/styles/tokens.css`; no local size was added.

## Keyboard and assistive technology

- After every navigation, `document.activeElement` is the `main` content region.
- The polite status region carries the full trail text after each change.
- The accessibility tree exposes `banner` → `navigation "Ruta de navegación"` → focusable
  `main`.
- From the focused content region, `Shift+Tab` reaches `Volver`, and `Enter` returns to the run
  selection and then to the campaign selection.
- A real screen reader was not available: the announcement was verified through the
  accessibility tree and the live region text only.

## Out-of-scope observations

These are pre-existing and not defects of feature 020:

- The run detail `h1` shows the raw run identifier (`001-CAMA-LEADERSHIP-001`) because `App`
  does not pass the campaign name to that screen.
- Campaign covers ship at `public/campaigns/{id}/cover.webp` and render; the placeholder gradient
  remains for missing assets.
