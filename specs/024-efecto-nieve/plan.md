# Plan — Efecto nieve activable desde el panel (Spec 024)

## Alcance

- **Full-stack pequeño**: migración, modelo, validación, casilla en el panel, componente de animación, estilos, traducciones y tests.
- **Sin dependencias nuevas**: la nieve se dibuja en un `canvas` con JavaScript nativo.
- **Sin infraestructura nueva**: una columna booleana en `profile`.
- **Sin cambios en la navegación, el contenido ni otras secciones.**
- **No se modifica ningún dato real** durante la implementación.
- **No se publica** en producción sin confirmación expresa.

## Stack confirmado

- Backend: Laravel 13 + PHP 8.5 + MySQL.
- Frontend: React 18 + JavaScript + CSS3 + Vite.
- Tests backend: `cd Laravel && php artisan test --compact`.
- Tests frontend: `cd React && npm test` → `node --test tests/*.test.js`.
- Build: `cd React && npm run build`.
- Producción: `deploy/publicar.sh` (tests, build, `rsync`, migraciones y cachés).

## Decisiones de implementación

### D1 — Datos: columna booleana en `profile`

Migración `2026_12_04_000000_add_snow_enabled_to_profile_table.php`:

```text
snow_enabled  boolean  default(false)
```

- Se añade con `Schema::table('profile', ...)` después de los enlaces sociales y se elimina en `down()`.
- `Profile::$fillable` incluye `snow_enabled`.
- `Profile` lo castea a `boolean`.
- `Profile` declara `protected $attributes = ['snow_enabled' => false];` para que `new Profile` (perfil todavía no creado) también devuelva `false` en la API.
- No se toca ningún campo existente ni el formato de `photo_url`.

### D2 — API: lectura pública y escritura validada

**Lectura**

`GET /api/profile` devuelve `snow_enabled` como booleano. No se crea ningún endpoint nuevo.

**Escritura**

`ProfileController@update` añade a la validación actual:

```php
'snow_enabled' => ['sometimes', 'boolean'],
```

- Si el campo no se envía, el valor actual se conserva.
- `true`, `false`, `1` y `0` se aceptan como booleanos; cadenas como `"sí"` se rechazan con `422`.
- Los permisos no cambian: `PUT /api/profile` sigue dentro de `auth:sanctum` + `role:admin,editor`.

### D3 — Componente `Snowfall`

Nuevo `React/src/components/Snowfall.jsx`:

- Obtiene el perfil con `useFetch('/profile')`, igual que Inicio y el pie.
- Si `data?.snow_enabled !== true`, devuelve `null`.
- Si `window.matchMedia('(prefers-reduced-motion: reduce)').matches`, devuelve `null`.
- Renderiza un único `<canvas className="snowfall" aria-hidden="true" />`.

**Animación**

- Copos con posición, radio, velocidad, deriva y fase propios.
- Número de copos: 80 en escritorio, 40 en pantallas de 768 px o menos.
- Dibujo con `requestAnimationFrame` y `canvas.getContext('2d')`.
- Colores blancos con distinta opacidad; sin imágenes externas.
- `devicePixelRatio` para que no se vea borroso en pantallas de alta densidad.
- `resize` recalcula el tamaño del lienzo y recoloca los copos que queden fuera.
- `visibilitychange` pausa y reanuda la animación.
- El `useEffect` limpia el `requestAnimationFrame`, el listener de `resize` y el de visibilidad.

### D4 — Montaje solo en la vista pública

`App.jsx`:

```jsx
import Snowfall from './components/Snowfall.jsx'

function PublicView() {
  // ...
  return (
    <>
      <Snowfall />
      <Layout ...>
        {/* ... */}
      </Layout>
    </>
  )
}
```

- No se monta en `Login` ni en `AdminLayout`.
- El componente se coloca antes del layout; al ser `position: fixed`, no afecta al flujo.

