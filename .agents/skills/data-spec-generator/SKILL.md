---
name: data-spec-generator
description: Usa esta skill cuando el usuario pida crear, redactar o revisar una especificación (spec) de datos, normalmente de una campaña de Marvel Champions (una extensión del common_campaign_schema). Produce un spec.md de datos siguiendo la plantilla del equipo y separando esquema, mapeo UI y reglas de negocio.
---

# Generador de specs de datos

Convierte una descripción de una campaña (hoja física, anotaciones, etc.) en una
especificación de **datos** acordada: el contrato de qué se persiste y cómo se
muestra. Esta skill NO es para specs de funcionalidad/UI (esa es `spec-generator`).

> Comparte la misma estructura de plantilla en 5 fases que `spec-generator`:
> Contexto → Necesidades → Requisitos → Reglas y límites → Cierre. Lo que cambia
> es el contenido de cada fase (esquema + mapeo UI + reglas vs. EARS).

## Diferencia clave con `spec-generator`

| | `spec-generator` | `data-spec-generator` |
|---|---|---|
| Qué especifica | Funcionalidad (QUÉ/POR QUÉ) | Modelo de datos + mapeo UI + reglas |
| Formato de requisitos | EARS (CUANDO/SI/MIENTRAS) | Bloques TypeScript + tablas de mapeo |
| Ubicación | `specs/NNN-<feature>/spec.md` | `specs/campaigns/{NNN}-{name}/spec.md` |
| Prohibido | Esquemas de datos, firmas, arquitectura (van al plan) | Todo lo anterior SÍ es el contenido |

La plantilla vive en `spec-template.md` (misma carpeta). Se obvia en
`spec-generator` porque ahí es la contraria: no incluye esquemas de datos.

## Proceso

1. **Lee el contexto.** `specs/common_campaign_schema.md` (base obligatoria que se
   extiende), y los `specs/campaigns/*/spec.md` existentes para respetar
   convenciones y el patrón. Si hay un `spec.md` previo vacío, es el destino.
2. **Entrevista al usuario.** Preguntas de **UNA en UNA**, máximo 6, esperando
   respuesta antes de la siguiente. Céntrate en: qué se persiste, qué campos son
   por jugador vs. por campaña, valores límite, reglas de unicidad/validación y
   componentes UI asociados. No inventes reglas de la hoja: si hay duda, pregunta.
3. **Elige la ubicación.** `specs/campaigns/{NNN}-{name}/spec.md` donde `{NNN}`
   es el número (tres dígitos) y `{name}` el nombre en kebab-case (con `the-`
   cuando el nombre oficial lo lleva). Extiende con `campaign_schema` si aplica.
4. **Redacta** usando `spec-template.md` de esta skill, **sin saltarte fases**
   (1. Contexto → 2. Necesidades → 3. Requisitos → 4. Reglas y límites →
   5. Cierre). Dentro de "Requisitos" van el esquema, el mapeo UI y sus tablas;
   cada campo mapeado con su componente UI.
5. **Marca lo que no sepas** como `[NECESITA ACLARACIÓN: pregunta concreta]`.
   Nunca rellenes un hueco inventando si la regla no está en la fuente.
6. **Pide aprobación explícita** al terminar. No pases al plan ni escribas código
   hasta tenerla.

## Reglas

- Las claves técnicas, tipos y nombres de esquema van **en inglés**. Las labels,
  instrucciones y localizaciones del usuario van **en español (España)**.
- Separar **siempre** en las 5 fases de la plantilla; dentro de "Requisitos"
  el esquema (datos) y el mapeo UI (componente por campo); las reglas de negocio
  y límites en la fase 4; criterios y dudas en la fase 5.
- Tablas de mapeo UI normalizadas: `Technical Key | Type | Description | UI Label (ES) | UI Component`.
- Campos calculados/derivados o read-only se marcan como tales en su descripción.
- Reglas de unicidad, validación y persistencia independiente van en
  "Business Logic & Campaign Rules", numeradas y verificables.
- Un dato que dependa de la dificultad (p. ej. conteo de vida en Experto) se
  delega a `common_campaign_schema.md`, no se repite en cada campaña.
- Idioma de redacción: inglés para identifiers y estructura; notas explicativas
  en español para el contenido de la hoja física.

## Patrón común de los specs existentes (fuente de convenciones)

- Prefijo de tipos: campaña en CamelCase (RedSkull, Gmw, SinisterMotives...).
- `interface {Prefix}CampaignState extends CommonCampaignState` con
  `campaignName: "{Campaign Name}"` en literal.
- Enums con comentario ES inline por opción.
- Intervalos/constraints documentados en el comentario del campo.
- Secciones de negocio: unicidad de selección, pools globales únicos,
  checkboxes de estado independiente, cálculos derivados.

## Al revisar una spec de datos existente

Si el usuario pide revisar en vez de crear, no reescribas: **detecta y lista**,
numerado, en cuatro bloques — (1) campos sin mapeo UI, (2) discrepancias entre el
esquema y la hoja/fuente, (3) reglas de negocio ambiguas o no verificables,
(4) desvíos del patrón común (mismas secciones, mismas columnas de tabla).
No propongas soluciones hasta que te lo pidan.