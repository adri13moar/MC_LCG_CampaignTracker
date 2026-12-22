<!-- spec-meta
{"campaignId":"001","document":"visual_spec"}
-->

# The Rise of Red Skull — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/001-the-rise-of-red-skull/data_spec.md`).

## 1. Context

**Campaign:** The Rise of Red Skull (La Tiranía de Cráneo Rojo)
**Main villain:** Red Skull / Hydra
**Themes:** Authoritarian militarism, secret organization, global conspiracy, super-soldiers
**Visual inspiration:** Hydra aesthetic (tentacular logo, red/black/gold), classified military reports, authoritarian propaganda
**Emotional response:** Tension, constant threat, the feeling of fighting an omnipresent organization

**Style references:**
- Scenario cards with red and gold borders
- Campaign log with a classified document aesthetic
- Tentacular Hydra iconography
- Dark palette with aggressive red accents

> Visual note: official Marvel Champions artwork is informational only; the UI palette is extracted from the physical campaign sheet.

## 2. Visual Identity

### Mood and Tone

Military and authoritarian, with a classified document aesthetic and Hydra propaganda. Constant tension and omnipresent threat, evoking a global secret organization.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--hydra-red` | `#8B1A1A` | Primary color, headers, action accents | — |
| `--hydra-red-light` | `#B22222` | Hover states, active highlights | — |
| `--hydra-red-dark` | `#5C1010` | Borders, red shadows, subtle emphasis | — |
| `--hydra-gold` | `#C5A55A` | Authority gold, iconography, premium elements | — |
| `--hydra-gold-light` | `#D4B96A` | Hover for gold elements | — |
| `--hydra-black` | `#0D0D0D` | Deep black, main backgrounds | — |
| `--hydra-steel` | `#4A4A4A` | Steel gray, secondary borders, muted text | — |
| `--color-success` | `#2D5A27` | Victory, completed scenario | — |
| `--color-danger` | `#8B1A1A` | Defeat, critical alerts (same as hydra-red) | — |
| `--color-warning` | `#C5A55A` | Warnings, "En curso" state | — |
| `--color-info` | `#4A6A8A` | Neutral information, tooltips | — |
| `--surface-base` | `#121212` | Main page background | — |
| `--surface-card` | `#1E1E1E` | Cards, container sections | — |
| `--surface-elevated` | `#2A2A2A` | Modals, dropdowns, overlays | — |
| `--surface-border` | `#333333` | Section borders, dividers | — |
| `--text-primary` | `#E8E8E8` | Primary text, high contrast | — |
| `--text-secondary` | `#A0A0A0` | Secondary text, labels | — |
| `--text-muted` | `#666666` | Disabled text, hints | — |
| `--text-on-accent` | `#FFFFFF` | Text on colored backgrounds | — |

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Oswald` | 700, 900 | Campaign titles, scenario names |
| Body | `Inter` | 400, 500 | Descriptive text, narrative |
| Utility | `JetBrains Mono` | 400, 600 | Labels, badges, player data |

**Rationale:**
- **Oswald:** Condensed, bold, evokes military authority and propaganda. Ideal for campaign titles that must feel like classified document headers.
- **Inter:** Clean, legible on mobile, excellent for data and forms.
- **JetBrains Mono:** Clear for numbers and technical data, "report" style.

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
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Numeric data, counters |

### Iconography and Visual Elements

The tentacular Hydra shield as the campaign's distinctive visual element. It appears as a subtle watermark in the page header and as an icon next to the campaign title.

**Implementation:**
- **Header:** Semitransparent SVG (opacity 5-10%) positioned as background in the campaign header
- **Icon:** Inline SVG next to the title, size 24x24px, color `var(--hydra-gold)`
- **Hover:** Subtle glow effect on the icon (`var(--shadow-glow-gold)`)

**Appearance:**
1. Campaign Header: as a background watermark
2. Campaign title: as an inline icon before the text
3. Scenario cards: as a completed-scenario indicator (checkmark inside the shield)
4. "En curso" status button: pulsing red glow

**Visual reference:**
```
    ╱╲
   ╱  ╲
  ╱ ◉◉ ╲      ← Tentáculos del logo Hydra
 ╱  ╱╲  ╲
╱──╱──╲──╲
   ╲  ╱
    ╲╱
