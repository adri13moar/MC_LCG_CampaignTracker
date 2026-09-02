# Shared Theme Specification

## 1. Overview

This specification defines the **shared visual foundation** used across all campaigns. Each campaign's `visual-spec.md` extends and overrides these base tokens.

---

## 2. Design Tokens

### 2.1 Colors - Base Palette

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--color-white` | `#FFFFFF` | `255, 255, 255` | Texto puro |
| `--color-black` | `#000000` | `0, 0, 0` | Negro puro |
| `--color-gray-50` | `#F8F9FA` | `248, 249, 250` | Background claro |
| `--color-gray-100` | `#F1F3F5` | `241, 243, 245` | Background alternativo |
| `--color-gray-200` | `#E9ECEF` | `233, 236, 239` | Bordes claros |
| `--color-gray-300` | `#DEE2E6` | `222, 226, 230` | Bordes |
| `--color-gray-400` | `#CED4DA` | `206, 212, 218` | Texto deshabilitado |
| `--color-gray-500` | `#ADB5BD` | `173, 181, 189` | Texto muted |
| `--color-gray-600` | `#868E96` | `134, 142, 150` | Texto secundario |
| `--color-gray-700` | `#495057` | `73, 80, 87` | Texto |
| `--color-gray-800` | `#343A40` | `52, 58, 64` | Texto dark |
| `--color-gray-900` | `#212529` | `33, 37, 41` | Background dark |

### 2.2 Semantic Colors - Base

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-success` | `#2D7A27` | Éxito, victoria |
| `--color-danger` | `#DC143C` | Error, derrota |
| `--color-warning` | `#DAA520` | Advertencia |
| `--color-info` | `#1E3A8A` | Información |

### 2.3 Spacing

| Token | Tailwind | Valor | Uso |
|-------|----------|-------|-----|
| `--space-0` | `p-0` | `0px` | Sin padding |
| `--space-1` | `p-1` | `4px` | Xs |
| `--space-2` | `p-2` | `8px` | Sm |
| `--space-3` | `p-3` | `12px` | Md |
| `--space-4` | `p-4` | `16px` | Lg |
| `--space-5` | `p-5` | `20px` | Xl |
| `--space-6` | `p-6` | `24px` | 2xl |
| `--space-8` | `p-8` | `32px` | 3xl |
| `--space-10` | `p-10` | `40px` | 4xl |
| `--space-12` | `p-12` | `48px` | 5xl |

### 2.4 Border Radius

| Token | Tailwind | Valor | Uso |
|-------|----------|-------|-----|
| `--radius-none` | `rounded-none` | `0px` | Sin border-radius |
| `--radius-sm` | `rounded-sm` | `2px` | Bordes suaves |
| `--radius-md` | `rounded` | `4px` | Default |
| `--radius-lg` | `rounded-lg` | `8px` | Cards |
| `--radius-xl` | `rounded-xl` | `12px` | Modales |
| `--radius-2xl` | `rounded-2xl` | `16px` | Elementos grandes |
| `--radius-full` | `rounded-full` | `9999px` | Circulares |

### 2.5 Shadows

| Token | Tailwind | Valor | Uso |
|-------|----------|-------|-----|
| `--shadow-none` | `shadow-none` | `none` | Sin sombra |
| `--shadow-sm` | `shadow-sm` | `0 1px 2px rgba(0,0,0,0.05)` | Sutil |
| `--shadow-md` | `shadow` | `0 4px 6px rgba(0,0,0,0.1)` | Default |
| `--shadow-lg` | `shadow-lg` | `0 10px 15px rgba(0,0,0,0.1)` | Elevado |
| `--shadow-xl` | `shadow-xl` | `0 20px 25px rgba(0,0,0,0.15)` | Modal |
| `--shadow-2xl` | `shadow-2xl` | `0 25px 50px rgba(0,0,0,0.25)` | Máximo |

### 2.6 Typography

| Token | Tailwind | Valor | Uso |
|-------|----------|-------|-----|
| `--font-sans` | `font-sans` | `'Inter', system-ui, sans-serif` | Default |
| `--font-display` | - | Campaign-specific | Títulos |
| `--font-mono` | `font-mono` | `'JetBrains Mono', Consolas, monospace` | Código/datos |

#### Font Sizes

| Token | Tailwind | Font Size | Line Height | Uso |
|-------|----------|-----------|-------------|-----|
| `--text-xs` | `text-xs` | `0.75rem` | `1rem` | Captions |
| `--text-sm` | `text-sm` | `0.875rem` | `1.25rem` | Labels |
| `--text-base` | `text-base` | `1rem` | `1.5rem` | Body |
| `--text-lg` | `text-lg` | `1.125rem` | `1.75rem` | Body large |
| `--text-xl` | `text-xl` | `1.25rem` | `1.75rem` | H3 |
| `--text-2xl` | `text-2xl` | `1.5rem` | `2rem` | H2 |
| `--text-3xl` | `text-3xl` | `1.875rem` | `2.25rem` | H1 |
| `--text-4xl` | `text-4xl` | `2.25rem` | `2.5rem` | Display |

