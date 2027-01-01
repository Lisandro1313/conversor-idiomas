import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { reiniciar } from '../src/services/traduccion';
import { ESPERA_ENTRE_TECLAS, EstadoVista, VISTA_VACIA, crearVistaPrevia } from '../src/services/vistaPrevia';
import { asentar, respuesta, simularServicio } from './simulado';

beforeEach(() => {
  reiniciar();
  mock.timers.enable({ apis: ['setTimeout'] });
});
afterEach(() => { mock.restoreAll(); mock.timers.reset(); });

function preparar() {
  const estados: EstadoVista[] = [];
  return { estados, previa: crearVistaPrevia(e => estados.push(e)) };
}

test('hace un solo pedido cuando se deja de escribir', async () => {
  const pedidos = simularServicio(t => respuesta(t.toUpperCase()));
  const { estados, previa } = preparar();
  for (const texto of ['ho', 'hol', 'hola']) {
    previa.escribir(texto, 'es', 'en');
    mock.timers.tick(ESPERA_ENTRE_TECLAS - 1);
  }
  assert.equal(pedidos.length, 0);
  mock.timers.tick(1);
  await asentar();
  assert.deepEqual(pedidos.map(p => p.texto), ['hola']);
  assert.deepEqual(estados.at(-1), { texto: 'HOLA', cargando: false, error: '' });
});

test('una respuesta vieja que llega tarde no pisa a la nueva', async () => {
  let responderVieja = (_: Response) => {};
  simularServicio(t => t === 'viejo'
    ? new Promise(resolver => { responderVieja = resolver; })
    : respuesta('new'));
  const { estados, previa } = preparar();
  previa.escribir('viejo', 'es', 'en');
  mock.timers.tick(ESPERA_ENTRE_TECLAS);
  previa.escribir('nuevo', 'es', 'en');
  mock.timers.tick(ESPERA_ENTRE_TECLAS);
  await asentar();
  responderVieja(respuesta('old'));
  await asentar();
  assert.equal(estados.at(-1)?.texto, 'new');
  assert.ok(estados.every(e => e.texto !== 'old' && e.error === ''));
});

test('borrar el texto cancela y limpia', async () => {
  const pedidos = simularServicio(() => respuesta('x'));
  const { estados, previa } = preparar();
  previa.escribir('hola', 'es', 'en');
  previa.escribir('', 'es', 'en');
  mock.timers.tick(ESPERA_ENTRE_TECLAS);
  await asentar();
  assert.equal(pedidos.length, 0);
  assert.deepEqual(estados.at(-1), VISTA_VACIA);
});

test('muestra el error del servicio', async () => {
  simularServicio(() => respuesta('', 500));
  const { estados, previa } = preparar();
  previa.escribir('hola', 'es', 'en');
  mock.timers.tick(ESPERA_ENTRE_TECLAS);
  await asentar();
  assert.equal(estados.at(-1)?.error, 'El servicio no pudo traducir ese texto.');
  assert.equal(estados.at(-1)?.cargando, false);
});
