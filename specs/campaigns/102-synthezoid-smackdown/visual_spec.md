<!-- spec-meta
{"campaignId":"102","document":"visual_spec"}
-->

# Synthezoid Smackdown — Visual Specification

> **⚠️ OUT OF SCOPE** — This product is a **Scenario Pack** (competitive mode,
> without campaign mode). This spec documents the current state of the analysis but
> **will not be implemented** in the tracker.

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/102-synthezoid-smackdown/data_spec.md`).

## 1. Context

**Campaign:** Synthezoid Smackdown ("Sedición sintezoide"). Civil War mechanic —
conflict between Vision (Resistance) and She-Hulk (Registration), synthezoid
androids, technology, divided loyalty. Visual inspiration drawn from android
aesthetics, Scarlet Twins, S.W.O.R.D. technology, civil confrontation.
Emotional response: tense, technological, identity conflict, divided loyalty.

**Sources consulted:** Physical sheet `.sources/campaigns/102-synthezoid-smackdown/`.
**Data spec reference:** `specs/campaigns/102-synthezoid-smackdown/data_spec.md`.

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Technological tension: deep dark surfaces split by opposing green and red accents
representing the synthezoid conflict. The palette balances Vision's emerald
technology with She-Hulk's crimson power, unified by gold mind-stone accents.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#00AA44` | Vision, androids | Dominant color of the sheet |
| `campaign-secondary` | `#CC2200` | She-Hulk, power, conflict | Sheet contrast |
| `campaign-accent` | `#DAA520` | Twins, mind stone, accents | Sheet golds |
| `campaign-surface` | `#121220` | Cards | Surfaces of the sheet |
| `campaign-background` | `#060610` | App-wide background | Dark background of the sheet |
| `campaign-text` | `#E0E8F0` | Main text | Light text of the sheet |
| `--color-success` | `#2D7A27` | Victory | — |
| `--color-danger` | `#DC143C` | Defeat | — |
| `--color-warning` | `#FFD700` | Warnings | — |
| `--color-info` | `#00AA44` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--synth-green-light` | `#00CC55` | Hover, highlights | — |
| `--synth-red-light` | `#EE3311` | Hover | — |
| `--synth-dark` | `#0D0D1A` | Main background | — |
| `--surface-elevated` | `#1C1C30` | Modals | — |
| `--surface-border` | `#2A2A40` | Borders | — |
| `--text-secondary` | `#8899AA` | Secondary text | — |
| `--text-muted` | `#556677` | Disabled text | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Rajdhani` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

- **Rajdhani:** Geometric, tech, evokes technology and androids.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric data.

### Iconography and Visual Elements

**Synthezoid / Vision's Mind Stone:** Vision's mind stone as a recurring
visual element, evoking synthezoid technology and the identity conflict.

**Implementation:**
- **Header:** Mind stone icon (green/gold gem), semitransparent
- **Borders:** Tech lines with an android circuit style

## 3. Design Tokens

```css
/* Campaign tokens — Synthezoid Smackdown (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #00AA44;
  --campaign-secondary: #CC2200;
  --campaign-accent: #DAA520;
  --campaign-surface: #121220;
  --campaign-background: #060610;
  --campaign-text: #E0E8F0;

  /* Synth */
  --synth-green: #00AA44;
  --synth-green-light: #00CC55;
  --synth-red: #CC2200;
  --synth-red-light: #EE3311;
  --synth-gold: #DAA520;
  --synth-dark: #0D0D1A;

  /* Surfaces */
  --surface-base: #060610;
  --surface-card: #121220;
  --surface-elevated: #1C1C30;
  --surface-border: #2A2A40;

  /* Text */
  --text-primary: #E0E8F0;
  --text-secondary: #8899AA;
  --text-muted: #556677;

  /* === Typography === */
  --font-display: 'Rajdhani', Arial, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.6);
  --shadow-glow-green: 0 0 12px rgba(0, 170, 68, 0.5);
  --shadow-glow-red: 0 0 12px rgba(204, 34, 0, 0.5);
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
│  [icon]  SYNTHEZOID SMACKDOWN        │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  Side: Registration / Resistance     │ ← var(--font-mono) 400, faction color
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

- Background: `var(--campaign-background)` (`#060610`).
- Title in Rajdhani display, color `var(--campaign-text)`.
- Side indicator: Registration uses `var(--campaign-secondary)` (`#CC2200`);
  Resistance uses `var(--campaign-primary)` (`#00AA44`).
- Status badge: `En curso` = `--color-info`; `Completada` = `--color-success`;
  `Abandonada` = `--color-gray-600`; `Derrotada` = `--color-danger`.

### Scenario Cards / Timeline

```
┌──────────────────────────────────────┐
│  SCENARIO 1                          │ ← var(--font-display) 700, var(--campaign-text)
│  Side: [ Registration ▾ ]           │ ← var(--font-mono) 400, faction color
│  Status: SUCCESSFUL                  │
├──────────────────────────────────────┤
│  SCENARIO 2                          │
│  Side: [ Resistance ▾ ]             │
│  Status: CURRENT                     │
└──────────────────────────────────────┘
```

- Card background: `var(--campaign-surface)` (`#121220`), border `--surface-border` (`#2A2A40`).
- Completed scenarios: green tint overlay, `--color-success` badge.
- Locked scenarios: `background-color: #F3F4F6`, 60% opacity.
- Campaign-specific: Side selection (chosenSide) is immutable after creation.

### Side Selection Panel

At campaign creation, the player chooses a side (Registration or Resistance).
Each side is displayed as a selectable card with the faction color, available
leaders, main schemes, and modular sets listed. The chosen side is highlighted
with its faction color border and glow.

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--campaign-surface)` | `var(--campaign-text)` | `var(--campaign-secondary)` | — |
| Hover | `var(--campaign-primary)` (10%) | — | `var(--campaign-primary)` | Subtle overlay |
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
| `--synth-green` | `color: var(--synth-green); background-color: var(--synth-green);` |
| `--synth-red` | `color: var(--synth-red); background-color: var(--synth-red);` |
| `--synth-gold` | `color: var(--synth-gold); background-color: var(--synth-gold);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--surface-elevated` | `background-color: var(--surface-elevated);` |
| `--text-primary` | `color: var(--text-primary);` |
| `--text-muted` | `color: var(--text-muted);` |
| `--font-display` | `font-family: var(--font-display);` |
