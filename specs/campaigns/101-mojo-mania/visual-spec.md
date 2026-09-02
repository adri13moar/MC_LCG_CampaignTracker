# Mojo Mania - Visual Design Specification

## 1. Contexto

**Campaña:** Mojo Mania (Manía de Mojo)
**Villanos principales:** Mojo, Spiral, The X-Babies, The Brood Queen, Mojo Jr.
**Temas:** Entretenimiento, TV shows, gladiadores, espectáculo, meta-humor
**Inspiración visual:** Pantallas de TV, neones, colores vibrantes, estética de game show
**Respuesta emocional:** Diversión, absurdo, espectáculo, entretenimiento excesivo

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Entertainment Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--mojo-yellow` | `#FFD700` | `255, 215, 0` | Color principal, neón |
| `--mojo-yellow-light` | `#FFE44D` | `255, 228, 77` | Hover, highlights |
| `--studio-black` | `#1A1A1A` | `26, 26, 26` | Fondo principal |
| `--spotlight-white` | `#FFFFFF` | `255, 255, 255` | Luz, contraste |
| `--entertainment-red` | `#FF4444` | `255, 68, 68` | Acción, peligro |
| `--neon-pink` | `#FF69B4` | `255, 105, 180` | Acentos neón |
| `--neon-blue` | `#00BFFF` | `0, 191, 255` | Acentos neón |

### Colores Semánticos

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-success` | `#00C853` | Victoria |
| `--color-danger` | `#FF4444` | Derrota |
| `--color-warning` | `#FFD700` | Advertencias |
| `--color-info` | `#00BFFF` | Información |

### Superficies

| Token | Hex | Uso |
|-------|-----|-----|
| `--surface-base` | `#0A0A10` | Fondo |
| `--surface-card` | `#151520` | Tarjetas |
| `--surface-elevated` | `#202030` | Modales |
| `--surface-border` | `#303040` | Bordes |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Bungee` | `Impact, sans-serif` | Título de campaña |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **Bungee:** Fuente display bold y divertida, evoca espectáculo, TV shows, entretenimiento.
- **Inter:** Limpia y legible.
- **JetBrains Mono:** Para datos numéricos.

---

## 4. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 101-Mojo Mania

module.exports = {
  theme: {
    extend: {
      colors: {
        mojo: {
          yellow: '#FFD700',
          'yellow-light': '#FFE44D',
        },
        studio: {
          black: '#1A1A1A',
        },
        spotlight: {
          white: '#FFFFFF',
        },
        entertainment: {
          red: '#FF4444',
        },
        neon: {
          pink: '#FF69B4',
          blue: '#00BFFF',
        },
        surface: {
          base: '#0A0A10',
          card: '#151520',
          elevated: '#202030',
          border: '#303040',
        },
        text: {
          primary: '#E8E8F0',
          secondary: '#9090A0',
          muted: '#606070',
        },
      },
      fontFamily: {
        display: ['Bungee', 'Impact', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.5)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.6)',
        'glow-yellow': '0 0 12px rgba(255, 215, 0, 0.5)',
        'glow-pink': '0 0 12px rgba(255, 105, 180, 0.5)',
        'glow-blue': '0 0 12px rgba(0, 191, 255, 0.5)',
        'neon': '0 0 8px rgba(255, 215, 0, 0.6), 0 0 16px rgba(255, 215, 0, 0.3)',
      },
      animation: {
        'neon-pulse': 'neon-pulse 2s ease-in-out infinite',
        'spotlight': 'spotlight 4s ease-in-out infinite',
      },
      keyframes: {
        'neon-pulse': {
          '0%, 100%': { textShadow: '0 0 8px rgba(255, 215, 0, 0.6)' },
          '50%': { textShadow: '0 0 16px rgba(255, 215, 0, 0.9)' },
        },
        'spotlight': {
          '0%, 100%': { opacity: '0.8' },
          '50%': { opacity: '1' },
        },
      },
    },
  },
}
```

---

## 5. Elemento Signature

### TV Screen / Spotlight Effect

**Descripción:** Elementos visuales de pantalla de TV y focos de luz que aparecen como decoración, evocando la estética de game show de Mojo.

**Implementación:**
- **Header:** Efecto de pantalla de TV con scanlines sutiles
- **Scenario Cards:** Bordes con efecto neón
- **Animation:** Efecto de spotlight pulsante

---

## 6. Responsive

```css
@media (max-width: 639px) { /* Mobile */ }
@media (min-width: 640px) and (max-width: 1023px) { /* Tablet */ }
@media (min-width: 1024px) { /* Desktop */ }
```

---

## Appendix: Tokens

| Token CSS | Clase Tailwind |
|-----------|----------------|
| `--mojo-yellow` | `text-mojo-yellow`, `bg-mojo-yellow` |
| `--neon-pink` | `text-neon-pink`, `bg-neon-pink` |
| `--neon-blue` | `text-neon-blue`, `bg-neon-blue` |
| `--studio-black` | `bg-studio-black` |
| `--surface-base` | `bg-surface-base` |
| `--font-display` | `font-display` |
