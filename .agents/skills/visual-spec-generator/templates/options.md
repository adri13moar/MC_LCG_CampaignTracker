# {Feature Name} — Visual Specification (Options / Settings)

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual** specification of an options/settings screen: forms,
> toggles, selects, sections, and states. Relies on `specs/campaigns/visual_spec.md`.
> Settings functionality goes in `functional-spec-generator/templates/options.md`
> and data goes in `data-spec-generator/templates/options.md`.

## 1. Context

[Define the settings screen to specify, its sections, and the feature whose
visual identity it inherits (if applicable).]

## 2. Visual Identity

### Mood and Tone

[Settings screen atmosphere: clean, technical, minimalistic, etc.]

### Color Palette

| Token | Hex | Usage | Reference |
|---|---|---|---|
| `opt-surface` | `#XXXXXX` | [Settings panel/section background] | [Reference] |
| `opt-border` | `#XXXXXX` | [Grouping borders] | [Reference] |
| `opt-control` | `#XXXXXX` | [Input/toggle base] | [Reference] |
| `opt-text` | `#XXXXXX` | [Labels and values] | [Reference] |

> If the screen inherits colors from the feature, refer to its visual-spec
> instead of duplicating them.

### Typography and Iconography

[Role of typography in labels, values, and subsections; icon usage alongside
settings.]

## 3. Design Tokens

> `:root` CSS custom properties block. Only settings-screen-specific tokens; base
> controls are already in `specs/campaigns/visual_spec.md` (`.input`, `.select`, `.checkbox`).

```css
:root {
  /* Settings */
  --opt-surface: #XXXXXX;
  --opt-border: #XXXXXX;
  --opt-control: #XXXXXX;
  --opt-text: #XXXXXX;
}
```

## 4. Layout and Components

### Settings Screen

```
┌──────────────────────────────────────┐
│  SETTINGS                    [icon]  │ ← var(--font-display) 700
├──────────────────────────────────────┤
│  Section A                           │
│  ┌────────────────────────────────┐  │
│  │ Label             [ toggle ]   │  │
│  │ Label             [ select ▾ ] │  │
│  └────────────────────────────────┘  │
│  Section B                           │
│  ┌────────────────────────────────┐  │
│  │ Label             [input]      │  │
│  └────────────────────────────────┘  │
└──────────────────────────────────────┘
```

[Describe: section grouping, visual title hierarchy, spacing,
separators, save/apply if applicable.]

### Controls

| Control | Default | Focus | Error | Disabled |
|---|---|---|---|---|
| Input | `var(--opt-control)` | ring `var(--color-primary)` | border `var(--color-danger)` | 60% opacity |
| Toggle | `var(--opt-control)` | — | — | 60% opacity |
| Select | `var(--opt-control)` | ring `var(--color-primary)` | border `var(--color-danger)` | 60% opacity |

[Specify states according to the feature design, without inventing colors: mark
`[NEEDS CLARIFICATION]` if there is no reference.]

## 5. Closure

### Completion Criteria

- All settings from the data spec have a mapped visual control.
- States (default/focus/error/disabled) documented.
- Sections and visual hierarchy covered.
- WCAG AA contrast verified.

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Auxiliary references.]
