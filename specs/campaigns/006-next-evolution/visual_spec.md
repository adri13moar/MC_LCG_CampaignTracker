<!-- spec-meta
{"campaignId":"006","document":"visual_spec"}
-->

# NEXT Evolution — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/006-next-evolution/data_spec.md`).

## 1. Context

**Campaign:** NEXT Evolution (La Próxima Evolución). X-Force, Cable, futuristic tech,
temporal warfare, evolution. Villains: Mojo, The Brood, The Master Mold, The Sentinels,
The Phalanx. Visual inspiration drawn from Cable's tech aesthetic: metal, circuits,
futuristic military. Emotional response: tactical, technological, temporal urgency.

**Sources consulted:** Physical sheet `.sources/data/campaigns/006-next-evolution/campaign-sheet_es.pdf` (image-only).
**Data spec reference:** `specs/campaigns/006-next-evolution/data_spec.md`.

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Futuristic military-tech atmosphere: dark metallic surfaces with circuit-board accents.
The palette evokes Cable's temporal technology — cold silvers and blacks warmed by
strategic gold highlights, conveying urgency and precision.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#1A1A1A` | Main background, dark base | Main background of the sheet |
| `campaign-secondary` | `#B0B0B0` | Tech accents, data | Accents of the sheet |
| `campaign-accent` | `#DAA520` | Cable accents, premium | Golden details of the sheet |
| `campaign-surface` | `#181818` | Cards | Surfaces of the sheet |
| `campaign-background` | `#0D0D0D` | Main app background | Dark background of the sheet |
| `campaign-text` | `#E0E0E0` | Primary text | Light text of the sheet |
| `--color-success` | `#4A7A4A` | Victoria, sistemas activos | — |
| `--color-danger` | `#8B0000` | Peligro, acción | — |
| `--color-warning` | `#DAA520` | Warnings | — |
| `--color-info` | `#B0B0B0` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--xforce-black-light` | `#2A2A2A` | Elevated surfaces | — |
| `--surface-elevated` | `#252525` | Modals | — |
| `--surface-border` | `#353535` | Borders | — |
| `--text-secondary` | `#909090` | Secondary text | — |
| `--text-muted` | `#606060` | Disabled text | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Orbitron` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

- **Orbitron:** Geometric, futuristic, evoking military technology and Cable.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric and tactical data.

### Iconography and Visual Elements

**Circuit Board Pattern:** Subtle tech circuit pattern that appears as a background in
main sections, evoking the cybernetic nature of Cable and X-Force.

**Implementation:**
- **Header:** SVG with semitransparent circuit lines
- **Borders:** Circuit lines as border decoration

## 3. Design Tokens

```css
/* Campaign tokens — NEXT Evolution (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #1A1A1A;
  --campaign-secondary: #B0B0B0;
  --campaign-accent: #DAA520;
  --campaign-surface: #181818;
  --campaign-background: #0D0D0D;
  --campaign-text: #E0E0E0;

  /* X-Force */
  --xforce-black: #1A1A1A;
  --xforce-black-light: #2A2A2A;

  /* Tech / Cable */
  --tech-silver: #B0B0B0;
  --cable-gold: #DAA520;

  /* Tactical */
  --tactical-green: #4A7A4A;

  /* Semantic */
  --color-success: #4A7A4A;
  --color-danger: #8B0000;
  --color-warning: #DAA520;
  --color-info: #B0B0B0;

  /* Surfaces */
  --surface-base: #0D0D0D;
  --surface-card: #181818;
  --surface-elevated: #252525;
  --surface-border: #353535;

  /* Text */
  --text-primary: #E0E0E0;
  --text-secondary: #909090;
  --text-muted: #606060;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Orbitron', 'Arial Black', sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.6);
  --shadow-glow-silver: 0 0 12px rgba(176, 176, 176, 0.4);
  --shadow-glow-gold: 0 0 12px rgba(218, 165, 32, 0.4);
}
```

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual appearance.
> Reference the data spec instead of duplicating info. Base component styles
> (buttons, cards, badges, forms, tables, modals) defined in
> `specs/campaigns/visual_spec.md`.

### Campaign Header

```
┌──────────────────────────────────────┐
│  [icon]  NEXT EVOLUTION              │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

- Background: `var(--campaign-background)` (`#0D0D0D`).
- Title in Orbitron display, color `var(--campaign-text)`.
- Status badge: `En curso` = `--color-info`; `Completada` = `--color-success`;
  `Abandonada` = `--color-gray-600`; `LOST` = `--color-danger` (Derrotada).

### Scenario Cards / Timeline

```
┌──────────────────────────────────────┐
│  SCENARIO 1                          │ ← var(--font-display) 700, var(--campaign-text)
│  Marauders Defeated: [ ][ ][ ][ ]   │ ← var(--font-mono) 400, var(--campaign-secondary)
│  Estado: Completado                  │
├──────────────────────────────────────┤
│  SCENARIO 2                          │
│  Marauder: [ Randomized ▾ ]         │
│  Estado: En curso                    │
└──────────────────────────────────────┘
```

- Card background: `var(--campaign-surface)` (`#181818`), border `--surface-border` (`#353535`).
- Completed scenarios: green tint overlay, `--color-success` badge.
- Locked scenarios: `var(--surface-card)` background, 60% opacity.
- Campaign-specific: Marauder selection dropdown in Scenario 2; Hope Summers HP
  tracker in Scenarios 3–4 (data spec fields `hopeSummersDamageScenario3`
  and `hopeSummersDamageScenario4`).

### Player Table

Standard table layout per shared visual spec. Columns: Player number, Hero name,
Aspect, HP (if Expert). Row hover: subtle highlight with `var(--campaign-primary)` at 10% opacity.

### Player Side Schemes

Six fixed side schemes displayed as a compact checklist. Each entry shows:
scheme name (derived from `schemeKey` via UI lookup), assigned scenario number,
and achievement status (checkbox). Achieved schemes receive a `--color-success`
tint.

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--campaign-surface)` | `var(--campaign-text)` | `var(--campaign-secondary)` | — |
| Hover | `var(--campaign-primary)` (10%) | — | `var(--campaign-primary)` | Subtle overlay |
| En curso | `var(--color-info)` (light) | `var(--color-info)` | `var(--color-info)` | — |
| Completada | `var(--color-success)` (light) | `var(--color-success)` | `var(--color-success)` | — |
| Abandonada | `var(--color-gray-600)` (light) | `var(--color-gray-600)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (light) | `var(--color-danger)` | `var(--color-danger)` | — |
| Locked | `var(--surface-card)` | `var(--text-muted)` | `var(--surface-border)` | 60% opacity |

### Responsive Behavior

- Touch targets: minimum 44px × 44px.
- Mobile (`< 640px`): single-column layout, stacked cards.
- Tablet (`640px–1023px`): two-column grid for scenario cards.
- Desktop (`≥ 1024px`): full layout with sidebar.

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- Complete and valid CSS design tokens (CSS custom properties).
- All data spec components have visual specification.
- WCAG AA contrast verified.
- Key screen wireframes present.

### Open Questions

None known.

---

## Appendix

| Token CSS | CSS Usage |
|-----------|----------------|
| `--xforce-black` | `background-color: var(--xforce-black);` |
| `--tech-silver` | `color: var(--tech-silver); background-color: var(--tech-silver);` |
| `--cable-gold` | `color: var(--cable-gold); background-color: var(--cable-gold);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--font-display` | `font-family: var(--font-display);` |
