<!-- spec-meta
{"campaignId":"004","document":"visual_spec"}
-->

# Sinister Motives — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> CSS custom properties, and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/004-sinister-motives/data_spec.md`).

## 1. Context

**Campaign:** Sinister Motives (Motivos Siniestros)
**Main villains:** Venom, Mysterio, The Sinister Six, Kraven, The Green Goblin
**Themes:** Symbiotes, dark Spider-Man, organic horror, mutate, 双面
**Visual inspiration:** Symbiote inks, organic movement, darkness with flashes of colour, Spider-Verse aesthetic
**Emotional response:** Uneasiness, organic danger, tension, the supernatural mixed with the technological

**Style references:**
- Dark palette with tentacle purple and danger red
- Organic textures, irregular shapes
- "Symbiote" aesthetic - black and white with tendrils
- Spider-Man elements (webs, masks)

> **Pending:** Add official Marvel Champions visual assets once they become available.

## 2. Visual Identity

### Mood and Tone

Unsettling and organic, with a supernatural horror aesthetic mixed with technology. Symbiotes and tendrils over an absolute background, evoking visceral danger.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--symbiote-black` | `#0A0A0A` | Main background, symbiote black | — |
| `--symbiote-white` | `#E0E0E0` | Symbiote accents, eyes | — |
| `--tendril-purple` | `#4B0082` | Tendrils, main accents | — |
| `--tendril-purple-light` | `#6B20A2` | Hover states | — |
| `--blood-red` | `#8B0000` | Danger, Spider-Man, accents | — |
| `--blood-red-light` | `#B22222` | Red hover | — |
| `--venom-blue` | `#1A3A5F` | Venom dark blue | — |
| `--color-success` | `#2D5A27` | Victoria | — |
| `--color-danger` | `#8B0000` | Defeat (same as blood-red) | — |
| `--color-warning` | `#FFD700` | Warnings | — |
| `--color-info` | `#4B0082` | Information (same as tendril-purple) | — |
| `--surface-base` | `#050505` | Page background (absolute black) | — |
| `--surface-card` | `#111111` | Cards | — |
| `--surface-elevated` | `#1A1A1A` | Modals, overlays | — |
| `--surface-border` | `#2A2A2A` | Borders | — |
| `--text-primary` | `#E8E8E8` | Primary text | — |
| `--text-secondary` | `#888888` | Secondary text | — |
| `--text-muted` | `#555555` | Disabled text | — |
| `--text-on-accent` | `#FFFFFF` | Text over coloured backgrounds | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Creepster` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

**Rationale:**
- **Creepster:** Decorative font with an organic/distorted style, evoking the unsettling nature of symbiotes. Only for the main title.
- **Inter:** Clean and legible for the content.
- **JetBrains Mono:** For numeric data.

**Type Scale:**

| Token | Size | Weight | Line-Height | Usage |
|---|---|---|---|---|
| `--text-display` | `2.5rem` (40px) | `700` | `1.1` | Campaign title |
| `--text-h1` | `1.75rem` (28px) | `600` | `1.2` | Section titles |
| `--text-h2` | `1.25rem` (20px) | `600` | `1.3` | Subsections |
| `--text-body` | `1rem` (16px) | `400` | `1.5` | Body text |
| `--text-body-sm` | `0.875rem` (14px) | `400` | `1.5` | Labels |
| `--text-caption` | `0.75rem` (12px) | `400` | `1.4` | Notes |
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Data |

### Iconography and Visual Elements

Organic shapes of symbiote tendrils that appear as subtle decoration on the borders and corners of sections, evoking the living nature of the symbiote.

**Implementation:**
- **Borders:** SVG with curved shapes on the corners of cards
- **Hover:** The tendrils animate slightly (`tendril-pulse`)
- **Background:** Subtle tendril pattern in the header

## 3. Design Tokens (CSS Custom Properties)

```css
/* Sinister Motives campaign tokens — CSS Custom Properties */
:root {
  /* === Color Palette === */

  /* Symbiote */
  --symbiote-black: #0A0A0A;
  --symbiote-white: #E0E0E0;

  /* Tendril */
  --tendril-purple: #4B0082;
  --tendril-purple-light: #6B20A2;
  --tendril-purple-dark: #2E0050;

  /* Blood */
  --blood-red: #8B0000;
  --blood-red-light: #B22222;

  /* Venom */
  --venom-blue: #1A3A5F;

  /* Semantic */
  --color-success: #2D5A27;
  --color-danger: #8B0000;
  --color-warning: #FFD700;
  --color-info: #4B0082;

  /* Surfaces */
  --surface-base: #050505;
  --surface-card: #111111;
  --surface-elevated: #1A1A1A;
  --surface-border: #2A2A2A;

  /* Text */
  --text-primary: #E8E8E8;
  --text-secondary: #888888;
  --text-muted: #555555;
  --text-on-accent: #FFFFFF;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Creepster', Impact, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* Font Sizes */
  --text-display: 2.5rem;
  --text-h1: 1.75rem;
  --text-h2: 1.25rem;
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

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.6);
  --shadow-elevated: 0 8px 24px rgba(0, 0, 0, 0.7);
  --shadow-glow-purple: 0 0 12px rgba(75, 0, 130, 0.5);
  --shadow-glow-red: 0 0 12px rgba(139, 0, 0, 0.4);

  /* === Animations === */
  --animation-tendril-pulse: tendril-pulse 3s ease-in-out infinite;
}

