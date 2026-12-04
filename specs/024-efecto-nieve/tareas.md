# Tareas — Efecto nieve activable desde el panel (Spec 024)

Estado: **implementada y verificada en local; pendiente de publicación**.

> Spec y plan aprobados por la persona usuaria. La spec manda: si algo no está definido, se para y se pregunta.
>
> Cada tarea se marca al terminar y no se avanza si las pruebas o el build fallan.

---

## Fase 1 — Backend: datos y validación

### T1.1 — Migración

- [x] Crear `Laravel/database/migrations/2026_12_04_000000_add_snow_enabled_to_profile_table.php`.
- [x] Añadir `snow_enabled` como `boolean` con `default(false)` a la tabla `profile`.
- [x] Implementar `down()` para eliminar la columna.
- [x] Verificar que la migración se aplica y se revierte sin errores.

### T1.2 — Modelo

- [x] Añadir `snow_enabled` a `$fillable` de `Profile`.
- [x] Castearlo a `boolean`.
- [x] Declarar `snow_enabled => false` en `$attributes` para el perfil vacío.
- [x] Confirmar que `photo_url` y el resto de campos no cambian.

### T1.3 — Validación y API

- [x] En `ProfileController@update`, validar `snow_enabled` como `sometimes` y `boolean`.
- [x] Confirmar que `GET /api/profile` devuelve `snow_enabled` como booleano.
- [x] Confirmar que, si el campo no se envía, se conserva el valor actual.
- [x] Mantener los permisos actuales de `PUT /api/profile`.

### T1.4 — Pruebas de backend

- [x] Crear `Laravel/tests/Feature/ProfileSnowTest.php`.
- [x] Cubrir: `false` por defecto, también sin fila en `profile`.
- [x] Cubrir: guardar `true` y leerlo como booleano.
- [x] Cubrir: volver a `false`.
- [x] Cubrir: valor no booleano → `422`.
- [x] Cubrir: campo omitido conserva el valor.
- [x] Cubrir: visitante `401`, lector `403`, editor y administrador `200`.
- [x] Cubrir: el resto de campos se sigue guardando.
- [x] Ejecutar `cd Laravel && php artisan test --compact` y confirmar que todo está en verde.

---

## Fase 2 — Componente de nieve

### T2.1 — `Snowfall.jsx`

- [x] Crear `React/src/components/Snowfall.jsx`.
- [x] Obtener el perfil con `useFetch('/profile')`.
- [x] No renderizar nada si `snow_enabled` no es `true`.
- [x] No renderizar nada con `prefers-reduced-motion: reduce`.
- [x] Renderizar un único `<canvas aria-hidden="true">`.
- [x] Dibujar copos con `requestAnimationFrame` y Canvas 2D.
- [x] Usar 80 copos en escritorio y 40 en pantallas de 768 px o menos.
- [x] Ajustar el lienzo con `devicePixelRatio` y el evento `resize`.
- [x] Pausar con `visibilitychange` y reanudar al volver.
- [x] Limpiar animación y listeners al desmontar.

### T2.2 — Estilos

- [x] Crear `React/src/styles/snowfall.css`.
- [x] `.snowfall`: `position: fixed`, `inset: 0`, ancho y alto completos.
- [x] `pointer-events: none` y `z-index: 90`.
- [x] Importar el CSS desde `App.jsx`.

---

## Fase 3 — Montaje en la web pública

### T3.1 — `App.jsx`

- [x] Importar `Snowfall`.
- [x] Renderizarlo solo dentro de `PublicView`.
- [x] Confirmar que no aparece en `Login` ni en `AdminLayout`.
- [x] Confirmar que el layout y las secciones no cambian.

---

## Fase 4 — Panel de perfil

### T4.1 — Casilla

