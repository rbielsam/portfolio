# Plan — Efecto de nieve navideño y selector de estilo (Spec 025)

## Alcance

- **Full-stack pequeño**: migración con conservación de datos, modelo, validación, selector en el panel, refactor del montaje de la nieve, nuevo componente de copos, estilos, traducciones y tests.
- **Sin dependencias nuevas**: los copos se dibujan con Canvas 2D.
- **Sin cambios en la navegación ni en otras secciones.**
- **El efecto clásico se conserva sin cambios visuales.**
- **No se publica** en producción sin confirmación expresa.

## Stack confirmado

- Backend: Laravel 13 + PHP 8.5 + MySQL.
- Frontend: React 18 + JavaScript + CSS3 + Vite.
- Tests backend: `cd Laravel && php artisan test --compact`.
- Tests frontend: `cd React && npm test` → `node --test tests/*.test.js`.
- Build: `cd React && npm run build`.
- Producción: `deploy/publicar.sh`.

## Decisiones de implementación

### D1 — Datos: `snow_style` sustituye a `snow_enabled`

Migración `2026_12_04_120000_add_snow_style_to_profile_table.php`:

1. Añadir `snow_style` string(20) con `default('off')`.
2. Rellenar con `classic` donde `snow_enabled = true` (y `off` en el resto).
3. Eliminar `snow_enabled`.

`down()`:

1. Añadir `snow_enabled` boolean con `default(false)`.
2. Marcar `true` donde `snow_style <> 'off'`.
3. Eliminar `snow_style`.

- `Profile::$fillable` cambia `snow_enabled` por `snow_style`.
- `Profile::$attributes` define `snow_style => 'off'`.
- Se elimina el cast booleano, que ya no aplica.

### D2 — API

`ProfileController@update` sustituye la regla actual por:

```php
'snow_style' => ['sometimes', 'in:off,classic,christmas'],
```

- Si el campo no se envía, se conserva el valor.
- Cualquier otro valor → `422`.
- Los permisos no cambian: `auth:sanctum` + `role:admin,editor`.

### D3 — Selector en el panel

`AdminPerfil.jsx` sustituye la casilla por:

```jsx
<label className="admin-form__label">
  {t('perfil.nieve')}
  <select
    className="admin-form__input"
    value={data?.snow_style || 'off'}
    onChange={(e) => setData({ ...data, snow_style: e.target.value })}
    disabled={!canEdit}
  >
    <option value="off">{t('perfil.nieve_off')}</option>
    <option value="classic">{t('perfil.nieve_clasico')}</option>
    <option value="christmas">{t('perfil.nieve_navidad')}</option>
  </select>
</label>
```

- Se mantiene el texto de ayuda y el botón de guardar.
- Se elimina `.admin-form__check` de `admin.css` al quedar sin uso.

### D4 — Reparto de responsabilidades

- **`SnowEffect.jsx`** (nuevo): lee `/profile` una vez, elige el componente según `snow_style` y devuelve `null` si está desactivado o el valor no es válido.
- **`Snowfall.jsx`**: conserva la animación actual de copos redondos, pero deja de leer el perfil. Se monta solo cuando `SnowEffect` lo decide.
- **`Snowflakes.jsx`** (nuevo): animación de copos de seis puntas.
- **`App.jsx`**: monta `<SnowEffect />` en `PublicView` en lugar de `<Snowfall />`.

Así se hace una sola petición a `/api/profile` y el cambio de estilo desmonta un efecto y monta el otro, limpiando la animación anterior.

### D5 — Copos navideños

**Forma**

- Seis brazos separados 60°.
- Cada brazo con dos pares de ramas laterales a distinta altura.
- Trazo redondeado y centro limpio.
- Se dibujan en un `canvas` fuera de pantalla (sprite) y se reutilizan con `drawImage`.

**Sprites**

- Varios tamaños (7–18 px) y tres colores: blanco, azul hielo y dorado.
- Se generan una vez al montar, con `devicePixelRatio` para alta densidad.
- Cada copo elige un sprite y aplica una escala y rotación propias.

**Animación**

- 40 copos en escritorio y 20 en pantallas de 768 px o menos.
- Caída vertical, balanceo sinusoidal y rotación lenta.
- Los copos dorados parpadean suavemente con una oscilación de opacidad.
- Al salir por abajo, reaparecen por arriba con una posición horizontal nueva.

**Comportamiento común**

- `prefers-reduced-motion: reduce` → no se renderiza.
- `visibilitychange` pausa y reanuda.
- `resize` recalcula el lienzo y los sprites.
- Limpieza de `requestAnimationFrame` y listeners.

### D6 — Estilos

`snowfall.css` se mantiene igual para ambos efectos:

```css
.snowfall {
  position: fixed;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 90;
}
```

Ambos componentes usan la misma clase `snowfall`.

### D7 — Traducciones

Se añaden en `es.js`, `ca.js` y `en.js`:

```text
perfil.nieve           → Efecto de nieve / Efecte de neu / Snow effect
perfil.nieve_off       → Desactivado / Desactivat / Off
perfil.nieve_clasico   → Copos clásicos / Flocs clàssics / Classic flakes
perfil.nieve_navidad   → Navidad / Nadal / Christmas
perfil.nieve_ayuda     → texto actualizado sobre la recarga
```

### D8 — Tests

**Backend — `ProfileSnowStyleTest`**

- `GET /api/profile` devuelve `snow_style: 'off'` por defecto, también sin fila.
- `PUT` guarda `classic`, `christmas` y `off`, y `GET` los devuelve.
- Valor no permitido (`nieve`) → `422`.
- Campo omitido conserva el valor.
- Visitante `401`; lector `403`; editor y administrador `200`.
- El resto de campos se sigue guardando.
- La tabla ya no tiene `snow_enabled` y sí `snow_style`.

