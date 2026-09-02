# Sinister Motives - Visual Design Specification

## 1. Contexto

**Campaña:** Sinister Motives (Motivos Siniestros)
**Villanos principales:** Venom, Mysterio, The Sinister Six, Kraven, The Green Goblin
**Temas:** Symbiotes, Spider-Man oscuro, horror orgánico, mutate,双面
**Inspiración visual:** Tintas de symbiote, movimientos orgánicos, oscuridad con destellos de color, estética de Spider-Verse
**Respuesta emocional:** Inquietud, peligro orgánico, tensión, lo sobrenatural mezclado con lo tecnológico

**Referencias de estilo:**
- Paleta oscura con púrpura de tentáculos y rojo de peligro
- Texturas orgánicas, formas irregulares
- Estética de "symbiote" - blanco y negro con tendeils
- Elementos de Spider-Man (telarañas, máscaras)

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Symbiote Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--symbiote-black` | `#0A0A0A` | `10, 10, 10` | Fondo principal, negro de symbiote |
| `--symbiote-white` | `#E0E0E0` | `224, 224, 224` | Acentos de symbiote, ojos |
| `--tendril-purple` | `#4B0082` | `75, 0, 130` | Tentáculos, acentos principales |
| `--tendril-purple-light` | `#6B20A2` | `107, 32, 162` | Hover states |
| `--blood-red` | `#8B0000` | `139, 0, 0` | Peligro, Spider-Man, acentos |
| `--blood-red-light` | `#B22222` | `178, 34, 34` | Hover de rojo |
| `--venom-blue` | `#1A3A5F` | `26, 58, 95` | Azul oscuro de Venom |

### Colores Semánticos

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--color-success` | `#2D5A27` | `45, 90, 39` | Victoria |
| `--color-danger` | `#8B0000` | `139, 0, 0` | Derrota (mismo que blood-red) |
| `--color-warning` | `#FFD700` | `255, 215, 0` | Advertencias |
| `--color-info` | `#4B0082` | `75, 0, 130` | Información (mismo que tendril-purple) |

### Superficies

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--surface-base` | `#050505` | `5, 5, 5` | Fondo de página (negro absoluto) |
| `--surface-card` | `#111111` | `17, 17, 17` | Tarjetas |
| `--surface-elevated` | `#1A1A1A` | `26, 26, 26` | Modales, overlays |
| `--surface-border` | `#2A2A2A` | `42, 42, 42` | Bordes |

### Texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--text-primary` | `#E8E8E8` | Texto principal |
| `--text-secondary` | `#888888` | Texto secundario |
| `--text-muted` | `#555555` | Texto deshabilitado |
| `--text-on-accent` | `#FFFFFF` | Texto sobre fondos de color |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Creepster` | `Impact, sans-serif` | Título de campaña (efecto orgánico) |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **Creepster:** Fuente decorativa con estilo orgánico/distorsionado, evoca la naturaleza unsettling de los symbiotes. Solo para el título principal.
- **Inter:** Limpia y legible para el contenido.
- **JetBrains Mono:** Para datos numéricos.

### Escala Tipográfica

| Token | Tamaño | Peso | Line-Height | Uso |
|-------|--------|------|-------------|-----|
| `--text-display` | `2.5rem` (40px) | `700` | `1.1` | Título de campaña |
| `--text-h1` | `1.75rem` (28px) | `600` | `1.2` | Títulos de sección |
| `--text-h2` | `1.25rem` (20px) | `600` | `1.3` | Subsecciones |
| `--text-body` | `1rem` (16px) | `400` | `1.5` | Texto normal |
| `--text-body-sm` | `0.875rem` (14px) | `400` | `1.5` | Labels |
| `--text-caption` | `0.75rem` (12px) | `400` | `1.4` | Notas |
| `--text-mono` | `0.875rem` (14px) | `500` | `1.4` | Datos |

---

## 4. Layout y Estructura

### Wireframe: Campaign Run Page

```
┌─────────────────────────────────────────────────────────┐
│ ~ HEADER: Campaign Title + Status Badge ~               │
│ "SINISTER MOTIVES"         │  [En Progreso]             │
│ ═══════════════════════════════════════════════════════════│
│ Gradient: symbiote-black → tendril-purple-dark           │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  SCENARIO TIMELINE                                      │
│  ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐ ┌──────┐        │
│  │  1   │ │  2   │ │  3   │ │  4   │ │  5   │        │
│  │Venom │ │Myster│ │Sinis-│ │Kra-  │ │Green │        │
│  │      │ │  io  │ │ter 6 │ │ven   │ │Goblin│        │
│  │  ✓   │ │  ✓   │ │  ◐   │ │  ○   │ │  ○   │        │
│  └──────┘ └──────┘ └──────┘ └──────┘ └──────┘        │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  PLAYER CARDS                                           │
│  ┌─────────────────────┐ ┌─────────────────────┐       │
│  │ PLAYER 1            │ │ PLAYER 2            │       │
│  │ Spider-Man          │ │ Venom               │       │
│  │ [Aspecto]           │ │ [Aspecto]           │       │
│  │ HP: ●●●●●●●●●●     │ │ HP: ●●●●●●●●●●     │       │
│  │                     │ │                     │       │
│  │ [Contenido según    │ │ [Contenido según    │       │
│  │  spec de datos]     │ │  spec de datos]     │       │
│  └─────────────────────┘ └─────────────────────┘       │
│                                                         │
├─────────────────────────────────────────────────────────┤
│  SCENARIO-SPECIFIC SECTIONS                             │
│  [Según spec de datos de la campaña]                    │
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
// tailwind.config.js — Extensión para campaña 004-Sinister Motives

