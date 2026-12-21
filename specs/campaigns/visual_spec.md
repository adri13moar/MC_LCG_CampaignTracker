# Shared Theme Specification

## 1. Overview

This specification defines the **shared visual foundation** used across all campaigns. Each campaign's `visual_spec.md` extends and overrides these base tokens.

> **Layer precedence:** See [`README.md`](./README.md) for the authoritative boundary between `spec.md`, `data_spec.md`, and `visual_spec.md`.

**Override model:** All "(campaigns override)" annotations are **optional**. A campaign may override all, some, or none of the annotated tokens. If a token is not overridden, components resolve to the base value documented here — this documented fallback is the expected behavior and requires no validation (§7).

**Multi-theme scoping:** campaign overrides are applied with the attribute selector `:root[data-campaign="NNN"]` (§7). Only the active campaign's theme is in effect at a time.

---

## 2. Design Tokens

### 2.1 Colors - Base Palette

| Token | Hex | RGB | Usage |
|-------|-----|-----|-------|
| `--color-white` | `#FFFFFF` | `255, 255, 255` | Pure text |
| `--color-black` | `#000000` | `0, 0, 0` | Pure black |
| `--color-gray-50` | `#F8F9FA` | `248, 249, 250` | Light background |
| `--color-gray-100` | `#F1F3F5` | `241, 243, 245` | Alternate background |
| `--color-gray-200` | `#E9ECEF` | `233, 236, 239` | Light borders |
| `--color-gray-300` | `#DEE2E6` | `222, 226, 230` | Borders |
| `--color-gray-400` | `#CED4DA` | `206, 212, 218` | Disabled text |
| `--color-gray-500` | `#ADB5BD` | `173, 181, 189` | Muted text |
| `--color-gray-600` | `#868E96` | `134, 142, 150` | Secondary text |
| `--color-gray-700` | `#495057` | `73, 80, 87` | Primary text |
| `--color-gray-800` | `#343A40` | `52, 58, 64` | Dark text |
| `--color-gray-900` | `#212529` | `33, 37, 41` | Dark background |

### 2.2 Semantic Colors - Base

| Token | Hex | Usage |
|-------|-----|-------|
| `--color-primary` | `#3B82F6` | Primary actions, links, focus rings (optional override) |
| `--color-primary-hover` | `#2563EB` | Primary button hover state (optional override) |
| `--color-danger-hover` | `#B91C1C` | Danger button hover state (optional override) |
| `--color-warning-hover` | `#B8860B` | Warning button hover state (optional override) |
| `--text-on-primary` | `#FFFFFF` | Text over primary-color backgrounds (optional override) |
| `--color-success` | `#2D7A27` | Success, victory |
| `--color-danger` | `#DC143C` | Error, defeat |
| `--color-warning` | `#DAA520` | Warning |
| `--color-info` | `#1E3A8A` | Information |
| `--text-on-info` | `#FFFFFF` | Text over info-colored backgrounds (white default; campaigns with a light `--color-info` override it, e.g. to `--color-black`) |

> **Override contract (documented fallback).** Overriding any of the annotated tokens is optional. When a campaign does not override them, `.btn-primary`, `.input:focus`, `.checkbox` and friends resolve to the base values above. There is no required override set and no validation; the fallback result (base blue `#3B82F6`, light surfaces) is correct behavior and should not be treated as an error.

### 2.3 Surface Tokens - Base

| Token | Hex | Usage |
|-------|-----|-------|
| `--surface-base` | `#FFFFFF` | Page background (optional override to dark) |
| `--surface-card` | `#F8F9FA` | Card/section backgrounds (optional override) |
| `--surface-elevated` | `#FFFFFF` | Modals, dropdowns, overlays (optional override) |
| `--surface-border` | `#DEE2E6` | Section borders, dividers (optional override) |
| `--surface-input` | `#FFFFFF` | Input field backgrounds (optional override) |
| `--surface-header` | `#F1F3F5` | Table/column headers (optional override) |
| `--surface-hover` | `#F1F3F5` | Row/card hover background (optional override) |

### 2.3b Text Tokens - Base

| Token | Hex | Usage |
|-------|-----|-------|
| `--text-primary` | `#495057` | Primary text on surfaces (optional override to dark-theme values; base = gray-700) |
| `--text-secondary` | `#868E96` | Secondary text, labels, hints (optional override; base = gray-600) |
| `--text-muted` | `#ADB5BD` | Disabled / muted text (optional override; base = gray-500) |

