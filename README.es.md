[English](./README.md) | **Español**

# Marvel Champions LCG Campaign Tracker

Aplicación web que funciona en local, instalable y sin conexión (PWA) para llevar el seguimiento de las partidas de campaña de *Marvel Champions: The Card Game* desde el primer escenario hasta el final. La interfaz de la aplicación está en español europeo. En la interfaz, la aplicación se llama `Rastreador de Campañas de Marvel Champions` (nombre corto del manifiesto: `Rastreador MC`).

Sin cuenta, sin servidor y sin telemetría: todos los datos permanecen en el navegador.

## Funcionalidades

### Campañas y partidas

- 9 campañas implementadas de principio a fin: `001`–`008` y `010`, cada una con sus escenarios ordenados, paneles propios con las reglas de la campaña y detalle de partida.
- El menú principal tiene la raíz de navegación `Inicio` y cuatro entradas: `Mis partidas`, `Estadísticas`, `Campañas` y `Copia de seguridad`.

### Creación de una partida

Desde `Nueva partida`, una partida recoge:

- Fecha de inicio, por defecto la de hoy y editable.
- Número de jugadores, de 1 a 4, y un nombre para cada jugador.
- Héroes únicos seleccionados del catálogo de héroes incluido.
- Aspectos: `Liderazgo`, `Justicia`, `Protección`, `Agresividad` y `Masacrismo`.
- Dificultad de la campaña y dificultad del escenario (`Normal` o `Experto`).

Los datos de creación se validan antes de guardarse. La partida solo se guarda cuando es válida; al cancelar se descarta todo.

### Seguimiento de la partida

- Seguimiento de escenarios por campaña, con paneles propios de reglas de campaña y detalle de partida.
- En las campañas `001`–`008`, marcar un escenario como `Superado` abre una ventana modal de éxito que guarda las opciones y el resultado en una sola escritura; la campaña `010` mantiene su propia cuadrícula de escenarios.
- Tras superar el escenario, los resúmenes son de solo lectura; el resultado se puede revertir para volver a editarlo.
- Los aspectos se pueden cambiar entre escenarios en todas las dificultades y el detalle de partida incluye `Notas de campaña` opcionales.
- En las partidas en `Experto` de las campañas `001`–`008`, al confirmar un escenario superado se registran los puntos de vida finales de cada jugador, que se muestran en la tarjeta del escenario tras superarlo.
- Se admiten reglas propias de cada campaña, como reputación, fichas, intentos o misiones secundarias según la campaña.

### Ciclo de vida y estados de las partidas

Las partidas pueden estar `En curso`, `Completada`, `Abandonada` o `Derrotada`.

- Entrar en una partida, duplicarla, abandonarla o eliminarla.
- Al duplicar se crea una nueva partida con un ID nuevo y la fecha de inicio de hoy; el resto de los datos, incluido el estado, se copia.
- Abandonar y eliminar requieren confirmación; al eliminar se advierte de que la recuperación solo es posible desde una copia de seguridad.
- El completado y la derrota se determinan automáticamente según las reglas de la campaña. `Derrotada` solo existe para las campañas cuyas reglas definen un estado de derrota.

### `Mis partidas`

- Muestra todas las partidas de todas las campañas, con la fecha de inicio más reciente primero.
- Las tarjetas muestran campaña, estado, fecha, jugadores, héroes, aspectos, dificultad y escenarios completados/total.
- Filtros disponibles en `Filtros`: `Campaña`, `Jugadores`, `Estado` y `Aspecto`, con `Limpiar filtros` para restablecerlos.

### `Estadísticas`

- Panel de solo lectura con el historial completo.
- Totales globales: partidas por estado, campañas iniciadas/completadas y tasa de finalización.
- Tabla de estado por campaña; distribuciones de número de jugadores, héroes, aspectos y dificultad; y las 5 últimas partidas.
- Sin filtros ni gráficos.

### `Campañas`

- Catálogo de campañas con portada y la lista de partidas de cada campaña.

### `Copia de seguridad`

- `Exportar` descarga un único archivo JSON llamado `marvel-champions-backup-YYYY-MM-DD.json`, mediante el diálogo nativo de guardado, la hoja de compartir o la descarga cuando están disponibles.
- `Importar` valida la copia de seguridad antes de modificar los datos locales y muestra una vista previa con los recuentos de `importadas`, `ignoradas` y `descartadas`; a continuación aparecen `Confirmar importación` y `Cancelar`.
- La importación combina por ID de partida de campaña: los ID locales existentes se ignoran, las partidas locales que no aparecen en la copia de seguridad no se modifican y las partidas no válidas o de campañas desconocidas se descartan.

### Uso sin conexión y actualizaciones

- Instalable mediante el aviso nativo de instalación del navegador (modo de visualización independiente).
- Funciona sin conexión y se sincroniza entre varias pestañas del navegador.
- El aviso explícito de actualización dice `Hay una nueva versión disponible. ¿Actualizar ahora?`, con `Actualizar` y `Ahora no`.
- El service worker solo se registra en compilaciones de producción (`npm run build` + `npm run preview`, o una compilación estática desplegada), no en el servidor de desarrollo.

### Persistencia y privacidad

