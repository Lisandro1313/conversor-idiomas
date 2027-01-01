import { mock } from 'node:test';

// Reemplaza a MyMemory: ninguna prueba sale a la red
export function simularServicio(responder: (texto: string) => Response | Promise<Response>) {
  const pedidos: { texto: string; idiomas: string }[] = [];
  mock.method(globalThis, 'fetch', (url: string, { signal }: { signal: AbortSignal }) => {
    const { searchParams } = new URL(url);
    const texto = searchParams.get('q')!;
    pedidos.push({ texto, idiomas: searchParams.get('langpair')! });
    return new Promise((resolver, rechazar) => {
      signal.addEventListener('abort', () => rechazar(new DOMException('', 'AbortError')));
      Promise.resolve(responder(texto)).then(resolver, rechazar);
    });
  });
  return pedidos;
}

export const respuesta = (translatedText: unknown, responseStatus: unknown = 200) =>
  Response.json({ responseData: { translatedText }, responseStatus });

// Deja correr las promesas pendientes cuando el reloj está simulado
export const asentar = () => new Promise(resolver => setImmediate(resolver));
