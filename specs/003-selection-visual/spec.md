# Spec 003 — Visual de las pantallas de selección de campaña y selección de partida

> Spec de **aspecto visual** (QUÉ se ve y POR QUÉ se ve así), independiente de la
> funcionalidad. La funcionalidad de la pantalla de selección de campaña se define
> en `specs/001-campaign-selection/spec.md`; la de selección de partida en
> `specs/002-campaign-run-selection/spec.md`. El modelado de datos está en
> `specs/common_campaign_schema.md`. Esta spec define el **visual** de ambas
> pantallas: layout, tokens, componentes, responsive y estados, apoyándose en
> `specs/shared-theme.md` y en los `specs/campaigns/*/visual-spec.md`.

## 1. Contexto

El flujo de entrada de la aplicación tiene dos pantallas consecutivas con roles
visuales distintos. La **selección de campaña** es la puerta de entrada: debe
presentar todas las expansiones de forma clara y atractiva para que el jugador
elija cuál jugar, usando una base visual neutra de toda la aplicación. La
**selección de partida** pertenece ya a una campaña concreta: el jugador llega a
ella sabiendo qué campaña ha elegido y necesita ver sus partidas, continuar una
o empezar una nueva; por eso se tematiza con la identidad visual de esa campaña.
Esta separación (neutra → tematizada) es la decisión visual central de la spec.

## 2. Necesidades

### Usuarios / actores

- Jugador de Marvel Champions LCG que quiere elegir una campaña y luego una
  partida de esa campaña (ver, continuar, duplicar, eliminar o crear).

### Historias de usuario

- H1: Como jugador quiero ver todas las campañas representadas por su portada y
  nombre para reconocer e identificar de un vistazo cuál quiero jugar.
- H2: Como jugador quiero saber, sin texto, que cada campaña tiene su propia
  identidad visual para distinguirla al entrar en sus partidas.
- H3: Como jugador quiero una lista de partidas de la campaña elegida, legible
  en móvil, para reconocer cada partida por sus datos clave y continuarla.
- H4: Como jugador quiero ver de un vistazo los héroes y sus aspectos para
  identificar rápidamente una partida concreta.
- H5: Como jugador quiero una invitación clara a crear la primera partida cuando
  la campaña aún no tiene ninguna.

## 3. Requisitos

### Aspecto general

- RV-1: EL SISTEMA aplicará la base visual de `shared-theme.md` a la pantalla de
  selección de campaña (fondo, superficies, texto y componentes neutros).
- RV-2: MIENTRAS la pantalla de selección de partida muestre una campaña,
  EL SISTEMA cargará los tokens visuales de `specs/campaigns/{id}/visual-spec.md`
  de esa campaña (gradiente de fondo, color primario, superficies, fuente display,
  borde inferior y firma visual como watermark).
- RV-3: CUANDO no exista `visual-spec.md` para una campaña, ENTONCES EL SISTEMA
  aplicará los tokens base neutros de `shared-theme.md` a su selección de partida.

### Tokens globales de aspecto (neutros, compartidos por todas las campañas)

Los colores de aspecto son oficiales del juego (FFG) y se aplican como tokens
globales, no por campaña:

| Aspecto | Color | Hex | Token CSS | Tailwind |
|---|---|---|---|---|
| Liderazgo | Azul | `#1565C0` | `--aspect-leadership` | `bg-aspect-leadership` |
| Agresión | Rojo | `#C62828` | `--aspect-aggression` | `bg-aspect-aggression` |
| Protección | Verde | `#2E7D32` | `--aspect-protection` | `bg-aspect-protection` |
| Justicia | Amarillo | `#F9A825` | `--aspect-justice` | `bg-aspect-justice` |
| 'Pool | Rosa | `#E91E8C` | `--aspect-pool` | `bg-aspect-pool` |

Estos tokens se definen en el tema base (`shared-theme.md`) y no se sobreescriben
por los `visual-spec.md` de campaña.

### Assets de imagen de portada

- RV-8a: EL SISTEMA buscará la portada de cada campaña en
  `public/campaigns/{id}/cover.webp`. Si no existe, se usa el placeholder
  (gradiente con el color primario de la campaña + nombre de campaña como texto).
- Los assets de portada de caja se proporcionan como archivos de imagen en
  `public/campaigns/{id}/cover.webp` (formato recomendado: WebP; fallback: PNG/JPG).

### Selección de campaña

- RV-4: EL SISTEMA mostrará las campañas en una rejilla (`grid`) responsive en la
  que cada tarjeta usa la portada de la caja del producto como imagen principal
  arriba, seguida del nombre de la campaña y una descripción breve debajo.
- RV-5: SI no hay imagen de portada disponible para una campaña, ENTONCES EL
  SISTEMA mostrará un placeholder en su lugar sin romper la alineación de la
  rejilla.
- RV-6: IF no hay campañas disponibles, THEN EL SISTEMA mostrará un mensaje
  indicando que no hay campañas (empty state).
