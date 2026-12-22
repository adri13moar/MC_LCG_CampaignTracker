<!-- spec-meta
{"campaignId":"005","document":"visual_spec"}
-->

# Mutant Genesis — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/005-mutant-genesis/data_spec.md`).

## 1. Context

**Campaign:** Mutant Genesis (Génesis Mutante)
**Main villains:** Sabretooth, The Brotherhood, Bolivar Trask, Master Mold, Magneto
**Themes:** X-Men, mutant rights, Cerebro, future/past, team
**Visual inspiration:** X-Men blue/gold, Cerebro tech, red danger, futuristic aesthetic
**Emotional response:** Heroism, teamwork, threat to humanity, hope

**Style references:**
- X-Men blue palette with gold accents
- Cerebro iconography (tech brain)
- Futuristic aesthetic with danger elements
- X-Men elements (logos, uniforms)

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Heroic and technological, with a futuristic aesthetic and Cerebro elements. X-Men blue/gold palette that evokes teamwork and hope in the face of the threat.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--xmen-blue` | `#1E3A5F` | Main colour, headers | — |
| `--xmen-blue-light` | `#2E5A8F` | Hover states | — |
| `--xmen-blue-dark` | `#0F1F35` | Borders, shadows | — |
| `--mutant-gold` | `#FFD700` | Accents, premium elements | — |
| `--mutant-gold-light` | `#FFE44D` | Gold hover | — |
| `--cerebro-silver` | `#C0C0C0` | Tech, data | — |
| `--danger-red` | `#FF4444` | Danger, alerts | — |
| `--color-success` | `#2D7A27` | Victoria | — |
| `--color-danger` | `#FF4444` | Defeat | — |
| `--color-warning` | `#FFD700` | Warnings | — |
| `--color-info` | `#1E3A5F` | Information | — |
| `--surface-base` | `#0A1020` | Page background | — |
| `--surface-card` | `#141E30` | Cards | — |
| `--surface-elevated` | `#1E2E45` | Modals | — |
| `--surface-border` | `#2A3A50` | Borders | — |
| `--text-primary` | `#E0E8F0` | Primary text | — |
| `--text-secondary` | `#8899AA` | Secondary text | — |
| `--text-muted` | `#556677` | Disabled text | — |
| `--text-on-accent` | `#FFFFFF` | Text over coloured backgrounds | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Rajdhani` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

**Rationale:**
- **Rajdhani:** Geometric, futuristic, modern. Evokes Cerebro technology and X-Men aesthetics.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric data.

**Type Scale:**

| Token | Size | Weight | Usage |
|---|---|---|---|
| `--text-display` | `2.5rem` | `700` | Campaign title |
| `--text-h1` | `1.75rem` | `600` | Section titles |
| `--text-h2` | `1.25rem` | `600` | Subsections |
| `--text-body` | `1rem` | `400` | Body text |
| `--text-body-sm` | `0.875rem` | `400` | Labels |
| `--text-caption` | `0.75rem` | `400` | Captions, footnotes |
| `--text-mono` | `0.875rem` | `500` | Data |

### Iconography and Visual Elements

A stylised representation of the Cerebro interface (tech brain with energy waves) that appears as a decorative icon and as a subtle background visual element.

**Implementation:**
- **Header:** Semitransparent Cerebro SVG
- **Future Past Section:** Energy waves as a decorative border
- **Animation:** Subtle pulse on the Cerebro icon

## 3. Design Tokens

```css
/* Campaign tokens — Mutant Genesis (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* X-Men */
  --xmen-blue: #1E3A5F;
  --xmen-blue-light: #2E5A8F;
  --xmen-blue-dark: #0F1F35;

  /* Mutant */
  --mutant-gold: #FFD700;
  --mutant-gold-light: #FFE44D;

  /* Cerebro */
  --cerebro-silver: #C0C0C0;

  /* Danger */
  --danger-red: #FF4444;

  /* Semantic */
  --color-success: #2D7A27;
  --color-danger: #FF4444;
  --color-warning: #FFD700;
  --color-info: #1E3A5F;

  /* Surfaces */
  --surface-base: #0A1020;
  --surface-card: #141E30;
  --surface-elevated: #1E2E45;
  --surface-border: #2A3A50;

  /* Text */
  --text-primary: #E0E8F0;
  --text-secondary: #8899AA;
  --text-muted: #556677;
  --text-on-accent: #FFFFFF;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Rajdhani', Arial, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* Font Sizes */
  --text-display: 2.5rem;   /* line-height 1.1, weight 700 */
  --text-h1: 1.75rem;       /* line-height 1.2, weight 600 */
  --text-h2: 1.25rem;       /* line-height 1.3, weight 600 */
  --text-body: 1rem;        /* line-height 1.5, weight 400 */
  --text-body-sm: 0.875rem; /* line-height 1.5, weight 400 */
  --text-caption: 0.75rem;  /* line-height 1.4, weight 400 */
  --text-mono: 0.875rem;    /* line-height 1.4, weight 500 */

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.5);
  --shadow-elevated: 0 8px 24px rgba(0, 0, 0, 0.6);
  --shadow-glow-blue: 0 0 12px rgba(30, 58, 95, 0.5);
  --shadow-glow-gold: 0 0 12px rgba(255, 215, 0, 0.4);

  /* === Animations === */
  --animation-cerebro-pulse: cerebro-pulse 2s ease-in-out infinite;
}

