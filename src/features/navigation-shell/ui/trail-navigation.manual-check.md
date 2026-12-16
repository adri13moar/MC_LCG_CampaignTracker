# Manual verification checklist — Trail navigation

Scope: feature 027, the activatable trail navigation that replaces the `Volver` back control in
the navigation shell (F027-FR-001–F027-FR-022). This record covers the feature 027 manual browser,
keyboard and assistive-technology pass performed on 2026-12-16 with Chrome DevTools against the
local development server.

## Runtime browser verification (2026-12-16)

- [x] Chrome DevTools at 320x800 (mobile), 768x1024 and desktop: the trail wraps to 3 lines on run
      creation (4 levels), every activatable level measures 44x44 CSS px,
      `document.scrollWidth === innerWidth` at every width, and the sticky header stays at the top
      while a 1760px run detail scrolls.
- [x] In Chrome at desktop and 320x800, activatable trail levels render as bordered card-surface
      buttons, 44 px high, wrapped to 3 lines on run creation, with no horizontal overflow.

## Keyboard and assistive technology (2026-12-16)

- [x] Keyboard Enter and Space on trail buttons changed the view and moved focus into
      `[data-role="view-content"]`.
- [x] A focused trail button shows the primary focus ring (solid 1.6px, `#3B82F6`).
- [x] The accessibility snapshot exposes `navigation "Ruta de navegación"`, the current level text
      and a polite status region.

## Reload and URL (2026-12-16)

- [x] Reloading from run creation and direct jumps from a run detail returned to the main menu;
      `location.href` remained the origin path throughout.
