# Galaxy's Most Wanted - Visual Design Specification

## 1. Contexto

**Campaña:** Galaxy's Most Wanted (Los Más Buscados de la Galaxia)
**Villanos principales:** Drang, The Collector, Kang, Thanos, Star-Lord (villain)
**Temas:** Espacio profundo, Guardians of the Galaxy, cacería de recompensas, artefactos cósmicos, mercado intergaláctico
**Inspiración visual:** Nebulosas coloridas, estaciones espaciales, mapas estelares, estética retro-futurista de los Guardians
**Respuesta emocional:** Aventura, descubrimiento, peligro cósmico, diversión desenfrenada

**Referencias de estilo:**
- Paleta cósmica con degradados de nebulosa
- Iconografía de artefactos galácticos
- Estética de "most wanted" / cartel de cacería
- Elementos de mercado intergaláctico (cartas, créditos)

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Cosmic Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--cosmic-blue` | `#0A1628` | `10, 22, 40` | Fondo principal, espacio profundo |
| `--cosmic-blue-light` | `#1A2A4A` | `26, 42, 74` | Superficies elevadas, headers |
| `--nebula-purple` | `#4A1A6B` | `74, 26, 107` | Acentos principales, gradientes |
| `--nebula-purple-light` | `#6A2A8B` | `106, 42, 139` | Hover states, highlights |
| `--star-gold` | `#FFD700` | `255, 215, 0` | Créditos, artefactos, elementos premium |
| `--star-gold-light` | `#FFE44D` | `255, 228, 77` | Hover de elementos dorados |
| `--cosmic-teal` | `#00CED1` | `0, 206, 209` | Información, datos, acentos tech |
| `--cosmic-teal-dark` | `#008B8B` | `0, 139, 139` | Hover de teal |

### Colores Semánticos

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--color-success` | `#00C853` | `0, 200, 83` | Victoria, escenario completado |
| `--color-danger` | `#FF1744` | `255, 23, 68` | Derrota, alertas críticas |
| `--color-warning` | `#FFD700` | `255, 215, 0` | Advertencias, créditos (mismo que star-gold) |
| `--color-info` | `#00CED1` | `0, 206, 209` | Información neutral (mismo que cosmic-teal) |

### Superficies

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--surface-base` | `#060D18` | `6, 13, 24` | Fondo de página (espacio profundo) |
| `--surface-card` | `#0F1A2E` | `15, 26, 46` | Tarjetas, secciones contentoras |
| `--surface-elevated` | `#1A2A4A` | `26, 42, 74` | Modales, dropdowns, overlays |
| `--surface-border` | `#2A3A5A` | `42, 58, 90` | Bordes de secciones, divisores |

### Texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--text-primary` | `#E0E8F0` | Texto principal, alto contraste |
| `--text-secondary` | `#8899AA` | Texto secundario, labels |
| `--text-muted` | `#556677` | Texto deshabilitado, hints |
| `--text-on-accent` | `#FFFFFF` | Texto sobre fondos de color |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Orbitron` | `Arial Black, sans-serif` | Título de campaña, headings grandes |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo, labels, descripciones |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos, créditos, códigos |

**Justificación:**
- **Orbitron:** Geométrica, futurista, evoca tecnología espacial y命名 de naves. Ideal para títulos de campaña con temática cósmica.
- **Inter:** Limpia, legible en móvil, excelente para datos y formularios.
- **JetBrains Mono:** Clara para números y datos técnicos, ideal para mostrar créditos y contadores.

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
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Datos numéricos, créditos |

---

## 4. Layout y Estructura

### Wireframe: Campaign Run Page

```
┌─────────────────────────────────────────────────────────┐
│ ★ HEADER: Campaign Title + Status Badge ★               │
│ "GALAXY'S MOST WANTED"     │  [En Progreso]             │
│ Fecha: 2024-01-15          │  Dificultad: Normal        │
│ ═══════════════════════════════════════════════════════════│
│ Gradient: cosmic-blue → nebula-purple                    │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO TIMELINE (con indicador de créditos)          │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │
│  │  1   │ │  2   │ │  3   │ │  4   │ │  5   │        │
│  │Drang │ │Collec│ │ Kang │ │Thanos│ │Star- │        │
│  │      │ │ tor  │ │      │ │      │ │Lord  │        │
│  │ +5 CR│ │ +8 CR│ │ +10CR│ │ +12CR│ │ +15CR│        │
│  │  ✓   │ │  ✓   │ │  ◐   │ │  ○   │ │  ○   │        │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘        │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  CREDITS OVERVIEW (Global)                              │
│  ┌─────────────────────────────────────────────────────┐│
│  │ 💰 Créditos Totales: 13    💸 Gastados: 5          ││
│  │    Disponibles: 8                                  ││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  PLAYER CARDS (con mercado de cartas)                   │
│  ┌─────────────────────┐ ┌─────────────────────┐       │
│  │ PLAYER 1            │ │ PLAYER 2            │       │
│  │ ┌─────────────────┐ │ │ ┌─────────────────┐ │       │
│  │ │ Star-Lord       │ │ │ │ Gamora          │ │       │
│  │ │ Agresión        │ │ │ │ Justicia        │ │       │
│  │ │ HP: 10          │ │ │ │ HP: 9           │ │       │
│  │ └─────────────────┘ │ │ └─────────────────┘ │       │
│  │ Créditos: 8          │ │ Créditos: 5          │       │
│  │                      │ │                      │       │
│  │ Cartas del Mercado:  │ │ Cartas del Mercado:  │       │
│  │ ┌────────────────┐  │ │ ┌────────────────┐  │       │
│  │ │ Blaster [3 CR] │  │ │ │ Armor [4 CR]   │  │       │
│  │ │ [Eliminar]      │  │ │ │ [Eliminar]      │  │       │
│  │ ├────────────────┤  │ │ ├────────────────┤  │       │
│  │ │ + Añadir Carta │  │ │ │ + Añadir Carta │  │       │
│  │ └────────────────┘  │ │ └────────────────┘  │       │
│  └─────────────────────┘ └─────────────────────┘       │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  COLLECTION & ARTIFACTS                                  │
│  ┌─────────────────────────────────────────────────────┐│
│  │ Cartas en Colección: [textarea]                      ││
│  │                                                     ││
│  │ Artefactos Galácticos:                               ││
│  │  ☐ Huevo del Monarca    ☐ Tetera Mágica            ││
│  │  ☐ Piedra Filosofal     ☐ Bola de Cristal          ││
│  │                                                     ││
│  │ ¿Control de la Gema del Poder?  ☐                   ││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│  HEADHUNTER TRACK                                        │
│  ┌─────────────────────────────────────────────────────┐│
│  │ Derrotas del Cazador: [0] [+] [-]                    ││
│  │ Cartas añadidas: Ninguna (0 derrotas)                ││
│  │ ○ Cazador de Cabezas  ○ De Cacería                  ││
│  │ ○ Culpable de Delito  ○ Secuaz                      ││
│  │ ○ Captura de Fugitivos                               ││
│  └─────────────────────────────────────────────────────┘│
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
| `< 640px` (Mobile) | Columna única, timeline con scroll horizontal, créditos overview arriba |
| `640px - 1024px` (Tablet) | 2 columnas para player cards, créditos en sidebar |
| `> 1024px` (Desktop) | Layout completo, créditos y artifacts en sidebar derecho |

---

## 5. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 002-Galaxy's Most Wanted
// Nota: Estos tokens se fusionan con la config base de Tailwind

