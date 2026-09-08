# {Campaign Name} — Visual Specification

> Estructura en **5 fases** compartida con las otras skills del proyecto.
> Esta plantilla es para la spec **visual/estética** de una campaña: paleta,
> tipografía, tokens de Tailwind y apariencia de componentes. Se basa en la
> identidad visual extraída de la hoja física y la data spec de la campaña.
>
> Ubicación: `specs/campaigns/{NNN}-{name}/visual-spec.md`

## 1. Contexto

[Campaña de la que se extrae la identidad visual. Fuente(s) consultadas
(hoja física, arte, PDF). Data spec referenciada: `specs/campaigns/{NNN}-{name}/spec.md`.
Párrafo breve sobre el mood general de la campaña: épico, oscuro, vibrante,
melancólico, etc.]

## 2. Identidad visual

### Mood y tono

[Descripción en 1–2 frases del atmosphere visual: qué transmite la campaña.
Ej.: "Tono épico y militarista, con colores cálidos que evocan la propaganda
de guerra de los años 40."]

### Paleta de colores

| Token | Hex | Uso | Referencia hoja |
|---|---|---|---|
| `campaign-primary` | `#XXXXXX` | [Elemento principal: cabeceras, botones primarios] | [Dónde aparece en la hoja] |
| `campaign-secondary` | `#XXXXXX` | [Elementos secundarios: bordes, divideres] | [Referencia] |
| `campaign-accent` | `#XXXXXX` | [Acentos: badges, iconos destacados, highlights] | [Referencia] |
| `campaign-surface` | `#XXXXXX` | [Fondos de tarjetas, paneles] | [Referencia] |
| `campaign-background` | `#XXXXXX` | [Fondo general de la app para esta campaña] | [Referencia] |
| `campaign-text` | `#XXXXXX` | [Texto principal sobre fondos campaign-*] | [Referencia] |

> Si la hoja física no proporciona suficientes colores, indicar
> `[NECESITA ACLARACIÓN: qué color para X]` en vez de inventar.

### Tipografía

| Rol | Family | Weights | Uso |
|---|---|---|---|
| Display | `{Font Name}` | 700, 900 | Títulos de campaña, nombre de escenario |
| Body | `{Font Name}` | 400, 500 | Texto descriptivo, narrativa de campaña |
| Utility | `{Font Name}` | 400, 600 | Labels, badges, datos de jugadores, notas |

> Preferir Google Fonts cuando sea posible. Indicar la URL de importación
> si aplica. Justificar la elección por el mood de la campaña.

### Iconografía y elementos visuales

[Descripción de elementos visuales específicos de la campaña: iconos,
patrones, bordes decorativos, etc. Si la hoja tiene arte específico
que deba influir en la UI, documentarlo aquí.]

## 3. Tokens de diseño

> Bloque de `tailwind.config` extensible. Copiar directamente al implementar.

```javascript
// tailwind.config.js — campaign-specific tokens
theme: {
  extend: {
    colors: {
      campaign: {
        primary: '#XXXXXX',    // [descripción]
        secondary: '#XXXXXX',  // [descripción]
        accent: '#XXXXXX',     // [descripción]
        surface: '#XXXXXX',    // [descripción]
        background: '#XXXXXX', // [descripción]
        text: '#XXXXXX',       // [descripción]
      },
    },
    fontFamily: {
      campaign: {
        display: ['"{Font Name}"', 'serif/sans-serif'],
        body: ['"{Font Name}"', 'serif/sans-serif'],
        utility: ['"{Font Name}"', 'monospace/sans-serif'],
      },
    },
    borderRadius: {
      // Si la hoja sugiere un estilo (angular vs redondeado)
      campaign: '0.5rem', // [justificación]
    },
    boxShadow: {
      // Si aplica: sombra temática
      campaign: '0 4px 12px rgba(XX, XX, XX, 0.15)', // [justificación]
    },
  },
},
```

> Cada valor debe justificarse brevemente. Si un token no aplica para
> esta campaña, omitirlo (no incluir con valor por defecto).

## 4. Layout y componentes

> Para cada componente/pantalla relevante de la data spec, especificar
> apariencia visual. Referenciar la data spec en vez de duplicar info.
> Wireframes en ASCII para pantallas clave.

### Cabecera de campaña

```
┌──────────────────────────────────────┐
│  [icono]  NOMBRE DE LA CAMPAÑA       │ ← display-700, campaign-text
│           Estado · Fecha inicio      │ ← utility-400, campaign-secondary
├──────────────────────────────────────┤
│  ...                                 │
└──────────────────────────────────────┘
```

[Describir: colores de fondo, tipografía, bordes, sombras. State badges:
`In Progress` = campaign-accent, `Completed` = green-500, `Abandoned` = red-500.]

### Tarjetas de escenario

[Wireframe ASCII + descripción visual. Colores, bordes, estados
(default, locked, completed, in-progress).]

### Tabla de jugadores

[Cómo se ve la información de cada jugador: nombre, héroe, aspecto,
HP si aplica. Colores por aspecto si la campaña los distingue.]

### [Componente específico de la campaña]

[Si la data spec define componentes únicos de esta campaña (barras de
progreso, medallones, mapas, etc.), especificar su apariencia aquí.]

### Estados globales

| Estado | Background | Text | Border | Notas |
|---|---|---|---|---|
| Default | `campaign-surface` | `campaign-text` | `campaign-secondary` | — |
| Hover | `campaign-primary` (10%) | — | `campaign-primary` | Overlay sutil |
| Completed | `green-50` | `green-700` | `green-200` | — |
| Abandoned | `red-50` | `red-700` | `red-200` | — |
| Locked | `gray-100` | `gray-400` | `gray-200` | Opacidad 60% |

## 5. Cierre

### Criterios de finalización

- Paleta extraída de la hoja física y aprobada por el usuario.
- Tokens de Tailwind completos y válidos (sintaxis correcta).
- Todos los componentes de la data spec tienen especificación visual.
- Contraste WCAG AA verificado para texto sobre cada fondo.
- Wireframes de pantallas clave presentes.

### Dudas abiertas

- [NECESITA ACLARACIÓN] <duda>

---

## Appendix (opcional)

[Cualquier referencia auxiliar: capturas de la hoja física, paletas
extraídas, enlaces a arte de referencia.]
