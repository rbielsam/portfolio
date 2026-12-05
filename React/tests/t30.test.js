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

const migracion = 'Laravel/database/migrations/2026_12_04_120000_add_snow_style_to_profile_table.php';
const modelo = readProject('Laravel/app/Models/Profile.php');
const controlador = readProject('Laravel/app/Http/Controllers/Api/ProfileController.php');
const app = read('src/App.jsx');
const panel = read('src/pages/admin/AdminPerfil.jsx');
const css = read('src/styles/snowfall.css');
const adminCss = read('src/styles/admin.css');

test('T30.1: la migración sustituye snow_enabled por snow_style y conserva el estado', () => {
  assert.ok(existsSync(join(projectDir, migracion)), 'Falta la migración de snow_style');

  const contenido = readProject(migracion);
  assert.ok(/string\('snow_style'/.test(contenido), 'Falta la columna snow_style');
  assert.ok(/default\('off'\)/.test(contenido), 'El valor por defecto debe ser off');
  assert.ok(/where\('snow_enabled',\s*true\)/.test(contenido), 'Falta conservar el estado actual');
  assert.ok(/update\(\['snow_style'\s*=>\s*'classic'\]\)/.test(contenido), 'Debe migrar a classic');
  assert.ok(/dropColumn\('snow_enabled'\)/.test(contenido), 'Debe retirar snow_enabled');
});

test('T30.2: el modelo usa snow_style y define off por defecto', () => {
  assert.ok(modelo.includes("'snow_style'"), 'snow_style no está en $fillable');
  assert.ok(
    /'snow_style'\s*=>\s*'off'/.test(modelo),
    'Falta el valor por defecto off en $attributes'
  );
  assert.ok(!modelo.includes('snow_enabled'), 'snow_enabled no debe quedar en el modelo');
});

test('T30.3: el controlador valida los tres estilos permitidos', () => {
  assert.ok(
    /'snow_style'\s*=>\s*\['sometimes',\s*'in:off,classic,christmas'\]/.test(controlador),
    'Falta la validación de snow_style'
  );
});

test('T30.4: el panel tiene un selector con los tres estados', () => {
  assert.ok(panel.includes('<select'), 'Falta el desplegable');
  assert.ok(panel.includes('snow_style'), 'El selector no usa snow_style');
  assert.ok(panel.includes('value="off"'), 'Falta la opción Desactivado');
  assert.ok(panel.includes('value="classic"'), 'Falta la opción Copos clásicos');
  assert.ok(panel.includes('value="christmas"'), 'Falta la opción Navidad');
  assert.ok(panel.includes("t('perfil.nieve_off')"), 'Falta la etiqueta de Desactivado');
  assert.ok(panel.includes("t('perfil.nieve_clasico')"), 'Falta la etiqueta de Copos clásicos');
  assert.ok(panel.includes("t('perfil.nieve_navidad')"), 'Falta la etiqueta de Navidad');
  assert.ok(panel.includes('disabled={!canEdit}'), 'El selector debe respetar los permisos');
});

test('T30.5: las claves nuevas existen en los tres idiomas', async () => {
  const claves = [
    'perfil.nieve',
    'perfil.nieve_off',
    'perfil.nieve_clasico',
    'perfil.nieve_navidad',
    'perfil.nieve_ayuda',
  ];

  for (const idioma of ['es', 'ca', 'en']) {
    const diccionario = (await import(`../src/i18n/${idioma}.js`)).default;
    for (const clave of claves) {
      assert.ok(diccionario[clave], `Falta ${clave} en ${idioma}`);
    }
  }
});

test('T30.6: el efecto se monta solo en la vista pública', () => {
  assert.ok(app.includes("import SnowEffect from './components/SnowEffect.jsx'"), 'Falta el import');
  assert.ok(app.includes("import './styles/snowfall.css'"), 'Falta el CSS');

  const inicio = app.indexOf('function PublicView');
  const contenido = app.indexOf('function AppContent');
  const bloque = app.slice(inicio, contenido);

  assert.ok(inicio !== -1 && contenido !== -1, 'No se encuentran PublicView y AppContent');
  assert.ok(bloque.includes('<SnowEffect />'), 'SnowEffect debe renderizarse en PublicView');
  assert.ok(!app.slice(contenido).includes('<SnowEffect />'), 'No debe montarse en el panel');
});

test('T30.7: el CSS de la nieve es fijo y no intercepta clics', () => {
  assert.ok(/\.snowfall\s*\{[^}]*position:\s*fixed/s.test(css), 'Debe ser una capa fija');
  assert.ok(/\.snowfall\s*\{[^}]*pointer-events:\s*none/s.test(css), 'No debe interceptar clics');
  assert.ok(/\.snowfall\s*\{[^}]*z-index:\s*90/s.test(css), 'Debe quedar bajo la navegación');
  assert.ok(!adminCss.includes('.admin-form__check'), 'El estilo de la casilla ya no es necesario');
});

test('T30.8: no se añaden dependencias nuevas', () => {
  const pkg = JSON.parse(readFileSync(join(rootDir, 'package.json'), 'utf8'));
  assert.deepEqual(Object.keys(pkg.dependencies).sort(), ['react', 'react-dom', 'react-router-dom']);
});