module.exports = {
  theme: {
    extend: {
      // === COLORES DE CAMPAÑA ===
      colors: {
        cosmic: {
          blue: '#0A1628',
          'blue-light': '#1A2A4A',
          teal: '#00CED1',
          'teal-dark': '#008B8B',
        },
        nebula: {
          DEFAULT: '#4A1A6B',
          light: '#6A2A8B',
          dark: '#2E0E4A',
        },
        star: {
          gold: '#FFD700',
          'gold-light': '#FFE44D',
        },
        surface: {
          base: '#060D18',
          card: '#0F1A2E',
          elevated: '#1A2A4A',
          border: '#2A3A5A',
        },
        text: {
          primary: '#E0E8F0',
          secondary: '#8899AA',
          muted: '#556677',
        },
        semantic: {
          success: '#00C853',
          danger: '#FF1744',
          warning: '#FFD700',
          info: '#00CED1',
        },
      },

      // === TIPOGRAFÍA ===
      fontFamily: {
        display: ['Orbitron', 'Arial Black', 'sans-serif'],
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

      // === ESPACIADO ===
      spacing: {
        'campaign-header': '2rem',
        'section-gap': '1.5rem',
        'card-padding': '1rem',
        'card-gap': '0.75rem',
      },

      // === BORDES ===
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

      // === SOMBRAS ===
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.5)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.6)',
        'glow-purple': '0 0 12px rgba(74, 26, 107, 0.5)',
        'glow-gold': '0 0 12px rgba(255, 215, 0, 0.4)',
        'glow-teal': '0 0 12px rgba(0, 206, 209, 0.4)',
      },

      // === ANIMACIONES ===
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
        'star-twinkle': 'star-twinkle 3s ease-in-out infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(255, 215, 0, 0.3)' },
          '50%': { boxShadow: '0 0 16px rgba(255, 215, 0, 0.6)' },
        },
        'star-twinkle': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.6' },
        },
      },

      // === GRADIENTES (custom utilities) ===
      backgroundImage: {
        'cosmic-gradient': 'linear-gradient(135deg, #0A1628 0%, #4A1A6B 100%)',
        'nebula-gradient': 'linear-gradient(180deg, #4A1A6B 0%, #0A1628 100%)',
        'star-field': 'radial-gradient(1px 1px at 20px 30px, #FFD700, transparent), radial-gradient(1px 1px at 40px 70px, #FFFFFF, transparent)',
      },
    },
  },
}
```

### CSS Custom Properties (complemento al Tailwind config)

```css
:root {
  --color-cosmic-blue: #0A1628;
  --color-nebula-purple: #4A1A6B;
  --color-star-gold: #FFD700;
  --color-cosmic-teal: #00CED1;
  --surface-base: #060D18;
  --surface-card: #0F1A2E;
  --surface-elevated: #1A2A4A;
}
```

---

## 6. Estilizado de Componentes

### Campaign Header

```
Estilo: Gradiente cósmico de fondo con estrellas sutiles
┌─────────────────────────────────────────────────────────┐
│ ★ Fondo: cosmic-gradient (blue → purple) con star-field │
│                                                   │
│  GALAXY'S MOST WANTED                               │
│  Fuente: font-display, text-display, text-primary │
│  (con text-shadow para efecto de brillo)           │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │ En       │  │ Inicio:  │  │ Normal   │      │
│  │ Progreso │  │ 15/01/24 │  │          │      │
│  │ (gold)   │  │ (secondary)│ │ (info)   │      │
│  └──────────┘  └──────────┘  └──────────┘      │
│                                                   │
│  ▓▓ Borde inferior: 2px solid star-gold ▓▓        │
└─────────────────────────────────────────────────────┘
```

**Clases Tailwind:**
```
bg-cosmic-gradient bg-star-field
border-b-2 border-star-gold
p-campaign-header
```

### Credits Overview Card

```
Estilo: Tarjeta destacada con borde dorado y glow
┌─────────────────────────────────────────────────────┐
│ 💰 CRÉDITOS TOTALES: 13                             │
│    Gastados: 5  │  Disponibles: 8                   │
│                                                   │
│  ▓▓ Borde: 1px solid star-gold ▓▓                 │
│  ▓▓ Shadow: shadow-glow-gold ▓▓                   │
└─────────────────────────────────────────────────────┘
```

**Clases Tailwind:**
```
bg-surface-card border border-star-gold
shadow-glow-gold rounded-card p-card-padding
font-mono text-mono
```

### Scenario Timeline Card

```
Estilo: Tarjeta cósmica con indicador de créditos ganados
┌───────────────┐
│  ★ 1          │  ← Número de escenario (estrella)
│  Drang        │  ← Nombre del villain
│  ──────────── │
│  +5 CR        │  ← Créditos ganados (star-gold)
│  ● Completado │  → Borde izquierdo verde (success)
│  ○ Pendiente  │  → Borde izquierdo muted
│  ◐ En curso   │  → Borde izquierdo teal (info)
└───────────────┘
```

**Clales Tailwind:**
```
bg-surface-card border-l-card-accent
border-l-semantic-success (completado)
border-l-cosmic-teal (en curso)
border-l-surface-border (pendiente)
rounded-card shadow-card
```

### Player Card

```
Estilo: Tarjeta con header de color de aspecto y sección de mercado
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Star-Lord                      │  ← font-display, text-h2
│  Agresión                       │  ← font-body, text-body-sm
│  HP: ●●●●●●●●●● 10/10         │  ← font-mono
├─────────────────────────────────┤
│  Créditos: 8  (font-mono, gold)│
│  Cartas del Mercado:            │
│  ┌────────────────────────────┐│
│  │ Blaster [3 CR] [Eliminar]  ││
│  │ + Añadir Carta             ││
│  └────────────────────────────┘│
└─────────────────────────────────┘
```

**Clases Tailwind:**
```
bg-surface-card rounded-card shadow-card
border border-surface-border
hover:shadow-card-hover transition-shadow
```

### Market Card Item

```
Estilo: Fila inline con nombre, costo y botón eliminar
┌────────────────────────────────────────────┐
│  Blaster [3 CR]                  [Eliminar] │
│  font-body text-body  │  font-mono gold  │  text-danger  │
└────────────────────────────────────────────┘
```

### Status Badge

```
Estilo: Badge pill con color semántico y icono ★
┌──────────────┐
│ ★ En Progreso│  ← warning (gold)
└──────────────┘
┌──────────────┐
│ ★ Completado │  ← success (green)
└──────────────┘
┌──────────────┐
│ ★ Abandonado │  ← danger (red)
└──────────────┘
```

### Form Elements

**Dropdown (Select):**
```
bg-surface-elevated border border-surface-border
text-text-primary font-body text-body
rounded-button px-3 py-2
focus:ring-2 focus:ring-star-gold focus:border-star-gold
```

**Checkbox (Custom) - Artefactos:**
```
appearance-none w-4 h-4 rounded-badge
border border-cosmic-teal bg-surface-card
checked:bg-star-gold checked:border-star-gold
focus:ring-2 focus:ring-nebula focus:ring-offset-0
```

**Number Input (Stepper) - Créditos:**
```
bg-surface-elevated border border-surface-border
text-text-primary font-mono text-mono
rounded-button
[-] [  0  ] [+]  ← Layout horizontal
```

---

## 7. Elemento Signature

### Star Map Background

**Descripción:** Un sutil campo de estrellas (puntos blancos y dorados de diferentes tamaños y opacidades) que aparece como background en el header y secciones principales, evocando un mapa estelar o la vista desde la nave Milano.

**Implementación:**
- **Header:** CSS `radial-gradient` con múltiples puntos de "estrellas" posicionados aleatoriamente
- **Background:** SVG inline con círculos de opacidad variable
- **Animación:** Efecto de "twinkle" sutil en algunas estrellas (`star-twinkle`)

**Aparición:**
1. Campaign Header: como fondo animado
2. Scenario Timeline: como fondo sutil detrás de las tarjetas
3. Credits Overview: como borde decorativo

**CSS Reference:**
```css
.star-field {
  background-image:
    radial-gradient(1px 1px at 10% 20%, rgba(255,215,0,0.8), transparent),
    radial-gradient(1px 1px at 30% 60%, rgba(255,255,255,0.6), transparent),
    radial-gradient(2px 2px at 50% 10%, rgba(255,215,0,0.4), transparent),
    radial-gradient(1px 1px at 70% 80%, rgba(255,255,255,0.5), transparent),
    radial-gradient(1px 1px at 90% 40%, rgba(0,206,209,0.6), transparent);
}
```

---

## 8. Responsive y Mobile

### Breakpoints

```css
/* Mobile: < 640px */
@media (max-width: 639px) {
  /* Layout: columna única */
  /* Timeline: scroll horizontal */
  /* Credits: compacto arriba */
  /* Market cards: apilados */
}

