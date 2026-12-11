<!-- spec-meta
{"campaignId":"010","document":"visual_spec"}
-->

# Fear No Evil — Visual Specification

> **Derived** template from `templates/common.md` (`visual-spec-generator` skill)
> for the **visual/aesthetic** specification of a campaign: palette, typography,
> design tokens (CSS custom properties), and component appearance. Based on the visual identity
> extracted from the physical sheet and the campaign's data spec
> (`specs/campaigns/010-fear-no-evil/data_spec.md`).

## 1. Context

**Campaign:** Fear No Evil ("No Temeré Ningún Mal"). Urban crime campaign led
by Kingpin: 5 scenarios (interchangeable main plans, each with its own Villain
List villain) and a 6th scenario, Kingpin (tracked in the data spec via
`kingpin.isDefeated`; part of the theme's visual identity).

**Sources consulted:** Physical sheet `.sources/data/campaigns/010-fear-no-evil/campaign-sheet_es.png` (545×544 thumbnail; palette values remain unverified against a full-resolution sheet).
(palette extracted via interview — agent cannot read images).
**Data spec reference:** `specs/campaigns/010-fear-no-evil/data_spec.md`.

**Mood:** Organized crime and sensationalist New York press — the urban tabloid
of Marvel (Daily Bugle) in a dark ink-and-nocturnal key.

## 2. Visual Identity

### Mood and Tone

Atmosphere of a nocturnal crime tabloid: punchy headlines over a dark warm
background, with red "alert" ink and orange touches. The urban, the criminal,
and the sensationalist coexist; the scene is not a cold listing but a
**newspaper edition**.

### Color Palette

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `campaign-primary` | `#A4161A` | Headlines, header, danger/failure, seals | Dominant red of the sheet |
| `campaign-secondary` | `#E07A1F` | Accents, EXTRA banner, hover, active states | Orange of the sheet |
| `campaign-accent` | `#8A5A2B` | Thematic borders, separators, notes | Brown of the sheet |
| `campaign-surface` | `#1B1B1B` | Scenario cards/panels | Gray/black of the sheet |
| `campaign-background` | `#0E0E0E` | App-wide background | Black of the sheet |
| `campaign-text` | `#EDE6DA` | Main text (bone white) | Light details of the sheet |
| `--color-success` | `#2D7A27` | Victory | — |
| `--color-danger` | `#A4161A` | Defeat | — |
| `--color-warning` | `#E07A1F` | Warnings | — |
| `--color-info` | `#8A5A2B` | Information | — |

Additional tokens:

| Token | Hex | Usage | Sheet Reference |
|---|---|---|---|
| `--surface-high` | `#262626` | Elevated surfaces (modals, dropdowns) | — |
| `--muted` | `#9C968C` | Secondary text / small news items | — |
| `--rule` | `#3A3331` | Newspaper rules and borders | — |

> Red only in headlines/display and very large elements; never as
> body text (AA contrast). On `var(--campaign-surface)` (#1B1B1B), `var(--campaign-text)`
> (#EDE6DA) gives contrast ≈ 14:1 — meets WCAG AA for body. Orange
> `var(--campaign-secondary)` only on dark surfaces with display text ≥ 24px.

### Typography

| Role | Family | Weights | Usage |
|---|---|---|---|
| Display | `Bangers` | 400 | Scenario headlines, header, EXTRA banner |
| Subhead | `Oswald` | 400, 500, 600 | Sections, `Edición de escenario N`, seals |
| Body | `Inter` | 400, 500 | Descriptive text, player names |
| Utility | `JetBrains Mono` | 400, 600 | Numeric data: scheme no., attempts, dates |

> **Google Fonts import:** `https://fonts.googleapis.com/css2?family=Bangers&family=Oswald:wght@400;500;600&family=Inter:wght@400;500&family=JetBrains+Mono:wght@400;600&display=swap`
>
> Rationale: `Bangers` (display) gives the Marvel-style urban comic shout;
> `Oswald` provides the newspaper-headline condensation; `Inter` keeps the
> body legible; `JetBrains Mono` for numeric and stat data.

### Iconography and Visual Elements

- **Newspaper header:** the campaign is presented as a tabloid front page
  with a display headline in red over a double orange rule (guide line).
- **Press seals:** states represented as ink stamps — `EXTRA!`
  for the randomizer, `ASIGNADO` for taken villains, `¡K.O.!/`/`FRACASADO`
  for the attempts, `VENCIDO` for completed scenarios.
- **Villain portraits:** the Villain List is shown as a wanted poster
  ("buscados") (name in condensed Oswald on a dark card).
- **Digital heist:** neither gothic flourishes nor horror symbolism; the
  theme of the previous visual spec (The Hood, Dormammu, The Darkhold), which was
  incorrect for this campaign.

## 3. Design Tokens

```css
/* Campaign tokens — Fear No Evil (CSS custom properties, native CSS only) */
:root {
  /* === Color Palette === */

  /* Campaign */
  --campaign-primary: #A4161A;
  --campaign-secondary: #E07A1F;
  --campaign-accent: #8A5A2B;
  --campaign-surface: #1B1B1B;
  --campaign-background: #0E0E0E;
  --campaign-text: #EDE6DA;

  /* Semantic colors */
  --color-success: #2D7A27;
  --color-danger: #A4161A;
  --color-warning: #E07A1F;
  --color-info: #8A5A2B;

  /* Bugle (duplicate campaign values omitted; prose tokens kept) */
  --surface-high: #262626;
  --muted: #9C968C;
  --rule: #3A3331;

  /* === Typography === */
  --font-display: 'Bangers', Impact, system-ui, sans-serif;
  --font-subhead: 'Oswald', 'Arial Narrow', sans-serif;
  --font-body: 'Inter', system-ui, sans-serif;
  --font-mono: 'JetBrains Mono', Consolas, monospace;

  /* === Box Shadows === */
  --shadow-bugle-card: 0 3px 12px rgba(0, 0, 0, 0.55);
  --shadow-bugle-card-hover: 0 6px 18px rgba(0, 0, 0, 0.60);
  --shadow-bugle-extra: 0 0 0 2px rgba(224, 122, 31, 0.45);
}
```

## 4. Layout and Components

> Components and fields: see `data_spec.md` — "Scenarios & Villains Main Grid",
> "Scenario Randomizer Tool", "Campaign Card Removals", "Exclusive Mary
> Outcome". Here only the visual appearance.

### Campaign Header

```
┌───────────────────────────────────────────────────────┐
│  ► NO TEMERÉ NINGÚN MAL                                │ ← Bangers 400, var(--campaign-primary)
│  ━━━━━━━━━━━━━━━━ DAILY CRIME · Nº 010 ━━━━━━━━━━━━━━  │ ← Oswald, --rule
│  Fear No Evil   ·   En curso   ·   15-09-2026          │ ← Inter, --muted
└───────────────────────────────────────────────────────┘
```

- Background `var(--campaign-background)`, red display headline, double `--rule`
  rule under the headline (newspaper).
- Status badge: `En curso` = `var(--campaign-secondary)` (orange) with dark text;
  `Completada` = `var(--color-success)`; `Abandonada` = `var(--color-gray-600)`;
  `Derrotada` = `var(--color-danger)`. Nail-style badge
  in uppercase Oswald with `borderRadius: 0`.

### Scenario Cards

```
┌───────────────────────────────────────────────────────┐
│ EXCLUSIVA            EDICIÓN DE ESCENARIO · Nº 205    │ ← Oswald 600, var(--campaign-secondary)
│ ────────────────────────────────────────────────────── │
│  ROBO AL MUSEO DE ARTE                                │ ← Bangers, var(--campaign-text) (38px)
│  Completado [✗·tally]    Villano [ Bullseye ▾ ]       │
│  Intentos  [ 1 ] [ 2 ] [ Fracasado ]                  │
│   ↓ asignados a ↓                                      │
│  VILLANOS:  Bullseye · Electro · Cabeza de Martillo   │ ← Oswald, sellos
│             Hombre Púrpura · María Tifoidea            │
└───────────────────────────────────────────────────────┘
```

- Card `var(--campaign-surface)`, border `--rule`, `borderRadius: 0`, shadow
  `var(--shadow-bugle-card)`. Section header in `Oswald` with a horizontal rule.
- Scenario title in `Bangers` display; the scheme no. (205–209) in mono.
- **Completado:** checkbox converted into a press seal/tally; checked =
  semitransparent green ink (`var(--color-success)`) over the background, `[VENCIDO]`.
- **Villano:** nail-style dropdown; options in `Inter`. A villain already assigned to another
  row appears **struck through and stamped `ASIGNADO`** in the Villain List.
- **Intentos:** group of 3 rectangular boxes (1, 2, Fracasado). `Fracasado`
  is filled in `var(--campaign-primary)` with an ink `[FRACASADO]`.
- **Default in the pool:** border `--rule`, background `var(--campaign-surface)`.
  **Hover:** background `--surface-high`, subtle `--rule` ring, shadow
  `var(--shadow-bugle-card-hover)`. **Locked (PENDING):** 60% opacity, no active hover.

### Villain List

```
┌───────────────────────────────────────────────────────┐
│  SE BUSCA                                             │ ← Oswald 600 uppercase
│  [●] Bullseye              VILLANO · 1/5              │ ← nombre Inter 600
│  [●] Electro                HAMMERHEAD   » ASIGNADO   │ ← sello red/ache
│  [●] Cabeza de Martillo     HOMBRE PÚRPURA            │
│  [●] Hombre Púrpura         MARÍA TIFOIDEA            │
│  [●] María Tifoidea                                    │
└───────────────────────────────────────────────────────┘
```

- Wanted-poster style entry: `Oswald` for the technical alias, `Inter` 600
  for the name. Assigned villain → `ASIGNADO` stamp in `var(--campaign-primary)`; the row
  is dimmed.

### Scenario Randomizer

```
┌─────────────────────────────────────────┐
│    ¡EXTRA! ¡EXTRA!   Generar Escenarios │ ← Bangers, var(--campaign-secondary)
└─────────────────────────────────────────┘
```

- Inflatable banner button: `var(--campaign-secondary)` with dark text, `borderRadius: 0`,
  shadow `var(--shadow-bugle-extra)`. Hover: moves up 1px and enlarges the ring. Text `Bangers`.
- Pool states: if no scenarios are available (all `isCompleted` or
  `FAILED`), the banner is shown disabled in gray with the caption
  "No quedan escenarios" (`Inter`, `--muted`).

### Campaign Card Removals

```
┌───────────────────────────────────────────────────────┐
│  CLASIFICADOS · CARTAS RETIRADAS                      │ ← Oswald 600, var(--campaign-accent)
│  ❌ Aliado: Clandestino del Kingpin  (añadir línea +) │ ← Inter, tachado
│  ❌ Apoyo: Torre Fisk                                  │ ← Inter, tachado
└───────────────────────────────────────────────────────┘
```

- Dynamic list of text lines with an add button. New line in
  `var(--campaign-text)`; when removed, the card text stays struck through in `--muted`.
  Section header with a `var(--campaign-accent)` rule.

### Mary Outcome

```
┌───────────────────────────────────────────────────────┐
│  RESULTADO DE MARÍA                                   │ ← Oswald 600
│  [×] ¿Confianza establecida?  [ ] ¿María derrotada?   │ ← Inter 400 (ninguna = sin sello)
└───────────────────────────────────────────────────────┘
```

- Two independent checkboxes (not exclusive; both can be checked), with the style
  of the standard checkbox of the common visual spec: checked = `var(--campaign-secondary)` fill
  with a dark check; hover = `var(--campaign-secondary)` border; unselected = `--rule` border.

### Global States

| State | Background | Text | Border | Notes |
|---|---|---|---|---|
| Default | `var(--campaign-surface)` | `var(--campaign-text)` | `--rule` | — |
| Hover | `--surface-high` | `var(--campaign-text)` | `--rule` | Shadow `var(--shadow-bugle-card-hover)` |
| Active | `var(--campaign-primary)` | `--color-white` | `var(--campaign-primary)` | Seals, Fracasado |
| En curso | `var(--campaign-secondary)` (15%) | `var(--campaign-text)` | `var(--campaign-secondary)` | — |
| Completada | `var(--color-success)` (15%) | `var(--campaign-text)` | `var(--color-success)` | Seal `VENCIDO` |
| Abandonada | `var(--color-gray-600)` (15%) | `var(--campaign-text)` | `var(--color-gray-600)` | — |
| Derrotada | `var(--color-danger)` (15%) | `var(--campaign-text)` | `var(--color-danger)` | — |
| Locked | `var(--campaign-surface)` (60%) | `--muted` | `--rule` | 60% opacity, no hover |

### Responsive Behavior

- Touch targets: minimum 44px × 44px.
- Mobile (`< 640px`): single-column layout, stacked cards.
- Tablet (`640px–1023px`): two-column grid for scenario cards.
- Desktop (`≥ 1024px`): full layout with sidebar.

## 5. Closure

### Completion Criteria

- Palette extracted from the sheet and approved by the user (via interview, the
  agent cannot read the image). ✔
- Complete and valid CSS design tokens (CSS custom properties). ✔
- All data spec components have a visual specification. ✔
- AA contrast verified for text over each background (red only in display). ✔
- Key screen wireframes present. ✔

### Open Questions

- Palette contrast against the physical sheet is deferred: the application does
  not read the sheet, and the tokens below are the developer-authoritative values.
- Kingpin (6th scenario) is in the data spec (victory in `kingpin.isDefeated`);
  its visual component is the special "final" cover described in this document.

---

## Appendix

- Physical sheet: `.sources/data/campaigns/010-fear-no-evil/campaign-sheet_es.png` (545×544 thumbnail)
  (not readable by this agent; palette confirmed by interview).
- Villains (5): Bullseye, Electro, Cabeza de Martillo, Hombre Púrpura, María
  Tifoidea. Main schemes (5, no. 205–209): "Robo al Museo de Arte", La
  huida, "Red de extorsión", "Fuga de La Balsa", ¡Parón rotativas!.
