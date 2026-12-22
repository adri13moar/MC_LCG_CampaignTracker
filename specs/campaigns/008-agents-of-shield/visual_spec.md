<!-- spec-meta
{"campaignId":"008","document":"visual_spec"}
-->

# Agents of S.H.I.E.L.D. — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/008-agents-of-shield/data_spec.md`).

## 1. Context

**Campaign:** Agents of S.H.I.E.L.D. ("Agentes de S.H.I.E.L.D."). Espionage,
S.H.I.E.L.D. technology, Helicarrier, agents, secret organizations. Villains:
HYDRA, The Leviathan, The Claw, Baron Strucker, Red Skull (variant). Visual
inspiration drawn from S.H.I.E.L.D. tech, organizational blue, tech silver,
spy aesthetic. Emotional response: organization, tactical, high-tech, cooperation.

**Sources consulted:** Physical sheet `.sources/data/campaigns/008-agents-of-shield/campaign-sheet_es.png`.
**Data spec reference:** `specs/campaigns/008-agents-of-shield/data_spec.md`.

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Organized espionage-tech atmosphere: deep navy blues with crisp silver accents
on a dark operational surface. The palette evokes S.H.I.E.L.D.'s combination of
military precision and cutting-edge intelligence technology.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#1E3A8A` | Main color | Dominant color of the sheet |
| `campaign-secondary` | `#C0C0C0` | Tech, data | Tech accents of the sheet |
| `campaign-accent` | `#FFD700` | Alerts, premium | Yellow details of the sheet |
| `campaign-surface` | `#141E30` | Cards | Surfaces of the sheet |
| `campaign-background` | `#0A0F1A` | App-wide background | Dark background of the sheet |
| `campaign-text` | `#E0E8F0` | Main text | Light text of the sheet |
| `--color-success` | `#2D7A27` | Victory | — |
| `--color-danger` | `#DC143C` | Defeat | — |
| `--color-warning` | `#FFD700` | Warnings | — |
| `--color-info` | `#1E3A8A` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--shield-blue-light` | `#2E5ABF` | Hover states | — |
| `--shield-blue-dark` | `#0F1F45` | Borders, shadows | — |
| `--agent-black` | `#1A1A1A` | Main background | — |
| `--surface-elevated` | `#1E2E45` | Modals | — |
| `--surface-border` | `#2A3A55` | Borders | — |
| `--text-secondary` | `#8899AA` | Secondary text | — |
| `--text-muted` | `#556677` | Disabled text | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Rajdhani` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

- **Rajdhani:** Geometric, tech, evoking SHIELD technology.
- **Inter:** Clean and legible.
- **JetBrains Mono:** For numeric and classified data.

### Iconography and Visual Elements

**SHIELD Eagle Emblem:** The SHIELD eagle as a decorative icon that appears in the
header and as a subtle watermark.

**Implementation:**
- **Header:** Semitransparent SHIELD eagle SVG
- **Borders:** Tech/shield-style lines

## 3. Design Tokens

```css
/* Campaign tokens — Agents of S.H.I.E.L.D. (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #1E3A8A;
  --campaign-secondary: #C0C0C0;
  --campaign-accent: #FFD700;
  --campaign-surface: #141E30;
  --campaign-background: #0A0F1A;
  --campaign-text: #E0E8F0;

  /* S.H.I.E.L.D. */
  --shield-blue: #1E3A8A;
  --shield-blue-light: #2E5ABF;
  --shield-blue-dark: #0F1F45;

  /* Tech / Alert */
  --tech-silver: #C0C0C0;
  --alert-yellow: #FFD700;

  /* Agent */
  --agent-black: #1A1A1A;

  /* Semantic */
  --color-success: #2D7A27;
  --color-danger: #DC143C;
  --color-warning: #FFD700;
  --color-info: #1E3A8A;

  /* Surfaces */
  --surface-base: #0A0F1A;
  --surface-card: #141E30;
  --surface-elevated: #1E2E45;
  --surface-border: #2A3A55;

  /* Text */
  --text-primary: #E0E8F0;
  --text-secondary: #8899AA;
  --text-muted: #556677;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Rajdhani', Arial, sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.5);
  --shadow-glow-blue: 0 0 12px rgba(30, 58, 138, 0.5);
  --shadow-glow-silver: 0 0 12px rgba(192, 192, 192, 0.4);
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
│  [icon]  AGENTS OF S.H.I.E.L.D.     │ ← var(--font-display) 700, var(--campaign-text)
│           Status · Start Date       │ ← var(--font-mono) 400, var(--campaign-secondary)
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