### 2.3c Icon Token - Base

| Token | Hex | Usage |
|-------|-----|-------|
| `--icon-color` | `#868E96` | Generic icons: select chevron, carets, info glyphs (optional override) |

> Icons such as the select chevron render with `--icon-color` so they follow campaign text overrides. Inline SVG data URIs cannot reference custom properties; the glyph is rendered via a mask/pseudo-element using `background-color: var(--icon-color)` (§3.4).

### 2.4 Spacing

| Token | Value | Usage |
|-------|-------|-------|
| `--space-0` | `0px` | No padding |
| `--space-1` | `4px` | Xs |
| `--space-2` | `8px` | Sm |
| `--space-3` | `12px` | Md |
| `--space-4` | `16px` | Lg |
| `--space-5` | `20px` | Xl |
| `--space-6` | `24px` | 2xl |
| `--space-8` | `32px` | 3xl |
| `--space-10` | `40px` | 4xl |
| `--space-12` | `48px` | 5xl |

### 2.5 Border Radius

| Token | Value | Usage |
|-------|-------|-------|
| `--radius-none` | `0px` | No border-radius |
| `--radius-sm` | `2px` | Soft edges |
| `--radius-md` | `4px` | Default |
| `--radius-lg` | `8px` | Cards |
| `--radius-xl` | `12px` | Modals |
| `--radius-2xl` | `16px` | Large elements |
| `--radius-full` | `9999px` | Circular |

### 2.6 Shadows

| Token | Value | Usage |
|-------|-------|-------|
| `--shadow-none` | `none` | No shadow |
| `--shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Subtle |
| `--shadow-md` | `0 4px 6px rgba(0,0,0,0.1)` | Default |
| `--shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Elevated |
| `--shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Modal |
| `--shadow-2xl` | `0 25px 50px rgba(0,0,0,0.25)` | Maximum |

### 2.7 Typography

| Token | Value | Usage |
|-------|-------|-------|
| `--font-sans` | `'Inter', system-ui, sans-serif` | Default |
| `--font-display` | Campaign-specific, fallback: `var(--font-sans)` | Headings |
| `--font-mono` | `'JetBrains Mono', Consolas, monospace` | Code/data |

#### Font Sizes

| Token | Font Size | Line Height | Usage |
|-------|-----------|-------------|-------|
| `--text-xs` | `0.75rem` | `1rem` | Captions |
| `--text-sm` | `0.875rem` | `1.25rem` | Labels |
| `--text-base` | `1rem` | `1.5rem` | Body |
| `--text-lg` | `1.125rem` | `1.75rem` | Body large |
| `--text-xl` | `1.25rem` | `1.75rem` | H3 |
| `--text-2xl` | `1.5rem` | `2rem` | H2 |
| `--text-3xl` | `1.875rem` | `2.25rem` | H1 |
| `--text-4xl` | `2.25rem` | `2.5rem` | Display |

#### Synonym Map

Campaign specs historically use parallel names for the same contract tokens. Both spellings are valid; new development must use the canonical token. Aliases are retained so existing campaign specs read correctly without modification.

| Alias | Canonical token |
|-------|-----------------|
| `--font-body` | `--font-sans` |
| `--font-subhead` | `--font-sans` |
| `--text-on-accent` | `--text-on-primary` |
| `--text-display` | `--text-4xl` |
| `--text-h1` | `--text-3xl` |
| `--text-h2` | `--text-2xl` |
| `--text-caption` | `--text-xs` |

### 2.8 Transitions

| Token | Value | Usage |
|-------|-------|-------|
| `--transition-fast` | `150ms` | Hover states |
| `--transition-normal` | `200ms` | Default |
| `--transition-slow` | `300ms` | Animations |

---

## 3. Component Styles

> All components resolve tokens through the base values or the active campaign's overrides (`:root[data-campaign="NNN"]`, §7). No component hardcodes a color that replaces a token except as documented.

### 3.1 Buttons

```css
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.25rem;
  cursor: pointer;
  transition: all var(--transition-normal);
  min-height: 44px;
  border: none;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background-color: var(--color-primary);
  color: var(--text-on-primary);
}

.btn-primary:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn-primary:active:not(:disabled) {
  transform: translateY(0);
}

.btn-secondary {
  background-color: transparent;
  color: var(--color-primary);
  border: 1px solid var(--color-primary);
}

