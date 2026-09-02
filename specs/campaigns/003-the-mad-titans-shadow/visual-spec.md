# The Mad Titan's Shadow - Visual Design Specification

## 1. Contexto

**Campaña:** The Mad Titan's Shadow (La Sombra del Titán Loco)
**Villanos principales:** Ebony Maw, Proxima Midnight, Corvus Glaive, Cull Obsidian, Thanos
**Temas:** Thanos, Gemas del Infinito, amenaza cósmica, destino, equilibrio
**Inspiración visual:** Guantelete del Infinito, nebulosas oscuras, poder cósmico, estética regal y ominosa
**Respuesta emocional:** Poder abrumador, destino inevitable, amenaza a escala universal

**Referencias de estilo:**
- Paleta oscura con acentos de gemas (colores de cada Gema del Infinito)
- Iconografía del Guantelete del Infinito
- Estética de "titan loco" - poder desmesurado, equilibrio
- Elementos de las Black Order (villanos secundarios)

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Titan Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--titan-purple` | `#6B2D8B` | `107, 45, 139` | Color principal, headers, acentos de poder |
| `--titan-purple-light` | `#8B3DAB` | `139, 61, 171` | Hover states, highlights activos |
| `--titan-purple-dark` | `#4A1A6B` | `74, 26, 107` | Bordes, sombras, énfasis sutil |
| `--infinity-gold` | `#FFD700` | `255, 215, 0` | Gemas del Infinito, elementos premium |
| `--infinity-gold-light` | `#FFE44D` | `255, 228, 77` | Hover de elementos dorados |
| `--titan-black` | `#0D0D0D` | `13, 13, 13` | Negro profundo, fondos principales |
| `--titan-steel` | `#4A4A4A` | `74, 74, 74` | Gris acero, bordes secundarios |

### Colores de las Gemas del Infinito (Acentos)

| Token | Hex | RGB | Gema | Uso |
|-------|-----|-----|------|-----|
| `--soul-orange` | `#FF6B35` | `255, 107, 53` | Soul Stone | Acentos de alma, vida |
| `--reality-red` | `#DC143C` | `220, 20, 60` | Reality Stone | Acentos de realidad |
| `--power-purple` | `#9B30FF` | `155, 48, 255` | Power Stone | Acentos de poder |
| `--mind-yellow` | `#FFD700` | `255, 215, 0` | Mind Stone | Acentos de mente (mismo que infinity-gold) |
| `--space-blue` | `#00BFFF` | `0, 191, 255` | Space Stone | Acentos de espacio |
| `--time-green` | `#00FF7F` | `0, 255, 127` | Time Stone | Acentos de tiempo |
| `--reality-orange` | `#FF8C00` | `255, 140, 0` | Reality Stone (alternate) | Acentos alternativos |

### Colores Semánticos

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--color-success` | `#2D5A27` | `45, 90, 39` | Victoria, escenario completado |
| `--color-danger` | `#DC143C` | `220, 20, 60` | Derrota, alertas críticas |
| `--color-warning` | `#FFD700` | `255, 215, 0` | Advertencias, estado "En Progreso" |
| `--color-info` | `#00BFFF` | `0, 191, 255` | Información neutral |

### Superficies

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--surface-base` | `#0A0A0F` | `10, 10, 15` | Fondo de página (cosmic void) |
| `--surface-card` | `#151520` | `21, 21, 32` | Tarjetas, secciones contentoras |
| `--surface-elevated` | `#202030` | `32, 32, 48` | Modales, dropdowns, overlays |
| `--surface-border` | `#303040` | `48, 48, 64` | Bordes de secciones, divisores |

### Texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--text-primary` | `#E8E0F0` | Texto principal, alto contraste |
| `--text-secondary` | `#9080A0` | Texto secundario, labels |
| `--text-muted` | `#605070` | Texto deshabilitado, hints |
| `--text-on-accent` | `#FFFFFF` | Texto sobre fondos de color |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Cinzel` | `Georgia, serif` | Título de campaña, headings grandes |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo, labels, descripciones |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos, contadores |

**Justificación:**
- **Cinzel:** Serif elegante, regal, evoca poder antiguo y destino. Ideal para títulos de campaña con temática de titan cósmico.
- **Inter:** Limpia, legible en móvil, excelente para datos y formularios.
- **JetBrains Mono:** Clara para números y datos técnicos.

### Escala Tipográfica

| Token | Tamaño | Peso | Line-Height | Uso |
|-------|--------|------|-------------|-----|
| `--text-display` | `2.5rem` (40px) | `700` | `1.1` | Título de campaña |
| `--text-h1` | `1.75rem` (28px) | `600` | `1.2` | Títulos de sección principales |
| `--text-h2` | `1.25rem` (20px) | `600` | `1.3` | Subsecciones, títulos de tarjetas |
| `--text-h3` | `1.125rem` (18px) | `500` | `1.4` | Títulos menores |
| `--text-body` | `1rem` (16px) | `400` | `1.5` | Texto normal |
| `--text-body-sm` | `0.875rem` (14px) | `400` | `1.5` | Texto secundario, labels |
| `--text-caption` | `0.75rem` (12px) | `400` | `1.4` | Notas al pie, hints |
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Datos numéricos, contadores |

---

## 4. Layout y Estructura

### Wireframe: Campaign Run Page

```
┌─────────────────────────────────────────────────────────┐
│ ◆ HEADER: Campaign Title + Status Badge ◆              │
│ "THE MAD TITAN'S SHADOW"    │  [En Progreso]           │
│ Fecha: 2024-01-15           │  Dificultad: Normal      │
│ ═══════════════════════════════════════════════════════════│
│ Gradient: titan-black → titan-purple-dark                │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO TIMELINE (con iconos de villanos)             │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │
│  │  1   │ │  2   │ │  3   │ │  4   │ │  5   │        │
│  │Ebony │ │Proxi-│ │Corvus│ │Cull  │ │Thanos│        │
│  │ Maw  │ │ma    │ │Glaive│ │Obsid.│ │      │        │
│  │  ✓   │ │  ✓   │ │  ◐   │ │  ○   │ │  ○   │        │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘        │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  PLAYER CARDS                                           │
│  ┌─────────────────────┐ ┌─────────────────────┐       │
│  │ PLAYER 1            │ │ PLAYER 2            │       │
│  │ ┌─────────────────┐ │ │ ┌─────────────────┐ │       │
│  │ │ Captain Marvel  │ │ │ │ Iron Man        │ │       │
│  │ │ Liderazgo       │ │ │ │ Agresión        │ │       │
│  │ │ HP: 10          │ │ │ │ HP: 10          │ │       │
│  │ └─────────────────┘ │ │ └─────────────────┘ │       │
│  │                      │ │                      │       │
│  │ [Contenido según     │ │ [Contenido según     │       │
│  │  spec de datos]      │ │  spec de datos]      │       │
│  └─────────────────────┘ └─────────────────────┘       │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  INFINITY STONES TRACK                                   │
│  ┌─────────────────────────────────────────────────────┐│
│  │ Gemas del Infinito:                                  ││
│  │  ◆ Soul  ◆ Reality  ◆ Power                        ││
│  │  ◆ Mind  ◆ Space    ◆ Time                         ││
│  │                                                     ││
│  │ [Checkboxes para cada gema obtenida]                 ││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO-SPECIFIC SECTIONS                             │
│  [Según spec de datos de la campaña]                    │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  NOTAS                                                  │
│  ┌─────────────────────────────────────────────────────┐│
│  │ [Textarea libre]                                     ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

### Comportamiento Responsive

| Breakpoint | Layout |
|------------|--------|
| `< 640px` (Mobile) | Columna única, timeline con scroll horizontal |
| `640px - 1024px` (Tablet) | 2 columnas para player cards |
| `> 1024px` (Desktop) | Layout completo, Infinity Stones en sidebar |

