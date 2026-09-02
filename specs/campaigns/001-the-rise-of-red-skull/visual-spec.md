# The Rise of Red Skull - Visual Design Specification

## 1. Contexto

**Campaña:** The Rise of Red Skull (La Tiranía de Cráneo Rojo)
**Villano principal:** Red Skull / Hydra
**Temas:** Militarismo autoritario, organización secreta, conspiración global, super-soldados
**Inspiración visual:** Estética Hydra (logo tentacular, rojo/negro/dorado), informes militares clasificados, propaganda autoritaria
**Respuesta emocional:** Tensión, amenaza constante, sensación de luchar contra una organización omnipresente

**Referencias de estilo:**
- Tarjetas de escenario con bordes rojos y dorados
- Campaign log con estética de documento clasificado
- Iconografía tentacular de Hydra
- Paleta oscura con acentos rojos agresivos

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Hydra Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--hydra-red` | `#8B1A1A` | `139, 26, 26` | Color principal, headers, acentos de acción |
| `--hydra-red-light` | `#B22222` | `178, 34, 34` | Hover states, highlights activos |
| `--hydra-red-dark` | `#5C1010` | `92, 16, 16` | Bordes, sombras rojas, énfasis sutil |
| `--hydra-gold` | `#C5A55A` | `197, 165, 90` | Dorado de autoridad, iconografía, elementos premium |
| `--hydra-gold-light` | `#D4B96A` | `212, 185, 106` | Hover de elementos dorados |
| `--hydra-black` | `#0D0D0D` | `13, 13, 13` | Negro profundo, fondos principales |
| `--hydra-steel` | `#4A4A4A` | `74, 74, 74` | Gris acero, bordes secundarios, texto muted |

### Colores Semánticos

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--color-success` | `#2D5A27` | `45, 90, 39` | Victoria, escenario completado |
| `--color-danger` | `#8B1A1A` | `139, 26, 26` | Derrota, alertas críticas (mismo que hydra-red) |
| `--color-warning` | `#C5A55A` | `197, 165, 90` | Advertencias, estado "En Progreso" |
| `--color-info` | `#4A6A8A` | `74, 106, 138` | Información neutral, tooltips |

### Superficies

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--surface-base` | `#121212` | `18, 18, 18` | Fondo de página principal |
| `--surface-card` | `#1E1E1E` | `30, 30, 30` | Tarjetas, secciones contentoras |
| `--surface-elevated` | `#2A2A2A` | `42, 42, 42` | Modales, dropdowns, overlays |
| `--surface-border` | `#333333` | `51, 51, 51` | Bordes de secciones, divisores |

### Texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--text-primary` | `#E8E8E8` | Texto principal, alto contraste |
| `--text-secondary` | `#A0A0A0` | Texto secundario, labels |
| `--text-muted` | `#666666` | Texto deshabilitado, hints |
| `--text-on-accent` | `#FFFFFF` | Texto sobre fondos de color |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Oswald` | `Impact, sans-serif` | Título de campaña, headings grandes |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo, labels, descripciones |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos, códigos, contadores |

**Justificación:**
- **Oswald:** Condensada, bold, evoca autoridad militar y propaganda. Ideal para títulos de campaña que deben sentirse como encabezados de documentos clasificados.
- **Inter:** Limpia, legible en móvil, excellent para datos y formularios.
- **JetBrains Mono:** Clara para números y datos técnicos, estilo "informe".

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
│ ▓▓▓ HEADER: Campaign Title + Status Badge ▓▓▓          │
│ "The Rise of Red Skull"  │  [En Progreso]               │
│ Fecha inicio: 2024-01-15 │  Dificultad: Normal          │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO TIMELINE (Horizontal scroll en mobile)        │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │
│  │  1   │ │  2   │ │  3   │ │  4   │ │  5   │        │
│  │Cross-│ │Absorb│ │Task- │ │ Zola │ │Red   │        │
│  │bones │ │. Man │ │master│ │      │ │Skull │        │
│  │  ✓   │ │  ✓   │ │  ◐   │ │  ○   │ │  ○   │        │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘        │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  PLAYER CARDS (Grid: 1 col mobile, 2 col tablet, 4 desktop)│
│  ┌─────────────────────┐ ┌─────────────────────┐       │
│  │ PLAYER 1            │ │ PLAYER 2            │       │
│  │ ┌─────────────────┐ │ │ ┌─────────────────┐ │       │
│  │ │ Spider-Man      │ │ │ │ Hawkeye         │ │       │
│  │ │ Agresión        │ │ │ │ Liderazgo       │ │       │
│  │ │ HP: 10          │ │ │ │ HP: 9           │ │       │
│  │ └─────────────────┘ │ │ └─────────────────┘ │       │
│  │ Obligación: [──▼─]  │ │ Obligación: [──▼─]  │       │
│  │ Tech Upgrade: [─▼─] │ │ Tech Upgrade: [─▼─] │       │
│  │ Mejora Básica:      │ │ Mejora Básica:      │       │
│  │   Tipo: [──▼─]     │ │   Tipo: [──▼─]     │       │
│  │   Nivel: [Básico]  │ │   Nivel: [Básico]  │       │
│  │ Aliados Rescatados: │ │ Aliados Rescatados: │       │
│  │  ☐ Shang-Chi       │ │  ☐ Shang-Chi       │       │
│  │  ☐ Tigre Blanco    │ │  ☐ Tigre Blanco    │       │
│  │  ☐ Caballero Luna  │ │  ☐ Caballero Luna  │       │
│  │  ☐ Elektra         │ │  ☐ Elektra         │       │
│  └─────────────────────┘ └─────────────────────┘       │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO-SPECIFIC SECTIONS                             │
│  ┌─────────────────────────────────────────────────────┐│
│  │ Escenario 1: Crossbones                             ││
│  │ Armas experimentales: ☐ Fusil láser ☐ Escudo energía││
│  │               ☐ Servopuños ☐ Exoarmadura           ││
│  ├─────────────────────────────────────────────────────┤│
│  │ Escenario 2: Absorbing Man                          ││
│  │ Contadores de Demora: [-] 0 [+]                     ││
│  ├─────────────────────────────────────────────────────┤│
│  │ Escenario 4: Zola                                   ││
│  │ Jugadores enfrentados a esbirros:                    ││
│  │   ☐ Spider-Man  ☐ Hawkeye                          ││
│  │ Aliados retirados:                                   ││
│  │   ☐ Spider-Man  ☐ Hawkeye                          ││
│  │ ¿Prisión de Hydra en juego?  ☐                      ││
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
| `< 640px` (Mobile) | Columna única, scenario timeline con scroll horizontal, player cards apilados verticalmente |
| `640px - 1024px` (Tablet) | 2 columnas para player cards, timeline completo |
| `> 1024px` (Desktop) | 4 columnas para player cards, layout completo con posibilidad de sidebar para notas |

---

## 5. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 001-The Rise of Red Skull
// Nota: Estos tokens se fusionan con la config base de Tailwind

module.exports = {
  theme: {
    extend: {
      // === COLORES DE CAMPAÑA ===
      colors: {
        hydra: {
          red: '#8B1A1A',
          'red-light': '#B22222',
          'red-dark': '#5C1010',
          gold: '#C5A55A',
          'gold-light': '#D4B96A',
          black: '#0D0D0D',
          steel: '#4A4A4A',
        },
        surface: {
          base: '#121212',
          card: '#1E1E1E',
          elevated: '#2A2A2A',
          border: '#333333',
        },
        text: {
          primary: '#E8E8E8',
          secondary: '#A0A0A0',
          muted: '#666666',
        },
        semantic: {
          success: '#2D5A27',
          danger: '#8B1A1A',
          warning: '#C5A55A',
          info: '#4A6A8A',
        },
      },

      // === TIPOGRAFÍA ===
      fontFamily: {
        display: ['Oswald', 'Impact', 'sans-serif'],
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
        'card': '0 2px 8px rgba(0, 0, 0, 0.3)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.4)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.5)',
        'glow-red': '0 0 12px rgba(139, 26, 26, 0.4)',
        'glow-gold': '0 0 12px rgba(197, 165, 90, 0.3)',
      },

      // === ANIMACIONES ===
      animation: {
        'pulse-glow': 'pulse-glow 2s ease-in-out infinite',
      },
      keyframes: {
        'pulse-glow': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(139, 26, 26, 0.3)' },
          '50%': { boxShadow: '0 0 16px rgba(139, 26, 26, 0.6)' },
        },
      },
    },
  },
}
```

