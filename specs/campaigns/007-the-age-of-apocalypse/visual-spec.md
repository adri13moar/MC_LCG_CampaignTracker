# The Age of Apocalypse - Visual Design Specification

## 1. Contexto

**Campaña:** The Age of Apocalypse (La Era de Apocalipsis)
**Villanos principales:** Apocalypse, The Horsemen, Mister Sinister, Dark Beast, Magneto (antagonista)
**Temas:** Distopía, futuro apocalíptico, egipcio antiguo, mutantes vs humanos
**Inspiración visual:** Arquitectura egipcia, ruinas, desertos, estética distópica
**Respuesta emocional:** Desolación, supervivencia, batalla por la existencia

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (Apocalypse Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--apocalypse-blue` | `#1A3A5F` | `26, 58, 95` | Color principal |
| `--apocalypse-blue-dark` | `#0F1F35` | `15, 31, 53` | Bordes, sombras |
| `--egyptian-gold` | `#DAA520` | `218, 165, 32` | Acentos egipcios, premium |
| `--desolation-gray` | `#4A4A4A` | `74, 74, 74` | Ruinas, desolación |
| `--blood-red` | `#8B0000` | `139, 0, 0` | Peligro |
| `--sand-beige` | `#C2B280` | `194, 178, 128` | Arena, desertos |

### Colores Semánticos

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-success` | `#2D5A27` | Victoria |
| `--color-danger` | `#8B0000` | Derrota |
| `--color-warning` | `#DAA520` | Advertencias |
| `--color-info` | `#1A3A5F` | Información |

### Superficies

| Token | Hex | Uso |
|-------|-----|-----|
| `--surface-base` | `#0A0F18` | Fondo |
| `--surface-card` | `#141E2E` | Tarjetas |
| `--surface-elevated` | `#1E2E40` | Modales |
| `--surface-border` | `#2A3A50` | Bordes |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Cinzel Decorative` | `Georgia, serif` | Título de campaña |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **Cinzel Decorative:** Serif ornamental, evoca antiguo Egipto y poder de Apocalypse.
- **Inter:** Limpia y legible.
- **JetBrains Mono:** Para datos numéricos.

---

## 4. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 007-The Age of Apocalypse

module.exports = {
  theme: {
    extend: {
      colors: {
        apocalypse: {
          DEFAULT: '#1A3A5F',
          dark: '#0F1F35',
        },
        egyptian: {
          gold: '#DAA520',
        },
        desolation: {
          gray: '#4A4A4A',
        },
        sand: {
          beige: '#C2B280',
        },
        surface: {
          base: '#0A0F18',
          card: '#141E2E',
          elevated: '#1E2E40',
          border: '#2A3A50',
        },
        text: {
          primary: '#E0E8F0',
          secondary: '#8899AA',
          muted: '#556677',
        },
      },
      fontFamily: {
        display: ['Cinzel Decorative', 'Georgia', 'serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.5)',
        'glow-gold': '0 0 12px rgba(218, 165, 32, 0.4)',
      },
    },
  },
}
```

---

## 5. Elemento Signature

### Egyptian Hieroglyph Border

**Descripción:** Borde decorativo con motivos jeroglíficos estilizados que aparece en el header y secciones principales, evocando la estética egipcia de Apocalypse.

**Implementación:**
- **Header:** SVG con patrón jeroglífico semitransparente
- **Bordes:** Líneas decorativas con estilo egipcio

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
| `--apocalypse-blue` | `text-apocalypse`, `bg-apocalypse` |
| `--egyptian-gold` | `text-egyptian-gold`, `bg-egyptian-gold` |
| `--sand-beige` | `text-sand-beige`, `bg-sand-beige` |
| `--surface-base` | `bg-surface-base` |
| `--font-display` | `font-display` |