```

## 3. Design Tokens (CSS Custom Properties)

```css
/* Campaign tokens — The Rise of Red Skull (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Hydra */
  --hydra-red: #8B1A1A;
  --hydra-red-light: #B22222;
  --hydra-red-dark: #5C1010;
  --hydra-gold: #C5A55A;
  --hydra-gold-light: #D4B96A;
  --hydra-black: #0D0D0D;
  --hydra-steel: #4A4A4A;

  /* Semantic */
  --color-success: #2D5A27;
  --color-danger: #8B1A1A;
  --color-warning: #C5A55A;
  --color-info: #4A6A8A;

  /* Surfaces */
  --surface-base: #121212;
  --surface-card: #1E1E1E;
  --surface-elevated: #2A2A2A;
  --surface-border: #333333;

  /* Text */
  --text-primary: #E8E8E8;
  --text-secondary: #A0A0A0;
  --text-muted: #666666;
  --text-on-accent: #FFFFFF;

  /* === Typography === */

  /* Font Families */
  --font-display: 'Oswald', Impact, sans-serif;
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
  --shadow-md: 0 2px 8px rgba(0, 0, 0, 0.3);
  --shadow-lg: 0 4px 16px rgba(0, 0, 0, 0.4);
  --shadow-elevated: 0 8px 24px rgba(0, 0, 0, 0.5);
  --shadow-glow-red: 0 0 12px rgba(139, 26, 26, 0.4);
  --shadow-glow-gold: 0 0 12px rgba(197, 165, 90, 0.3);

  /* === Animations === */
  --animation-pulse-glow: pulse-glow 2s ease-in-out infinite;
}

