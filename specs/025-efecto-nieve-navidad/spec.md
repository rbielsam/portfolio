# Spec 025 — Efecto de nieve navideño y selector de estilo

## Contexto y objetivo

La spec 024 añadió un efecto de nieve con copos redondos que se activa desde **Panel → Perfil**. La persona propietaria quiere **mantener ese efecto** y añadir otro con **copos clásicos de seis puntas** y un toque navideño, pudiendo elegir desde el panel cuál se muestra.

**Objetivo**: sustituir la casilla de activación por un selector con tres estados —**Desactivado**, **Copos clásicos** y **Navidad**—, conservar el efecto actual sin cambios visuales y añadir el nuevo efecto navideño.

## Usuarios

- **Visitante**: ve el efecto elegido por la persona propietaria, sin que interfiera con la lectura ni la navegación.
- **Persona propietaria** (admin o editor): elige el efecto desde **Panel → Perfil**, sin desplegar.

## Diagnóstico técnico

| Zona | Situación actual |
|---|---|
| `profile` | Columna `snow_enabled` booleana, `false` por defecto. |
| `Profile` | `snow_enabled` en `$fillable`, cast a `boolean` y valor por defecto. |
| `ProfileController@update` | Valida `snow_enabled` como `sometimes|boolean`. |
| `AdminPerfil.jsx` | Casilla «Efecto nieve». |
| `Snowfall.jsx` | Lee el perfil y dibuja copos redondos. |
| `App.jsx` | Monta `Snowfall` en `PublicView`. |
| Producción | `snow_enabled = true`: el efecto clásico está activo. |

## Requisitos funcionales

### RF-1 — Estilo de nieve en el perfil

**QUÉ**: el perfil guarda qué efecto debe mostrarse.

**POR QUÉ**: sustituye un booleano por una elección entre varios efectos sin perder el estado actual.

**Criterios de aceptación (EARS)**:

- **El sistema deberá** añadir al perfil un campo `snow_style` con valores `off`, `classic` y `christmas`, y `off` por defecto.
- **Cuando** se aplique la migración, **el sistema deberá** conservar el estado actual: `snow_enabled = true` pasa a `classic`; `false` pasa a `off`.
- **El sistema deberá** devolver `snow_style` en `GET /api/profile`, también cuando no exista ningún perfil guardado.
- **El sistema deberá** permitir guardarlo mediante `PUT /api/profile`.
- **El sistema deberá** validar que el valor sea uno de los tres permitidos.
- **Cuando** el campo no se envíe, **el sistema deberá** conservar el valor actual.
- **El sistema deberá** retirar `snow_enabled` del modelo, la validación y la API.

### RF-2 — Selector en el panel

**QUÉ**: **Panel → Perfil** muestra un desplegable con los tres estados.

**POR QUÉ**: es el control único para elegir el efecto, sin casillas contradictorias.

**Criterios de aceptación (EARS)**:

- **El sistema deberá** mostrar un desplegable «Efecto de nieve» con las opciones Desactivado, Copos clásicos y Navidad.
- **El sistema deberá** mostrar seleccionada la opción guardada; si no hay valor, Desactivado.
- **Cuando** la persona usuaria guarde el formulario, **el sistema deberá** persistir el valor elegido con el resto del perfil.
- **Cuando** la persona usuaria no tenga permiso para editar el perfil, **el desplegable deberá** mostrarse deshabilitado.
- **El sistema deberá** mostrar un texto de ayuda breve sobre la web pública y la recarga.

### RF-3 — Efecto clásico intacto

**QUÉ**: la opción «Copos clásicos» reproduce el efecto actual.

**POR QUÉ**: la persona propietaria quiere conservar el efecto que ya existe.

**Criterios de aceptación (EARS)**:

- **Cuando** `snow_style` sea `classic`, **el sistema deberá** mostrar el mismo efecto de copos redondos de la spec 024.
- **El sistema deberá** mantener el número de copos, la velocidad, el tamaño y la opacidad actuales.
- **El sistema deberá** mantener el comportamiento en móvil y con `prefers-reduced-motion`.

### RF-4 — Efecto Navidad

**QUÉ**: la opción «Navidad» muestra copos con forma clásica de seis puntas y un toque navideño.

**POR QUÉ**: es el nuevo efecto solicitado.

**Criterios de aceptación (EARS)**:

- **Cuando** `snow_style` sea `christmas`, **el sistema deberá** mostrar copos de seis puntas con ramas laterales.
- **El sistema deberá** animar los copos con caída, balanceo y rotación lenta.
- **El sistema deberá** usar blanco, azul hielo y algunos destellos dorados suaves.
- **El sistema deberá** mostrar unos 40 copos en escritorio y 20 en móvil.
- **El sistema deberá** pre-renderizar las formas para mantener la animación fluida.
- **El sistema no deberá** usar imágenes externas ni dependencias nuevas.

### RF-5 — Accesibilidad y rendimiento

**QUÉ**: ambos efectos deben ser decorativos y no bloquear la interacción.

**Criterios de aceptación (EARS)**:

- **El sistema deberá** marcar el lienzo como decorativo (`aria-hidden="true"`).
- **El sistema deberá** usar `pointer-events: none` y `z-index: 90`.
- **Cuando** el sistema operativo indique `prefers-reduced-motion: reduce`, **el sistema deberá** no mostrar animación.
- **El sistema deberá** pausar la animación con la pestaña oculta y reanudarla al volver.
- **El sistema deberá** liberar la animación y los listeners al desmontarse o al cambiar de efecto.
- **El sistema deberá** leer el perfil una sola vez por vista pública.

## Fuera de alcance

- Decoración navideña adicional (luces, guirnaldas, árbol).
- Sonido o imágenes externas.
- Botón para que el visitante elija u oculte el efecto.
- Activación automática por fechas.
- Cambios en otras secciones o en la navegación.

## Datos y privacidad

- `snow_style` es una preferencia de presentación; no contiene datos personales.
- La lectura sigue siendo pública y la escritura sigue protegida por `auth:sanctum` + `role:admin,editor`.
- No se añaden cookies ni almacenamiento local.

## Verificación

- **Backend**: migración con conservación del estado, valor por defecto, tres valores válidos, valor inválido rechazado y permisos intactos.
- **Frontend**: selector en el panel, ambos efectos, formas de seis puntas, reduced motion y limpieza.
- **Manual**: los tres estados, 1440 y 375 px, movimiento reducido y comparación del efecto clásico con el actual.

## Criterios de finalización

- El panel permite elegir entre Desactivado, Copos clásicos y Navidad.
- El efecto clásico se ve exactamente igual que antes.
- El efecto Navidad muestra copos de seis puntas con toques dorados.
- No hay errores de consola, dependencias nuevas ni peticiones externas.
- Las suites de pruebas y el build están en verde.
- `MEMORY.md` refleja el estado de la spec.
