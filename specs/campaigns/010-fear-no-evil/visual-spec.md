# Fear No Evil - Visual Design Specification

## 1. Contexto

**Campaña:** Fear No Evil (No Temeré Ningún Mal)
**Villanos principales:** The Hood, Dormammu, The Hand, Lilith, The Darkhold
**Temas:** Horror, sobrenatural, magia oscura, demonios, darkhold
**Inspiración visual:** Oscuridad tétrica, magia arcana, sangre, estética gótica
**Respuesta emocional:** Tensión, horror, peligro sobrenatural, coraje frente a lo oscuro

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Horror Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--horror-black` | `#0D0D0D` | `13, 13, 13` | Fondo principal |
| `--blood-red` | `#8B0000` | `139, 0, 0` | Sangre, peligro |
| `--blood-red-light` | `#B22222` | `178, 34, 34` | Hover de rojo |
| `--ghostly-purple` | `#4B0082` | `75, 0, 130` | Magia oscura, sobrenatural |
| `--bone-white` | `#E0E0E0` | `224, 224, 224` | Huesos, contraste |
| `--darkhold-red` | `#6B0000` | `107, 0, 0` | Darkhold, magia arcana |

### Colores Semánticos

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-success` | `#2D5A27` | Victoria |
| `--color-danger` | `#8B0000` | Derrota |
| `--color-warning` | `#FFD700` | Advertencias |
| `--color-info` | `#4B0082` | Información |

### Superficies

| Token | Hex | Uso |
|-------|-----|-----|
| `--surface-base` | `#050508` | Fondo |
| `--surface-card` | `#101015` | Tarjetas |
| `--surface-elevated` | `#1A1A22` | Modales |
| `--surface-border` | `#2A2A35` | Bordes |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `UnifrakturMaguntia` | `Georgia, serif` | Título de campaña |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **UnifrakturMaguntia:** Fuente gótica/blackletter, evoca horror antiguo, magia arcana, Darkhold.
- **Inter:** Limpia y legible.
- **JetBrains Mono:** Para datos numéricos.

---

## 4. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 010-Fear No Evil

module.exports = {
  theme: {
    extend: {
      colors: {
        horror: {
          black: '#0D0D0D',
        },
        blood: {
          DEFAULT: '#8B0000',
          light: '#B22222',
        },
        ghostly: {
          purple: '#4B0082',
        },
        bone: {
          white: '#E0E0E0',
        },
        darkhold: {
          red: '#6B0000',
        },
        surface: {
          base: '#050508',
          card: '#101015',
          elevated: '#1A1A22',
          border: '#2A2A35',
        },
        text: {
          primary: '#E0E0E0',
          secondary: '#888888',
          muted: '#555555',
        },
      },
      fontFamily: {
        display: ['UnifrakturMaguntia', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.6)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.7)',
        'glow-red': '0 0 12px rgba(139, 0, 0, 0.5)',
        'glow-purple': '0 0 12px rgba(75, 0, 130, 0.5)',
      },
      animation: {
        'flicker': 'flicker 3s ease-in-out infinite',
      },
      keyframes: {
        'flicker': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.8' },
        },
      },
    },
  },
}
```

---

## 5. Elemento Signature

### Cracked Crucifix / Darkhold Pages

**Descripción:** Elementos visuales de páginas del Darkhold o cruces rotas que aparecen como decoración sutil, evocando el horror sobrenatural.

**Implementación:**
- **Header:** SVG de páginas del Darkhold semitransparentes
- **Background:** Textura sutil de pergamino antiguo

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
| `--horror-black` | `bg-horror-black` |
| `--blood-red` | `text-blood`, `bg-blood` |
| `--ghostly-purple` | `text-ghostly-purple`, `bg-ghostly-purple` |
| `--bone-white` | `text-bone-white` |
| `--surface-base` | `bg-surface-base` |
| `--font-display` | `font-display` |