/* Tablet: 640px - 1024px */
@media (min-width: 640px) and (max-width: 1023px) {
  /* Layout: 2 columnas para player cards */
  /* Credits: sidebar izquierdo */
}

/* Desktop: >= 1024px */
@media (min-width: 1024px) {
  /* Layout: completo con sidebar */
  /* Credits: sidebar derecho */
  /* Market: más espacio */
}
```

### Touch Targets

- **Mínimo:** 44px x 44px para botones interactivos
- **Espaciado entre elementos:** 8px mínimo
- **Checkboxes (Artefactos):** 44px x 44px área de toque
- **Botón "Añadir Carta":** 44px altura mínima

### Scroll Behavior

- **Scenario Timeline:** `overflow-x-auto` en mobile, flex con `min-w-max`
- **Market Cards:** `overflow-y-auto` con max-height en mobile
- **Sticky Header:** `position: sticky; top: 0; z-index: 10`

### Mobile-Specific Adjustments

| Elemento | Mobile | Desktop |
|----------|--------|---------|
| Campaign Header | Stack vertical, gradient simplificado | Horizontal, star-field completo |
| Credits Overview | Full width, compacto | Sidebar derecho |
| Scenario Timeline | Scroll horizontal, cards de 80px | Flex completo, cards de 120px |
| Player Cards | 1 columna, market cards apilados | 2-4 columnas |
| Artifacts | 2 columnas | 4 columnas |

---

## Appendix: Referencia de Tokens para Tailwind

### Mapeo de tokens CSS a clases Tailwind

| Token CSS | Clase Tailwind |
|-----------|----------------|
| `--cosmic-blue` | `text-cosmic-blue`, `bg-cosmic-blue`, `border-cosmic-blue` |
| `--nebula-purple` | `text-nebula`, `bg-nebula`, `border-nebula` |
| `--star-gold` | `text-star-gold`, `bg-star-gold`, `border-star-gold` |
| `--cosmic-teal` | `text-cosmic-teal`, `bg-cosmic-teal`, `border-cosmic-teal` |
| `--surface-base` | `bg-surface-base` |
| `--surface-card` | `bg-surface-card` |
| `--surface-elevated` | `bg-surface-elevated` |
| `--text-primary` | `text-text-primary` |
| `--text-secondary` | `text-text-secondary` |
| `--font-display` | `font-display` |
| `--font-body` | `font-body` |
| `--font-mono` | `font-mono` |
