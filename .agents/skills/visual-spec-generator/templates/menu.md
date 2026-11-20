# {Feature Name} — Visual Specification (Menu / Navigation)

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual** specification of menus and navigation: the visual identity
> of the sidebar/top bar, drawer, items, and navigation states. Relies on
> `specs/campaigns/visual_spec.md` and may extend the visual identity of a feature
> (e.g. a campaign). Navigation functionality goes in
> `functional-spec-generator/templates/menu.md` and data goes in
> `data-spec-generator/templates/menu.md`.

## 1. Context

[Define the menu/navigation to specify, its screens, and the feature whose
visual identity it inherits (if applicable).]

## 2. Visual Identity

### Mood and Tone

[Menu atmosphere: ordered, minimalistic, immersive, etc.]

### Color Palette

| Token | Hex | Usage | Reference |
|---|---|---|---|
| `nav-background` | `#XXXXXX` | [Bar/drawer background] | [Reference] |
| `nav-item` | `#XXXXXX` | [Default item background] | [Reference] |
| `nav-item-active` | `#XXXXXX` | [Selected/active item] | [Reference] |
| `nav-text` | `#XXXXXX` | [Navigation text] | [Reference] |

> If the menu inherits colors from the feature (e.g. campaign), refer to that
> visual-spec instead of duplicating them.

### Typography and Iconography

[Role of typography in items (utility/display), and icon usage according to
the item `type` from the data spec (`SECTION`/`LINK`/`ACTION`).]

## 3. Design Tokens

> `:root` CSS custom properties block. Only navigation-specific tokens; the rest
> goes in the feature's visual-spec or in `specs/campaigns/visual_spec.md`.

```css
:root {
  /* Navigation */
  --nav-background: #XXXXXX;
  --nav-item: #XXXXXX;
  --nav-item-active: #XXXXXX;
  --nav-text: #XXXXXX;
}
```

## 4. Layout and Components

### Navigation Bar / Drawer

```
┌─────────────┬──────────────────────────┐
│ [logo]      │  Current View            │
│ ─────────   │                          │
│ ▸ Section A │                          │
│   Sub A1    │                          │
│   Sub A2    │                          │
│   Section B │                          │
│   Section C │                          │
└─────────────┴──────────────────────────┘
```

[Describe: desktop layout (fixed sidebar) vs. mobile (drawer/bottom nav), width,
collapse, item order according to the data spec hierarchy.]

### Menu Items

| State | Background | Text | Icon | Notes |
|---|---|---|---|---|
| Default | `var(--nav-item)` | `var(--nav-text)` | default | — |
| Hover | `var(--nav-item-active)` (10%) | `var(--nav-text)` | default | Subtle overlay |
| Active | `var(--nav-item-active)` | `var(--color-white)` | filled | Position indicator |
| Disabled | `var(--color-gray-100)` | `var(--color-gray-400)` | muted | 60% opacity |

[Specify the current location indicator (e.g. breadcrumb, left sidebar bar,
active background). Minimum touch targets 44px for mobile.]

## 5. Closure

### Completion Criteria

- All data spec items have appearance defined (by type and state).
- Active/hover/disabled states documented.
- Responsiveness (desktop vs. mobile) covered.
- WCAG AA contrast verified.

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Auxiliary references.]