@keyframes cerebro-pulse {
  0%, 100% { box-shadow: 0 0 8px rgba(192, 192, 192, 0.3); }
  50% { box-shadow: 0 0 16px rgba(192, 192, 192, 0.6); }
}
```

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual appearance. Reference the data spec instead of duplicating info.

### Campaign Header

```
┌─────────────────────────────────────────────────────────┐
│ ◉ Fondo: linear-gradient(var(--surface-base), var(--xmen-blue-dark))        │
│                                                   │
│  MUTANT GENESIS                                     │
│  Fuente: var(--font-display) (Rajdhani), var(--text-display)    │
│                                                   │
│  ▓▓ Borde inferior: 2px solid var(--mutant-gold) ▓▓      │
└─────────────────────────────────────────────────────┘
```

### Scenario Cards / Timeline

```
┌───────────────┐
│  ◉ 1          │  ← Número de escenario
│  Sabretooth   │  ← Nombre del villain
│  ──────────── │
│  ● Completado │  → Borde izquierdo verde
│  ○ Pendiente  │  → Borde izquierdo muted
│  ◐ En curso   │  → Borde izquierdo blue
└───────────────┘
```

### Player Table

```
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Wolverine                      │
│  HP: ●●●●●●●●●● 10/10         │  ← var(--font-mono)
├─────────────────────────────────┤
│  [Contenido según spec de datos]│
│                                 │
│  ▓▓ Borde con tech sutil ▓▓    │
└─────────────────────────────────┘
```

### Role Selector

```
┌─────────────────────────────────┐
│  Rol: [Dropdown]                │
│  Aspectos asociados:            │
│  Agresividad + Liderazgo        │  ← var(--text-secondary)
│                                 │
│  ▓▓ Highlight si hay duplicados ▓▓ │
│  ▓▓ var(--danger-red)              ▓▓ │
└─────────────────────────────────┘
```

### Role Upgrades Grid

```
┌─────────────────────────────────────────────────────┐
│         │ Esc. 1    │ Esc. 2    │ Esc. 3    │ Esc. 4  │
│ Player 1│ [Dropdown]│ [Dropdown]│ [Dropdown]│ [Dropdown]│
│ Player 2│ [Dropdown]│ [Dropdown]│ [Dropdown]│ [Dropdown]│
└─────────────────────────────────────────────────────┘
```

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--surface-card)` | `var(--text-primary)` | `var(--surface-border)` | — |
| Hover | `var(--xmen-blue)` (10%) | — | `var(--xmen-blue)` | Subtle overlay |
| En curso | `var(--color-info)` (light) | `var(--color-info)` | `var(--color-info)` | — |
| Completada | `var(--color-success)` (light) | `var(--color-success)` | `var(--color-success)` | — |
| Abandonada | `var(--color-gray-600)` (light) | `var(--color-gray-600)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (light) | `var(--color-danger)` | `var(--color-danger)` | Derrotada (terminal) |
| Locked | `var(--surface-card)` | `var(--text-muted)` | `var(--surface-border)` | 60% opacity |

### Responsive Behavior

| Breakpoint | Layout |
|---|---|
| `< 640px` (Mobile) | Single column, horizontal-scroll timeline, stacked grid |
| `640px - 1024px` (Tablet) | 2 columns for player cards |
| `> 1024px` (Desktop) | Full layout with grid |

**Touch Targets:**
- **Minimum:** 44px x 44px
- **Role Upgrades Grid:** Horizontal scroll on mobile

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- Complete and valid CSS design tokens (CSS custom properties).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.

### Open Questions

- Add official Marvel Champions visual assets once they become available.

---

## Appendix

### Token-to-CSS Usage Mapping

| Token CSS | CSS Usage |
|---|---|
| `--xmen-blue` | `color: var(--xmen-blue); background-color: var(--xmen-blue); border-color: var(--xmen-blue);` |
| `--mutant-gold` | `color: var(--mutant-gold); background-color: var(--mutant-gold); border-color: var(--mutant-gold);` |
| `--cerebro-silver` | `color: var(--cerebro-silver); background-color: var(--cerebro-silver);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--font-display` | `font-family: var(--font-display);` |

---

## Step-1 Scenario Instructions (D-197)

The campaign 005 scenario success modal step 1 renders native `fieldset`/`legend` groups with a
helper paragraph (`[data-role="scenario-instruction"]`) after each legend: the side-scheme defeat
record, per-player role upgrades, `Júbilo está en juego`, `Júbilo retirada de la campaña`,
`Aliados capturados` and `Aliados retirados de la campaña`. It reuses the shared
`--text-secondary` / `--text-sm` instruction style and the `scenario-success-dialog.css`
fieldset/legend rules; no new tokens or components are introduced.
