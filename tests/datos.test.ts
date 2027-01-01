import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mensajeDeVoz } from '../src/data/erroresVoz';
import { IDIOMAS, SUGERENCIAS, getSugerencias } from '../src/data/idiomas';

test('las sugerencias miran palabras enteras, sin acentos ni mayúsculas', () => {
  assert.equal(getSugerencias('¡HOLA!'), SUGERENCIAS.saludo);
  assert.equal(getSugerencias('¿Dónde queda?'), SUGERENCIAS.ayuda);
  assert.equal(getSugerencias('No sé'), SUGERENCIAS.negacion);
  assert.equal(getSugerencias('Linda noche, chico'), SUGERENCIAS.afirmacion);
});

test('no hay idiomas repetidos', () => {
  assert.equal(new Set(IDIOMAS.map(i => i.codigo)).size, IDIOMAS.length);
});

test('los errores de voz se muestran en español; cancelar no es un error', () => {
  assert.match(mensajeDeVoz('not-allowed'), /permiso/);
  assert.match(mensajeDeVoz('algo-nuevo'), /Probá de nuevo/);
  assert.equal(mensajeDeVoz('aborted'), '');
});