### CSS Custom Properties (complemento al Tailwind config)

```css
/* Para uso en componentes donde Tailwind no cubre el token específico */
:root {
  --color-hydra-red: #8B1A1A;
  --color-hydra-gold: #C5A55A;
  --color-hydra-black: #0D0D0D;
  --surface-base: #121212;
  --surface-card: #1E1E1E;
  --surface-elevated: #2A2A2A;
}
```

---

## 6. Estilizado de Componentes

### Campaign Header

```
Estilo: Gradiente oscuro de fondo con borde inferior dorado
┌─────────────────────────────────────────────────┐
│ ▓▓ Fondo: gradient(hydra-black → hydra-red-dark) │
│                                                   │
│  THE RISE OF RED SKULL                            │
│  Fuente: font-display, text-display, text-primary │
│                                                   │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐      │
│  │ En       │  │ Inicio:  │  │ Normal   │      │
│  │ Progreso │  │ 15/01/24 │  │          │      │
│  │ (gold)   │  │ (secondary)│ │ (info)   │      │
│  └──────────┘  └──────────┘  └──────────┘      │
│                                                   │
│  ▓▓ Borde inferior: 2px solid hydra-gold ▓▓      │
└─────────────────────────────────────────────────┘
```

**Clases Tailwind:**
```
bg-gradient-to-r from-hydra-black to-hydra-red-dark
border-b-2 border-hydra-gold
p-campaign-header
```

### Scenario Timeline Card

```
Estilo: Tarjeta compacta con indicador de estado
┌───────────────┐
│  ◉ 1          │  ← Número de escenario
│  Crossbones   │  ← Nombre del villain
│  ──────────── │
│  ● Completado │  → Borde izquierdo verde (success)
│  ○ Pendiente  │  → Borde izquierdo gray (muted)
│  ◐ En curso   │  → Borde izquierdo gold (warning)
└───────────────┘
```

**Clases Tailwind:**
```
bg-surface-card border-l-card-accent
border-l-semantic-success (completado)
border-l-hydra-gold (en curso)
border-l-hydra-steel (pendiente)
rounded-card shadow-card
```

### Player Card

```
Estilo: Tarjeta con header de color de aspecto
┌─────────────────────────────────┐
│ ▓▓ HEADER: color del aspecto ▓▓│
│  Spider-Man                     │  ← font-display, text-h2
│  Agresión                       │  ← font-body, text-body-sm
│  HP: ●●●●●●●●●● 10/10         │  ← font-mono, barra de vida
├─────────────────────────────────┤
│  Contenido de la tarjeta:       │
│  - Obligación: [dropdown]       │
│  - Tech Upgrade: [dropdown]     │
│  - Mejora Básica: [toggle]      │
│  - Aliados: [checkboxes]        │
│                                 │
│  ▓▓ Borde: 1px solid surface-border ▓▓
│  ▓▓ Shadow: shadow-card         ▓▓
└─────────────────────────────────┘
```

**Colores de aspecto:**
| Aspecto | Color Header | Token |
|---------|--------------|-------|
| Agresión | Rojo | `bg-red-700` |
| Liderazgo | Azul | `bg-blue-700` |
| Protección | Verde | `bg-green-700` |
| Justicia | Amarillo | `bg-yellow-600` |

**Clases Tailwind:**
```
bg-surface-card rounded-card shadow-card
border border-surface-border
hover:shadow-card-hover transition-shadow
```

### Status Badge

```
Estilo: Badge pill con color semántico
┌──────────────┐
│ En Progreso  │  ← warning (gold)
└──────────────┘
┌──────────────┐
│ Completado   │  ← success (green)
└──────────────┘
┌──────────────┐
│ Abandonado   │  ← danger (red)
└──────────────┘
```

**Clases Tailwind:**
```
inline-flex items-center px-badge py-1
rounded-full text-caption font-body
bg-semantic-warning/20 text-semantic-warning (en progreso)
bg-semantic-success/20 text-semantic-success (completado)
bg-semantic-danger/20 text-semantic-danger (abandonado)
```

### Form Elements

**Dropdown (Select):**
```
bg-surface-elevated border border-surface-border
text-text-primary font-body text-body
rounded-button px-3 py-2
focus:ring-2 focus:ring-hydra-gold focus:border-hydra-gold
```

