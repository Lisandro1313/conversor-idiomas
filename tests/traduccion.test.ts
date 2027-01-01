import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { reiniciar, traducir } from '../src/services/traduccion';
import { asentar, respuesta, simularServicio } from './simulado';

beforeEach(reiniciar);
afterEach(() => { mock.restoreAll(); mock.timers.reset(); });

test('traduce y codifica el texto en la dirección', async () => {
  const pedidos = simularServicio(() => respuesta('Salt & pepper?'));
  assert.equal(await traducir(' ¿Sal & pimienta? ', 'es', 'en'), 'Salt & pepper?');
  assert.deepEqual(pedidos, [{ texto: '¿Sal & pimienta?', idiomas: 'es|en' }]);
});

test('limpia las entidades HTML una sola vez', async () => {
  simularServicio(() => respuesta('It&#39;s &quot;ok&quot; &amp;lt;'));
  assert.equal(await traducir('Está bien', 'es', 'en'), 'It\'s "ok" &lt;');
});

test('no repite un pedido ya traducido, pero sí si cambia el idioma', async () => {
  const pedidos = simularServicio(() => respuesta('x'));
  await traducir('Hola', 'es', 'en');
  await traducir('Hola', 'es', 'en');
  await traducir('Hola', 'es', 'fr');
  assert.deepEqual(pedidos.map(p => p.idiomas), ['es|en', 'es|fr']);
});

test('no llama al servicio sin texto ni con el mismo idioma', async () => {
  const pedidos = simularServicio(() => respuesta('x'));
  assert.equal(await traducir('   ', 'es', 'en'), '');
  assert.equal(await traducir('Hola', 'es', 'es'), 'Hola');
  assert.equal(pedidos.length, 0);
});

test('mide el largo en bytes, no en letras', async () => {
  const pedidos = simularServicio(() => respuesta('x'));
  await assert.rejects(traducir('日'.repeat(167), 'ja', 'es'), { tipo: 'largo' });
  await traducir('a'.repeat(500), 'es', 'en');
  assert.equal(pedidos.length, 1);
});

const sinCupo: [string, () => Response][] = [
  ['HTTP 429', () => new Response('<html>Too many requests</html>', { status: 429 })],
  ['estado 429 como texto', () => respuesta('', '429')],
  ['aviso en lugar de la traducción', () => respuesta('MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY')],
];
for (const [caso, responder] of sinCupo) {
  test(`sin cupo (${caso}): avisa y deja de insistir un minuto`, async () => {
    mock.timers.enable({ apis: ['Date'], now: 1_000 });
    const pedidos = simularServicio(responder);
    await assert.rejects(traducir('uno', 'es', 'en'), { tipo: 'limite' });
    await assert.rejects(traducir('dos', 'es', 'en'), { tipo: 'limite' });
    assert.equal(pedidos.length, 1);
    mock.timers.tick(60_000);
    await assert.rejects(traducir('dos', 'es', 'en'), { tipo: 'limite' });
    assert.equal(pedidos.length, 2);
  });
}

const fallas: [string, () => Response | Promise<Response>, string][] = [
  ['error del servidor en HTML', () => new Response('<html>', { status: 502 }), 'servicio'],
  ['estado 403 en el cuerpo', () => respuesta('INVALID LANGUAGE PAIR', '403'), 'servicio'],
  ['traducción ausente', () => respuesta(null), 'servicio'],
  ['cuerpo nulo', () => Response.json(null), 'servicio'],
  ['cuerpo que no es JSON', () => new Response('hola'), 'red'],
  ['sin conexión', () => Promise.reject(new TypeError('Failed to fetch')), 'red'],
];
for (const [caso, responder, tipo] of fallas) {
  test(`${caso}: error de ${tipo}, y no queda guardado`, async () => {
    const pedidos = simularServicio(responder);
    await assert.rejects(traducir('Hola', 'es', 'en'), { tipo });
    await assert.rejects(traducir('Hola', 'es', 'en'), { tipo });
    assert.equal(pedidos.length, 2);
  });
}

test('corta a los 10 segundos si el servicio no responde', async () => {
  mock.timers.enable({ apis: ['setTimeout'] });
  simularServicio(() => new Promise(() => {}));
  const resultado = assert.rejects(traducir('Hola', 'es', 'en'), { tipo: 'tiempo' });
  await asentar();
  mock.timers.tick(10_000);
  await resultado;
});

test('se puede cancelar desde afuera', async () => {
  simularServicio(() => new Promise(() => {}));
  const control = new AbortController();
  const resultado = assert.rejects(traducir('Hola', 'es', 'en', control.signal), { tipo: 'cancelado' });
  control.abort();
  await resultado;
});
