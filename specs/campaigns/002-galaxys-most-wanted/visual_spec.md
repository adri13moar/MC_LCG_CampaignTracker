<!-- spec-meta
{"campaignId":"002","document":"visual_spec"}
-->

# Galaxy's Most Wanted — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/002-galaxys-most-wanted/data_spec.md`).

## 1. Context

**Campaign:** Galaxy's Most Wanted ("Los Más Buscados de la Galaxia")
**Main villains:** Drang, The Collector, Kang, Thanos, Star-Lord (villain)
**Themes:** Deep space, Guardians of the Galaxy, bounty hunting, cosmic artifacts, intergalactic market
**Visual inspiration:** Colorful nebulae, space stations, star maps, retro-futuristic Guardians aesthetic
**Emotional response:** Adventure, discovery, cosmic danger, unrestrained fun

**Style references:**
- Cosmic palette with nebula gradients
- Galactic artifact iconography
- Aesthetic of "most wanted" / bounty poster
- Intergalactic market elements (cards, units)

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Adventurous and cosmic, with a star-map aesthetic and an intergalactic market. Cosmic discovery and danger mixed with unrestrained fun.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--cosmic-blue` | `#0A1628` | Main background, deep space | — |
| `--cosmic-blue-light` | `#1A2A4A` | Elevated surfaces, headers | — |
| `--nebula-purple` | `#4A1A6B` | Primary accents, gradients | — |
| `--nebula-purple-light` | `#6A2A8B` | Hover states, highlights | — |
| `--star-gold` | `#FFD700` | Units, artifacts, premium elements | — |
| `--star-gold-light` | `#FFE44D` | Hover for gold elements | — |
| `--cosmic-teal` | `#00CED1` | Information, data, tech accents | — |
| `--cosmic-teal-dark` | `#008B8B` | Hover for teal | — |
| `--color-success` | `#00C853` | Victory, completed scenario | — |
| `--color-danger` | `#FF1744` | Defeat, critical alerts | — |
| `--color-warning` | `#FFD700` | Warnings, units (same as star-gold) | — |
| `--color-info` | `#00CED1` | Neutral information (same as cosmic-teal) | — |
| `--color-primary` | `#4A1A6B` | Shared primary: buttons, links, focus rings | — |
| `--color-primary-hover` | `#6A2A8B` | Shared primary hover | — |
| `--color-danger-hover` | `#CC1236` | Shared danger hover | — |
| `--color-warning-hover` | `#E6C200` | Shared warning hover | — |
| `--text-on-primary` | `#FFFFFF` | Text over primary backgrounds | — |
| `--surface-base` | `#060D18` | Page background (deep space) | — |
| `--surface-card` | `#0F1A2E` | Cards, container sections | — |
| `--surface-elevated` | `#1A2A4A` | Modals, dropdowns, overlays | — |
| `--surface-border` | `#2A3A5A` | Section borders, dividers | — |
| `--surface-input` | `#0B1424` | Shared input backgrounds | — |
| `--surface-header` | `#121F35` | Shared table/column headers | — |
| `--surface-hover` | `#1E2F4A` | Shared row/card hover | — |
| `--text-primary` | `#E0E8F0` | Primary text, high contrast | — |
| `--text-secondary` | `#8899AA` | Secondary text, labels | — |
| `--text-muted` | `#556677` | Disabled text, hints | — |
| `--text-on-accent` | `#FFFFFF` | Text on colored backgrounds | — |
| `--icon-color` | `#8899AA` | Shared icons (select chevron, carets) | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Orbitron` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

**Rationale:**
- **Orbitron:** Geometric, futuristic, evokes space technology and ship naming. Ideal for campaign titles with a cosmic theme.
- **Inter:** Clean, legible on mobile, excellent for data and forms.
- **JetBrains Mono:** Clear for numbers and technical data, ideal for showing units and counters.

**Type Scale:**

| Token | Size | Weight | Line-Height | Usage |
|---|---|---|---|---|
| `--text-display` | `2.5rem` (40px) | `700` | `1.1` | Campaign title |
| `--text-h1` | `1.75rem` (28px) | `600` | `1.2` | Main section titles |
| `--text-h2` | `1.25rem` (20px) | `600` | `1.3` | Subsections, card titles |
| `--text-h3` | `1.125rem` (18px) | `500` | `1.4` | Minor titles |
| `--text-body` | `1rem` (16px) | `400` | `1.5` | Normal text |
| `--text-body-sm` | `0.875rem` (14px) | `400` | `1.5` | Secondary text, labels |
| `--text-caption` | `0.75rem` (12px) | `400` | `1.4` | Footnotes, hints |
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Numeric data, units |

### Iconography and Visual Elements

A subtle star field (white and gold dots of different sizes and opacities) that appears as background in the header and main sections, evoking a star map or the view from the Milano ship.

**Implementation:**
- **Header:** CSS `radial-gradient` with multiple "star" points positioned randomly
- **Background:** Inline SVG with circles of variable opacity
- **Animation:** Subtle "twinkle" effect on some stars (`star-twinkle`)

**Appearance:**
1. Campaign Header: as an animated background
2. Scenario Timeline: as a subtle background behind the cards
3. Units Overview: as a decorative border

**CSS Reference:**
```css
.star-field {
  background-image:
    radial-gradient(1px 1px at 10% 20%, rgba(255,215,0,0.8), transparent),
    radial-gradient(1px 1px at 30% 60%, rgba(255,255,255,0.6), transparent),
    radial-gradient(2px 2px at 50% 10%, rgba(255,215,0,0.4), transparent),
    radial-gradient(1px 1px at 70% 80%, rgba(255,255,255,0.5), transparent),
    radial-gradient(1px 1px at 90% 40%, rgba(0,206,209,0.6), transparent);
}
```

## 3. Design Tokens (CSS Custom Properties)

```css
/* Campaign tokens — Galaxy's Most Wanted (CSS custom properties, native CSS only)
   Scoped per the shared contract (specs/campaigns/visual_spec.md §7): only this
   campaign's theme is in effect while its view is mounted.
   The shared semantic tokens are mapped onto the campaign palette so shared
   components (buttons, inputs, tables, headers) inherit the 002 identity. */