### 2.7 Transitions

| Token | Tailwind | Valor | Uso |
|-------|----------|-------|-----|
| `--transition-fast` | `duration-150` | `150ms` | Hover states |
| `--transition-normal` | `duration-200` | `200ms` | Default |
| `--transition-slow` | `duration-300` | `300ms` | Animaciones |

---

## 3. Component Styles

### 3.1 Buttons

#### Primary Button

```css
.btn-primary {
  @apply px-4 py-2 rounded-md font-medium text-sm
         transition-all duration-200 ease-in-out;
  /* Campaign colors override via CSS variables */
  background-color: var(--color-primary);
  color: var(--text-on-primary);
}

.btn-primary:hover {
  background-color: var(--color-primary-hover);
  transform: translateY(-1px);
  box-shadow: var(--shadow-md);
}

.btn-primary:active {
  transform: translateY(0);
}
```

#### Secondary Button

```css
.btn-secondary {
  @apply px-4 py-2 rounded-md font-medium text-sm
         border transition-all duration-200;
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.btn-secondary:hover {
  background-color: var(--color-primary);
  color: var(--text-on-primary);
}
```

#### Danger Button

```css
.btn-danger {
  @apply px-4 py-2 rounded-md font-medium text-sm
         transition-all duration-200;
  background-color: var(--color-danger);
  color: white;
}

.btn-danger:hover {
  background-color: #B91C1C;
}
```

#### Ghost Button

```css
.btn-ghost {
  @apply px-4 py-2 rounded-md font-medium text-sm
         transition-all duration-200;
  color: var(--text-primary);
}

.btn-ghost:hover {
  background-color: var(--surface-hover);
}
```

### 3.2 Cards

```css
.card {
  @apply rounded-lg p-4 transition-all duration-200;
  background-color: var(--surface-card);
  border: 1px solid var(--surface-border);
}

.card:hover {
  box-shadow: var(--shadow-lg);
}

.card-elevated {
  @apply card;
  background-color: var(--surface-elevated);
  box-shadow: var(--shadow-md);
}
```

### 3.3 Badges / Status

```css
.badge {
  @apply px-2 py-0.5 rounded-full text-xs font-medium;
}

.badge-success {
  @apply badge;
  background-color: var(--color-success);
  color: white;
}

.badge-danger {
  @apply badge;
  background-color: var(--color-danger);
  color: white;
}

.badge-warning {
  @apply badge;
  background-color: var(--color-warning);
  color: var(--color-black);
}

.badge-info {
  @apply badge;
  background-color: var(--color-info);
  color: white;
}
```

#### Campaign Run Status

```css
.status-in-progress {
  @apply badge;
  background-color: var(--color-info);
  color: white;
}

.status-completed {
  @apply badge;
  background-color: var(--color-success);
  color: white;
}

.status-abandoned {
  @apply badge;
  background-color: var(--color-gray-500);
  color: white;
}
```

### 3.4 Forms

#### Text Input

```css
.input {
  @apply w-full px-3 py-2 rounded-md text-sm
         transition-all duration-200;
  background-color: var(--surface-input);
  border: 1px solid var(--surface-border);
  color: var(--text-primary);
}

.input:focus {
  @apply outline-none ring-2;
  border-color: var(--color-primary);
  ring-color: var(--color-primary);
}

.input:disabled {
  @apply opacity-50 cursor-not-allowed;
}

.input-error {
  @apply border-color: var(--color-danger);
}
```

#### Select

```css
.select {
  @apply input appearance-none cursor-pointer;
  background-image: url("data:image/svg+xml,..."); /* Chevron */
  background-repeat: no-repeat;
  background-position: right 0.5rem center;
  background-size: 1rem;
}
```

#### Checkbox

```css
.checkbox {
  @apply w-4 h-4 rounded border-2 cursor-pointer;
  border-color: var(--surface-border);
  accent-color: var(--color-primary);
}
```

### 3.5 Tables

```css
.table {
  @apply w-full text-sm;
}

.table th {
  @apply text-left font-medium py-2 px-3;
  background-color: var(--surface-header);
  color: var(--text-secondary);
}

.table td {
  @apply py-2 px-3;
  border-top: 1px solid var(--surface-border);
}

.table tbody tr:hover {
  background-color: var(--surface-hover);
}
```

### 3.6 Modal