@keyframes pulse-glow {
  0%, 100% { box-shadow: 0 0 8px rgba(139, 26, 26, 0.3); }
  50% { box-shadow: 0 0 16px rgba(139, 26, 26, 0.6); }
}
```

## 4. Layout and Components

> For each relevant component/screen from the data spec, specify visual appearance. Reference the data spec instead of duplicating info.

### Campaign Header

```
Estilo: Gradiente oscuro de fondo con borde inferior dorado
┌─────────────────────────────────────────────────  ┐
│ ▓▓ Fondo: linear-gradient(var(--hydra-black), var(--hydra-red-dark)) │
│                                                   │
│  THE RISE OF RED SKULL                            │
│  Fuente: var(--font-display), var(--text-display), var(--text-primary) │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐         │
│  │ En       │  │ Inicio:  │  │ Normal   │         │
│  │ Progreso │  │ 15/01/24 │  │          │         │
│  │ (var(--hydra-gold)) │  │ (var(--text-secondary)) │ │ (var(--color-info)) │
│  └──────────┘  └──────────┘  └──────────┘         │
│                                                   │
│  ▓▓ Borde inferior: 2px solid var(--hydra-gold) ▓▓│
└─────────────────────────────────────────────────  ┘
```

**Layout (CSS):**
```css
.campaign-header {
  background: linear-gradient(to right, var(--hydra-black), var(--hydra-red-dark));
  border-bottom: 2px solid var(--hydra-gold);
  padding: var(--space-campaign-header);
}
```

### Scenario Cards / Timeline

```
Estilo: Tarjeta compacta con indicador de estado
┌───────────────┐
│  ◉ 1          │  ← Número de escenario
│  Crossbones   │  ← Nombre del villain
│  ──────────── │
│  ● Completado │  → Borde izquierdo: var(--color-success)
│  ○ Pendiente  │  → Borde izquierdo: var(--text-muted)
│  ◐ En curso   │  → Borde izquierdo: var(--color-warning)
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
.scenario-card--current   { border-left-color: var(--hydra-gold); }
.scenario-card--pending   { border-left-color: var(--hydra-steel); }
```

### Player Table

```
Estilo: Tarjeta con header de color de aspecto
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓ │
│  Spider-Man                     │  ← var(--font-display), var(--text-h2)
│  Agresividad                    │  ← var(--font-body), var(--text-body-sm)
│  HP: ●●●●●●●●●● 10/10           │  ← var(--font-mono), barra de vida
├─────────────────────────────────┤
│  Contenido de la tarjeta:       │
│  - Obligaciones: lista + [Curar]│
│  - Tech Upgrade: [dropdown]     │
│  - Mejora Básica: [toggle]      │
│                                 │
│  ▓▓ Borde: 1px solid var(--surface-border) ▓▓
│  ▓▓ Shadow: var(--shadow-md) ▓▓
└─────────────────────────────────┘
```

**Aspect colors:**
| Aspect | Header Color | Token |
|---|---|---|
| Agresividad | Rojo | `var(--hydra-red)` |
| Liderazgo | Azul | `var(--color-info)` |
| Protección | Verde | `var(--color-success)` |
| Justicia | Amarillo | `var(--color-warning)` |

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

### Status Badge

```
Estilo: Badge pill con color semántico
┌──────────────┐
│ En curso     │  ← var(--color-warning)
└──────────────┘
┌──────────────┐
│ Completada   │  ← var(--color-success)
└──────────────┘
┌──────────────┐
│ Abandonada   │  ← var(--color-gray-600)
└──────────────┘
┌──────────────┐
│ Derrotada    │  ← var(--color-danger)
└──────────────┘
```

**Layout (CSS):**
```css
.status-badge {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-2);
  border-radius: 9999px;
  font-size: var(--text-caption);
  font-family: var(--font-body);
}
.status-badge--in-progress {
  background-color: color-mix(in srgb, var(--color-warning) 20%, transparent);
  color: var(--color-warning);
}
.status-badge--completed {
  background-color: color-mix(in srgb, var(--color-success) 20%, transparent);
  color: var(--color-success);
}
.status-badge--abandoned {
  background-color: color-mix(in srgb, var(--color-danger) 20%, transparent);
  color: var(--color-danger);
}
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
  box-shadow: 0 0 0 2px var(--hydra-gold);
  border-color: var(--hydra-gold);
}
```

**Rescued Allies in the Scenario 3 Success Modal (Feature 029):**
The previous inline multi-select dropdown in the player panel is replaced by per-player checkbox
groups inside the shared scenario success modal (while Scenario 3 is `CURRENT`). Each player's
group uses the same checkbox styling below; conflicting options are disabled with the muted
blocked style and a title/message showing the holder. After success, assigned allies appear as
read-only summary text in the Scenario 3 row; nothing is shown in the run before assignment.

**Scenario Success Modal and Read-Only Summary (Feature 029):**
```css
.scenario-success-dialog {
  background: var(--surface-elevated);
  color: var(--text-primary);
  border: var(--border-width-card) solid var(--surface-border);
  border-radius: var(--radius-card);
  padding: var(--space-4);
  max-width: 36rem;
  width: calc(100vw - 2 * var(--space-4));
  max-height: 85vh;
  overflow-y: auto;
}
.scenario-success-dialog::backdrop {
  background: color-mix(in srgb, var(--surface-base) 80%, transparent);
}
.scenario-options-summary {
  border-top: var(--border-width-card) solid var(--surface-border);
  color: var(--text-secondary);
  font-family: var(--font-body);
  font-size: var(--text-body);
  padding-top: var(--space-2);
}
```
The modal uses the native dialog element with a titled heading, option body and footer buttons
`Cancelar` and `Superado`; its confirm button shows the disabled style when an external
prerequisite blocks success, with the blocking Spanish message visible in the modal. Summary
blocks are plain text rows on successful scenarios, never inputs.

**Native dialog centring and theme scope (Feature 036):**
Both the scenario success dialog and the Expert heal dialog are mounted on `document.body` and
opened through the shared `openThemedDialog(dialog, campaignId)` helper, which applies
`data-campaign="001"` and `data-theme="campaign"` to the dialog element itself. Their surfaces,
borders, text, status colours, display font and `::backdrop` therefore resolve the campaign 001
palette through the existing token scopes. Centring comes from the shared base rule
`dialog:modal { position: fixed; inset: 0; margin: auto; }` in `src/index.css`; the heal
dialog's existing `margin: auto` stays harmless. At 360 CSS px both dialogs remain inside the
viewport and scroll internally when taller than their maximum height.

**Two-Step Success Modal and Reward Summary (Feature 039):**
Campaign 001 uses the two-step modal: step 1 `Registro del escenario` with footer `Cancelar`/`Continuar`,
step 2 `Recompensas del escenario` with `Cancelar`/`Atrás`/`Superado`. Reward entries render as a
read-only list (`[data-role="scenario-reward"]`) and, on the `SUCCESSFUL` row, as a plain-text block
(`[data-role="scenario-rewards-summary"]`) styled like the existing scenario options summary. Upgrade
choices inside the reward step are per-player selects; the player panel shows recorded upgrades
read-only. All styles use existing design tokens.

**Step-1 instructions (D-193):**
Every step-1 control group carries a visible heading and a short helper paragraph
(`[data-role="scenario-instruction"]`, muted `--text-secondary` at `--text-sm`) that explains what the
player must record; the Expert ending-HP fields carry `[data-role="ending-hp-instruction"]`. Groups
use native `fieldset`/`legend` inside `[data-role="scenario-success-options"]`, styled by the existing
dialog fieldset rule. The text is static Spanish copy from the campaign 001 rules and adds no new
tokens or components.

**Expert Heal Dialog (Feature 033; shared Feature 034):**
Each Expert player card shows the read-only obligation list next to the shared feature 034
`Curar` panel (`[data-role="expert-heal-panel"]`, button `[data-action="heal"]`), rendered
outside the campaign obligation panel. The button is disabled when healing is unavailable and
stays visibly present. Activating it opens the shared native confirmation dialog
(`[data-role="heal-dialog"]`); confirming replaces the confirmation content with the added
obligation result and a `Cerrar` action. Domain errors use `[data-role="heal-message"]` in
danger color; the successful result uses `[data-role="heal-result"]` in success color. The
shared button/dialog styles and optional `[data-role="heal-fields"]` controls live in
`src/features/campaign-run-detail/ui/run-detail.css` and `heal-dialog.ts` (feature 034, D-166).
```css
[data-role="player-entry"] [data-action="heal"] {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: var(--space-2) var(--space-4);
  color: var(--text-on-primary);
  border: 1px solid transparent;
  border-radius: var(--radius-md);
  background-color: var(--color-primary);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition: background-color var(--transition-normal), box-shadow var(--transition-normal);
}
[data-role="player-entry"] [data-action="heal"]:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
  box-shadow: var(--shadow-md);
}
[data-role="heal-dialog"] {
  width: min(28rem, calc(100vw - var(--space-8)));
  max-width: 28rem;
  margin: auto;
  padding: var(--space-5);
  color: var(--text-primary);
  border: 1px solid var(--surface-border);
  border-radius: var(--radius-lg);
  background-color: var(--surface-elevated);
  box-shadow: var(--shadow-xl);
}
[data-role="heal-dialog"]::backdrop {
  background-color: var(--color-black);
  opacity: 0.65;
}
[data-role="heal-dialog"] h2 {
  margin: 0 0 var(--space-3);
  color: var(--text-primary);
  font-family: var(--font-display);
  font-size: var(--text-xl);
}
[data-role="heal-dialog"] p {
  margin: 0 0 var(--space-3);
  color: var(--text-secondary);
  font-size: var(--text-sm);
}
[data-role="heal-dialog"] [data-role="heal-message"] {
  color: var(--color-danger);
  font-weight: 600;
}
[data-role="heal-dialog"] [data-role="heal-result"] {
  color: var(--color-success);
  font-weight: 600;
}
[data-role="heal-dialog"] [data-role="heal-actions"] {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--space-2);
  margin-top: var(--space-4);
}
[data-role="heal-dialog"] [data-role="heal-actions"] button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 44px;
  min-height: 44px;
  padding: var(--space-2) var(--space-4);
  color: var(--text-primary);
  border: 1px solid var(--surface-border);
  border-radius: var(--radius-md);
  background-color: var(--surface-card);
  font-family: var(--font-sans);
  font-size: var(--text-sm);
  font-weight: 500;
  cursor: pointer;
  transition: background-color var(--transition-normal), box-shadow var(--transition-normal);
}
[data-role="heal-dialog"] [data-action="confirm-heal"] {
  color: var(--text-on-primary);
  border-color: transparent;
  background-color: var(--color-primary);
}
[data-role="heal-dialog"] [data-role="heal-actions"] button:hover:not(:disabled) {
  box-shadow: var(--shadow-md);
}
[data-role="heal-dialog"] [data-action="confirm-heal"]:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
}
[data-role="heal-dialog"] button:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
```
On narrow screens (`max-width: 480px`) the dialog action buttons expand to full width with
`flex: 1 1 100%`.

**Checkbox (Custom):**
```css
.checkbox {
  appearance: none;
  width: var(--space-4);
  height: var(--space-4);
  border-radius: var(--radius-badge);
  border: var(--border-width-card) solid var(--hydra-steel);
  background: var(--surface-card);
}
.checkbox:checked {
  background: var(--hydra-red);
  border-color: var(--hydra-red);
}
.checkbox:focus {
  outline: none;
  box-shadow: 0 0 0 2px var(--hydra-gold);
}
```

**Number Input (Stepper):**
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

**Dynamic Player Fields (Scenario 3 Expert HP):**
One numeric stepper per active player, labeled by hero name
```css
.scenario-3-hp {
  background: var(--surface-elevated);
  border: var(--border-width-card) solid var(--surface-border);
  color: var(--text-primary);
  font-family: var(--font-mono);
  font-size: var(--text-mono);
  border-radius: var(--radius-button);
}
```

**Textarea (Notes):**
```css
.textarea {
  background: var(--surface-card);
  border: var(--border-width-card) solid var(--surface-border);
  color: var(--text-primary);
  font-family: var(--font-body);
  font-size: var(--text-body);
  border-radius: var(--radius-card);
  padding: var(--space-card-padding);
  resize: vertical;
  min-height: 8rem;
}
.textarea:focus {
  outline: none;
  box-shadow: 0 0 0 2px var(--hydra-gold);
}
```

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--surface-card)` | `var(--text-primary)` | `var(--surface-border)` | — |
| Hover | `var(--hydra-red)` (10% opacity) | — | `var(--hydra-red)` | Subtle overlay |
| En curso | `var(--color-warning)` (light) | `var(--color-warning)` | `var(--color-warning)` | — |
| Completada | `var(--color-success)` (light) | `var(--color-success)` | `var(--color-success)` | — |
| Abandonada | `var(--color-gray-600)` (light) | `var(--color-gray-600)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (light) | `var(--color-danger)` | `var(--color-danger)` | — |
| Locked | `var(--surface-card)` | `var(--text-muted)` | `var(--surface-border)` | 60% opacity |

### Responsive Behavior

| Breakpoint | Layout |
|---|---|
| `< 640px` (Mobile) | Single column, scenario timeline with horizontal scroll, player cards stacked vertically |
| `640px - 1024px` (Tablet) | 2 columns for player cards, full timeline |
| `> 1024px` (Desktop) | 4 columns for player cards, full layout with the option of a sidebar for notes |

**Touch Targets:**
- **Minimum:** 44px x 44px for interactive buttons
- **Spacing between elements:** 8px minimum
- **Checkboxes:** 44px x 44px touch area (even if the visual is 16x16)
- **Dropdowns:** 44px minimum height

**Scroll Behavior:**
- **Scenario Timeline:** `overflow-x: auto` on mobile, `flex-wrap: nowrap` with `min-width: max-content`
- **Sticky Header:** `position: sticky; top: 0; z-index: 10` for the campaign header
- **Cards:** `overflow: hidden` to contain content

**Mobile-Specific Adjustments:**

| Element | Mobile | Desktop |
|---|---|---|
| Campaign Header | Vertical stack, stacked badges | Horizontal, badges in a row |
| Scenario Timeline | Horizontal scroll, 80px wide cards | Full flex, 120px cards |
| Player Cards | 1 column, full cards | 2-4 columns, compact cards |
| Scenario Sections | Vertical stack | Can be 2 columns |
| Notes | Full width | Can be a sidebar |

## 5. Closure

### Completion Criteria

- Palette extracted from the physical sheet and approved by the user.
- Complete and valid CSS design tokens (CSS custom properties).
- All data spec components have visual specification.
- WCAG AA contrast verified for text over each background.
- Key screen wireframes present.

### Open Questions

- Add official Marvel Champions visual assets when available.

---

## Appendix

### Token-to-CSS Declaration Mapping

| CSS Token | CSS Usage |
|---|---|
| `--hydra-red` | `color: var(--hydra-red); background-color: var(--hydra-red); border-color: var(--hydra-red);` |
| `--hydra-gold` | `color: var(--hydra-gold); background-color: var(--hydra-gold); border-color: var(--hydra-gold);` |
| `--surface-base` | `background-color: var(--surface-base);` |
| `--surface-card` | `background-color: var(--surface-card);` |
| `--surface-elevated` | `background-color: var(--surface-elevated);` |
| `--text-primary` | `color: var(--text-primary);` |
| `--text-secondary` | `color: var(--text-secondary);` |
| `--font-display` | `font-family: var(--font-display);` |
| `--font-body` | `font-family: var(--font-body);` |
| `--font-mono` | `font-family: var(--font-mono);` |
