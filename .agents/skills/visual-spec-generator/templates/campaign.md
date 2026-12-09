<!-- spec-meta
{"campaignId":"NNN","document":"visual_spec"}
-->

# {Campaign Name} — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`data-spec-generator/templates/campaign.md`).
>
> Location: `specs/campaigns/{NNN}-{name}/visual_spec.md`

## 1. Context

[Campaign whose visual identity is being extracted. Source(s) consulted
(physical sheet, art, PDF). Referenced data spec:
`specs/campaigns/{NNN}-{name}/data_spec.md`.
Brief paragraph on the overall mood of the campaign: epic, dark, vibrant,
melancholic, etc.]

## 2. Visual Identity

### Mood and Tone

[1–2 sentence description of the visual atmosphere: what the campaign conveys.
E.g.: "Epic and militaristic tone, with warm colors evoking 1940s war
propaganda."]

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#XXXXXX` | [Primary element: headers, primary buttons] | [Where it appears on the sheet] |
| `campaign-secondary` | `#XXXXXX` | [Secondary elements: borders, dividers] | [Reference] |
| `campaign-accent` | `#XXXXXX` | [Accents: badges, highlighted icons, highlights] | [Reference] |
| `campaign-surface` | `#XXXXXX` | [Card/panel backgrounds] | [Reference] |
| `campaign-background` | `#XXXXXX` | [General app background for this campaign] | [Reference] |
| `campaign-text` | `#XXXXXX` | [Primary text over campaign-* backgrounds] | [Reference] |

> If the physical sheet does not provide enough colors, mark
> `[NEEDS CLARIFICATION: what color for X]` instead of inventing.

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `{Font Name}` | 700, 900 | Campaign titles, scenario names |
| Body | `{Font Name}` | 400, 500 | Descriptive text, campaign narrative |
| Utility | `{Font Name}` | 400, 600 | Labels, badges, player data, notes |

> Prefer Google Fonts when possible. Include the import URL if applicable.
> Justify the choice based on the campaign's mood.

### Iconography and Visual Elements

[Description of campaign-specific visual elements: icons, patterns, decorative
borders, etc. If the sheet has specific art that should influence the UI,
document it here.]

## 3. Design Tokens

> `:root` CSS custom properties block. Copy directly when implementing.

```css
/* Tokens CSS — {Campaign} campaign tokens (CSS custom properties) */
:root {
  /* Campaign */
  --campaign-primary: #XXXXXX;       /* [description: headers, primary buttons] */
  --campaign-secondary: #XXXXXX;     /* [description: borders, dividers] */
  --campaign-accent: #XXXXXX;        /* [description: badges, highlights] */
  --campaign-surface: #XXXXXX;       /* [description: card/panel backgrounds] */
  --campaign-background: #XXXXXX;    /* [description: campaign app background] */
  --campaign-text: #XXXXXX;          /* [description: text over the above] */

  /* Typography */
  --font-display: '{Font Name}', serif/sans-serif;     /* campaign titles, scenario names */
  --font-body: '{Font Name}', serif/sans-serif;        /* descriptive text */
  --font-mono: '{Font Name}', monospace/sans-serif;    /* labels, badges, notes */

  /* Radii / Shadows: only if this campaign defines them */
  --campaign-radius: 0.5rem;                                     /* [justification] */
  --campaign-shadow: 0 4px 12px rgba(XX, XX, XX, 0.15);          /* [justification] */
}
```

> Each value must be briefly justified. If a token does not apply to this
> campaign, omit it (do not include with a default value).

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual
> appearance. Reference the data spec instead of duplicating info. ASCII
> wireframes for key screens.

### Campaign Header

```
┌──────────────────────────────────────┐
│  [icon]  CAMPAIGN NAME              │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

[Describe: background colors, typography, borders, shadows. Status badges:
`En curso` = `var(--color-info)`, `Completada` = `var(--color-success)`,
`Abandonada` = `var(--color-danger)`, `Derrotada` (LOST) = `var(--color-danger)`.]

### Scenario Cards

[ASCII wireframe + visual description. Colors, borders, states
(default, locked, completed, in-progress).]

### Player Table

[How each player's info looks: name, hero, aspect, HP if applicable.
Colors per aspect if the campaign distinguishes them.]

### [Campaign-Specific Component]

[If the data spec defines unique components for this campaign (progress bars,
medallions, maps, etc.), specify their appearance here.]

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--campaign-surface)` | `var(--campaign-text)` | `var(--campaign-secondary)` | — |
| Hover | `var(--campaign-primary)` (10%) | — | `var(--campaign-primary)` | Subtle overlay |
| Completed (Completada) | `var(--color-success)` (10%) | `var(--color-success)` | `var(--color-success)` | — |
| Abandoned (Abandonada) | `var(--color-danger)` (10%) | `var(--color-danger)` | `var(--color-danger)` | — |
| Lost (Derrotada) | `var(--color-danger)` | `var(--color-white)` | `var(--color-danger)` | — |
| Locked | `var(--color-gray-100)` | `var(--color-gray-400)` | `var(--color-gray-200)` | 60% opacity |

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- Design tokens complete and valid (correct CSS syntax).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.

### Open Questions

- [NEEDS CLARIFICATION] <question>

---

## Appendix (optional)

[Any auxiliary reference: physical sheet screenshots, extracted palettes,
links to reference art.]
