<!-- spec-meta
{"campaignId":"003","document":"visual_spec"}
-->

# The Mad Titan's Shadow — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/003-the-mad-titans-shadow/data_spec.md`).

## 1. Context

**Campaign:** The Mad Titan's Shadow ("La Sombra del Titán Loco")
**Main villains:** Ebony Maw, Proxima Midnight, Corvus Glaive, Cull Obsidian, Thanos
**Themes:** Thanos, Gemas del Infinito, cosmic threat, fate, balance
**Visual inspiration:** Guantelete del Infinito, dark nebulae, cosmic power, regal and ominous aesthetic
**Emotional response:** Overwhelming power, inevitable fate, threat on a universal scale

**Style references:**
- Dark palette with gem accents (the colour of each Infinity Gem)
- Infinity Gauntlet iconography
- "Mad titan" aesthetic - overwhelming power, balance
- Elements of the Black Order (secondary villains)

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Ominous and regal, with an aesthetic of cosmic power and inevitable fate. The Infinity Gems colours bring a glint over a dark background of universal void.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--titan-purple` | `#6B2D8B` | Main colour, headers, power accents | — |
| `--titan-purple-light` | `#8B3DAB` | Hover states, active highlights | — |
| `--titan-purple-dark` | `#4A1A6B` | Borders, shadows, subtle emphasis | — |
| `--infinity-gold` | `#FFD700` | Infinity Gems, premium elements | — |
| `--infinity-gold-light` | `#FFE44D` | Hover of golden elements | — |
| `--titan-black` | `#0D0D0D` | Deep black, main backgrounds | — |
| `--titan-steel` | `#4A4A4A` | Steel grey, secondary borders | — |
| `--soul-orange` | `#FF6B35` | Soul Stone, soul accents | — |
| `--reality-red` | `#DC143C` | Reality Stone, reality accents | — |
| `--power-purple` | `#9B30FF` | Power Stone, power accents | — |
| `--mind-yellow` | `#FFD700` | Mind Stone (same as infinity-gold) | — |
| `--space-blue` | `#00BFFF` | Space Stone, space accents | — |
| `--time-green` | `#00FF7F` | Time Stone, time accents | — |
| `--reality-orange` | `#FF8C00` | Reality Stone (alternate), alternative accents | — |
| `--color-success` | `#2D5A27` | Victory, completed scenario | — |
| `--color-danger` | `#DC143C` | Defeat, critical alerts | — |
| `--color-warning` | `#FFD700` | Warnings, "En curso" state | — |
| `--color-info` | `#00BFFF` | Neutral information | — |
| `--color-primary` | `#6B2D8B` | Shared primary: buttons, links, focus rings | — |
| `--color-primary-hover` | `#8B3DAB` | Shared primary hover | — |
| `--color-danger-hover` | `#B01030` | Shared danger hover | — |
| `--color-warning-hover` | `#E6C200` | Shared warning hover | — |
| `--text-on-primary` | `#FFFFFF` | Text over primary backgrounds | — |
| `--surface-base` | `#0A0A0F` | Page background (cosmic void) | — |
| `--surface-card` | `#151520` | Cards, content sections | — |
| `--surface-elevated` | `#202030` | Modals, dropdowns, overlays | — |
| `--surface-border` | `#303040` | Section borders, dividers | — |
| `--surface-input` | `#1B1B28` | Shared input backgrounds | — |
| `--surface-header` | `#12121C` | Shared table/column headers | — |
| `--surface-hover` | `#1E1E2E` | Shared row/card hover | — |
| `--text-primary` | `#E8E0F0` | Primary text, high contrast | — |
| `--text-secondary` | `#9585A5` | Secondary text, labels (WCAG AA on `#202030`) | — |
| `--text-muted` | `#605070` | Disabled text, hints | — |
| `--text-on-accent` | `#FFFFFF` | Text over coloured backgrounds | — |
| `--icon-color` | `#9585A5` | Shared icons (select chevron, carets) | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Cinzel` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

**Rationale:**
- **Cinzel:** Elegant, regal serif, evokes ancient power and fate. Ideal for campaign titles with a cosmic titan theme.
- **Inter:** Clean, legible on mobile, excellent for data and forms.
- **JetBrains Mono:** Clear for numbers and technical data.

**Type Scale:**

| Token | Size | Weight | Line-Height | Usage |
|---|---|---|---|---|
| `--text-display` | `2.5rem` (40px) | `700` | `1.1` | Campaign title |
| `--text-h1` | `1.75rem` (28px) | `600` | `1.2` | Main section titles |
| `--text-h2` | `1.25rem` (20px) | `600` | `1.3` | Subsections, card titles |
| `--text-h3` | `1.125rem` (18px) | `500` | `1.4` | Smaller titles |
| `--text-body` | `1rem` (16px) | `400` | `1.5` | Body text |
| `--text-body-sm` | `0.875rem` (14px) | `400` | `1.5` | Secondary text, labels |
| `--text-caption` | `0.75rem` (12px) | `400` | `1.4` | Footnotes, hints |
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Numeric data, counters |

### Iconography and Visual Elements

A stylised representation of the Infinity Gauntlet with the 6 gems, appearing as a decorative icon next to the campaign title and as a recurring visual element.

**Implementation:**
- **Header:** Semitransparent SVG positioned to the right of the title
- **Scenario Completed:** Checkmark inside a gem
- **Infinity Stones Track:** Decorative individual gems in their real colours (no interaction; see section)

**Appearance:**
1. Campaign Header: gauntlet icon on the right
2. Completed scenario: glowing gem
3. Infinity Stones Track: 6 decorative gems (no interaction)

## 3. Design Tokens (CSS Custom Properties)

```css
/* Campaign tokens — The Mad Titan's Shadow (CSS custom properties, native CSS only)
   Scoped per the shared contract (specs/campaigns/visual_spec.md §7): only this
   campaign's theme is in effect while its view is mounted.
   The semantic tokens below are mapped onto the campaign palette so shared
   components (buttons, inputs, tables, headers) inherit the 003 identity. */
