# Mutant Genesis - Visual Design Specification

## 1. Contexto

**Campaña:** Mutant Genesis (Génesis Mutante)
**Villanos principales:** Sabretooth, The Brotherhood, Bolivar Trask, Master Mold, Magneto
**Temas:** X-Men, derechos mutantes, Cerebro, futuro/pasado, equipo
**Inspiración visual:** X-Men azul/dorado, Cerebro tech, peligro rojo, estética futurista
**Respuesta emocional:** Heroísmo, trabajo en equipo, amenaza a la humanidad,esperanza

**Referencias de estilo:**
- Paleta azul X-Men con acentos dorados
- Iconografía de Cerebro (cerebro tech)
- Estética futurista con elementos de peligro
- Elementos de los X-Men (logos, uniformes)

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (X-Men Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--xmen-blue` | `#1E3A5F` | `30, 58, 95` | Color principal, headers |
| `--xmen-blue-light` | `#2E5A8F` | `46, 90, 143` | Hover states |
| `--xmen-blue-dark` | `#0F1F35` | `15, 31, 53` | Bordes, sombras |
| `--mutant-gold` | `#FFD700` | `255, 215, 0` | Acentos, elementos premium |
| `--mutant-gold-light` | `#FFE44D` | `255, 228, 77` | Hover de dorado |
| `--cerebro-silver` | `#C0C0C0` | `192, 192, 192` | Tech, datos |
| `--danger-red` | `#FF4444` | `255, 68, 68` | Peligro, alertas |

### Colores Semánticos

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--color-success` | `#2D7A27` | `45, 122, 39` | Victoria |
| `--color-danger` | `#FF4444` | `255, 68, 68` | Derrota |
| `--color-warning` | `#FFD700` | `255, 215, 0` | Advertencias |
| `--color-info` | `#1E3A5F` | `30, 58, 95` | Información |

### Superficies

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--surface-base` | `#0A1020` | `10, 16, 32` | Fondo de página |
| `--surface-card` | `#141E30` | `20, 30, 48` | Tarjetas |
| `--surface-elevated` | `#1E2E45` | `30, 46, 69` | Modales |
| `--surface-border` | `#2A3A50` | `42, 58, 80` | Bordes |

### Texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--text-primary` | `#E0E8F0` | Texto principal |
| `--text-secondary` | `#8899AA` | Texto secundario |
| `--text-muted` | `#556677` | Texto deshabilitado |
| `--text-on-accent` | `#FFFFFF` | Texto sobre fondos de color |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Rajdhani` | `Arial, sans-serif` | Título de campaña |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **Rajdhani:** Geométrica, futurista, moderna. Evoca tecnología Cerebro y estética X-Men.
- **Inter:** Limpia y legible.
- **JetBrains Mono:** Para datos numéricos.

### Escala Tipográfica

| Token | Tamaño | Peso | Uso |
|-------|--------|------|-----|
| `--text-display` | `2.5rem` | `700` | Título de campaña |
| `--text-h1` | `1.75rem` | `600` | Títulos de sección |
| `--text-h2` | `1.25rem` | `600` | Subsecciones |
| `--text-body` | `1rem` | `400` | Texto normal |
| `--text-body-sm` | `0.875rem` | `400` | Labels |
| `--text-mono` | `0.875rem` | `500` | Datos |

---

## 4. Layout y Estructura

### Wireframe: Campaign Run Page

```
┌─────────────────────────────────────────────────────────┐
│ ◉ HEADER: Campaign Title + Status Badge ◉              │
│ "MUTANT GENESIS"            │  [En Progreso]            │
│ ═══════════════════════════════════════════════════════════│
│ Gradient: surface-base → xmen-blue-dark                  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO TIMELINE                                      │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐                   │
│  │  1   │ │  2   │ │  3   │ │  4   │                   │
│  │Sabree│ │Broth-│ │Boliv.│ │Master│                   │
│  │ tooth│ │erhood│ │Trask │ │ Mold │                   │
│  │  ✓   │ │  ✓   │ │  ◐   │ │  ○   │                   │
│  └──────┘ └──────┘ └──────┘ └──────┘                   │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  PLAYER CARDS (con roles)                               │
│  ┌─────────────────────┐ ┌─────────────────────┐       │
│  │ PLAYER 1            │ │ PLAYER 2            │       │
│  │ Wolverine           │ │ Cyclops             │       │
│  │ Rol: Luchador       │ │ Rol: Comandante     │       │
│  │ HP: 10              │ │ HP: 10              │       │
│  │                     │ │                     │       │
│  │ Mejoras de función: │ │ Mejoras de función: │       │
│  │ [Dynamic dropdown]  │ │ [Dynamic dropdown]  │       │
│  │                     │ │                     │       │
│  │ Carta mejora extra: │ │ Carta mejora extra: │       │
│  │ [Free text]         │ │ [Free text]         │       │
│  │                     │ │                     │       │
│  │ Carta evento extra: │ │ Carta evento extra: │       │
│  │ [Free text]         │ │ [Free text]         │       │
│  └─────────────────────┘ └─────────────────────┘       │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  FUTURE PAST CARDS                                      │
│  ┌─────────────────────────────────────────────────────┐│
│  │ Cartas de Futuro Pasado (Escenarios 1-4):            ││
│  │ Escenario 1: [Dropdown]                              ││
│  │ Escenario 2: [Dropdown]                              ││
│  │ Escenario 3: [Dropdown]                              ││
│  │ Escenario 4: [Dropdown]                              ││
│  │                                                     ││
│  │ En Zona de Victoria:                                 ││
│  │  ☐ Nimrod  ☐ Bastión  ☐ Portal de Nimrod           ││
│  │  ☐ Maquinaciones  ☐ Tecnología Nanocentinela       ││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  JUBILEE & CAPTURED ALLIES                              │
│  ┌─────────────────────────────────────────────────────┐│
│  │ Júbilo:                                             ││
│  │  ☐ En juego (Esc. 2)  ☐ En juego (Esc. 3)         ││
│  │  ☐ Retirada (Esc. 3)  ☐ En juego (Esc. 4)         ││
│  │  ☐ Retirada (Esc. 4)                               ││
│  │                                                     ││
│  │ Aliados Capturados (Esc. 2):                         ││
│  │  ☐ Bala de Cañón  ☐ Bum Bum                        ││
│  │  ☐ Rictor        ☐ Loba Venenosa                   ││
│  │                                                     ││
│  │ Aliados Retirados (Esc. 3):                          ││
│  │ [Free text]                                         ││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│  ROLE UPGRADES IN PLAY (Grid)                           │
│  ┌─────────────────────────────────────────────────────┐│
│  │         │ Esc. 1  │ Esc. 2  │ Esc. 3  │ Esc. 4    ││
│  │ Player 1│ [Dropdown]│[Dropdown]│[Dropdown]│[Dropdown]││
│  │ Player 2│ [Dropdown]│[Dropdown]│[Dropdown]│[Dropdown]││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│  SCENARIO DEFEATS                                       │
│  ┌─────────────────────────────────────────────────────┐│
│  │  ☐ Policías Asustados Derrotado                     ││
│  │  ☐ Localizar a los Prisioneros Derrotado            ││
│  │  ☐ El Enemigo de mi Enemigo Derrotado               ││
│  │  ☐ Ataque Sorpresa Derrotado                        ││
│  └─────────────────────────────────────────────────────┘│
│                                                         │
├─────────────────────────────────────────────────────────┤
│  NOTAS                                                  │
│  ┌─────────────────────────────────────────────────────┐│
│  │ [Textarea libre]                                     ││
│  └─────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────┘
```

---

## 5. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 005-Mutant Genesis

module.exports = {
  theme: {
    extend: {
      colors: {
        xmen: {
          blue: '#1E3A5F',
          'blue-light': '#2E5A8F',
          'blue-dark': '#0F1F35',
        },
        mutant: {
          gold: '#FFD700',
          'gold-light': '#FFE44D',
        },
        cerebro: {
          silver: '#C0C0C0',
        },
        danger: {
          DEFAULT: '#FF4444',
        },
        surface: {
          base: '#0A1020',
          card: '#141E30',
          elevated: '#1E2E45',
          border: '#2A3A50',
        },
        text: {
          primary: '#E0E8F0',
          secondary: '#8899AA',
          muted: '#556677',
        },
        semantic: {
          success: '#2D7A27',
          danger: '#FF4444',
          warning: '#FFD700',
          info: '#1E3A5F',
        },
      },
      fontFamily: {
        display: ['Rajdhani', 'Arial', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      fontSize: {
        'display': ['2.5rem', { lineHeight: '1.1', fontWeight: '700' }],
        'h1': ['1.75rem', { lineHeight: '1.2', fontWeight: '600' }],
        'h2': ['1.25rem', { lineHeight: '1.3', fontWeight: '600' }],
        'body-sm': ['0.875rem', { lineHeight: '1.5', fontWeight: '400' }],
        'caption': ['0.75rem', { lineHeight: '1.4', fontWeight: '400' }],
        'mono': ['0.875rem', { lineHeight: '1.4', fontWeight: '500' }],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.5)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.6)',
        'glow-blue': '0 0 12px rgba(30, 58, 95, 0.5)',
        'glow-gold': '0 0 12px rgba(255, 215, 0, 0.4)',
      },
      animation: {
        'cerebro-pulse': 'cerebro-pulse 2s ease-in-out infinite',
      },
      keyframes: {
        'cerebro-pulse': {
          '0%, 100%': { boxShadow: '0 0 8px rgba(192, 192, 192, 0.3)' },
          '50%': { boxShadow: '0 0 16px rgba(192, 192, 192, 0.6)' },
        },
      },
    },
  },
}
```

---

## 6. Estilizado de Componentes

### Campaign Header

```
┌─────────────────────────────────────────────────────────┐
│ ◉ Fondo: gradient(surface-base → xmen-blue-dark)        │
│                                                   │
│  MUTANT GENESIS                                     │
│  Fuente: font-display (Rajdhani), text-display    │
│                                                   │
│  ▓▓ Borde inferior: 2px solid mutant-gold ▓▓      │
└─────────────────────────────────────────────────────┘
```

### Role Selector

```
┌─────────────────────────────────┐
│  Rol: [Dropdown]                │
│  Aspectos asociados:            │
│  Agresividad + Liderazgo        │  ← text-secondary
│                                 │
│  ▓▓ Highlight si hay duplicados ▓▓ │
│  ▓▓ border-danger              ▓▓ │
└─────────────────────────────────┘
```

### Role Upgrades Grid

```
┌─────────────────────────────────────────────────────┐
│         │ Esc. 1    │ Esc. 2    │ Esc. 3    │ Esc. 4  │
│ Player 1│ [Dropdown]│ [Dropdown]│ [Dropdown]│ [Dropdown]│
│ Player 2│ [Dropdown]│ [Dropdown]│ [Dropdown]│ [Dropdown]│
└─────────────────────────────────────────────────────┘
```

---

## 7. Elemento Signature

### Cerebro Interface Icon

**Descripción:** Una representación estilizada de la interfaz de Cerebro (cerebro tech con ondas de energía) que aparece como icono decorativo y como elemento visual de fondo sutil.

**Implementación:**
- **Header:** SVG semitransparente de Cerebro
- **Future Past Section:** Ondas de energía como borde decorativo
- **Animation:** Pulso sutil en el icono de Cerebro

---

## 8. Responsive y Mobile

### Breakpoints

```css
@media (max-width: 639px) { /* Mobile: columna única, grid apilado */ }
@media (min-width: 640px) and (max-width: 1023px) { /* Tablet: 2 columnas */ }
@media (min-width: 1024px) { /* Desktop: layout completo con grid */ }
```

### Touch Targets

- **Mínimo:** 44px x 44px
- **Role Upgrades Grid:** Scroll horizontal en mobile

---

## Appendix: Referencia de Tokens

| Token CSS | Clase Tailwind |
|-----------|----------------|
| `--xmen-blue` | `text-xmen-blue`, `bg-xmen-blue`, `border-xmen-blue` |
| `--mutant-gold` | `text-mutant-gold`, `bg-mutant-gold`, `border-mutant-gold` |
| `--cerebro-silver` | `text-cerebro-silver`, `bg-cerebro-silver` |
| `--surface-base` | `bg-surface-base` |
| `--surface-card` | `bg-surface-card` |
| `--font-display` | `font-display` |