---

## 5. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 003-The Mad Titan's Shadow

module.exports = {
  theme: {
    extend: {
      colors: {
        titan: {
          DEFAULT: '#6B2D8B',
          light: '#8B3DAB',
          dark: '#4A1A6B',
          black: '#0D0D0D',
          steel: '#4A4A4A',
        },
        infinity: {
          gold: '#FFD700',
          'gold-light': '#FFE44D',
        },
        gem: {
          soul: '#FF6B35',
          reality: '#DC143C',
          power: '#9B30FF',
          mind: '#FFD700',
          space: '#00BFFF',
          time: '#00FF7F',
        },
        surface: {
          base: '#0A0A0F',
          card: '#151520',
          elevated: '#202030',
          border: '#303040',
        },
        text: {
          primary: '#E8E0F0',
          secondary: '#9080A0',
          muted: '#605070',
        },
        semantic: {
          success: '#2D5A27',
          danger: '#DC143C',
          warning: '#FFD700',
          info: '#00BFFF',
        },
      },
      fontFamily: {
        display: ['Cinzel', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      fontSize: {
        'display': ['2.5rem', { lineHeight: '1.1', fontWeight: '700' }],
        'h1': ['1.75rem', { lineHeight: '1.2', fontWeight: '600' }],
        'h2': ['1.25rem', { lineHeight: '1.3', fontWeight: '600' }],
        'h3': ['1.125rem', { lineHeight: '1.4', fontWeight: '500' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }],
        'caption': ['0.75rem', { lineHeight: '1.4', fontWeight: '400' }],
        'mono': ['0.875rem', { lineHeight: '1.4', fontWeight: '500' }],
      },
      spacing: {
        'campaign-header': '2rem',
        'section-gap': '1.5rem',
        'card-padding': '1rem',
        'card-gap': '0.75rem',
      },
      borderRadius: {
        'card': '0.5rem',
        'badge': '0.25rem',
        'button': '0.375rem',
      },
      borderWidth: {
        'card': '1px',
        'card-accent': '3px',
        'section': '2px',
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.5)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.6)',
        'glow-purple': '0 0 12px rgba(107, 45, 139, 0.5)',
        'glow-gold': '0 0 12px rgba(255, 215, 0, 0.4)',
      },
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'gem-pulse': 'gem-pulse 3s ease-in-out infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(107, 45, 139, 0.3)' },
          '50%': { boxShadow: '0 0 16px rgba(107, 45, 139, 0.6)' },
        },
        'gem-pulse': {
          '0%, 100%': { filter: 'brightness(1)' },
          '50%': { filter: 'brightness(1.3)' },
        },
      },
    },
  },
}
```

### CSS Custom Properties

```css
:root {
  --color-titan-purple: #6B2D8B;
  --color-infinity-gold: #FFD700;
  --gem-soul: #FF6B35;
  --gem-reality: #DC143C;
  --gem-power: #9B30FF;
  --gem-mind: #FFD700;
  --gem-space: #00BFFF;
  --gem-time: #00FF7F;
  --surface-base: #0A0A0F;
  --surface-card: #151520;
  --surface-elevated: #202030;
}
```

---

## 6. Estilizado de Componentes

### Campaign Header

```
Estilo: Gradiente oscuro con púrpura de poder
┌─────────────────────────────────────────────────────────┐
│ ◆ Fondo: gradient(titan-black → titan-purple-dark)      │
│                                                   │
│  THE MAD TITAN'S SHADOW                            │
│  Fuente: font-display (Cinzel), text-display      │
│  (con text-shadow púrpura sutil)                  │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │ En       │  │ Inicio:  │  │ Normal   │      │
│  │ Progreso │  │ 15/01/24 │  │          │      │
│  │ (gold)   │  │ (secondary)│ │ (info)   │      │
│  └──────────┘  └──────────┘  └──────────┘      │
│                                                   │
│  ▓▓ Borde inferior: 2px solid infinity-gold ▓▓    │
└─────────────────────────────────────────────────────┘
```

### Infinity Stones Track

```
Estilo: Fila de gemas con colores individuales y glow
┌─────────────────────────────────────────────────────┐
│  ◆ Soul    ◆ Reality   ◆ Power                      │
│  (orange)  (red)       (purple)                      │
│                                                   │
│  ◆ Mind    ◆ Space     ◆ Time                       │
│  (gold)    (blue)      (green)                       │
│                                                   │
│  Cada gema: checkbox custom con color de gema       │
│  Cuando está activa: glow del color de la gema     │
└─────────────────────────────────────────────────────┘
```

**Clases Tailwind:**
```
grid grid-cols-3 gap-4 (mobile: grid-cols-2)
```

### Scenario Timeline Card

```
┌───────────────┐
│  ◆ 1          │  ← Número con forma de gema
│  Ebony Maw    │  ← Nombre del villain
│  ──────────── │
│  ● Completado │  → Borde izquierdo verde
│  ○ Pendiente  │  → Borde izquierdo muted
│  ◐ En curso   │  → Borde izquierdo purple
└───────────────┘
```

### Player Card

```
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Captain Marvel                 │  ← font-display, text-h2
│  Liderazgo                      │  ← font-body
│  HP: ●●●●●●●●●● 10/10         │  ← font-mono
├─────────────────────────────────┤
│  [Contenido según spec de datos]│
└─────────────────────────────────┘
```

---

## 7. Elemento Signature

### Infinity Gauntlet Icon

**Descripción:** Una representación estilizada del Guantelete del Infinito con las 6 gemas, que aparece como icono decorativo junto al título de la campaña y como elemento visual recurrente.

**Implementación:**
- **Header:** SVG semitransparente posicionado a la derecha del título
- **Scenario Completed:** Checkmark dentro de una gema
- **Infinity Stones Track:** Gemas individuales con colores reales

**Aparición:**
1. Campaign Header: icono del guantelete a la derecha
2. Scenario completado: gema brillante
3. Infinity Stones Track: 6 gemas interactivas

---

## 8. Responsive y Mobile

### Breakpoints

```css
/* Mobile: < 640px */
@media (max-width: 639px) {
  /* Layout: columna única */
  /* Infinity Stones: grid 2 columnas */
}