- RV-7: SI la carga de campañas falla, ENTONCES EL SISTEMA mostrará un estado de
  error con opción de reintentar, en lugar de una rejilla vacía.

### Selección de partida (tematizada por campaña)

- RV-8: EL SISTEMA mostrará un encabezado de campaña tematizado con la portada
  (o placeholder), el nombre de la campaña y la identidad visual completa de esa
  campaña según su `visual-spec.md` (gradiente de fondo, fuente display, borde
  inferior con color acento, firma visual como watermark).
- RV-9: EL SISTEMA presentará las partidas como tarjetas apiladas en una única
  columna (lista vertical), priorizando la legibilidad móvil.
- RV-10: Cada tarjeta de partida mostrará los datos clave — fecha de inicio, número
  de jugadores, dificultad y estado — junto a un botón principal de "Continuar".
- RV-11: EL SISTEMA mostrará en cada tarjeta la lista de héroes de los jugadores,
  cada uno acompañado de un chip del aspecto con su color oficial:
  Liderazgo azul (`#1565C0`), Agresión rojo (`#C62828`), Protección verde
  (`#2E7D32`), Justicia amarillo (`#F9A825`), 'Pool rosa (`#E91E8C`).
- RV-12: CUANDO no existan partidas para la campaña, ENTONCES EL SISTEMA mostrará
  un mensaje de invitación ("Aún no hay partidas") junto a un botón "Nueva partida"
  prominente como acción principal.
- RV-13: SI la carga de partidas falla, ENTONCES EL SISTEMA mostrará un estado de
  error con opción de reintentar.

### Interacción y estados

- RV-14: CUANDO un jugador pulse la tarjeta de una partida, EL SISTEMA navegará
  directamente al flujo de juego (continuar), sin pasar por una pantalla de detalle
  intermedia.
- RV-15: EL SISTEMA distinguirá visualmente los botones de duplicar y eliminar
  (secundario / de peligro) del botón principal "Continuar", usando los componentes
  `btn` del tema activo.
- RV-16: CUANDO se solicite eliminar una partida, EL SISTEMA mostrará el modal de
  confirmación con el estilo del tema activo, advirtiendo de que la acción no se
  puede deshacer salvo con copia de seguridad.
- RV-17: EL SISTEMA respetará `prefers-reduced-motion`, limitando las animaciones
  a transiciones esenciales.

## 4. Reglas y límites

### Requisitos no funcionales

- Las dos pantallas serán responsive y optimizadas para móvil (breakpoints de
  `shared-theme.md`: 1 columna en <640px, 2 en 640-1023px, 4 en ≥1024px para la
  rejilla de campañas; lista de partidas en columna única).
- Los objetivos de toque medirán al menos 44×44px.
- El texto visible de la interfaz estará en español de España.
- El texto mantendrá un contraste suficiente sobre las superficies del tema
  activo (contraste de texto/superficie acorde a los tokens de cada tema).
- Todas las acciones serán accesibles por teclado, con foco visible
  (estado `:focus`/`ring` definido en `shared-theme.md`).

### Casos límite

- Campaña sin portada de caja (placeholder).
- Campaña sin `visual-spec.md` (tokens neutros).
- Campaña sin partidas (empty state de invitación).
- Error de carga de campañas o partidas (estado de error con reintento).
- Partida recién creada sin héroes/aspectos aún asignados (la tarjeta muestra los
  datos clave y deja el área de héroes como vacía/placeholder).
- Eliminación de una partida (confirmación con advertencia).

### Fuera de alcance

- La pantalla de detalle/juego de una partida (se abre al pulsar "Continuar" y se
  especifica en otra spec).
- El flujo de creación de una nueva partida (se especifica en otra spec).
- La edición de datos de una partida existente.
- La edición, creación o borrado de campañas.
- El contenido de los `visual-spec.md` por campaña (ya existen).
- La especificación funcional de estas pantallas (Specs 001 y 002).

## 5. Cierre

### Criterios de finalización

- Verificación manual visual de ambas pantallas en los breakpoints de
  `shared-theme.md` (móvil, tableta, escritorio).
- La selección de partida carga e usa los tokens de al menos un `visual-spec.md`
  de campaña y el fallback neutro para otra.
- Componentes (tarjetas, chips de aspecto, botones, modal de confirmación, empty
  states) coherentes con `shared-theme.md`.
- Fallback de portada, empty state de campañas y de partidas, y estados de error
  verificados manualmente.
- Objetivos de toque (≥44px), foco visible y `prefers-reduced-motion` verificados.

### Dudas abiertas

- Ninguna. Las tres dudas iniciales han sido resueltas:
  1. Assets de portada: convención `public/campaigns/{id}/cover.webp`, con
     placeholder como fallback.
  2. Mapeo de aspecto: 5 aspectos oficiales (FFG) con hex confirmados; tokens
     globales neutros.
  3. Theming del encabezado de selección de partida: se aplica el `visual-spec.md`
     completo de la campaña (gradiente, font-display, borde inferior, firma
     visual).
