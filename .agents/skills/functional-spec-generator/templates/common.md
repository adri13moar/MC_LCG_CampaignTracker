# Spec NNN — <Nombre de la funcionalidad>

> Estructura en **5 fases** compartidas con `data-spec-generator`. Cada fase conserva
> el contenido propio del dominio funcional (QUÉ / POR QUÉ). Los esquemas de datos,
> mapeo UI y reglas de negocio de campañas van en `data-spec-generator`.

## 1. Contexto

<Qué problema resuelve y por qué merece la pena. Un párrafo.>

## 2. Necesidades

### Usuarios / actores
<Quién lo usa.>

### Historias de usuario
- H1: Como <rol> quiero <acción> para <beneficio>.

## 3. Requisitos

### Requisitos funcionales (criterios de aceptación en EARS)
- RF-1: CUANDO <evento>, EL SISTEMA <respuesta> (salida/resultado esperado).
- RF-2: SI <condición no deseada>, ENTONCES EL SISTEMA <respuesta>.
- RF-3: MIENTRAS <estado>, EL SISTEMA <respuesta>.
- RF-4: EL SISTEMA <comportamiento permanente>.

## 4. Reglas y límites

### Requisitos no funcionales
<Solo los que apliquen: rendimiento, seguridad, plataformas, idioma...>

### Casos límite
<Vacíos, duplicados, datos corruptos, límites, concurrencia...>

### Fuera de alcance
<Lo que explícitamente NO se hace en esta iteración.>

## 5. Cierre

### Criterios de finalización
<Ej.: todos los RF con test en verde + demo manual del flujo principal.>

### Dudas abiertas
- [NECESITA ACLARACIÓN] <duda>