/* Tablet: 640px - 1024px */
@media (min-width: 640px) and (max-width: 1023px) {
  /* Layout: 2 columnas para player cards */
}

/* Desktop: >= 1024px */
@media (min-width: 1024px) {
  /* Layout: completo con sidebar para Infinity Stones */
}
```

### Touch Targets

- **Mínimo:** 44px x 44px
- **Infinity Stones checkboxes:** 44px x 44px área de toque
- **Scenario cards:** 44px altura mínima

---

## Appendix: Referencia de Tokens

| Token CSS | Clase Tailwind |
|-----------|----------------|
| `--titan-purple` | `text-titan`, `bg-titan`, `border-titan` |
| `--infinity-gold` | `text-infinity-gold`, `bg-infinity-gold`, `border-infinity-gold` |
| `--gem-soul` | `text-gem-soul`, `bg-gem-soul`, `border-gem-soul` |
| `--gem-reality` | `text-gem-reality`, `bg-gem-reality`, `border-gem-reality` |
| `--gem-power` | `text-gem-power`, `bg-gem-power`, `border-gem-power` |
| `--gem-space` | `text-gem-space`, `bg-gem-space`, `border-gem-space` |
| `--gem-time` | `text-gem-time`, `bg-gem-time`, `border-gem-time` |
| `--surface-base` | `bg-surface-base` |
| `--surface-card` | `bg-surface-card` |
| `--font-display` | `font-display` |