### D5 — Estilos

Nuevo `React/src/styles/snowfall.css`, importado desde `App.jsx`:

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

- `z-index: 90` queda por debajo de la navegación (`100`) y del panel móvil (`999`).
- No se añaden colores hexadecimales sueltos: el blanco de los copos se define en el `canvas` con `rgba`.
- Sin `overflow` horizontal.

### D6 — Panel de perfil

`AdminPerfil.jsx`:

```jsx
<label className="admin-form__check">
  <input
    type="checkbox"
    checked={data?.snow_enabled === true}
    onChange={(e) => setData({ ...data, snow_enabled: e.target.checked })}
    disabled={!canEdit}
  />
  <span>{t('perfil.nieve')}</span>
</label>
<p className="admin-form__hint">{t('perfil.nieve_ayuda')}</p>
```

- Se coloca después de los enlaces sociales y antes de la foto.
- Mantiene `can('profile')`, el botón de guardar y el manejo de errores actuales.
- El estado inicial sale de `GET /api/profile`; al guardar se envía con el resto del formulario.

### D7 — Traducciones

Se añaden las mismas claves en `es.js`, `ca.js` y `en.js`:

```text
perfil.nieve        → Efecto nieve / Efecte neu / Snow effect
perfil.nieve_ayuda  → texto breve sobre la web pública
```

- Todos los textos nuevos usan `t()`; no se añaden cadenas duras.
- No se añaden claves de validación en el backend porque el mensaje genérico de `boolean` es suficiente y el campo solo se envía desde el panel.

### D8 — Tests

**Backend — `ProfileSnowTest`**

- `GET /api/profile` devuelve `snow_enabled: false` por defecto, incluso sin fila en `profile`.
- `PUT /api/profile` guarda `true` y `GET` lo devuelve como booleano.
- `PUT /api/profile` guarda `false` después de estar activo.
- Un valor no booleano (`"sí"`) → `422`.
- Si el campo no se envía, el valor actual se conserva.
- Visitante sin sesión → `401`; lector → `403`; editor y administrador → `200`.
- El resto de campos del perfil sigue guardándose igual.

**Frontend — `t30.test.js`**

- Existe la migración y contiene `snow_enabled` con `default(false)`.
- `Profile` incluye `snow_enabled` en `$fillable`, lo castea a `boolean` y declara el valor por defecto.
- `ProfileController` valida `sometimes` y `boolean`.
- `Snowfall.jsx` existe, usa `canvas`, `requestAnimationFrame`, `prefers-reduced-motion`, `pointer-events` y limpia la animación.
- `App.jsx` importa `Snowfall` y lo renderiza dentro de `PublicView`, no en `Login` ni en `AdminLayout`.
- `AdminPerfil.jsx` tiene una casilla `snow_enabled` con `type="checkbox"` y `disabled={!canEdit}`.
- Las claves `perfil.nieve` y `perfil.nieve_ayuda` existen en los tres diccionarios.
- El CSS define `.snowfall` con `position: fixed`, `pointer-events: none` y `z-index: 90`.
- `package.json` no gana dependencias.

## Estructura de ficheros

### Nuevos

```text
Laravel/database/migrations/2026_12_04_000000_add_snow_enabled_to_profile_table.php
Laravel/tests/Feature/ProfileSnowTest.php
React/src/components/Snowfall.jsx
React/src/styles/snowfall.css
React/tests/t30.test.js
specs/024-efecto-nieve/spec.md
specs/024-efecto-nieve/plan.md
specs/024-efecto-nieve/tareas.md
```

### Modificados

```text
Laravel/app/Models/Profile.php
Laravel/app/Http/Controllers/Api/ProfileController.php
React/src/App.jsx
React/src/pages/admin/AdminPerfil.jsx
React/src/styles/admin.css
React/src/i18n/es.js
React/src/i18n/ca.js
React/src/i18n/en.js
MEMORY.md
```