module.exports = {
  theme: {
    extend: {
      colors: {
        symbiote: {
          black: '#0A0A0A',
          white: '#E0E0E0',
        },
        tendril: {
          DEFAULT: '#4B0082',
          light: '#6B20A2',
          dark: '#2E0050',
        },
        blood: {
          DEFAULT: '#8B0000',
          light: '#B22222',
        },
        venom: {
          blue: '#1A3A5F',
        },
        surface: {
          base: '#050505',
          card: '#111111',
          elevated: '#1A1A1A',
          border: '#2A2A2A',
        },
        text: {
          primary: '#E8E8E8',
          secondary: '#888888',
          muted: '#555555',
        },
        semantic: {
          success: '#2D5A27',
          danger: '#8B0000',
          warning: '#FFD700',
          info: '#4B0082',
        },
      },
      fontFamily: {
        display: ['Creepster', 'Impact', 'sans-serif'],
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
        'card': '0 2px 8px rgba(0, 0, 0, 0.5)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.6)',
        'elevated': '0 8px 24px rgba(0, 0, 0, 0.7)',
        'glow-purple': '0 0 12px rgba(75, 0, 130, 0.5)',
        'glow-red': '0 0 12px rgba(139, 0, 0, 0.4)',
      },
      animation: {
        'tendril-pulse': 'tendril-pulse 3s ease-in-out infinite',
      },
      keyframes: {
        'tendril-pulse': {
          '0%, 100%': { opacity: '0.6' },
          '50%': { opacity: '1' },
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
│ ~ Fondo: gradient(symbiote-black → tendril-purple-dark) │
│                                                   │
│  SINISTER MOTIVES                                   │
│  Fuente: font-display (Creepster), text-display   │
│  (con text-shadow púrpura y efecto distorsión)    │
│                                                   │
│  ▓▓ Borde inferior: 2px solid tendril-purple ▓▓   │
└─────────────────────────────────────────────────────┘
```

### Scenario Timeline Card

```
┌───────────────┐
│  ~ 1          │  ← Número con estilo tendril
│  Venom        │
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
│  Spider-Man                     │
│  HP: ●●●●●●●●●● 10/10         │  ← font-mono
├─────────────────────────────────┤
│  [Contenido según spec de datos]│
│                                 │
│  ▓▓ Borde con textura sutil ▓▓ │
└─────────────────────────────────┘
```

---

## 7. Elemento Signature

### Symbiote Tendrils

**Descripción:** Formas orgánicas de tentáculos de symbiote que aparecen como decoración sutil en bordes y esquinas de secciones, evocando la naturaleza viviente del simbionte.

**Implementación:**
- **Bordes:** SVG con formas curvas en las esquinas de tarjetas
- **Hover:** Los tentáculos se animan ligeramente (`tendril-pulse`)
- **Background:** Patrón sutil de tentáculos en el header

---

## 8. Responsive y Mobile

### Breakpoints

```css
@media (max-width: 639px) { /* Mobile: columna única */ }
@media (min-width: 640px) and (max-width: 1023px) { /* Tablet: 2 columnas */ }
@media (min-width: 1024px) { /* Desktop: layout completo */ }
```

### Touch Targets

- **Mínimo:** 44px x 44px

---

## Appendix: Referencia de Tokens

| Token CSS | Clase Tailwind |
|-----------|----------------|
| `--symbiote-black` | `text-symbiote-black`, `bg-symbiote-black` |
| `--tendril-purple` | `text-tendril`, `bg-tendril`, `border-tendril` |
| `--blood-red` | `text-blood`, `bg-blood`, `border-blood` |
| `--surface-base` | `bg-surface-base` |
| `--surface-card` | `bg-surface-card` |
| `--font-display` | `font-display` |
