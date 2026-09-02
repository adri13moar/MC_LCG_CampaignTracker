# NeXt Evolution - Visual Design Specification

## 1. Contexto

**Campaña:** NeXt Evolution (La Próxima Evolución)
**Villanos principales:** Mojo, The Brood, The Master Mold, The Sentinels, The Phalanx
**Temas:** X-Force, Cable, futuro tech, guerra temporal, evolución
**Inspiración visual:** Cable tech, metal, circuitos, estética militar futurista
**Respuesta emocional:** Táctico, tecnológico, urgencia temporal

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Tech/Military Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--xforce-black` | `#1A1A1A` | `26, 26, 26` | Fondo principal |
| `--xforce-black-light` | `#2A2A2A` | `42, 42, 42` | Superficies elevadas |
| `--tech-silver` | `#B0B0B0` | `176, 176, 176` | Acentos tech, datos |
| `--cable-gold` | `#DAA520` | `218, 165, 32` | Acentos de Cable, premium |
| `--blood-red` | `#8B0000` | `139, 0, 0` | Peligro, acción |
| `--tactical-green` | `#4A7A4A` | `74, 122, 74` | Éxito, sistemas activos |

### Colores Semánticos

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-success` | `#4A7A4A` | Victoria |
| `--color-danger` | `#8B0000` | Derrota |
| `--color-warning` | `#DAA520` | Advertencias |
| `--color-info` | `#B0B0B0` | Información |

### Superficies

| Token | Hex | Uso |
|-------|-----|-----|
| `--surface-base` | `#0D0D0D` | Fondo |
| `--surface-card` | `#181818` | Tarjetas |
| `--surface-elevated` | `#252525` | Modales |
| `--surface-border` | `#353535` | Bordes |

### Texto

| Token | Hex | Uso |
|-------|-----|-----|
| `--text-primary` | `#E0E0E0` | Texto principal |
| `--text-secondary` | `#909090` | Texto secundario |
| `--text-muted` | `#606060` | Texto deshabilitado |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Orbitron` | `Arial Black, sans-serif` | Título de campaña |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **Orbitron:** Geométrica, futurista, evoca tecnología militar y Cable.
- **Inter:** Limpia y legible.
- **JetBrains Mono:** Para datos numéricos y tácticos.

---

## 4. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 006-NeXt Evolution

module.exports = {
  theme: {
    extend: {
      colors: {
        xforce: {
          black: '#1A1A1A',
          'black-light': '#2A2A2A',
        },
        tech: {
          silver: '#B0B0B0',
        },
        cable: {
          gold: '#DAA520',
        },
        tactical: {
          green: '#4A7A4A',
        },
        surface: {
          base: '#0D0D0D',
          card: '#181818',
          elevated: '#252525',
          border: '#353535',
        },
        text: {
          primary: '#E0E0E0',
          secondary: '#909090',
          muted: '#606060',
        },
      },
      fontFamily: {
        display: ['Orbitron', 'Arial Black', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.5)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.6)',
        'glow-silver': '0 0 12px rgba(176, 176, 176, 0.4)',
        'glow-gold': '0 0 12px rgba(218, 165, 32, 0.4)',
      },
    },
  },
}
```

---

## 5. Elemento Signature

### Circuit Board Pattern

**Descripción:** Patrón sutil de circuitos tech que aparece como background en secciones principales, evocando la naturaleza cibernética de Cable y X-Force.

**Implementación:**
- **Header:** SVG con líneas de circuito semitransparentes
- **Bordes:** Líneas de circuito como decoración de bordes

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
| `--xforce-black` | `bg-xforce-black` |
| `--tech-silver` | `text-tech-silver`, `bg-tech-silver` |
| `--cable-gold` | `text-cable-gold`, `bg-cable-gold` |
| `--surface-base` | `bg-surface-base` |
| `--font-display` | `font-display` |
