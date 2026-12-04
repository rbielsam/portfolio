import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const projectDir = join(rootDir, '..');
const read = (p) => readFileSync(join(rootDir, p), 'utf8');
const readProject = (p) => readFileSync(join(projectDir, p), 'utf8');

const migracion = 'Laravel/database/migrations/2026_12_04_000000_add_snow_enabled_to_profile_table.php';
const modelo = readProject('Laravel/app/Models/Profile.php');
const controlador = readProject('Laravel/app/Http/Controllers/Api/ProfileController.php');
const app = read('src/App.jsx');
const panel = read('src/pages/admin/AdminPerfil.jsx');
const css = read('src/styles/snowfall.css');
const adminCss = read('src/styles/admin.css');

test('T30.1: existe la migración con snow_enabled booleano y por defecto false', () => {
  assert.ok(existsSync(join(projectDir, migracion)), 'Falta la migración de snow_enabled');

  const contenido = readProject(migracion);
  assert.ok(/boolean\('snow_enabled'\)/.test(contenido), 'Falta la columna booleana');
  assert.ok(/default\(false\)/.test(contenido), 'El valor por defecto debe ser false');
  assert.ok(/dropColumn\('snow_enabled'\)/.test(contenido), 'Falta el down de la migración');
});

test('T30.2: el modelo rellena, castea y define el valor por defecto', () => {
  assert.ok(modelo.includes("'snow_enabled'"), 'snow_enabled no está en $fillable');
  assert.ok(
    /'snow_enabled'\s*=>\s*'boolean'/.test(modelo),
    'snow_enabled no se castea a boolean'
  );
  assert.ok(
    /'snow_enabled'\s*=>\s*false/.test(modelo),
    'Falta el valor por defecto en $attributes'
  );
});

test('T30.3: el controlador valida snow_enabled como booleano opcional', () => {
  assert.ok(
    /'snow_enabled'\s*=>\s*\['sometimes',\s*'boolean'\]/.test(controlador),
    'Falta la validación sometimes|boolean'
  );
});

test('T30.4: el componente Snowfall dibuja la nieve y respeta el perfil', () => {
  const componente = read('src/components/Snowfall.jsx');

  assert.ok(componente.includes("useFetch('/profile')"), 'Debe leer el perfil');
  assert.ok(componente.includes('snow_enabled'), 'Debe comprobar snow_enabled');
  assert.ok(componente.includes('<canvas'), 'Debe usar un canvas');
  assert.ok(componente.includes('aria-hidden="true"'), 'El canvas debe ser decorativo');
  assert.ok(componente.includes('requestAnimationFrame'), 'Falta la animación');
  assert.ok(componente.includes('cancelAnimationFrame'), 'Falta limpiar la animación');
  assert.ok(componente.includes('prefers-reduced-motion'), 'Debe respetar el movimiento reducido');
  assert.ok(componente.includes('visibilitychange'), 'Debe pausar con la pestaña oculta');
  assert.ok(componente.includes('devicePixelRatio'), 'Debe ajustar la densidad de pantalla');
});

test('T30.5: la nieve se monta solo en la vista pública', () => {
  assert.ok(app.includes("import Snowfall from './components/Snowfall.jsx'"), 'Falta el import');
  assert.ok(app.includes("import './styles/snowfall.css'"), 'Falta el CSS');

  const inicio = app.indexOf('function PublicView');
  const contenido = app.indexOf('function AppContent');
  const bloque = app.slice(inicio, contenido);

  assert.ok(inicio !== -1 && contenido !== -1, 'No se encuentran PublicView y AppContent');
  assert.ok(bloque.includes('<Snowfall />'), 'Snowfall debe renderizarse en PublicView');
  assert.ok(!app.slice(contenido).includes('<Snowfall />'), 'Snowfall no debe montarse en el panel');
});

test('T30.6: el panel tiene la casilla de efecto nieve', () => {
  assert.ok(panel.includes('type="checkbox"'), 'Falta la casilla');
  assert.ok(panel.includes('snow_enabled'), 'La casilla no usa snow_enabled');
  assert.ok(panel.includes("t('perfil.nieve')"), 'Falta la etiqueta traducida');
  assert.ok(panel.includes("t('perfil.nieve_ayuda')"), 'Falta el texto de ayuda');
  assert.ok(panel.includes('disabled={!canEdit}'), 'La casilla debe respetar los permisos');
});

test('T30.7: las claves nuevas existen en los tres idiomas', async () => {
  for (const idioma of ['es', 'ca', 'en']) {
    const diccionario = (await import(`../src/i18n/${idioma}.js`)).default;
    assert.ok(diccionario['perfil.nieve'], `Falta perfil.nieve en ${idioma}`);
    assert.ok(diccionario['perfil.nieve_ayuda'], `Falta perfil.nieve_ayuda en ${idioma}`);
  }
});

test('T30.8: el CSS de la nieve es fijo y no intercepta clics', () => {
  assert.ok(/\.snowfall\s*\{[^}]*position:\s*fixed/s.test(css), 'Debe ser una capa fija');
  assert.ok(/\.snowfall\s*\{[^}]*pointer-events:\s*none/s.test(css), 'No debe interceptar clics');
  assert.ok(/\.snowfall\s*\{[^}]*z-index:\s*90/s.test(css), 'Debe quedar bajo la navegación');
  assert.ok(adminCss.includes('.admin-form__check'), 'Falta el estilo de la casilla');
});

test('T30.9: no se añaden dependencias nuevas', () => {
  const pkg = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['react', 'react-dom', 'react-router-dom']);
});
