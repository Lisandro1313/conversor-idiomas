import { fueCancelado, mensajeDeError, traducir } from './traduccion';

export const ESPERA_ENTRE_TECLAS = 700;

export interface EstadoVista {
  texto: string;
  cargando: boolean;
  error: string;
}

export const VISTA_VACIA: EstadoVista = { texto: '', cargando: false, error: '' };

// Traduce mientras se escribe: espera una pausa y cancela el pedido anterior,
// así una respuesta vieja nunca pisa a la nueva.
export function crearVistaPrevia(avisar: (estado: EstadoVista) => void) {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  let pedido: AbortController | undefined;

  const cancelar = () => {
    clearTimeout(reloj);
    pedido?.abort();
  };

  const escribir = (texto: string, desde: string, hacia: string) => {
    cancelar();
    avisar(VISTA_VACIA);
    if (texto.trim().length < 2) return;

    reloj = setTimeout(async () => {
      const actual = new AbortController();
      pedido = actual;
      avisar({ ...VISTA_VACIA, cargando: true });
      try {
        const traducido = await traducir(texto, desde, hacia, actual.signal);
        if (!actual.signal.aborted) avisar({ ...VISTA_VACIA, texto: traducido });
      } catch (e) {
        if (!fueCancelado(e)) avisar({ ...VISTA_VACIA, error: mensajeDeError(e) });
      }
    }, ESPERA_ENTRE_TECLAS);
  };

  return { escribir, cancelar };
}