- Las partidas se guardan en local en IndexedDB nativo, detrás de una capa dedicada de acceso a datos.
- Los cambios se guardan de inmediato; no hay un botón global de guardado.
- Los fallos de persistencia son explícitos y los fallos transitorios se reintentan automáticamente. Nunca se indica que los datos se han guardado si la persistencia ha fallado.
- Borrar los datos de sitio del navegador elimina las partidas; exporta una copia de seguridad primero.

## Campañas compatibles

| ID | Campaña | Título en español que se muestra en pantalla |
|---|---|---|
| `001` | The Rise of Red Skull | `La Tiranía de Cráneo Rojo` |
| `002` | Galaxy's Most Wanted | `Los Más Buscados de la Galaxia` |
| `003` | The Mad Titan's Shadow | `La Sombra del Titán Loco` |
| `004` | Sinister Motives | `Motivos Siniestros` |
| `005` | Mutant Genesis | `Génesis Mutante` |
| `006` | Next Evolution | `Próxima Evolución` |
| `007` | The Age of Apocalypse | `La Era de Apocalipsis` |
| `008` | Agents of S.H.I.E.L.D. | `Agentes de S.H.I.E.L.D.` |
| `010` | Fear No Evil | `No temeré ningún mal` |

No implementadas:

- `009` Civil War: fuera de alcance, agrupada con `102`.
- `101` Mojo Mania: bloqueada por la disponibilidad de las fuentes.
- `102` Synthezoid Smackdown: fuera de alcance, agrupada con `009`.

## Stack tecnológico

- TypeScript (estricto) + Vite 7, sin framework de interfaz.
- CSS nativo con propiedades personalizadas y tokens compartidos de tema de campaña.
- IndexedDB nativo detrás de una capa dedicada de acceso a datos.
- PWA con manifiesto de aplicación web y service worker.
- Vitest + jsdom para las pruebas y ESLint para el análisis estático.
- Cero dependencias de tiempo de ejecución (solo dependencias de desarrollo).

## Primeros pasos

### Requisitos

- Node.js `^20.19.0 || >=22.12.0`
- npm

### Ejecutar en local

```bash
npm install
npm run dev
```

Para el comportamiento de PWA y sin conexión, usa una compilación de producción:

```bash
npm run build
npm run preview
```

## Comandos

| Comando | Propósito |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo de Vite |
| `npm run build` | Comprueba los tipos y compila en `dist/` |
| `npm run preview` | Previsualiza en local la compilación de producción |
| `npm run test` | Vitest en modo de vigilancia |
| `npm run test:ci` | Una sola ejecución de Vitest |
| `npm run lint` | ESLint |
| `npm run lint:lang` | Comprueba que los documentos técnicos no contengan prosa en español sin traducir |
| `npm run lint:specs` | Comprueba la estructura, las referencias y las decisiones de las especificaciones |
| `npm run lint:tokens` | Comprueba que el CSS en tiempo de ejecución use solo tokens de diseño declarados |
| `npm run lint:data` | Valida las formas de los datos de origen de campañas y jugadores |
| `npm run spec:index` | Regenera las tablas del índice de campañas |
| `npm run verify:docs` | Ejecuta todas las comprobaciones de documentación (`lint:lang`, `lint:specs`, `lint:tokens`, `lint:data`, `spec:index --check`) |

## Despliegue

`npm run build` genera un sitio estático en `dist/` que se puede desplegar en cualquier alojamiento estático en la raíz del sitio (`/`). Todavía no hay ninguna demostración alojada configurada en este repositorio.

## Estructura del proyecto

- `src/features/` — módulos organizados por funcionalidad (pantallas compartidas como `main-menu`, `my-runs`, `statistics` y `run-lifecycle`, y un módulo por cada campaña implementada, `campaign-001` … `campaign-008` y `campaign-010`, registrados mediante `campaign-registry`)
- `src/pwa/` — datos del manifiesto, registro del service worker y aviso de actualización
- `public/` — iconos, portadas de campañas y el script del service worker
- `specs/` — especificaciones de funcionalidades y especificaciones/contratos de campañas (índice en [`specs/README.md`](./specs/README.md))
- `.sources/data/` — datos de origen transcritos de campañas, héroes y aspectos
- `scripts/` — scripts de validación de documentación y datos
- [`AGENTS.md`](./AGENTS.md) y [`.specify/memory/constitution.md`](./.specify/memory/constitution.md) — reglas de desarrollo y flujo de trabajo basado en especificaciones y TDD

## Flujo de desarrollo

- Primero la especificación: cada funcionalidad y cada comportamiento de campaña tiene una especificación aceptada en `specs/`.
- Guiado por pruebas: las pruebas de Vitest están junto al código fuente como `foo.test.ts`.
- Los documentos técnicos y el código están en inglés; el texto visible para el jugador está en español europeo.
- Validación antes de completar el trabajo: `npm run build`, `npm run lint`, `npm run test:ci` y `npm run verify:docs`.
- La arquitectura sigue la constitución del proyecto: basada en funcionalidades, SOLID, TypeScript estricto y sin dependencias de tiempo de ejecución.

## Aviso legal

Proyecto no oficial, hecho por aficionados y sin afiliación ni respaldo de Fantasy Flight Games, Marvel o sus licenciatarios. Marvel Champions: The Card Game y las marcas relacionadas pertenecen a sus respectivos propietarios.