@keyframes tendril-pulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}
```

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual appearance. Reference the data spec instead of duplicating info.

### Campaign Header

```
┌─────────────────────────────────────────────────────────┐
│ ~ Fondo: linear-gradient(var(--symbiote-black), var(--tendril-purple-dark)) │
│                                                   │
│  SINISTER MOTIVES                                   │
│  Fuente: var(--font-display), var(--text-display)  │
│  (con text-shadow púrpura y efecto distorsión)    │
│                                                   │
│  ▓▓ Borde inferior: 2px solid var(--tendril-purple) ▓▓ │
└─────────────────────────────────────────────────────┘
```

**CSS:**
```css
.campaign-header {
  background: linear-gradient(var(--symbiote-black), var(--tendril-purple-dark));
  font-family: var(--font-display);
  font-size: var(--text-display);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  color: var(--text-primary);
  text-shadow: 0 0 8px var(--tendril-purple);
  border-bottom: 2px solid var(--tendril-purple);
}
```

### Scenario Cards / Timeline

```
┌───────────────┐
│  ~ 1          │  ← Número con estilo tendril
│  Venom        │
│  ──────────── │
│  ● Completado │  → Borde izquierdo: var(--color-success)
│  ○ Pendiente  │  → Borde izquierdo: var(--text-muted)
│  ◐ En curso   │  → Borde izquierdo: var(--tendril-purple)
└───────────────┘
```

**CSS:**
```css
.scenario-card {
  background: var(--surface-card);
  border-left: 4px solid var(--surface-border);
  border-radius: 4px;
  padding: 1rem;
}

.scenario-card--completed { border-left-color: var(--color-success); }
.scenario-card--pending   { border-left-color: var(--text-muted); opacity: 0.6; }
.scenario-card--current   { border-left-color: var(--tendril-purple); }

.scenario-card__number {
  font-family: var(--font-mono);
  font-size: var(--text-body-sm);
  color: var(--tendril-purple);
}
```

### Player Table

```
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Spider-Man                     │
│  HP: ●●●●●●●●●● 10/10         │  ← font-mono
├─────────────────────────────────┤
│  [Contenido según spec de datos]│
│                                 │
│  ▓▓ Borde con textura sutil ▓▓ │
└─────────────────────────────────┘
```

**CSS:**
```css
.player-table {
  background: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: 4px;
}

.player-table__header {
  padding: 0.75rem 1rem;
  border-bottom: 1px solid var(--surface-border);
}

.player-table__hp {
  font-family: var(--font-mono);
  font-size: var(--text-mono);
  font-weight: var(--weight-medium);
  color: var(--text-primary);
}
```

### Reputation Track Widget

```
┌──────────────────────────────┐
│  25 ───── ● ─────────────   │  ← Highlighted when reached
│  24 ───── ○ ─────────────   │
│  ...                         │
│  13 ───── ● ─────────────   │  ← Milestone: Osborn Tech + SHIELD upgrade
│  ...                         │
│   1 ───── ● ─────────────   │  ← Milestone: SHIELD Tech + Osborn Tech
│                              │
│  Left: Advantage (rewards)   │
│  Right: Handicap (penalties) │
└──────────────────────────────┘
```

**CSS:**
```css
.reputation-track {
  display: flex;
  flex-direction: column;
  gap: 2px;
  font-family: var(--font-mono);
  font-size: var(--text-caption);
}