- [x] Añadir en `AdminPerfil.jsx` una casilla `snow_enabled` con `type="checkbox"`.
- [x] Etiqueta `t('perfil.nieve')` y ayuda `t('perfil.nieve_ayuda')`.
- [x] Marcada solo cuando `data?.snow_enabled === true`.
- [x] `disabled={!canEdit}`.
- [x] Colocarla después de los enlaces sociales y antes de la foto.
- [x] Confirmar que se carga el valor guardado y se envía al guardar.
- [x] Mantener los permisos y el manejo de errores actuales.

### T4.2 — Estilo

- [x] Añadir `.admin-form__check` en `admin.css` como fila con `gap` y `align-items: center`.
- [x] Mantener el tamaño táctil y los tokens del panel.

---

## Fase 5 — Traducciones

### T5.1 — Claves nuevas

- [x] Añadir en `React/src/i18n/es.js`, `ca.js` y `en.js`:
  - `perfil.nieve`
  - `perfil.nieve_ayuda`
- [x] Verificar que los tres diccionarios tienen exactamente las mismas claves (test `t20.3`).
- [x] Confirmar que no se añaden cadenas duras (test `t20.18`).

---

## Fase 6 — Pruebas de frontend

### T6.1 — `t30.test.js`

- [x] Crear `React/tests/t30.test.js`.
- [x] Verificar la migración y el valor por defecto.
- [x] Verificar `Profile` (`$fillable`, cast y `$attributes`).
- [x] Verificar la validación del controlador.
- [x] Verificar `Snowfall.jsx` (canvas, animación, reduced motion, limpieza).
- [x] Verificar el montaje solo en `PublicView`.
- [x] Verificar la casilla del panel.
- [x] Verificar las claves en los tres idiomas.
- [x] Verificar el CSS.
- [x] Confirmar que `package.json` no gana dependencias.

### T6.2 — Compatibilidad

- [x] `t20.3`: diccionarios equivalentes.
- [x] `t20.17`: sin dependencias nuevas.
- [x] `t20.18`: sin cadenas duras.
- [x] `t29`: los enlaces sociales siguen igual.
- [x] `ApiReadTest` y `ApiWriteTest`: el perfil mantiene sus campos y su guardado.
- [x] Ejecutar `cd React && npm test` → todo en verde.
- [x] Ejecutar `cd React && npm run build` → sin errores.

---

## Fase 7 — Verificación manual

### T7.1 — Activado

- [x] **1440 px**: la nieve se ve y no tapa la navegación.
- [x] Los enlaces, botones y campos siguen siendo clicables.
- [x] Cambiar de sección mantiene la nieve.
- [x] **768, 375 y 320 px**: menos copos y sin scroll horizontal.
- [x] `prefers-reduced-motion: reduce`: sin animación.
- [x] Pestaña oculta y visible: la animación se pausa y se reanuda.
- [x] Login y panel: sin nieve.

### T7.2 — Desactivado y permisos

- [x] Desmarcar, guardar y recargar: no queda canvas ni hueco.
- [x] Recargar el panel: la casilla aparece desmarcada.
- [x] Un lector ve la casilla deshabilitada.
- [x] Consola del navegador sin errores distintos del `401` esperado de `/api/user`.

---

## Fase 8 — Cierre

### T8.1 — Datos y migración local

- [x] Aplicar `php artisan migrate` en la base local de desarrollo.
- [x] Confirmar que no se ha modificado ningún dato real.
- [x] Confirmar que el valor por defecto sigue siendo `false`.

### T8.2 — Memoria y documentación

- [x] Actualizar `MEMORY.md` con el estado de la spec 024.
- [x] Confirmar que no hace falta cambiar `docs/despliegue.md`.

### T8.3 — Publicación (solo con confirmación expresa)

- [ ] Pedir confirmación explícita antes de publicar.
- [ ] Ejecutar `deploy/publicar.sh`.
- [ ] Verificar que la migración se aplica y que la web sigue respondiendo.
- [ ] Activar la nieve desde el panel de producción y comprobar la web.
- [ ] Revisar los logs de Laravel y de Nginx.