.btn-secondary:hover:not(:disabled) {
  background-color: var(--color-primary);
  color: var(--text-on-primary);
}

.btn-danger {
  background-color: var(--color-danger);
  color: var(--color-white);
}

.btn-danger:hover:not(:disabled) {
  background-color: var(--color-danger-hover);
}

.btn-ghost {
  background-color: transparent;
  color: var(--text-primary);
}

.btn-ghost:hover:not(:disabled) {
  background-color: var(--surface-hover);
}
```

### 3.2 Cards

```css
.card {
  background-color: var(--surface-card);
  border: 1px solid var(--surface-border);
  border-radius: var(--radius-lg);
  padding: var(--space-4);
  transition: all var(--transition-normal);
}

.card:hover {
  box-shadow: var(--shadow-lg);
}

.card-elevated {
  background-color: var(--surface-elevated);
  box-shadow: var(--shadow-md);
}
```

### 3.3 Badges / Status

```css
.badge {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-full);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem;
}

.badge-success {
  background-color: var(--color-success);
  color: var(--color-white);
}

.badge-danger {
  background-color: var(--color-danger);
  color: var(--color-white);
}

.badge-warning {
  background-color: var(--color-warning);
  color: var(--color-black);
}

.badge-info {
  background-color: var(--color-info);
  color: var(--color-white);
}

/* Campaign Run Status */
.status-in-progress {
  background-color: var(--color-info);
  color: var(--color-white);
}

.status-completed {
  background-color: var(--color-success);
  color: var(--color-white);
}

.status-abandoned {
  background-color: var(--color-gray-600);
  color: var(--text-on-primary);
}

.status-lost {
  background-color: var(--color-danger);
  color: var(--color-white);
}

/* User-facing badges: "En curso", "Completada", "Abandonada", "Derrotada" (LOST).
   'Abandonada' uses secondary gray (distinguished from 'Derrotada' danger). */

/* Scenario Status */
.scenario-successful {
  background-color: var(--color-success);
  color: var(--color-white);
}

.scenario-current {
  background-color: var(--color-info);
  color: var(--color-white);
  animation: pulse 2s infinite;
}

.scenario-pending {
  background-color: var(--color-gray-200);
  color: var(--color-gray-600);
}

.scenario-failed {
  background-color: var(--color-danger);
  color: var(--color-white);
}

/* Difficulty Indicator */
.difficulty-normal {
  background-color: var(--color-gray-200);
  color: var(--color-gray-700);
}

.difficulty-expert {
  background-color: var(--color-warning);
  color: var(--color-black);
}
```

### 3.4 Forms

```css
.input {
  width: 100%;
  padding: var(--space-3) var(--space-3);
  border-radius: var(--radius-md);
  font-size: 0.875rem;
  line-height: 1.25rem;
  background-color: var(--surface-input);
  border: 1px solid var(--surface-border);
  color: var(--text-primary);
  transition: all var(--transition-normal);
}

.input:focus {
  outline: none;
  border-color: var(--color-primary);
  /* Ring derives from --color-primary so campaign overrides propagate */
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-primary) 20%, transparent);
}

.input:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.input-error {
  border-color: var(--color-danger);
}

.input-error:focus {
  /* Ring derives from --color-danger so campaign overrides propagate */
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--color-danger) 20%, transparent);
}

/* Select chevron: inline SVG data URIs cannot use var(); the glyph is rendered by a
   wrapper pseudo-element whose background-color is the --icon-color token, so it
   follows campaign overrides of the icon/text color. */
.select {
  appearance: none;
  cursor: pointer;
  padding-right: var(--space-8);
}

.select-wrap {
  position: relative;
}

.select-wrap::after {
  content: "";
  position: absolute;
  right: var(--space-2);
  top: 50%;
  transform: translateY(-50%);
  width: 1rem;
  height: 1rem;
  background-color: var(--icon-color);
  -webkit-mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='black' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpolyline points='6 9 12 15 18 9'/%3E%3C/svg%3E");
  mask-repeat: no-repeat;
  mask-position: center;
  mask-size: contain;
  pointer-events: none;
}

.checkbox {
  width: 1rem;
  height: 1rem;
  border-radius: var(--radius-sm);
  border: 2px solid var(--surface-border);
  accent-color: var(--color-primary);
  cursor: pointer;
}

.checkbox:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
```

### 3.5 Tables

```css
.table {
  width: 100%;
  font-size: 0.875rem;
}

