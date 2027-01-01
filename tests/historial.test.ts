import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MAX_HISTORIAL, Mensaje, crearHistorial } from '../src/services/historial';
import { asentar } from './simulado';

function almacenEnMemoria(inicial: Record<string, string> = {}) {
  const datos = new Map(Object.entries(inicial));
  return {
    datos,
    getItem: async (c: string) => { await asentar(); return datos.get(c) ?? null; },
    setItem: async (c: string, v: string) => { datos.set(c, v); },
    removeItem: async (c: string) => { datos.delete(c); },
  };
}

const mensaje = (id: number): Mensaje => ({
  id, original: 'Hola', traducido: 'Hello', lado: 'izquierda', idiomaOrig: 'Español', idiomaTrad: 'Inglés',
});
const ids = (lista: Mensaje[]) => lista.map(m => m.id);

test('guarda lo más nuevo primero y respeta el máximo', async () => {
  const historial = crearHistorial(almacenEnMemoria());
  for (let id = 1; id <= MAX_HISTORIAL + 1; id++) await historial.agregar(mensaje(id));
  const lista = ids(await historial.leer());
  assert.equal(lista.length, MAX_HISTORIAL);
  assert.equal(lista[0], MAX_HISTORIAL + 1);
  assert.equal(lista.at(-1), 2);
});

test('dos guardados a la vez no se pisan', async () => {
  const historial = crearHistorial(almacenEnMemoria());
  await Promise.all([historial.agregar(mensaje(1)), historial.agregar(mensaje(2))]);
  assert.deepEqual(ids(await historial.leer()), [2, 1]);
});

test('borra una traducción o todas', async () => {
  const almacen = almacenEnMemoria();
  const historial = crearHistorial(almacen);
  await historial.agregar(mensaje(1));
  await historial.agregar(mensaje(2));
  await historial.borrar(1);
  assert.deepEqual(ids(await historial.leer()), [2]);
  await historial.limpiar();
  assert.equal(almacen.datos.size, 0);
});

test('con el guardado apagado no escribe nada, y se recuerda', async () => {
  const almacen = almacenEnMemoria();
  await crearHistorial(almacen).activar(false);
  const otraSesion = crearHistorial(almacen);
  await otraSesion.agregar(mensaje(1));
  assert.deepEqual(await otraSesion.leer(), []);
  await otraSesion.activar(true);
  await otraSesion.agregar(mensaje(2));
  assert.deepEqual(ids(await otraSesion.leer()), [2]);
});

test('tolera datos dañados', async () => {
  for (const roto of ['{', 'null', '{"a":1}']) {
    const historial = crearHistorial(almacenEnMemoria({ conversor_historial: roto }));
    assert.deepEqual(await historial.leer(), []);
  }
  const mezcla = JSON.stringify([null, { id: 'x' }, mensaje(3)]);
  assert.deepEqual(ids(await crearHistorial(almacenEnMemoria({ conversor_historial: mezcla })).leer()), [3]);
});

test('una falla al guardar no traba lo que sigue', async () => {
  const almacen = almacenEnMemoria();
  const guardar = almacen.setItem;
  almacen.setItem = async () => { throw new Error('sin espacio'); };
  const historial = crearHistorial(almacen);
  await assert.rejects(historial.agregar(mensaje(1)));
  almacen.setItem = guardar;
  await historial.agregar(mensaje(2));
  assert.deepEqual(ids(await historial.leer()), [2]);
});
