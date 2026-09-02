# Agents of S.H.I.E.L.D. - Visual Design Specification

## 1. Contexto

**Campaña:** Agents of S.H.I.E.L.D. (Agentes de S.H.I.E.L.D.)
**Villanos principales:** HYDRA, The Leviathan, The Claw, Baron Strucker, Red Skull (variant)
**Temas:** Espionaje, tecnología SHIELD, Helicarrier, agentes, organizaciones secretas
**Inspiración visual:** SHIELD tech, azul organizacional, plata tech, estética espía
**Respuesta emocional:** Organización, táctico,高科技, cooperación

> **Pendiente:** Añadir recursos visuales oficiales de Marvel Champions cuando estén disponibles.

---

## 2. Paleta de Colores

### Colores Primarios (SHIELD Theme)

| Token | Hex | RGB | Uso |
|-------|-----|-----|-----|
| `--shield-blue` | `#1E3A8A` | `30, 58, 138` | Color principal |
| `--shield-blue-light` | `#2E5ABF` | `46, 90, 191` | Hover states |
| `--shield-blue-dark` | `#0F1F45` | `15, 31, 69` | Bordes, sombras |
| `--tech-silver` | `#C0C0C0` | `192, 192, 192` | Tech, datos |
| `--agent-black` | `#1A1A1A` | `26, 26, 26` | Fondo principal |
| `--alert-yellow` | `#FFD700` | `255, 215, 0` | Alertas, premium |

### Colores Semánticos

| Token | Hex | Uso |
|-------|-----|-----|
| `--color-success` | `#2D7A27` | Victoria |
| `--color-danger` | `#DC143C` | Derrota |
| `--color-warning` | `#FFD700` | Advertencias |
| `--color-info` | `#1E3A8A` | Información |

### Superficies

| Token | Hex | Uso |
|-------|-----|-----|
| `--surface-base` | `#0A0F1A` | Fondo |
| `--surface-card` | `#141E30` | Tarjetas |
| `--surface-elevated` | `#1E2E45` | Modales |
| `--surface-border` | `#2A3A55` | Bordes |

---

## 3. Tipografía

### Fuentes

| Rol | Fuente | Backup | Uso |
|-----|--------|--------|-----|
| Display | `Rajdhani` | `Arial, sans-serif` | Título de campaña |
| Body | `Inter` | `system-ui, sans-serif` | Texto de cuerpo |
| Mono | `JetBrains Mono` | `Consolas, monospace` | Datos numéricos |

**Justificación:**
- **Rajdhani:** Geométrica, tech, evoca tecnología SHIELD.
- **Inter:** Limpia y legible.
- **JetBrains Mono:** Para datos numéricos y clasificados.

---

## 4. Tailwind Configuration

```javascript
// tailwind.config.js — Extensión para campaña 009-Agents of S.H.I.E.L.D.

module.exports = {
  theme: {
    extend: {
      colors: {
        shield: {
          DEFAULT: '#1E3A8A',
          'light': '#2E5ABF',
          'dark': '#0F1F45',
        },
        tech: {
          silver: '#C0C0C0',
        },
        agent: {
          black: '#1A1A1A',
        },
        alert: {
          yellow: '#FFD700',
        },
        surface: {
          base: '#0A0F1A',
          card: '#141E30',
          elevated: '#1E2E45',
          border: '#2A3A55',
        },
        text: {
          primary: '#E0E8F0',
          secondary: '#8899AA',
          muted: '#556677',
        },
      },
      fontFamily: {
        display: ['Rajdhani', 'Arial', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Consolas', 'monospace'],
      },
      boxShadow: {
        'card': '0 2px 8px rgba(0, 0, 0, 0.4)',
        'card-hover': '0 4px 16px rgba(0, 0, 0, 0.5)',
        'glow-blue': '0 0 12px rgba(30, 58, 138, 0.5)',
        'glow-silver': '0 0 12px rgba(192, 192, 192, 0.4)',
      },
    },
  },
}
```

---

## 5. Elemento Signature

### SHIELD Eagle Emblem

**Descripción:** El águila de SHIELD como icono decorativo que aparece en el header y como marca de agua sutil.

**Implementación:**
- **Header:** SVG del águila SHIELD semitransparente
- **Bordes:** Líneas con estilo tech/shield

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
| `--shield-blue` | `text-shield`, `bg-shield` |
| `--tech-silver` | `text-tech-silver`, `bg-tech-silver` |
| `--alert-yellow` | `text-alert-yellow`, `bg-alert-yellow` |
| `--surface-base` | `bg-surface-base` |
| `--font-display` | `font-display` |
