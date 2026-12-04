# Spec 024 — Efecto nieve activable desde el panel

## Contexto y objetivo

El portfolio es una web personal con una estética invernal. La persona propietaria quiere poder mostrar un **efecto de nieve** en la web pública durante una temporada (por ejemplo, Navidad) y **quitarlo fácilmente** cuando ya no interese.

Hoy no existe ningún efecto animado ni un ajuste global de este tipo. Activarlo o desactivarlo no debe requerir tocar código, recompilar ni redesplegar: debe bastar con marcar o desmarcar una casilla en **Panel → Perfil**.

**Objetivo**: añadir un campo booleano `snow_enabled` al perfil, editable desde el panel, y una capa de nieve animada en la web pública que solo se muestre cuando el campo esté activo.

## Usuarios

- **Visitante** del portfolio: ve el efecto mientras está activo, sin que interfiera con la lectura, la navegación ni los clics.
- **Persona propietaria** del portfolio (administrador o editor): activa o desactiva el efecto desde **Panel → Perfil**, sin desplegar.

## Diagnóstico técnico

| Zona | Situación actual |
|---|---|
| `profile` | Columnas `name`, `title`, `bio`, `photo`, `github_url` y `linkedin_url`. No hay ajustes de presentación. |
| `Profile` | `$fillable` con esos campos y `photo_url` añadido. |
| `ProfileController@update` | Valida `name`, `title`, `bio`, `github_url`, `linkedin_url` y `photo`. |
| `GET /api/profile` | Público; devuelve el perfil completo. |
| `AdminPerfil.jsx` | Formulario con nombre, título, biografía, enlaces y foto. |
| `App.jsx` | `PublicView` monta el layout y la sección activa; login y panel se renderizan aparte. |
| Dependencias | Sin librerías de animación ni de iconos. |
| Estilos | Tokens en `variables.css`; la navegación usa `z-index: 100`. |

El efecto se implementará con un `canvas` y `requestAnimationFrame`, sin dependencias nuevas. El ajuste se guardará en el perfil, reutilizando la API existente.

## Requisitos funcionales

### RF-1 — Ajuste en el perfil

**QUÉ**: el perfil guarda si el efecto nieve está activo y la API pública lo devuelve.

**POR QUÉ**: es un ajuste de presentación del portfolio y debe poder cambiarse desde el panel, igual que la biografía o los enlaces.

**Criterios de aceptación (EARS)**:

- **El sistema deberá** añadir al perfil un campo booleano `snow_enabled` con valor por defecto `false`.
- **El sistema deberá** devolver `snow_enabled` como booleano en `GET /api/profile`, también cuando todavía no exista ningún perfil guardado.
- **El sistema deberá** permitir guardarlo mediante `PUT /api/profile` junto con el resto del perfil.
- **El sistema deberá** validar `snow_enabled` como booleano cuando se envíe.
- **Cuando** el campo no se envíe, **el sistema deberá** conservar el valor actual.
- **El sistema deberá** conservar el formato actual del resto de campos del perfil.

### RF-2 — Interruptor en el panel

**QUÉ**: **Panel → Perfil** muestra una casilla para activar o desactivar el efecto.

**POR QUÉ**: la persona propietaria debe poder cambiar el ajuste sin tocar código ni el servidor.

**Criterios de aceptación (EARS)**:

- **El sistema deberá** mostrar en **Panel → Perfil** una casilla con la etiqueta «Efecto nieve».
- **Cuando** el perfil tenga `snow_enabled` a `true`, **la casilla deberá** aparecer marcada; en caso contrario, desmarcada.
- **Cuando** la persona usuaria guarde el formulario, **el sistema deberá** persistir el estado de la casilla con el resto del perfil.
- **Cuando** la persona usuaria no tenga permiso para editar el perfil, **la casilla deberá** mostrarse deshabilitada.
- **El sistema deberá** mostrar un texto de ayuda breve que explique que el efecto se ve en la web pública.

### RF-3 — Efecto en la web pública

**QUÉ**: cuando el ajuste está activo, la web pública muestra copos de nieve animados.

**POR QUÉ**: es el objetivo del ajuste; debe verse en el portfolio, no en el panel.

**Criterios de aceptación (EARS)**:

- **Cuando** `snow_enabled` sea `true`, **el sistema deberá** mostrar una capa de nieve animada en la vista pública.
- **Cuando** `snow_enabled` sea `false` o no se pueda cargar el perfil, **el sistema deberá** no renderizar la capa ni dejar espacio reservado.
- **El sistema deberá** mostrar el efecto en todas las secciones públicas (Inicio, Formación, Experiencia, Proyectos y Contacto).
- **El sistema no deberá** mostrar el efecto en la pantalla de login ni en el panel de administración.
- **El sistema deberá** aplicar el cambio cuando el visitante recargue la página; no se exige actualización en tiempo real.

### RF-4 — Accesibilidad, rendimiento y seguridad

**QUÉ**: el efecto no debe molestar ni bloquear la interacción.

**POR QUÉ**: la nieve es decorativa; nunca debe impedir leer, pulsar enlaces o navegar.

**Criterios de aceptación (EARS)**:

- **El sistema deberá** marcar la capa como decorativa (`aria-hidden="true"`).
- **El sistema deberá** usar `pointer-events: none` para no interceptar clics ni selección de texto.
- **Cuando** el sistema operativo indique `prefers-reduced-motion: reduce`, **el sistema deberá** no mostrar la animación.
- **El sistema deberá** pausar la animación cuando la pestaña esté oculta y reanudarla al volver.
- **El sistema deberá** liberar la animación y los listeners al desmontarse.
- **El sistema deberá** usar menos copos en pantallas pequeñas para no tapar el contenido.
- **El sistema deberá** mantener la capa por debajo de la navegación fija.
- **El sistema no deberá** añadir dependencias, cookies, analítica ni peticiones externas.

## Fuera de alcance

- Botón para que el visitante oculte la nieve o recuerde su preferencia.
- Activación automática por fechas o estaciones.
- Sonido, imágenes externas o copos con formas distintas.
- Cambios en la navegación, en el contenido o en otras secciones.
- Publicación en producción sin confirmación expresa.

## Datos y privacidad

- `snow_enabled` es un booleano de presentación; no contiene datos personales.
- La lectura sigue siendo pública, como el resto del perfil.
- La escritura sigue protegida por `auth:sanctum` + `role:admin,editor`.
- No se añaden cookies ni almacenamiento local.

## Verificación

- **Backend**: `snow_enabled` es `false` por defecto, se guarda con `PUT`, se rechaza un valor no booleano y los permisos no cambian.
- **Frontend**: el componente existe, usa `canvas`, respeta `prefers-reduced-motion`, no intercepta clics, se monta solo en la vista pública y la casilla aparece en el panel.
- **Manual**: activar desde el panel, recargar la web y ver la nieve; desactivar, recargar y comprobar que desaparece; probar con movimiento reducido y en móvil.

## Criterios de finalización

- El panel permite activar y desactivar el efecto sin desplegar.
- La web pública muestra la nieve solo cuando el ajuste está activo.
- El efecto no bloquea la interacción ni aparece en login o panel.
- Las suites de pruebas y el build están en verde.
- `MEMORY.md` refleja el estado de la spec.