:root[data-campaign="003"] {
  /* === Color Palette === */

  /* Titan */
  --titan-purple: #6B2D8B;
  --titan-purple-light: #8B3DAB;
  --titan-purple-dark: #4A1A6B;
  --titan-black: #0D0D0D;
  --titan-steel: #4A4A4A;

  /* Infinity */
  --infinity-gold: #FFD700;
  --infinity-gold-light: #FFE44D;

  /* Infinity Gems */
  --soul-orange: #FF6B35;
  --reality-red: #DC143C;
  --power-purple: #9B30FF;
  --mind-yellow: #FFD700;
  --space-blue: #00BFFF;
  --time-green: #00FF7F;
  --reality-orange: #FF8C00;

  /* Semantic */
  --color-primary: #6B2D8B;
  --color-primary-hover: #8B3DAB;
  --color-danger-hover: #B01030;
  --color-warning-hover: #E6C200;
  --text-on-primary: #FFFFFF;
  --color-success: #2D5A27;
  --color-danger: #DC143C;
  --color-warning: #FFD700;
  --color-info: #00BFFF;

  /* Surfaces */
  --surface-base: #0A0A0F;
  --surface-card: #151520;
  --surface-elevated: #202030;
  --surface-border: #303040;
  --surface-input: #1B1B28;
  --surface-header: #12121C;
  --surface-hover: #1E1E2E;

  /* Text */
  --text-primary: #E8E0F0;
  --text-secondary: #9585A5;
  --text-muted: #605070;
  --text-on-accent: #FFFFFF;

  /* Icons */
  --icon-color: #9585A5;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Cinzel', Georgia, serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* Font Sizes */
  --text-display: 2.5rem;
  --text-h1: 1.75rem;
  --text-h2: 1.25rem;
  --text-h3: 1.125rem;
  --text-body: 1rem;
  --text-body-sm: 0.875rem;
  --text-caption: 0.75rem;
  --text-mono: 0.875rem;

  /* Font Weights */
  --weight-regular: 400;
  --weight-medium: 500;
  --weight-semibold: 600;
  --weight-bold: 700;

  /* Line Heights */
  --leading-tight: 1.1;
  --leading-snug: 1.2;
  --leading-normal: 1.5;
  --leading-relaxed: 1.4;

  /* === Spacing === */
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-campaign-header: 2rem;
  --space-section-gap: 1.5rem;
  --space-card-padding: 1rem;
  --space-card-gap: 0.75rem;

  /* === Border Radii === */
  --radius-card: 0.5rem;
  --radius-badge: 0.25rem;
  --radius-button: 0.375rem;

  /* === Border Widths === */
  --border-width-card: 1px;
  --border-width-card-accent: 3px;
  --border-width-section: 2px;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.5);
  --shadow-elevated: 0 8px 24px rgba(0, 0, 0, 0.6);
  --shadow-glow-purple: 0 0 12px rgba(107, 45, 139, 0.5);
  --shadow-glow-gold: 0 0 12px rgba(255, 215, 0, 0.4);

  /* === Animations === */
  --animation-pulse-glow: pulse-glow 2s ease-in-out infinite;
  --animation-gem-pulse: gem-pulse 3s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 8px rgba(107, 45, 139, 0.3); }
  50% { box-shadow: 0 0 16px rgba(107, 45, 139, 0.6); }
}