.table th {
  text-align: left;
  font-weight: 500;
  padding: var(--space-2) var(--space-3);
  background-color: var(--surface-header);
  color: var(--text-secondary);
  border-bottom: 1px solid var(--surface-border);
}

.table td {
  padding: var(--space-2) var(--space-3);
  border-top: 1px solid var(--surface-border);
}

.table tbody tr:hover {
  background-color: var(--surface-hover);
}
```

### 3.6 Modal

```css
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal-content {
  background-color: var(--surface-elevated);
  border-radius: var(--radius-xl);
  padding: var(--space-6);
  max-width: calc(100vw - 2rem);
  max-height: calc(100vh - 4rem);
  overflow-y: auto;
  width: 100%;
  margin: 0 var(--space-4);
  box-shadow: var(--shadow-xl);
}

@media (min-width: 640px) {
  .modal-content {
    max-width: 28rem; /* 448px */
  }
}

@media (min-width: 1024px) {
  .modal-content {
    max-width: 32rem; /* 512px */
  }
}
```

**Native modal dialog centring and theme scope (Feature 036):**

The application mounts its native `<dialog>` modals (scenario success, Expert heal and campaign
004 milestone) on `document.body` and opens them with `showModal()`. Because the universal reset
sets `margin: 0` on every element, it would override the user-agent `margin: auto` that centres
a top-layer modal dialog. A single base rule in `src/index.css` restores centring for every
native modal dialog without changing the reset or repeating margins per dialog:

```css
dialog:modal {
  position: fixed;
  inset: 0;
  margin: auto;
}
```

Each dialog keeps its own width, maximum-height and `overflow-y` declarations, so tall content
scrolls inside a centred dialog that remains within the viewport. Dialogs live outside the
themed screen subtree, so each dialog element itself carries the active campaign theme scope
(`data-campaign` / `data-theme`) applied through `openThemedDialog(dialog, campaignId)`; its
surfaces, text, status colours, display font and `::backdrop` then resolve the campaign palette
through the existing token scopes described in §7.

### 3.7 Tooltips

```css
/* Parent element MUST have position: relative */
.tooltip {
  position: absolute;
  z-index: 50;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-md);
  font-size: 0.75rem;
  background-color: var(--color-gray-800);
  color: var(--color-white);
  pointer-events: none;
}

/* Positioning: Use data attributes or JS to set top/left/right/bottom.
   Example: .tooltip[data-position="top"] { bottom: 100%; left: 50%; transform: translateX(-50%); }
   The triggering element's parent must have position: relative. */
```

### 3.8 Dividers

```css
.divider {
  width: 100%;
  height: 1px;
  background-color: var(--surface-border);
  margin: var(--space-4) 0;
}

.divider-thick {
  width: 100%;
  height: 2px;
  background-color: var(--surface-border);
  margin: var(--space-4) 0;
}
```

---

## 4. Layout Primitives

### 4.1 Container

```css
.container {
  width: 100%;
  max-width: 1280px;
  margin-left: auto;
  margin-right: auto;
  padding-left: var(--space-4);
  padding-right: var(--space-4);
}

.container-sm { max-width: 640px; }
.container-md { max-width: 768px; }
.container-lg { max-width: 1024px; }
.container-xl { max-width: 1280px; }
```

### 4.2 Grid System

```css
.grid {
  display: grid;
  gap: var(--space-4);
}

.grid-cols-1 { grid-template-columns: repeat(1, 1fr); }
.grid-cols-2 { grid-template-columns: repeat(2, 1fr); }
.grid-cols-3 { grid-template-columns: repeat(3, 1fr); }
.grid-cols-4 { grid-template-columns: repeat(4, 1fr); }

@media (max-width: 639px) {
  .grid-responsive { grid-template-columns: repeat(1, 1fr); }
}

@media (min-width: 640px) and (max-width: 767px) {
  .grid-responsive { grid-template-columns: repeat(2, 1fr); }
}

@media (min-width: 768px) and (max-width: 1023px) {
  .grid-responsive { grid-template-columns: repeat(3, 1fr); }
}

@media (min-width: 1024px) {
  .grid-responsive { grid-template-columns: repeat(4, 1fr); }
}
```

### 4.3 Flex Utilities

```css
.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.gap-2 { gap: var(--space-2); }
.gap-4 { gap: var(--space-4); }
```

---

## 5. Animation Classes

```css
/* Fade in — uses --transition-normal (200ms) */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-fade-in { animation: fadeIn var(--transition-normal) ease-in-out; }