**Frontend — `t30.test.js` actualizado**

- Migración con `snow_style`, relleno desde `snow_enabled` y retirada del booleano.
- Modelo con `snow_style` en `$fillable` y `$attributes`.
- Controlador con `in:off,classic,christmas`.
- Selector en el panel con las tres opciones y permisos.
- Claves nuevas en los tres idiomas.
- `SnowEffect` montado solo en `PublicView`.
- Sin dependencias nuevas.

**Frontend — `t31.test.js`**

- `Snowflakes.jsx` existe y usa `canvas`.
- Dibuja seis brazos y ramas laterales.
- Usa sprites (`drawImage`) y los tres colores.
- Respeta `prefers-reduced-motion`, pausa con `visibilitychange` y limpia la animación.
- `Snowfall.jsx` conserva el efecto clásico sin leer el perfil.
- `SnowEffect.jsx` elige entre `classic`, `christmas` y ninguno.

## Estructura de ficheros

### Nuevos

```text
Laravel/database/migrations/2026_12_04_120000_add_snow_style_to_profile_table.php
Laravel/tests/Feature/ProfileSnowStyleTest.php
React/src/components/SnowEffect.jsx
React/src/components/Snowflakes.jsx
React/tests/t31.test.js
specs/025-efecto-nieve-navidad/spec.md
specs/025-efecto-nieve-navidad/plan.md
specs/025-efecto-nieve-navidad/tareas.md
```

### Modificados

```text
Laravel/app/Models/Profile.php
Laravel/app/Http/Controllers/Api/ProfileController.php
React/src/components/Snowfall.jsx
React/src/App.jsx
React/src/pages/admin/AdminPerfil.jsx
React/src/styles/admin.css
React/src/i18n/es.js
React/src/i18n/ca.js
React/src/i18n/en.js
React/tests/t30.test.js
MEMORY.md
```

### Eliminados

```text
Laravel/tests/Feature/ProfileSnowTest.php  (sustituido por ProfileSnowStyleTest)
```

> **No se modifican** `React/src/main.jsx`, `vite.config.js`, `composer.json`, `package.json`, la navegación, Contacto, la cabecera ni `deploy/publicar.sh`.

## Compatibilidad con tests existentes

| Test | Qué exige | Cómo se cumple |
|---|---|---|
| `t20.3` | Diccionarios equivalentes | Las cuatro claves nuevas se añaden en es/ca/en |
| `t20.17` | Sin dependencias nuevas | Canvas nativo |
| `t20.18` | Sin cadenas duras | Textos con `t()` |
| `t4.1` | Inicio usa `useFetch('/profile')` | No se toca Inicio |
| `t29` | Enlaces sociales | No se tocan |
| `ApiReadTest` / `ApiWriteTest` | Perfil y guardado | Se sustituye un campo por otro |

## Pasos de implementación

1. Crear la migración y actualizar `Profile`.
2. Actualizar la validación del controlador.
3. Sustituir `ProfileSnowTest` por `ProfileSnowStyleTest` y ejecutarlo.
4. Refactorizar `Snowfall.jsx` para no leer el perfil.
5. Crear `Snowflakes.jsx` con sprites y animación.
6. Crear `SnowEffect.jsx` y montarlo en `App.jsx`.
7. Cambiar la casilla por el selector en `AdminPerfil.jsx` y limpiar el CSS.
8. Actualizar las traducciones.
9. Actualizar `t30.test.js` y crear `t31.test.js`.
10. Ejecutar suites, build y comprobación visual.
11. Aplicar la migración en la base local.
12. Actualizar `MEMORY.md`.
13. Publicar solo con confirmación expresa.

## Verificación

### Automática

- `cd Laravel && php artisan test --compact` → todo en verde.
- `cd React && npm test` → todo en verde.
- `cd React && npm run build` → sin errores.
- `package.json` y `composer.json` sin cambios.

### Manual — navegador

**Desactivado**

1. El panel muestra «Desactivado».
2. La web no tiene `canvas` ni espacio reservado.

**Copos clásicos**

3. El efecto se ve igual que antes de la spec 025.
4. 1440 px y 375 px sin desbordamiento.

**Navidad**

5. Copos de seis puntas visibles, con algunos dorados.
6. Caída, balanceo y rotación suaves.
7. 1440 px y 375 px sin desbordamiento.
8. `prefers-reduced-motion: reduce` → sin animación.
9. Login y panel sin nieve.
10. Cambiar de estilo en el panel y recargar desmonta un efecto y monta el otro sin errores.

**Permisos**

11. Un lector ve el desplegable deshabilitado y no puede guardar.

### Datos

- La migración local se aplica con `php artisan migrate`.
- En producción se aplicará al publicar y conservará el efecto clásico actual.
- No se modifican datos reales durante la implementación.

## Limitaciones conocidas

- El cambio se aplica al recargar; no hay actualización en tiempo real.
- No hay botón para que el visitante elija u oculte el efecto.
- La decoración se limita a los copos; no hay luces ni guirnaldas.
- `SnowEffect` hace una petición a `/api/profile`, como antes.

## Criterios de finalización del plan

- El panel ofrece los tres estados y respeta permisos.
- El efecto clásico se conserva sin cambios.
- El efecto Navidad muestra copos de seis puntas con toques dorados.
- La migración conserva el estado actual y retira el booleano.
- Las suites de pruebas y el build están en verde.