@keyframes gem-pulse {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.3); }
}
```

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual appearance. Reference the data spec instead of duplicating info.

### Campaign Header

```
Estilo: Gradiente oscuro con púrpura de poder
┌─────────────────────────────────────────────────────────┐
│ ◆ Fondo: linear-gradient(var(--titan-black), var(--titan-purple-dark)) │
│                                                   │
│  THE MAD TITAN'S SHADOW                            │
│  Fuente: var(--font-display) (Cinzel), var(--text-display) │
│  (con text-shadow púrpura sutil)                  │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │ En       │  │ Inicio:  │  │ Normal   │      │
│  │ Progreso │  │ 15/01/24 │  │          │      │
│  │ (var(--infinity-gold)) │  │ (var(--text-secondary)) │ │ (var(--color-info)) │
│  └──────────┘  └──────────┘  └──────────┘      │
│                                                   │
│  ▓▓ Borde inferior: 2px solid var(--infinity-gold) ▓▓│
└─────────────────────────────────────────────────────┘
```

### Infinity Stones Track

Decorative: the 6 Infinity Gems are shown with their colours as a visual
motif, **but they are not interactive checkboxes nor do they store any data**
(developer decision 2026-09-19: there is no gem tracker in any
campaign; the only gem-possession datum in the game is `hasPowerGemControl`
in Galaxy's Most Wanted, scenario 4).

```
┌─────────────────────────────────────────────────────┐
│  ◆ Soul    ◆ Reality   ◆ Power                      │
│  (orange)  (red)       (purple)                      │
│                                                   │
│  ◆ Mind    ◆ Space     ◆ Time                       │
│  (gold)    (blue)      (green)                       │
│                                                   │
│  Puramente informativo: sin checkbox, sin estado.   │
└─────────────────────────────────────────────────────┘
```

Static row, no interaction: gem colours defined in the Design Tokens
(`--infinity-gold` and the remaining per-gem values). Native CSS only (no utility classes).

### Scenario Cards / Timeline

```
┌───────────────┐
│  ◆ 1          │  ← Número con forma de gema
│  Ebony Maw    │  ← Nombre del villain
│  ──────────── │
│  ● Completado │  → Borde izquierdo: var(--color-success)
│  ○ Pendiente  │  → Borde izquierdo: var(--text-muted)
│  ◐ En curso   │  → Borde izquierdo: var(--titan-purple)
└───────────────┘
```

### Player Table

```
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Captain Marvel                 │  ← var(--font-display), var(--text-h2)
│  Liderazgo                      │  ← var(--font-body)
│  HP: ●●●●●●●●●● 10/10         │  ← var(--font-mono)
├─────────────────────────────────┤
│  [Contenido según spec de datos]│
└─────────────────────────────────┘
```

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--surface-card)` | `var(--text-primary)` | `var(--surface-border)` | — |
| Hover | `var(--titan-purple)` (10% opacity) | — | `var(--titan-purple)` | Subtle overlay |
| En curso | `var(--color-warning)` (light) | `var(--color-warning)` | `var(--color-warning)` | — |
| Completada | `var(--color-success)` (light) | `var(--color-success)` | `var(--color-success)` | — |
| Abandonada | `var(--color-gray-600)` (light) | `var(--color-gray-600)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (light) | `var(--color-danger)` | `var(--color-danger)` | — |
| Locked | `var(--surface-card)` | `var(--text-muted)` | `var(--surface-border)` | 60% opacity |

### Responsive Behavior

| Breakpoint | Layout |
|---|---|
| `< 640px` (Mobile) | Single column, horizontal-scroll timeline, decorative Infinity Stones in a 2-column grid |
| `640px - 1024px` (Tablet) | 2 columns for player cards |
| `> 1024px` (Desktop) | Full layout, decorative Infinity Stones in the sidebar |

**Touch Targets:**
- **Minimum:** 44px x 44px
- **Infinity Stones:** decorative, no interaction (no touch target applies)
- **Scenario cards:** 44px minimum height

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- Complete and valid CSS design tokens (CSS custom properties).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.
- Tokens are declared under `:root[data-campaign="003"]` and the shared semantic tokens (`--color-primary`, `--surface-input`, `--surface-header`, `--surface-hover`, `--text-on-primary`, `--icon-color`) are mapped, so shared components render the 003 identity and no other campaign inherits it.

### Open Questions

- Add official Marvel Champions visual assets once they become available.

---

## Appendix

### Token-to-CSS Declaration Mapping

| Token CSS | CSS Usage |
|---|---|
| `--titan-purple` | `color: var(--titan-purple); background-color: var(--titan-purple); border-color: var(--titan-purple);` |
| `--infinity-gold` | `color: var(--infinity-gold); background-color: var(--infinity-gold); border-color: var(--infinity-gold);` |
| `--soul-orange` | `color: var(--soul-orange); background-color: var(--soul-orange); border-color: var(--soul-orange);` |
| `--reality-red` | `color: var(--reality-red); background-color: var(--reality-red); border-color: var(--reality-red);` |
| `--power-purple` | `color: var(--power-purple); background-color: var(--power-purple); border-color: var(--power-purple);` |
| `--mind-yellow` | `color: var(--mind-yellow); background-color: var(--mind-yellow); border-color: var(--mind-yellow);` |
| `--space-blue` | `color: var(--space-blue); background-color: var(--space-blue); border-color: var(--space-blue);` |
| `--time-green` | `color: var(--time-green); background-color: var(--time-green); border-color: var(--time-green);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--surface-input` | `background-color: var(--surface-input);` |
| `--surface-header` | `background-color: var(--surface-header);` |
| `--surface-hover` | `background-color: var(--surface-hover);` |
| `--color-primary` | `color: var(--color-primary); background-color: var(--color-primary); border-color: var(--color-primary);` |
| `--color-primary-hover` | `background-color: var(--color-primary-hover);` |
| `--color-danger-hover` | `background-color: var(--color-danger-hover);` |
| `--color-warning-hover` | `background-color: var(--color-warning-hover);` |
| `--text-on-primary` | `color: var(--text-on-primary);` |
| `--icon-color` | `background-color: var(--icon-color);` |
| `--font-display` | `font-family: var(--font-display);` |

## Step-1 Scenario Instructions (D-194)

The campaign 003 scenario success modal step 1 renders a helper paragraph
(`[data-role="scenario-instruction"]`) inside the existing `campaign-003-flags` fieldset, after its
legend, using the shared `--text-secondary` / `--text-sm` style from
`scenario-success-dialog.css`. No new tokens or components are introduced.