.reputation-track__slot {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.25rem 0.5rem;
}

.reputation-track__slot--reached {
  background: rgba(75, 0, 130, 0.15);
}

.reputation-track__milestone {
  color: var(--tendril-purple);
  font-weight: var(--weight-semibold);
}
```

### Global States

| State | Background | Text | Border | CSS |
|---|---|---|---|---|
| Default | `--surface-card` | `--text-primary` | `--surface-border` | `.state-default` |
| Hover | `--tendril-purple` (10% opacity) | — | `--tendril-purple` | `.state-hover` |
| En curso | `--color-info` (light) | `--color-info` | `--color-info` | `.state-in-progress` |
| Completada | `--color-success` (light) | `--color-success` | `--color-success` | `.state-completed` |
| Abandonada | `--color-gray-600` (light) | `--color-gray-600` | `--color-gray-600` | `.state-abandoned` |
| Derrotada | `--color-danger` (light) | `--color-danger` | `--color-danger` | `.state-lost` |
| Locked | `--surface-card` | `--text-muted` | `--surface-border` | `.state-locked` |

**CSS:**
```css
.state-hover {
  background: rgba(75, 0, 130, 0.1);
  border-color: var(--tendril-purple);
}

.state-completed {
  background: rgba(45, 90, 39, 0.05);
  color: var(--color-success);
  border-color: rgba(45, 90, 39, 0.2);
}

.state-abandoned {
  background: rgba(139, 0, 0, 0.05);
  color: var(--color-danger);
  border-color: rgba(139, 0, 0, 0.2);
}

.state-locked {
  background: var(--surface-card);
  color: var(--text-muted);
  border-color: var(--surface-border);
  opacity: 0.6;
}
```

### Responsive Behavior

| Breakpoint | Layout | CSS |
|---|---|---|
| `< 640px` (Mobile) | Single column, horizontal-scroll timeline | `@media (max-width: 639px)` |
| `640px - 1024px` (Tablet) | 2 columns for player cards | `@media (min-width: 640px) and (max-width: 1023px)` |
| `> 1024px` (Desktop) | Full layout | `@media (min-width: 1024px)` |

**Touch Targets:**
- **Minimum:** 44px x 44px

**CSS:**
```css
@media (max-width: 639px) {
  .player-cards { grid-template-columns: 1fr; }
  .scenario-timeline { overflow-x: auto; white-space: nowrap; }
}

@media (min-width: 640px) and (max-width: 1023px) {
  .player-cards { grid-template-columns: repeat(2, 1fr); }
}

@media (min-width: 1024px) {
  .player-cards { grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); }
}
```

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- CSS custom properties defined and valid (correct syntax).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.

### Open Questions

- Add official Marvel Champions visual assets once they become available.

---

## Step-1 Scenario Instructions (D-195)

The campaign 004 scenario success modal step 1 renders native `fieldset`/`legend` groups with a
helper paragraph (`[data-role="scenario-instruction"]`) after each legend: `Reputación del escenario`
and `Servicios comunitarios` (Scenarios 1–4), `Pesadilla viviente` (Scenario 3),
`La luz al final del túnel` and `Últimos en pie` (Scenario 4), and `Reputación final`
(Scenario 5). It reuses the shared `--text-secondary` / `--text-sm` instruction style and the
`scenario-success-dialog.css` fieldset/legend rules; no new tokens or components are introduced.

---

## Appendix

### CSS Custom Properties Usage

| Token CSS | Usage Example |
|---|---|
| `--symbiote-black` | `background-color: var(--symbiote-black);` |
| `--tendril-purple` | `color: var(--tendril-purple); border-color: var(--tendril-purple);` |
| `--blood-red` | `color: var(--blood-red); background-color: var(--blood-red);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--font-display` | `font-family: var(--font-display);` |
| `--text-display` | `font-size: var(--text-display);` |
| `--shadow-md` | `box-shadow: var(--shadow-md);` |
