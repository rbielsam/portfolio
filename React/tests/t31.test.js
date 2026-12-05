import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');
const read = (p) => readFileSync(join(rootDir, p), 'utf8');

const copos = read('src/components/Snowflakes.jsx');
const clasico = read('src/components/Snowfall.jsx');
const efecto = read('src/components/SnowEffect.jsx');
const app = read('src/App.jsx');

test('T31.1: el efecto navideño usa un canvas decorativo', () => {
  assert.ok(copos.includes('<canvas'), 'Debe usar un canvas');
  assert.ok(copos.includes('aria-hidden="true"'), 'El canvas debe ser decorativo');
  assert.ok(copos.includes('className="snowfall"'), 'Debe compartir la clase de la capa');
});

test('T31.2: los copos tienen seis puntas con ramas laterales', () => {
  assert.ok(/arm < 6/.test(copos), 'Debe dibujar seis brazos');
  assert.ok(copos.includes('Math.PI / 3'), 'Los brazos deben separarse 60 grados');
  assert.ok(copos.includes('[0.45, 0.72]'), 'Faltan las ramas laterales');
  assert.ok(copos.includes('lineTo(-length') && copos.includes('lineTo(length'), 'Faltan las dos ramas');
});

test('T31.3: usa sprites y los tres colores navideños', () => {
  assert.ok(copos.includes('createSprite'), 'Falta la creación de sprites');
  assert.ok(copos.includes('drawImage'), 'Debe reutilizar los sprites');
  assert.ok(copos.includes('SPRITE_RADII'), 'Faltan los tamaños de sprite');
  assert.ok(copos.includes('255, 255, 255'), 'Falta el blanco');
  assert.ok(copos.includes('198, 228, 255'), 'Falta el azul hielo');
  assert.ok(copos.includes('255, 214, 140'), 'Falta el dorado');
  assert.ok(copos.includes('gold'), 'Falta el parpadeo dorado');
});

test('T31.4: el efecto navideño respeta accesibilidad y rendimiento', () => {
  assert.ok(copos.includes('prefers-reduced-motion'), 'Debe respetar el movimiento reducido');
  assert.ok(copos.includes('visibilitychange'), 'Debe pausar con la pestaña oculta');
  assert.ok(copos.includes('cancelAnimationFrame'), 'Falta limpiar la animación');
  assert.ok(copos.includes('devicePixelRatio'), 'Debe ajustar la densidad de pantalla');
  assert.ok(/DESKTOP_FLAKES = 40/.test(copos), 'Deben ser 40 copos en escritorio');
  assert.ok(/MOBILE_FLAKES = 20/.test(copos), 'Deben ser 20 copos en móvil');
});

test('T31.5: el efecto clásico se conserva sin leer el perfil', () => {
  assert.ok(clasico.includes('<canvas'), 'Debe conservar el canvas');
  assert.ok(clasico.includes('createFlakes'), 'Debe conservar la animación de copos');
  assert.ok(clasico.includes('prefers-reduced-motion'), 'Debe conservar el movimiento reducido');
  assert.ok(!clasico.includes("useFetch('/profile')"), 'El clásico no debe leer el perfil');
  assert.ok(!clasico.includes('snow_style'), 'El clásico no debe decidir el estilo');
});

test('T31.6: el selector de efecto elige entre los dos y ninguno', () => {
  assert.ok(efecto.includes("useFetch('/profile')"), 'Debe leer el perfil una vez');
  assert.ok(efecto.includes('snow_style'), 'Debe leer snow_style');
  assert.ok(/classic:\s*Snowfall/.test(efecto), 'Falta el efecto clásico');
  assert.ok(/christmas:\s*Snowflakes/.test(efecto), 'Falta el efecto navideño');
  assert.ok(efecto.includes('return Effect ? <Effect /> : null'), 'Debe devolver null si está desactivado');
});

test('T31.7: la app monta el selector y no un efecto concreto', () => {
  assert.ok(app.includes('<SnowEffect />'), 'App debe montar SnowEffect');
  assert.ok(!app.includes('<Snowfall />'), 'App no debe montar el efecto clásico directamente');
  assert.ok(!app.includes('<Snowflakes />'), 'App no debe montar el efecto navideño directamente');
});
