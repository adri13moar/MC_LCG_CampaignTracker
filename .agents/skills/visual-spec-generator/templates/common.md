# {Feature Name} — Visual Specification

> **Common** base template for the `visual-spec-generator` skill. Specifies the
> **visual identity** of a feature or domain: mood, palette, typography, design
> tokens, and component appearance. Relies on the shared theme
> `specs/campaigns/visual_spec.md` (base tokens for the whole project), which this spec
> extends/overrides. Does not specify functionality (that goes in
> `functional-spec-generator`) nor data (that goes in `data-spec-generator`).
> Derived templates (`campaign.md`, `menu.md`, `options.md`, ...) extend this
> structure with content specific to their feature type.

## 1. Context

[Define the feature/domain whose visual identity is being extracted. Source(s)
consulted (physical sheet, art, branding, reference). Shared base:
`specs/campaigns/visual_spec.md`. Brief paragraph on the overall mood: epic, dark,
vibrant, melancholic, etc.]

## 2. Visual Identity

### Mood and Tone

[1–2 sentence description of the visual atmosphere: what it conveys. E.g.: "Epic
and militaristic tone, with warm colors evoking 1940s propaganda."]

### Color Palette

| Token | Hex | Usage | Source Reference |
|---|---|---|---|
| `{feature}-primary` | `#XXXXXX` | [Primary element: headers, primary buttons] | [Where it appears in the source] |
| `{feature}-secondary` | `#XXXXXX` | [Secondary elements: borders, dividers] | [Reference] |
| `{feature}-accent` | `#XXXXXX` | [Accents: badges, highlighted icons, highlights] | [Reference] |
| `{feature}-surface` | `#XXXXXX` | [Card/panel backgrounds] | [Reference] |
| `{feature}-background` | `#XXXXXX` | [General app background] | [Reference] |
| `{feature}-text` | `#XXXXXX` | [Primary text over {feature}-* backgrounds] | [Reference] |

> If the source does not provide enough colors, mark
> `[NEEDS CLARIFICATION: what color for X]` instead of inventing.

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `{Font Name}` | 700, 900 | Feature titles |
| Body | `{Font Name}` | 400, 500 | Descriptive text |
| Utility | `{Font Name}` | 400, 600 | Labels, badges, data, notes |

> Prefer Google Fonts when possible. Include the import URL if applicable.
> Justify the choice based on the feature's mood.

### Iconography and Visual Elements

[Description of specific visual elements: icons, patterns, decorative borders,
support illustration, etc. Document the art/reference that should influence the
UI.]

## 3. Design Tokens

> `:root` CSS custom properties block. Copy directly when implementing.
> Use the `{feature}` prefix for the feature-specific tokens.

```css
/* Tokens CSS — {Feature} tokens (CSS custom properties) */
:root {
  /* {feature} */
  --{feature}-primary: #XXXXXX;        /* [description: headers, primary buttons] */
  --{feature}-secondary: #XXXXXX;      /* [description: borders, dividers] */
  --{feature}-accent: #XXXXXX;         /* [description: badges, highlights] */
  --{feature}-surface: #XXXXXX;        /* [description: card/panel backgrounds] */
  --{feature}-background: #XXXXXX;     /* [description: app background] */
  --{feature}-text: #XXXXXX;           /* [description: text over the above] */

  /* Typography */
  --{feature}-font-display: '{Font Name}', serif/sans-serif;      /* [weights: 700, 900] */
  --{feature}-font-body: '{Font Name}', serif/sans-serif;         /* [weights: 400, 500] */
  --{feature}-font-mono: '{Font Name}', monospace/sans-serif;     /* [weights: 400, 600] */

  /* Radii / Shadows: only if this feature defines them */
  --{feature}-radius: 0.5rem;                                    /* [justification] */
  --{feature}-shadow: 0 4px 12px rgba(XX, XX, XX, 0.15);         /* [justification] */
}
```

> Each value must be briefly justified. If a token does not apply to this
> feature, omit it (do not include with a default value). Do not duplicate
> tokens already defined in `specs/campaigns/visual_spec.md`.

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual
> appearance. Reference the data spec instead of duplicating info. ASCII
> wireframes for key screens.

### {Main Component / Screen}

```
┌──────────────────────────────────────┐
│  [icon]  FEATURE NAME               │ ← var(--{feature}-font-display) 700, var(--{feature}-text)
│           Subtitle                   │ ← var(--{feature}-font-mono) 400, var(--{feature}-secondary)
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

[Describe: background colors, typography, borders, shadows. States: default,
hover, active, disabled.]

### Other Components

[ASCII wireframe + visual description. Colors, borders, shadows, states.]

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--{feature}-surface)` | `var(--{feature}-text)` | `var(--{feature}-secondary)` | — |
| Hover | `var(--{feature}-primary)` (10%) | — | `var(--{feature}-primary)` | Subtle overlay |
| Active | `var(--{feature}-accent)` | `var(--color-white)` | `var(--{feature}-accent)` | — |
| Disabled | `var(--color-gray-100)` | `var(--color-gray-400)` | `var(--color-gray-200)` | 60% opacity |

## 5. Closure

### Completion Criteria

- Palette extracted from source and approved by the user.
- Design tokens complete and valid (correct CSS syntax).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Any auxiliary reference: source screenshots, extracted palettes, links to
reference art.]