> **No se modifican** `React/src/main.jsx`, `vite.config.js`, `composer.json`, `package.json`, la navegación, Contacto, la cabecera ni `deploy/publicar.sh`.

## Compatibilidad con tests existentes

| Test | Qué exige | Cómo se cumple |
|---|---|---|
| `t20.3` | Los tres diccionarios tienen las mismas claves | Las dos claves nuevas se añaden en es/ca/en |
| `t20.17` | Sin dependencias nuevas | La animación usa Canvas nativo |
| `t20.18` | Sin cadenas duras conocidas | Los textos nuevos usan `t()` |
| `t4.1` | Inicio usa `useFetch('/profile')` | No se toca Inicio |
| `t29` | Perfil con enlaces sociales | Se añade un campo, no se elimina ninguno |
| `ApiReadTest` | `GET /api/profile` mantiene nombre, título y bio | Se añade un campo |
| `ApiWriteTest` | `PUT /api/profile` guarda el perfil | Se añade una regla opcional |

## Pasos de implementación

1. Crear la migración de `snow_enabled` y actualizar `Profile`.
2. Añadir la validación en `ProfileController`.
3. Escribir `ProfileSnowTest` y ejecutarlo.
4. Crear `Snowfall.jsx` y `snowfall.css`.
5. Montar `Snowfall` en `PublicView`.
6. Añadir la casilla a `AdminPerfil.jsx` y el estilo `.admin-form__check`.
7. Añadir las claves de i18n en es/ca/en.
8. Crear `t30.test.js`.
9. Ejecutar suites, build y comprobación visual.
10. Aplicar la migración en la base local de desarrollo.
11. Actualizar `MEMORY.md`.
12. Publicar solo con confirmación expresa.

## Verificación

### Automática

- `cd Laravel && php artisan test --compact` → todos los tests actuales y `ProfileSnowTest` en verde.
- `cd React && npm test` → todos los tests actuales + `t30` en verde.
- `cd React && npm run build` → sin errores.
- Comprobar que no se ha modificado `package.json` ni `composer.json`.

### Manual — navegador

**Activado**

1. **1440 px**: la nieve se ve sobre las secciones y no tapa la navegación.
2. Se puede hacer clic en enlaces, botones y campos; la nieve no intercepta.
3. Cambiar de sección: la nieve sigue visible.
4. **768, 375 y 320 px**: menos copos, sin scroll horizontal ni solapamientos.
5. Con `prefers-reduced-motion: reduce` activo: no se muestra animación.
6. Con la pestaña oculta y de nuevo visible: la animación se pausa y se reanuda.
7. Login y panel: no aparece nieve.

**Desactivado**

8. Desmarcar la casilla y guardar; recargar la web: no queda ningún canvas ni espacio.
9. Recargar el panel: la casilla aparece desmarcada.

**Permisos**

10. Un usuario lector ve la casilla deshabilitada y no puede guardar el perfil.

### Datos

- No se modifica ningún dato real durante la implementación.
- La migración local se aplica con `php artisan migrate`; en producción se aplicará al publicar.
- No se ejecutan migraciones ni cambios en producción sin confirmación.

## Limitaciones conocidas

- El cambio se aplica al recargar; no hay actualización en tiempo real.
- No hay botón para que el visitante oculte la nieve.
- La nieve es decorativa y no se anuncia a lectores de pantalla.
- El componente hace una petición propia a `/api/profile`, como Inicio y el pie.

## Criterios de finalización del plan

- `profile` guarda `snow_enabled` con `false` por defecto y la API lo devuelve como booleano.
- El panel permite activar y desactivar el efecto y respeta los permisos.
- La web pública muestra la nieve solo cuando está activa y nunca en login o panel.
- El efecto respeta `prefers-reduced-motion`, no bloquea clics y se limpia al desmontar.
- Las suites de pruebas y el build están en verde.