/* Slide up — uses --transition-slow (300ms) */
@keyframes slideUp {
  from { transform: translateY(10px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.animate-slide-up { animation: slideUp var(--transition-slow) ease-out; }

/* Pulse — infinite animations use hardcoded durations (exempt from transition tokens) */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.animate-pulse { animation: pulse 2s infinite; }

/* Scale — uses --transition-normal (200ms) */
@keyframes scale {
  from { transform: scale(0.95); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.animate-scale { animation: scale var(--transition-normal) ease-out; }
```

---

## 6. Responsive Breakpoints

```css
/* Mobile First */
@media (min-width: 640px) { /* sm: Tablet portrait */ }
@media (min-width: 768px) { /* md: Tablet landscape */ }
@media (min-width: 1024px) { /* lg: Desktop */ }
@media (min-width: 1280px) { /* xl: Large desktop */ }
@media (min-width: 1536px) { /* 2xl: Extra large */ }
```

### Touch Targets

- **Minimum:** 44px x 44px
- **Recommended:** 48px x 48px

---

## 7. CSS Variables per Campaign

### Override model

Each campaign provides its own CSS variables that extend and override the shared defaults via
the `:root[data-campaign="NNN"]` scope selector. Campaign stylesheets also declare the same
overrides on the bare `[data-campaign="NNN"]` attribute selector so a body-appended native modal
dialog can carry its own scope. The app sets the `data-campaign` attribute on the root element
of the active campaign view, and `openThemedDialog` sets it (with `data-theme`) directly on the
dialog element for the run's campaign identifier; unknown or retired identifiers resolve to the
neutral theme with no `data-campaign`. Only the themed scope's overrides are in effect. Base
`:root` tokens always apply first and a campaign may override all, some, or none of them —
missing overrides fall back to the base values (§2.2). A campaign file is the authoritative
source of its own overrides.

```css
/* Illustrative synthetic example ONLY — placeholder values, not a real campaign.
   Every concrete value comes from the campaign's own visual_spec.md. */
:root[data-campaign="xxx"] {
  /* Primary colors */
  --color-primary: #8B1A1A;         /* placeholder */
  --color-primary-hover: #A52020;   /* placeholder */
  --color-danger-hover: #5C1010;    /* placeholder */
  --text-on-primary: #FFFFFF;       /* placeholder */

  /* Surfaces */
  --surface-base: #121212;          /* placeholder */
  --surface-card: #1E1E1E;          /* placeholder */
  --surface-elevated: #2A2A2A;      /* placeholder */
  --surface-border: #333333;        /* placeholder */
  --surface-input: #1A1A1A;         /* placeholder */
  --surface-header: #151515;        /* placeholder */
  --surface-hover: #262626;         /* placeholder */

  /* Text */
  --text-primary: #E8E8E8;          /* placeholder */
  --text-secondary: #A0A0A0;        /* placeholder */
  --text-muted: #666666;            /* placeholder */

  /* Icons */
  --icon-color: #A0A0A0;            /* placeholder */

  /* Typography */
  --font-display: 'Oswald', sans-serif;  /* placeholder */
}
```

> Refer to each campaign's `visual_spec.md` for the concrete, authoritative values. This section only documents the mechanism.

---

## 8. Usage Example

```typescript
// Component using shared styles
function CampaignCard(campaign: Campaign): HTMLElement {
  const card = document.createElement('div')
  card.className = 'card'

  const title = document.createElement('h3')
  title.style.fontFamily = 'var(--font-display)'
  title.style.fontSize = '1.25rem'
  title.style.fontWeight = '600'
  title.textContent = campaign.name

  const desc = document.createElement('p')
  desc.style.color = 'var(--text-secondary)'
  desc.style.fontSize = '0.875rem'
  desc.textContent = campaign.description

  const actions = document.createElement('div')
  actions.style.marginTop = 'var(--space-4)'
  actions.style.display = 'flex'
  actions.style.gap = 'var(--space-2)'

  const badge = document.createElement('span')
  badge.className = 'badge-success'
  badge.textContent = 'Completada'

  const button = document.createElement('button')
  button.className = 'btn-primary'
  button.textContent = 'Ver'

  actions.appendChild(badge)
  actions.appendChild(button)
  card.appendChild(title)
  card.appendChild(desc)
  card.appendChild(actions)

  return card
}
```