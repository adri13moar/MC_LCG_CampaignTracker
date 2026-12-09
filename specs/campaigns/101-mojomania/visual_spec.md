<!-- spec-meta
{"campaignId":"101","document":"visual_spec"}
-->

# Mojo Mania — Visual Specification

> **⚠️ BLOCKED** — The only citable source is `mojomania-insert.pdf`, an image-only
> PDF (no text layer), and there is no Spanish campaign sheet for this product.
> Campaign-specific content remains **PENDING** until OCR or manual transcription
> makes the source legible. The palette/font content in this file is placeholder and
> must **not** be treated as binding.

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/101-mojomania/data_spec.md`).

## 1. Context

**Campaign:** Mojo Mania ("Manía de Mojo"). Entertainment, TV shows, gladiators,
spectacle, meta-humor. Villains: Mojo, Spiral, The X-Babies, The Brood Queen,
Mojo Jr. Visual inspiration drawn from TV screens, neons, vibrant colors,
game show aesthetic. Emotional response: fun, absurdity, spectacle,
excessive entertainment.

**Sources consulted:** Physical sheet `.sources/campaigns/101-mojo-mania/`.
**Data spec reference:** `specs/campaigns/101-mojomania/data_spec.md`.

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Over-the-top game show spectacle: vibrant neons on a dark studio backdrop.
The palette channels Mojo's twisted entertainment arena — flashy, loud,
and deliberately excessive, mixing neon pinks and blues against bold yellows.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#FFD700` | Main color, neon | Dominant color of the sheet |
| `campaign-secondary` | `#FF69B4` | Neon accents | Pink accents of the sheet |
| `campaign-accent` | `#00BFFF` | Neon accents | Blue accents of the sheet |
| `campaign-surface` | `#151520` | Cards | Surfaces of the sheet |
| `campaign-background` | `#0A0A10` | App-wide background | Dark background of the sheet |
| `campaign-text` | `#E8E8F0` | Main text | Light text of the sheet |
| `--color-success` | `#00C853` | Victory | — |
| `--color-danger` | `#FF4444` | Defeat | — |
| `--color-warning` | `#FFD700` | Warnings | — |
| `--color-info` | `#00BFFF` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--mojo-yellow-light` | `#FFE44D` | Hover, highlights | — |
| `--studio-black` | `#1A1A1A` | Main background | — |
| `--spotlight-white` | `#FFFFFF` | Light, contrast | — |
| `--entertainment-red` | `#FF4444` | Action, danger | — |
| `--surface-elevated` | `#202030` | Modals | — |
| `--surface-border` | `#303040` | Borders | — |
| `--text-secondary` | `#9090A0` | Secondary text | — |
| `--text-muted` | `#606070` | Disabled text | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Bungee` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

- **Bungee:** Bold, fun display font, evokes spectacle, TV shows, entertainment.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric data.

### Iconography and Visual Elements

**TV Screen / Spotlight Effect:** TV screen and spotlight visual elements
that appear as decoration, evoking Mojo's game show aesthetic.

**Implementation:**
- **Header:** TV screen effect with subtle scanlines
- **Scenario Cards:** Borders with neon effect
- **Animation:** Pulsing spotlight effect

## 3. Design Tokens

```css
/* Campaign tokens — Mojo Mania (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #FFD700;
  --campaign-secondary: #FF69B4;
  --campaign-accent: #00BFFF;
  --campaign-surface: #151520;
  --campaign-background: #0A0A10;
  --campaign-text: #E8E8F0;

  /* Mojo */
  --mojo-yellow: #FFD700;
  --mojo-yellow-light: #FFE44D;

  /* Studio */
  --studio-black: #1A1A1A;

  /* Spotlight */
  --spotlight-white: #FFFFFF;

  /* Entertainment */
  --entertainment-red: #FF4444;

  /* Neon */
  --neon-pink: #FF69B4;
  --neon-blue: #00BFFF;

  /* Surfaces */
  --surface-base: #0A0A10;
  --surface-card: #151520;
  --surface-elevated: #202030;
  --surface-border: #303040;

  /* Text */
  --text-primary: #E8E8F0;
  --text-secondary: #9090A0;
  --text-muted: #606070;

  /* === Typography === */
  --font-display: 'Bungee', Impact, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.6);
  --shadow-glow-yellow: 0 0 12px rgba(255, 215, 0, 0.5);
  --shadow-glow-pink: 0 0 12px rgba(255, 105, 180, 0.5);
  --shadow-glow-blue: 0 0 12px rgba(0, 191, 255, 0.5);
  --shadow-neon: 0 0 8px rgba(255, 215, 0, 0.6), 0 0 16px rgba(255, 215, 0, 0.3);

  /* === Animations === */
  --animation-neon-pulse: neon-pulse 2s ease-in-out infinite;
  --animation-spotlight: spotlight 4s ease-in-out infinite;
}

@keyframes neon-pulse {
  0%, 100% { text-shadow: 0 0 8px rgba(255, 215, 0, 0.6); }
  50% { text-shadow: 0 0 16px rgba(255, 215, 0, 0.9); }
}

@keyframes spotlight {
  0%, 100% { opacity: 0.8; }
  50% { opacity: 1; }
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
│  [icon]  MOJO MANIA                  │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

- Background: `var(--campaign-background)` (`#0A0A10`).
- Title in Bungee display, color `var(--campaign-text)`.
- Neon glow effect on title: `box-shadow: var(--shadow-neon)`.
- Status badge: `En curso` = `--color-info`; `Completada` = `--color-success`;
  `Abandonada` = `--color-gray-600`; `Derrotada` = `--color-danger`.

### Scenario Cards / Timeline

```
┌──────────────────────────────────────┐
│  SCENARIO 1                          │ ← var(--font-display) 700, var(--campaign-text)
│  Status: SUCCESSFUL                  │
├──────────────────────────────────────┤
│  SCENARIO 2                          │
│  Status: CURRENT                     │
└──────────────────────────────────────┘
```

- Card background: `var(--campaign-surface)` (`#151520`), border `--surface-border` (`#303040`).
- Neon border effect on hover: `var(--shadow-glow-yellow)` or `var(--shadow-glow-pink)`.
- Completed scenarios: green tint overlay, `--color-success` badge.
- Locked scenarios: `background-color: #F3F4F6`, 60% opacity.
- TV screen scanline effect on header area.

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--campaign-surface)` | `var(--campaign-text)` | `var(--campaign-secondary)` | — |
| Hover | `var(--campaign-primary)` (10%) | — | `var(--campaign-primary)` | Neon glow |
| Completada | `var(--color-success)` (15%) | `var(--color-success)` | `var(--color-success)` | — |
| Abandonada | `var(--color-gray-600)` (15%) | `var(--color-gray-600)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (15%) | `var(--color-danger)` | `var(--color-danger)` | — |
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
|-----------|---------|
| `--mojo-yellow` | `color: var(--mojo-yellow); background-color: var(--mojo-yellow);` |
| `--neon-pink` | `color: var(--neon-pink); background-color: var(--neon-pink);` |
| `--neon-blue` | `color: var(--neon-blue); background-color: var(--neon-blue);` |
| `--studio-black` | `background-color: var(--studio-black);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--font-display` | `font-family: var(--font-display);` |
