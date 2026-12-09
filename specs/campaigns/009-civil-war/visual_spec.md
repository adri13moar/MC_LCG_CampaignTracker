<!-- spec-meta
{"campaignId":"009","document":"visual_spec"}
-->

# Civil War — Visual Specification

> **\u26a0\ufe0f OUT OF SCOPE** \u2014 This product **is not a campaign** (no campaign mode; 4
> prebuilt standalone scenarios + competitive mode). This spec documents the
> current state of the analysis but **will not be implemented** in the tracker.

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/009-civil-war/data_spec.md`).

## 1. Context

**Campaign:** Civil War (Guerra Civil). Conflict between Registration (Iron Man)
and Resistance (Captain America), ideological division, hero vs hero,
government regulation vs personal freedom. Visual inspiration drawn from
divided allegiances, patriotic imagery, and the clash of ideologies.
Emotional response: tension, division, moral ambiguity, conflict.

**Sources consulted:** Physical sheet `.sources/campaigns/009-civil-war/`.
**Data spec reference:** `specs/campaigns/009-civil-war/data_spec.md`.

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Ideological conflict: deep dark surfaces split by opposing red and blue accents
representing the Registration/Resistance divide. The palette balances Iron Man's
technological crimson with Captain America's patriotic blue, unified by metallic
steel tones.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#B22222` | Registration, Iron Man, power | Dominant color of the sheet |
| `campaign-secondary` | `#1E3A5F` | Resistance, Captain America | Contrast of the sheet |
| `campaign-accent` | `#C0C0C0` | Metal, technology, armor | Metallic accents of the sheet |
| `campaign-surface` | `#121218` | Cards | Surfaces of the sheet |
| `campaign-background` | `#0A0A10` | App-wide background | Dark background of the sheet |
| `campaign-text` | `#E8E8F0` | Main text | Light text of the sheet |
| `--color-success` | `#2D7A27` | Victory | — |
| `--color-danger` | `#DC143C` | Defeat | — |
| `--color-warning` | `#FFD700` | Warnings | — |
| `--color-info` | `#4A90D9` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--civil-red-light` | `#CC3333` | Hover, highlights Registration | — |
| `--civil-blue-light` | `#3366AA` | Hover, highlights Resistance | — |
| `--civil-steel` | `#708090` | Main background | — |
| `--civil-dark` | `#0D0D14` | Main background | — |
| `--surface-elevated` | `#1C1C28` | Modals | — |
| `--surface-border` | `#2A2A38` | Borders | — |
| `--text-secondary` | `#9090A0` | Secondary text | — |
| `--text-muted` | `#606070` | Disabled text | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Oswald` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

- **Oswald:** Bold, condensed, evoking strength, authority, conflict.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric data.

### Iconography and Visual Elements

**Shield / Star Emblem:** Captain America’s shield as a visual element
representing the resistance, with patriotic stars as decoration.

**Implementation:**
- **Header:** Shield icon with a semitransparent star
- **Borders:** Metallic lines in armor style

## 3. Design Tokens

```css
/* Campaign tokens — Civil War (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #B22222;
  --campaign-secondary: #1E3A5F;
  --campaign-accent: #C0C0C0;
  --campaign-surface: #121218;
  --campaign-background: #0A0A10;
  --campaign-text: #E8E8F0;

  /* Civil */
  --civil-red: #B22222;
  --civil-red-light: #CC3333;
  --civil-blue: #1E3A5F;
  --civil-blue-light: #3366AA;
  --civil-steel: #C0C0C0;
  --civil-dark: #0D0D14;

  /* Surfaces */
  --surface-base: #0A0A10;
  --surface-card: #121218;
  --surface-elevated: #1C1C28;
  --surface-border: #2A2A38;

  /* Text */
  --text-primary: #E8E8F0;
  --text-secondary: #9090A0;
  --text-muted: #606070;

  /* === Typography === */
  --font-display: 'Oswald', Impact, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.5);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.6);
  --shadow-glow-red: 0 0 12px rgba(178, 34, 34, 0.5);
  --shadow-glow-blue: 0 0 12px rgba(30, 58, 95, 0.5);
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
│  [icon]  CIVIL WAR                   │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  Side: Registration / Resistance     │ ← var(--font-mono) 400, faction color
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

- Background: `var(--campaign-background)` (`#0A0A10`).
- Title in Oswald display, color `var(--campaign-text)`.
- Side indicator: Registration uses `var(--campaign-primary)` (`#B22222`);
  Resistance uses `var(--campaign-secondary)` (`#1E3A5F`).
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

- Card background: `var(--campaign-surface)` (`#121218`), border `--surface-border` (`#2A2A38`).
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
| `--civil-red` | `color: var(--civil-red); background-color: var(--civil-red);` |
| `--civil-blue` | `color: var(--civil-blue); background-color: var(--civil-blue);` |
| `--civil-steel` | `color: var(--civil-steel); background-color: var(--civil-steel);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--surface-elevated` | `background-color: var(--surface-elevated);` |
| `--text-primary` | `color: var(--text-primary);` |
| `--text-muted` | `color: var(--text-muted);` |
| `--font-display` | `font-family: var(--font-display);` |
