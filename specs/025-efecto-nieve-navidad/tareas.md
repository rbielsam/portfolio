# Tareas — Efecto de nieve navideño y selector de estilo (Spec 025)

Estado: **implementada, pendiente de publicación**.

> Spec y plan aprobados por la persona usuaria. La spec manda: si algo no está definido, se para y se pregunta.
>
> Cada tarea se marca al terminar y no se avanza si las pruebas o el build fallan.

---

## Fase 1 — Backend: datos y validación

### T1.1 — Migración

- [x] Crear `Laravel/database/migrations/2026_12_04_120000_add_snow_style_to_profile_table.php`.
- [x] Añadir `snow_style` string(20) con `default('off')`.
- [x] Rellenar con `classic` donde `snow_enabled = true`.
- [x] Eliminar `snow_enabled`.
- [x] Implementar `down()` para restaurar el booleano.
- [x] Verificar que se aplica y se revierte sin errores.

### T1.2 — Modelo

- [x] Sustituir `snow_enabled` por `snow_style` en `$fillable`.
- [x] Definir `snow_style => 'off'` en `$attributes`.
- [x] Eliminar el cast booleano.
- [x] Confirmar que `photo_url` y el resto de campos no cambian.

### T1.3 — Validación y API

- [x] Validar `snow_style` como `sometimes` y `in:off,classic,christmas`.
- [x] Confirmar que `GET /api/profile` devuelve `snow_style`.
- [x] Confirmar que, si no se envía, se conserva el valor.
- [x] Mantener los permisos actuales.

### T1.4 — Pruebas de backend

- [x] Sustituir `ProfileSnowTest.php` por `ProfileSnowStyleTest.php`.
- [x] Cubrir: `off` por defecto, también sin fila.
- [x] Cubrir: guardar `classic`, `christmas` y `off`.
- [x] Cubrir: valor no permitido → `422`.
- [x] Cubrir: campo omitido conserva el valor.
- [x] Cubrir: visitante `401`, lector `403`, editor y administrador `200`.
- [x] Cubrir: el resto de campos se sigue guardando.
- [x] Cubrir: la tabla ya no tiene `snow_enabled` y sí `snow_style`.
- [x] Ejecutar `cd Laravel && php artisan test --compact` y confirmar que todo está en verde.

---

## Fase 2 — Efecto clásico intacto

### T2.1 — `Snowfall.jsx`

- [x] Quitar la lectura de `/profile` y la comprobación de `snow_enabled`.
- [x] Mantener la animación, los 80/40 copos y todos los límites actuales.
- [x] Mantener `prefers-reduced-motion`, `visibilitychange` y la limpieza.
- [x] Confirmar que el resultado visual es idéntico al de la spec 024.

---

## Fase 3 — Efecto Navidad

### T3.1 — `Snowflakes.jsx`

- [x] Crear `React/src/components/Snowflakes.jsx`.
- [x] Dibujar copos de seis puntas con dos pares de ramas.
- [x] Pre-renderizar sprites con `devicePixelRatio`.
- [x] Usar blanco, azul hielo y dorado; los dorados parpadean suavemente.
- [x] Animar caída, balanceo y rotación.
- [x] Usar 40 copos en escritorio y 20 en móvil.
- [x] Respetar `prefers-reduced-motion`.
- [x] Pausar con `visibilitychange` y limpiar al desmontar.
- [x] No usar imágenes externas ni dependencias.

### T3.2 — `SnowEffect.jsx`

- [x] Crear `React/src/components/SnowEffect.jsx`.
- [x] Leer `/profile` una sola vez.
- [x] Renderizar `Snowfall` con `classic`.
- [x] Renderizar `Snowflakes` con `christmas`.
- [x] Devolver `null` con `off` o valor no válido.
- [x] Montarlo en `PublicView` en lugar de `Snowfall`.

---

## Fase 4 — Panel de perfil

### T4.1 — Selector

- [x] Sustituir la casilla por un `<select>` con `off`, `classic` y `christmas`.
- [x] Etiqueta `t('perfil.nieve')` y opciones traducidas.
- [x] Valor inicial `data?.snow_style || 'off'`.
- [x] `disabled={!canEdit}`.
- [x] Mantener el texto de ayuda y el botón de guardar.
- [x] Confirmar que se carga el valor guardado y se envía al guardar.

### T4.2 — Estilos

- [x] Eliminar `.admin-form__check` de `admin.css` al quedar sin uso.
- [x] Confirmar que el desplegable usa el estilo actual de `.admin-form__input`.

---

## Fase 5 — Traducciones

### T5.1 — Claves

- [x] Añadir en `es.js`, `ca.js` y `en.js`:
  - `perfil.nieve`
  - `perfil.nieve_off`
  - `perfil.nieve_clasico`
  - `perfil.nieve_navidad`
  - `perfil.nieve_ayuda` actualizado
- [x] Verificar que los tres diccionarios tienen las mismas claves.
- [x] Confirmar que no se añaden cadenas duras.

---

## Fase 6 — Pruebas de frontend

### T6.1 — `t30.test.js` actualizado

- [x] Verificar la migración, el relleno y la retirada de `snow_enabled`.
- [x] Verificar `Profile` y la validación.
- [x] Verificar el selector del panel y sus tres opciones.
- [x] Verificar las claves en los tres idiomas.
- [x] Verificar que `SnowEffect` se monta solo en `PublicView`.
- [x] Confirmar que no hay dependencias nuevas.

### T6.2 — `t31.test.js`

- [x] Verificar `Snowflakes.jsx`: canvas, seis brazos, ramas, sprites, colores, reduced motion y limpieza.
- [x] Verificar que `Snowfall.jsx` no lee el perfil.
- [x] Verificar que `SnowEffect.jsx` elige entre los dos efectos y ninguno.
- [x] Ejecutar `cd React && npm test` → todo en verde.
- [x] Ejecutar `cd React && npm run build` → sin errores.

---

## Fase 7 — Verificación manual

### T7.1 — Los tres estados

- [x] Desactivado: sin canvas ni hueco.
- [x] Copos clásicos: idéntico al efecto anterior.
- [x] Navidad: copos de seis puntas con dorados.
- [x] Cambiar entre estilos y recargar sin errores.
- [x] **1440, 768, 375 y 320 px**: sin desbordamiento.
- [x] `prefers-reduced-motion: reduce`: sin animación.
- [x] Login y panel: sin nieve.
- [x] Pestaña oculta y visible: pausa y reanudación.
- [x] Un lector ve el desplegable deshabilitado.

---

## Fase 8 — Cierre

### T8.1 — Datos y migración local

- [x] Aplicar `php artisan migrate` en la base local.
- [x] Confirmar que el estado local se conserva como `classic`.
- [x] Confirmar que no se modifica ningún dato real.

### T8.2 — Memoria y documentación

- [x] Actualizar `MEMORY.md` con el estado de la spec 025.
- [x] Confirmar que no hace falta cambiar `docs/despliegue.md`.

### T8.3 — Publicación (solo con confirmación expresa)

- [ ] Pedir confirmación explícita antes de publicar.
- [ ] Ejecutar `deploy/publicar.sh`.
- [ ] Verificar que la migración se aplica y que el efecto clásico sigue activo.
- [ ] Probar el efecto Navidad en producción.
- [ ] Revisar los logs de Laravel y de Nginx.
