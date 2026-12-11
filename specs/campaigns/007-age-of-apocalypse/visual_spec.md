<!-- spec-meta
{"campaignId":"007","document":"visual_spec"}
-->

# The Age of Apocalypse — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/007-age-of-apocalypse/data_spec.md`).

## 1. Context

**Campaign:** The Age of Apocalypse ("La Era de Apocalipsis"). Dystopian future,
ancient Egyptian motifs, mutants vs humans. Villains: Apocalypse, The Horsemen,
Mister Sinister, Dark Beast, Magneto (antagonist). Visual inspiration drawn from
Egyptian architecture, ruins, deserts, dystopian aesthetic. Emotional response:
desolation, survival, battle for existence.

**Sources consulted:** Physical sheet `.sources/data/campaigns/007-age-of-apocalypse/campaign-sheet_es.pdf`.
**Data spec reference:** `specs/campaigns/007-age-of-apocalypse/data_spec.md`.

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Desolate dystopian grandeur: deep midnight blues meet ancient gold accents on
a landscape of ruins and sand. The palette balances Egyptian opocalyptic power
with the bleakness of a world on the brink of extinction.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#1A3A5F` | Main color | Dominant color of the sheet |
| `campaign-secondary` | `#C2B280` | Arena, deserts | Sandy tones of the sheet |
| `campaign-accent` | `#DAA520` | Egyptian accents, premium | Golds of the sheet |
| `campaign-surface` | `#141E2E` | Cards | Surfaces of the sheet |
| `campaign-background` | `#0A0F18` | App-wide background | Dark background of the sheet |
| `campaign-text` | `#E0E8F0` | Main text | Light text of the sheet |
| `--color-success` | `#2D5A27` | Victory | — |
| `--color-danger` | `#8B0000` | Defeat | — |
| `--color-warning` | `#DAA520` | Warnings | — |
| `--color-info` | `#1A3A5F` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--apocalypse-blue-dark` | `#0F1F35` | Borders, shadows | — |
| `--desolation-gray` | `#4A4A4A` | Ruins, desolation | — |
| `--blood-red` | `#8B0000` | Danger | — |
| `--surface-elevated` | `#1E2E40` | Modals | — |
| `--surface-border` | `#2A3A50` | Borders | — |
| `--text-secondary` | `#8899AA` | Secondary text | — |
| `--text-muted` | `#556677` | Disabled text | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Cinzel Decorative` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

- **Cinzel Decorative:** Ornamental serif, evoking ancient Egypt and Apocalypse’s power.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric data.

### Iconography and Visual Elements

**Egyptian Hieroglyph Border:** Decorative border with stylized hieroglyph
motifs that appears in the header and main sections, evoking Apocalypse’s Egyptian aesthetic.

**Implementation:**
- **Header:** SVG with a semitransparent hieroglyph pattern
- **Borders:** Decorative lines in Egyptian style

## 3. Design Tokens

```css
/* Campaign tokens — The Age of Apocalypse (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #1A3A5F;
  --campaign-secondary: #C2B280;
  --campaign-accent: #DAA520;
  --campaign-surface: #141E2E;
  --campaign-background: #0A0F18;
  --campaign-text: #E0E8F0;

  /* Apocalypse */
  --apocalypse-blue: #1A3A5F;
  --apocalypse-blue-dark: #0F1F35;

  /* Egyptian / Sand */
  --egyptian-gold: #DAA520;
  --sand-beige: #C2B280;

  /* Desolation */
  --desolation-gray: #4A4A4A;

  /* Blood */
  --blood-red: #8B0000;

  /* Semantic */
  --color-success: #2D5A27;
  --color-danger: #8B0000;
  --color-warning: #DAA520;
  --color-info: #1A3A5F;

  /* Surfaces */
  --surface-base: #0A0F18;
  --surface-card: #141E2E;
  --surface-elevated: #1E2E40;
  --surface-border: #2A3A50;

  /* Text */
  --text-primary: #E0E8F0;
  --text-secondary: #8899AA;
  --text-muted: #556677;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Cinzel Decorative', Georgia, serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.5);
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
│  [icon]  THE AGE OF APOCALYPSE       │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

- Background: `var(--campaign-background)` (`#0A0F18`).
- Title in Cinzel Decorative display, color `var(--campaign-text)`.
- Status badge: `En curso` = `--color-info`; `Completada` = `--color-success`;
  `Abandonada` = `--color-gray-600`; `LOST` = `--color-danger` (Derrotada).

### Scenario Cards / Timeline

```
┌──────────────────────────────────────┐
│  SCENARIO 1                          │ ← var(--font-display) 700, var(--campaign-text)
│  Side Mission: [ Assigned ▾ ]       │ ← var(--font-mono) 400, var(--campaign-secondary)
│  Estado: Completado                  │
├──────────────────────────────────────┤
│  SCENARIO 2                          │
│  Side Mission: [ ▾ ]                │
│  Estado: En curso                    │
└──────────────────────────────────────┘
```

- Card background: `var(--campaign-surface)` (`#141E2E`), border `--surface-border` (`#2A3A50`).
- Completed scenarios: green tint overlay, `--color-success` badge.
- Locked scenarios: `var(--surface-card)` background, 60% opacity.
- Campaign-specific: Side mission assignment dropdown per scenario (data spec field
  `sideMissions[i].assignedScenario`). Side mission defeat/no-defeat checkboxes.

### Side Missions Table

Five side missions displayed as a structured table matching the physical campaign log.
Each row: mission name, assigned scenario (dropdown), defeated checkbox,
not-defeated checkbox. Mutually exclusive checkboxes for defeat status.

### Overseers Tracker

Five Overseers (Mister Sinister, Shadow King, Abyss, Sugar Man,
Mikhail Rasputin) shown as a checklist with defeat status toggles.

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

| CSS Token | CSS Usage |
|-----------|----------------|
| `--apocalypse-blue` | `color: var(--apocalypse-blue); background-color: var(--apocalypse-blue);` |
| `--egyptian-gold` | `color: var(--egyptian-gold); background-color: var(--egyptian-gold);` |
| `--sand-beige` | `color: var(--sand-beige); background-color: var(--sand-beige);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--font-display` | `font-family: var(--font-display);` |