- Background: `var(--campaign-background)` (`#0A0F1A`).
- Title in Rajdhani display, color `var(--campaign-text)`.
- Status badge: `En curso` = `--color-info`; `Completada` = `--color-success`;
  `Abandonada` = `--color-gray-600`; `LOST` = `--color-danger` (Derrotada).

### Scenario Cards / Timeline

```
┌──────────────────────────────────────┐
│  SCENARIO 1                          │ ← var(--font-display) 700, var(--campaign-text)
│  Director: [ ▾ ]                    │ ← var(--font-mono) 400, var(--campaign-secondary)
│  Estado: Completado                  │
├──────────────────────────────────────┤
│  SCENARIO 2                          │
│  Director: [ ▾ ]                    │
│  Estado: En curso                    │
└──────────────────────────────────────┘
```

- Card background: `var(--campaign-surface)` (`#141E30`), border `--surface-border` (`#2A3A55`).
- Completed scenarios: green tint overlay, `--color-success` badge.
- Locked scenarios: `var(--surface-card)` background, 60% opacity.

### Deduction Grids

Each deduction grid is a 9-row × 3-column table. There are 3 independent grids
(one per director):

- **Column headers:** Icons for Means, Motive, Opportunity.
- **Rows:** Each row represents a suspicion against the director (9 per grid).
- **Cells:** Each cell contains the name of the evidence card (not the ID).
  The same cards may appear in multiple rows.

**Visual Behavior:**

- **Selected card:** When an evidence card is selected in any scenario, all cells
  containing that card in the corresponding director's grid display a "struck"
  icon (horizontal line over content).
- **Eliminated row:** When at least one cell in a row has the struck icon, the
  entire row is shown dimmed (gray) with struck text, indicating that suspicion
  has been eliminated.
- **Active row:** Rows with no struck cells display normal style (visible text,
  no dimming).
- **Solution found:** When exactly one suspicion remains active across all grids
  (3 directors × 9 suspicions = 27 total), that suspicion is highlighted with
  a gold border (`var(--campaign-accent)`) and slightly illuminated background in the
  corresponding director's grid.

**State Colors:**

| State | Background | Text | Border |
|---|---|---|---|
| Active row | `var(--campaign-surface)` | `var(--campaign-text)` | None |
| Eliminated row | `var(--campaign-background)` | `--text-muted` (line-through) | None |
| Solution | `--surface-elevated` | `var(--campaign-text)` | `var(--campaign-accent)` (2px solid) |
| Struck cell | Inherits from row | `--text-muted` (line-through) | None |

**Column Icons:** Rendered as external images (SVG or PNG) loaded from the project.

| Column | Icon | Description |
|---|---|---|
| Means | means-icon | Means/tools icon |
| Motive | motive-icon | Motive/reason icon |
| Opportunity | opportunity-icon | Opportunity/access icon |

> The exact icons are pending definition from the physical sheet.
> The image files will be stored in `.sources/assets/icons/`.

**Responsive:** Grids stack vertically on mobile with horizontal scroll if needed.
On tablet, grids display in a row if space permits. On desktop, grids display
in a row with uniform spacing.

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
- Mobile (`< 640px`): single-column layout, stacked cards, deduction grids
  stacked vertically with horizontal scroll if needed.
- Tablet (`640px–1023px`): two-column grid for scenario cards, deduction grids
  in row if space permits or stacked.
- Desktop (`≥ 1024px`): full layout with sidebar, deduction grids in row with
  uniform spacing.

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
| `--shield-blue` | `color: var(--shield-blue); background-color: var(--shield-blue);` |
| `--tech-silver` | `color: var(--tech-silver); background-color: var(--tech-silver);` |
| `--alert-yellow` | `color: var(--alert-yellow); background-color: var(--alert-yellow);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--surface-elevated` | `background-color: var(--surface-elevated);` |
| `--text-primary` | `color: var(--text-primary);` |
| `--text-muted` | `color: var(--text-muted);` |
| `--font-display` | `font-family: var(--font-display);` |

---

## Step-1 Scenario Instructions (D-198)

The campaign 008 scenario success modal step 1 renders native `fieldset`/`legend` groups with a
helper paragraph (`[data-role="scenario-instruction"]`) after each legend: `Total de amenazas en juego`
(Scenario 1), `Cautivos rescatados` (Scenario 2), `Entornos de Adaptoides` (Scenario 3),
`Thunderbolts supervivientes` (Scenario 4), and the accusation groups `¿Acertó el topo?`,
`¿Se necesitó más de un intento?` and `Cartas de evidencia` (Scenario 5). It reuses the shared
`--text-secondary` / `--text-sm` instruction style and the `scenario-success-dialog.css`
fieldset/legend rules; no new tokens or components are introduced.
