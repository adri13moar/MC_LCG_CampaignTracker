---
name: visual-spec-generator
description: Usa esta skill cuando el usuario pida crear, redactar o revisar una especificación visual/estética de una campaña. Produce un visual-spec.md con paleta, tipografía, tokens de Tailwind y componentes visuales, extrayendo la identidad de la hoja física.
---

# Generador de specs visuales

Convierte la identidad visual de una campaña (hoja física, arte, temática) en una
especificación **visual** acordada: paleta, tipografía, tokens de Tailwind y
apariencia de componentes. Esta skill NO es para specs de funcionalidad (esa es
`spec-generator`) ni de datos (esa es `data-spec-generator`).

> Comparte la estructura de plantilla en 5 fases con las otras skills:
> Contexto → Identidad visual → Tokens → Layout y componentes → Cierre.
> Lo que cambia es el contenido: aesthetics y design tokens en vez de EARS o
> esquemas TypeScript.

## Diferencia clave con las otras skills

| | `spec-generator` | `data-spec-generator` | **`visual-spec-generator`** |
|---|---|---|---|
| Qué especifica | Funcionalidad (QUÉ/POR QUÉ) | Modelo de datos + mapeo UI | Identidad visual + tokens |
| Formato de requisitos | EARS | Bloques TypeScript + tablas | Paleta + Tailwind config + wireframes |
| Ubicación | `specs/NNN-feature/spec.md` | `specs/campaigns/NNN-name/spec.md` | `specs/campaigns/NNN-name/visual-spec.md` |
| Prohibido | Esquemas, arquitectura | Lo anterior está permitido | Reglas de negocio, esquemas de datos |

## Fuentes de entrada

Para cada campaña, esta skill lee:

1. **Hoja física** — `.sources/campaigns/NNN-name/` (PDFs, imágenes). Es la
   fuente primaria de la identidad visual: colores dominantes, arte, temática.
2. **Data spec** — `specs/campaigns/NNN-name/spec.md`. Para conocer qué
   componentes UI existen y deben especificarse visualmente.
3. **Schema común** — `specs/common_campaign_schema.md`. Para componentes
   compartidos entre campañas.
4. **Constitución** — `docs/constitution.md`. Stack, restricciones, convenciones.
5. **Frontend design** — `.agents/skills/frontend-design/SKILL.md`. Directrices
   generales de diseño del proyecto.
6. **Specs visuales previos** — `specs/campaigns/NNN-name/visual-spec.md` si
   ya existe (para revisión/actualización).

## Proceso

1. **Lee el contexto.** Todos los archivos listados en "Fuentes de entrada".
   Identifica la paleta cromática de la hoja física, el mood/tone de la
   campaña, y los componentes UI de la data spec.
2. **Entrevista al usuario.** Preguntas de **UNA en UNA**, máximo 6, esperando
   respuesta antes de la siguiente. Céntrate en:
   - Qué colores de la hoja son los dominantes vs. acento.
   - Si hay arte o iconografía específica que deba influir.
   - Qué pantallas son las más importantes para esta campaña.
   - Si hay elementos visuales exclusivos (barras de progreso, medallones,
     mapas, etc.) que no existen en otras campañas.
   - Preferencias de contraste o accesibilidad.
   No propongas soluciones técnicas: si el usuario pregunta "¿cómo lo harías?",
   redirige al LOOK & FEEL.
3. **Elige la ubicación.** `specs/campaigns/NNN-name/visual-spec.md` (junto al
   data spec de la misma campaña).
4. **Redacta** usando `spec-template.md` de esta skill, **sin saltarte fases**
   (1. Contexto → 2. Identidad visual → 3. Tokens de diseño → 4. Layout y
   componentes → 5. Cierre). Los tokens deben ser un bloque válido de
   `tailwind.config` que se pueda copiar directamente.
5. **Marca lo que no sepas** como `[NECESITA ACLARACIÓN: pregunta concreta]`.
   Nunca inventes colores sin referencia de la hoja: un color inventado rompe
   la coherencia visual de la campaña.
6. **Pide aprobación explícita** al terminar. No pases al plan ni escribas
   código hasta tenerla.

## Reglas

- **Paleta:** 4–6 colores con hex concretos, cada uno con un uso asignado
  (primario, secundario, acento, fondo, texto, éxito/error). Extraer de la
  hoja física; si la hoja no tiene suficientes, preguntar al usuario.
- **Tipografía:** definir display + body + utility con family real (Google Fonts
  o system font), weight, y size scale. La tipografía refleja el mood de la
  campaña (serif épica, sans moderna, etc.).
- **Tokens:** SIEMPRE como extensión de `tailwind.config` (`theme.extend`).
  Incluir `colors`, `fontFamily`, `borderRadius`, `boxShadow` relevantes.
- **Componentes:** SIEMPRE consultar la data spec para saber qué componentes
  existen y especificar su apariencia (colores, bordes, sombras, estados).
- **Estados visuales:** cada componente relevante debe especificar al menos
  `default`, `hover` y el estado temático (e.g. `completed`, `abandoned`,
  `locked`).
- **Wireframes:** usar ASCII para layout conceptual de pantallas clave.
  No hacer mockups visuales; el wireframe comunica estructura y distribución.
- **Labels:** en español (España). Identifiers y technical keys en inglés.
- **Accesibilidad:** documentar contraste mínimo WCAG AA para texto. Si un
  color de la hoja física no cumple, proponer alternativa y marcar como
  `[NECESITA ACLARACIÓN]`.
- **No duplicar** información de la data spec: solo referenciarla
  (`→ ver data spec, sección X`).

## Al revisar una spec visual existente

Si el usuario pide revisar en vez de crear, no reescribas: **detecta y lista**,
numerado, en cuatro bloques — (1) colores sin referencia en la hoja física,
(2) componentes de la data spec sin especificación visual, (3) tokens
incompletos o sin mapeo a Tailwind, (4) contraste insuficiente o problemas
de accesibilidad. No propongas soluciones hasta que te lo pidan.