```css
.modal-overlay {
  @apply fixed inset-0 z-50 flex items-center justify-center;
  background-color: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(4px);
}

.modal-content {
  @apply rounded-xl p-6 max-w-md w-full mx-4;
  background-color: var(--surface-elevated);
  box-shadow: var(--shadow-xl);
}
```

### 3.7 Tooltips

```css
.tooltip {
  @apply absolute z-50 px-2 py-1 text-xs rounded;
  background-color: var(--color-gray-800);
  color: white;
}
```

### 3.8 Dividers

```css
.divider {
  @apply w-full h-px my-4;
  background-color: var(--surface-border);
}

.divider-thick {
  @apply h-0.5;
}
```

---

## 4. Layout Primitives

### 4.1 Container

```css
.container {
  @apply w-full mx-auto px-4;
}

.container-sm { @apply max-w-2xl; }
.container-md { @apply max-w-4xl; }
.container-lg { @apply max-w-6xl; }
.container-full { @apply max-w-full; }
```

### 4.2 Grid System

```css
.grid {
  @apply grid gap-4;
}

.grid-cols-1 { @apply grid-cols-1; }
.grid-cols-2 { @apply grid-cols-2; }
.grid-cols-3 { @apply grid-cols-3; }
.grid-cols-4 { @apply grid-cols-4; }

@media (max-width: 639px) {
  .grid-responsive { @apply grid-cols-1; }
}

@media (min-width: 640px) and (max-width: 1023px) {
  .grid-responsive { @apply grid-cols-2; }
}

@media (min-width: 1024px) {
  .grid-responsive { @apply grid-cols-4; }
}
```

### 4.3 Flex Utilities

```css
.flex { @apply flex; }
.flex-col { @apply flex-col; }
.items-center { @apply items-center; }
.justify-between { @apply justify-between; }
.gap-2 { @apply gap-2; }
.gap-4 { @apply gap-4; }
```

---

## 5. Animation Classes

```css
/* Fade in */
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.animate-fade-in { animation: fadeIn 0.2s ease-in-out; }

/* Slide up */
@keyframes slideUp {
  from { transform: translateY(10px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

.animate-slide-up { animation: slideUp 0.3s ease-out; }

/* Pulse */
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.5; }
}

.animate-pulse { animation: pulse 2s infinite; }

/* Scale */
@keyframes scale {
  from { transform: scale(0.95); opacity: 0; }
  to { transform: scale(1); opacity: 1; }
}

.animate-scale { animation: scale 0.2s ease-out; }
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

## 7. Tailwind Base Configuration

```javascript
// tailwind.config.js - Base configuration

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Base semantic colors (overridden by campaigns)
        primary: {
          DEFAULT: 'var(--color-primary)',
          hover: 'var(--color-primary-hover)',
        },
        surface: {
          base: 'var(--surface-base)',
          card: 'var(--surface-card)',
          elevated: 'var(--surface-elevated)',
          border: 'var(--surface-border)',
          input: 'var(--surface-input)',
          header: 'var(--surface-header)',
          hover: 'var(--surface-hover)',
        },
        text: {
          primary: 'var(--text-primary)',
          secondary: 'var(--text-secondary)',
          muted: 'var(--text-muted)',
          'on-primary': 'var(--text-on-primary)',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
        display: 'var(--font-display)',
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.1)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.15)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.2)',
      },
    },
  },
  plugins: [
    // Add custom utilities
    function({ addUtilities }) {
      addUtilities({
        '.touch-target': {
          'min-height': '44px',
          'min-width': '44px',
        },
      });
    },
  ],
}
```

---

## 8. CSS Variables per Campaign

Each campaign provides its own CSS variables that override the defaults:

```css
/* Example: 001-the-rise-of-red-skull.css */
:root {
  /* Primary colors */
  --color-primary: #8B1A1A;
  --color-primary-hover: #A52020;
  --text-on-primary: #FFFFFF;

  /* Surfaces */
  --surface-base: #0A0A0A;
  --surface-card: #151515;
  --surface-elevated: #1E1E1E;
  --surface-border: #2A2A2A;
  --surface-input: #1A1A1A;
  --surface-header: #121212;
  --surface-hover: #222222;

  /* Text */
  --text-primary: #E8E8E8;
  --text-secondary: #888888;
  --text-muted: #555555;

  /* Typography */
  --font-display: 'Oswald', sans-serif;
}
```

---

## 9. Usage Example

```tsx
// Component using shared styles
export function CampaignCard({ campaign }: Props) {
  return (
    <div className="card">
      <h3 className="text-lg font-semibold">{campaign.name}</h3>
      <p className="text-secondary text-sm">{campaign.description}</p>
      <div className="mt-4 flex gap-2">
        <span className="badge-success">Completed</span>
        <button className="btn-primary">View</button>
      </div>
    </div>
  );
}
```