**Checkbox (Custom):**
```
 appearance-none w-4 h-4 rounded-badge
 border border-hydra-steel bg-surface-card
 checked:bg-hydra-red checked:border-hydra-red
 focus:ring-2 focus:ring-hydra-gold focus:ring-offset-0
```

**Number Input (Stepper):**
```
bg-surface-elevated border border-surface-border
text-text-primary font-mono text-mono
rounded-button
[-] [  0  ] [+]  ← Layout horizontal
```

**Textarea (Notes):**
```
bg-surface-card border border-surface-border
text-text-primary font-body text-body
rounded-card p-card-padding
focus:ring-2 focus:ring-hydra-gold
resize-y min-h-32
```

---

## 7. Elemento Signature

### Hydra Shield Emblem

**Descripción:** El escudo tentacular de Hydra como elemento visual distintivo de la campaña. Aparece como sutil watermark en el header de la página y como icono junto al título de la campaña.

**Implementación:**
- **Header:** SVG semitransparente (opacity 5-10%) posicionado como background en el campaign header
- **Icono:** SVG inline junto al título, tamaño 24x24px, color `hydra-gold`
- **Hover:** Efecto de glow sutil en el icono (`shadow-glow-gold`)

**Aparición:**
1. Campaign Header: como watermark de fondo
2. Título de campaña: como icono inline antes del texto
3. Scenario cards: como indicador de escenario completado (checkmark dentro del escudo)
4. Botón de estado "En Progreso": glow rojo pulsante

**Referencia visual:**
```
    ╱╲
   ╱  ╲
  ╱ ◉◉ ╲      ← Tentáculos del logo Hydra
 ╱  ╱╲  ╲
╱──╱──╲──╲
   ╲  ╱
    ╲╱
```

---

## 8. Responsive y Mobile

### Breakpoints

```css
/* Mobile: < 640px */
@media (max-width: 639px) {
  /* Layout: columna única */
  /* Scenario timeline: scroll horizontal */
  /* Player cards: apilados verticalmente */
  /* Header: stack vertical de badges */
}

/* Tablet: 640px - 1024px */
@media (min-width: 640px) and (max-width: 1023px) {
  /* Layout: 2 columnas para player cards */
  /* Scenario timeline: completo */
  /* Header: horizontal */
}

/* Desktop: >= 1024px */
@media (min-width: 1024px) {
  /* Layout: 4 columnas para player cards */
  /* Scenario timeline: completo */
  /* Header: horizontal con más espacio */
  /* Opcional: sidebar para notas */
}
```

### Touch Targets

- **Mínimo:** 44px x 44px para botones interactivos
- **Espaciado entre elementos:** 8px mínimo
- **Checkboxes:** 44px x 44px área de toque (aunque el visual sea 16x16)
- **Dropdowns:** Altura mínima 44px

### Scroll Behavior

- **Scenario Timeline:** `overflow-x-auto` en mobile, `flex-nowrap` con `min-w-max`
- **Sticky Header:** `position: sticky; top: 0; z-index: 10` para el campaign header
- **Cards:** `overflow: hidden` para contener contenido

### Mobile-Specific Adjustments

| Elemento | Mobile | Desktop |
|----------|--------|---------|
| Campaign Header | Stack vertical, badges apilados | Horizontal, badges en fila |
| Scenario Timeline | Scroll horizontal, cards de 80px ancho | Flex completo, cards de 120px |
| Player Cards | 1 columna, cards completas | 2-4 columnas, cards compactas |
| Scenario Sections | Stack vertical | Pueden ser 2 columnas |
| Notes | Full width | Puede ser sidebar |

---

## Appendix: Referencia de Tokens para Tailwind

### Mapeo de tokens CSS a clases Tailwind

| Token CSS | Clase Tailwind |
|-----------|----------------|
| `--hydra-red` | `text-hydra-red`, `bg-hydra-red`, `border-hydra-red` |
| `--hydra-gold` | `text-hydra-gold`, `bg-hydra-gold`, `border-hydra-gold` |
| `--surface-base` | `bg-surface-base` |
| `--surface-card` | `bg-surface-card` |
| `--surface-elevated` | `bg-surface-elevated` |
| `--text-primary` | `text-text-primary` |
| `--text-secondary` | `text-text-secondary` |
| `--font-display` | `font-display` |
| `--font-body` | `font-body` |
| `--font-mono` | `font-mono` |