:root[data-campaign="002"] {
  /* === Color Palette === */

  /* Cosmic */
  --cosmic-blue: #0A1628;
  --cosmic-blue-light: #1A2A4A;
  --cosmic-teal: #00CED1;
  --cosmic-teal-dark: #008B8B;

  /* Nebula */
  --nebula-purple: #4A1A6B;
  --nebula-purple-light: #6A2A8B;
  --nebula-purple-dark: #2E0E4A;

  /* Star */
  --star-gold: #FFD700;
  --star-gold-light: #FFE44D;

  /* Semantic */
  --color-success: #00C853;
  --color-danger: #FF1744;
  --color-warning: #FFD700;
  --color-info: #00CED1;
  --color-primary: #4A1A6B;
  --color-primary-hover: #6A2A8B;
  --color-danger-hover: #CC1236;
  --color-warning-hover: #E6C200;
  --text-on-primary: #FFFFFF;

  /* Surfaces */
  --surface-base: #060D18;
  --surface-card: #0F1A2E;
  --surface-elevated: #1A2A4A;
  --surface-border: #2A3A5A;
  --surface-input: #0B1424;
  --surface-header: #121F35;
  --surface-hover: #1E2F4A;

  /* Text */
  --text-primary: #E0E8F0;
  --text-secondary: #8899AA;
  --text-muted: #556677;
  --text-on-accent: #FFFFFF;

  /* Icons */
  --icon-color: #8899AA;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Orbitron', 'Arial Black', sans-serif;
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
  --shadow-glow-purple: 0 0 12px rgba(74, 26, 107, 0.5);
  --shadow-glow-gold: 0 0 12px rgba(255, 215, 0, 0.4);
  --shadow-glow-teal: 0 0 12px rgba(0, 206, 209, 0.4);

  /* === Backgrounds === */
  --cosmic-gradient: linear-gradient(135deg, #0A1628 0%, #4A1A6B 100%);
  --nebula-gradient: linear-gradient(180deg, #4A1A6B 0%, #0A1628 100%);
  --star-field: radial-gradient(1px 1px at 20px 30px, #FFD700, transparent), radial-gradient(1px 1px at 40px 70px, #FFFFFF, transparent);

  /* === Animations === */
  --animation-pulse-glow: pulse-glow 2s ease-in-out infinite;
  --animation-star-twinkle: star-twinkle 3s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 8px rgba(255, 215, 0, 0.3); }
  50% { box-shadow: 0 0 16px rgba(255, 215, 0, 0.6); }
}

@keyframes star-twinkle {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}
```

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual appearance. Reference the data spec instead of duplicating info.

### Campaign Header

```
Estilo: Gradiente cósmico de fondo con estrellas sutiles
┌─────────────────────────────────────────────────────────┐
│ ★ Fondo: var(--cosmic-gradient) con var(--star-field) │
│                                                   │
│  GALAXY'S MOST WANTED                               │
│  Fuente: var(--font-display), var(--text-display), var(--text-primary) │
│  (con text-shadow para efecto de brillo)           │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │ En       │  │ Inicio:  │  │ Normal   │      │
│  │ Progreso │  │ 15/01/24 │  │          │      │
│  │ (var(--star-gold)) │  │ (var(--text-secondary)) │ │ (var(--color-info)) │
│  └──────────┘  └──────────┘  └──────────┘      │
│                                                   │
│  ▓▓ Borde inferior: 2px solid var(--star-gold) ▓▓│
└─────────────────────────────────────────────────────┘
```

**Layout (CSS):**
```css
.campaign-header {
  background: var(--cosmic-gradient), var(--star-field);
  border-bottom: 2px solid var(--star-gold);
  padding: var(--space-campaign-header);
}
```

### Units Overview Card

```
Estilo: Tarjeta destacada con borde dorado y glow
┌─────────────────────────────────────────────────────┐
│ 💰 CRÉDITOS TOTALES: 13                             │
│    Gastados: 5  │  Disponibles: 8                   │
│                                                   │
│  ▓▓ Borde: 1px solid var(--star-gold) ▓▓         │
│  ▓▓ Shadow: var(--shadow-glow-gold) ▓▓           │
└─────────────────────────────────────────────────────┘
```

**Layout (CSS):**
```css
.units-overview {
  background: var(--surface-card);
  border: var(--border-width-card) solid var(--star-gold);
  box-shadow: var(--shadow-glow-gold);
  border-radius: var(--radius-card);
  padding: var(--space-card-padding);
  font-family: var(--font-mono);
  font-size: var(--text-mono);
}
```

### Scenario Cards / Timeline

```
Estilo: Tarjeta cósmica con indicador de unidades ganadas
┌───────────────┐
│  ★ 1          │  ← Número de escenario (estrella)
│  Drang        │  ← Nombre del villain
│  ──────────── │
│  +5 U         │  ← Unidades ganadas (var(--star-gold))
│  ● Completado │  → Borde izquierdo: var(--color-success)
│  ○ Pendiente  │  → Borde izquierdo: var(--text-muted)
│  ◐ En curso   │  → Borde izquierdo: var(--color-info)
└───────────────┘
```

**Layout (CSS):**
```css
.scenario-card {
  background: var(--surface-card);
  border-left-width: var(--border-width-card-accent);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-md);
}
.scenario-card--completed { border-left-color: var(--color-success); }
.scenario-card--current   { border-left-color: var(--cosmic-teal); }
.scenario-card--pending   { border-left-color: var(--surface-border); }
```

### Player Table

```
Estilo: Tarjeta con header de color de aspecto y sección de mercado
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Star-Lord                      │  ← var(--font-display), var(--text-h2)
│  Agresividad                    │  ← var(--font-body), var(--text-body-sm)
│  HP: ●●●●●●●●●● 10/10         │  ← var(--font-mono)
├─────────────────────────────────┤
│  Unidades: 8  (var(--font-mono), var(--star-gold))│
│  Cartas del Mercado:            │
│  ┌────────────────────────────┐│
│  │ Blaster [3 U] [Eliminar]  ││
│  │ + Añadir Carta             ││
│  └────────────────────────────┘│
└─────────────────────────────────┘
```

**Layout (CSS):**
```css
.player-table {
  background: var(--surface-card);
  border: var(--border-width-card) solid var(--surface-border);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-md);
}
.player-table:hover {
  box-shadow: var(--shadow-lg);
  transition: box-shadow 0.2s ease;
}
```

### Market Card Item

```
Estilo: Fila inline con nombre, costo y botón eliminar
┌────────────────────────────────────────────┐
│  Blaster [3 U]                  [Eliminar] │
│  var(--font-body) var(--text-body)  │  var(--font-mono) var(--star-gold)  │  var(--color-danger)  │
└────────────────────────────────────────────┘
```

### Status Badge

```
Estilo: Badge pill con color semántico y icono ★
┌──────────────┐
│ ★ En curso   │  ← var(--color-warning)
└──────────────┘
┌──────────────┐
│ ★ Completada │  ← var(--color-success)
└──────────────┘
┌──────────────┐
│ ★ Abandonada │  ← var(--color-gray-600)
└──────────────┘
┌──────────────┐
│ ★ Derrotada  │  ← var(--color-danger)
└──────────────┘
```

### Form Elements

**Dropdown (Select):**
```css
.select {
  background: var(--surface-elevated);
  border: var(--border-width-card) solid var(--surface-border);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: var(--text-body);
  border-radius: var(--radius-button);
  padding: var(--space-2) var(--space-3);
}
.select:focus {
  outline: none;
  box-shadow: 0 0 0 2px var(--star-gold);
  border-color: var(--star-gold);
}
```

**Checkbox (Custom) - Artifacts:**
```css
.checkbox {
  appearance: none;
  width: var(--space-4);
  height: var(--space-4);
  border-radius: var(--radius-badge);
  border: var(--border-width-card) solid var(--cosmic-teal);
  background: var(--surface-card);
}
.checkbox:checked {
  background: var(--star-gold);
  border-color: var(--star-gold);
}
.checkbox:focus {
  outline: none;
  box-shadow: 0 0 0 2px var(--nebula-purple);
}
```

**Number Input (Stepper) - Units:**
```css
.stepper {
  background: var(--surface-elevated);
  border: var(--border-width-card) solid var(--surface-border);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: var(--text-mono);
  border-radius: var(--radius-button);
}
```
[-] [  0  ] [+]  ← Layout horizontal

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--surface-card)` | `var(--text-primary)` | `var(--surface-border)` | — |
| Hover | `var(--nebula-purple)` (10% opacity) | — | `var(--nebula-purple)` | Subtle overlay |
| En curso | `var(--color-warning)` (light) | `var(--text-primary)` | `var(--color-warning)` | — |
| Completada | `var(--color-success)` (light) | `var(--text-primary)` | `var(--color-success)` | — |
| Abandonada | `var(--color-gray-600)` (light) | `var(--text-primary)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (light) | `var(--text-primary)` | `var(--color-danger)` | — |
| Locked | `var(--surface-elevated)` | `var(--text-muted)` | `var(--surface-border)` | 60% opacity |

### Responsive Behavior

| Breakpoint | Layout |
|---|---|
| `< 640px` (Mobile) | Single column, timeline with horizontal scroll, units overview on top |
| `640px - 1024px` (Tablet) | 2 columns for player cards, units in sidebar |
| `> 1024px` (Desktop) | Full layout, units and artifacts in right sidebar |

**Touch Targets:**
- **Minimum:** 44px x 44px for interactive buttons
- **Spacing between elements:** 8px minimum
- **Checkboxes (Artifacts):** 44px x 44px touch area
- **"Añadir Carta" Button:** 44px minimum height

**Scroll Behavior:**
- **Scenario Timeline:** `overflow-x: auto` on mobile, flex with `min-width: max-content`
- **Market Cards:** `overflow-y: auto` with max-height on mobile
- **Sticky Header:** `position: sticky; top: 0; z-index: 10`

**Mobile-Specific Adjustments:**

| Element | Mobile | Desktop |
|---|---|---|
| Campaign Header | Vertical stack, simplified gradient | Horizontal, full star-field |
| Units Overview | Full width, compact | Right sidebar |
| Scenario Timeline | Horizontal scroll, 80px cards | Full flex, 120px cards |
| Player Cards | 1 column, stacked market cards | 2-4 columns |
| Artifacts | 2 columns | 4 columns |

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- Complete and valid CSS design tokens (CSS custom properties).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.
- Tokens are declared under `:root[data-campaign="002"]` and the shared semantic tokens (`--color-primary`, hovers, `--text-on-primary`, `--surface-input`, `--surface-header`, `--surface-hover`, `--icon-color`) are mapped, so shared components render the 002 identity and no other campaign inherits it.

### Open Questions

- Add official Marvel Champions visual assets when available.

---

## Appendix

### Token-to-CSS Declaration Mapping

| CSS Token | CSS Usage |
|---|---|
| `--cosmic-blue` | `color: var(--cosmic-blue); background-color: var(--cosmic-blue); border-color: var(--cosmic-blue);` |
| `--nebula-purple` | `color: var(--nebula-purple); background-color: var(--nebula-purple); border-color: var(--nebula-purple);` |
| `--star-gold` | `color: var(--star-gold); background-color: var(--star-gold); border-color: var(--star-gold);` |
| `--cosmic-teal` | `color: var(--cosmic-teal); background-color: var(--cosmic-teal); border-color: var(--cosmic-teal);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--surface-elevated` | `background-color: var(--surface-elevated);` |
| `--surface-input` | `background-color: var(--surface-input);` |
| `--surface-header` | `background-color: var(--surface-header);` |
| `--surface-hover` | `background-color: var(--surface-hover);` |
| `--color-primary` | `color: var(--color-primary); background-color: var(--color-primary); border-color: var(--color-primary);` |
| `--color-primary-hover` | `background-color: var(--color-primary-hover);` |
| `--color-danger-hover` | `background-color: var(--color-danger-hover);` |
| `--color-warning-hover` | `background-color: var(--color-warning-hover);` |
| `--text-on-primary` | `color: var(--text-on-primary);` |
| `--icon-color` | `background-color: var(--icon-color);` |
| `--text-primary` | `color: var(--text-primary);` |
| `--text-secondary` | `color: var(--text-secondary);` |
| `--font-display` | `font-family: var(--font-display);` |
| `--font-body` | `font-family: var(--font-body);` |
| `--font-mono` | `font-family: var(--font-mono);` |

---

## Step-1 Scenario Instructions (D-196)

The campaign 002 scenario success modal step 1 renders native `fieldset`/`legend` groups with a
helper paragraph (`[data-role="scenario-instruction"]`) after each legend: `Unidades conseguidas`
and `Cazador de cabezas badoon` (Scenarios 1–4), `Contadores de Evasión` (Scenario 4) and the
existing `Jugadores eliminados` group (Expert). It reuses the shared `--text-secondary` /
`--text-sm` instruction style and the `scenario-success-dialog.css` fieldset/legend rules; no new
tokens or components are introduced.
