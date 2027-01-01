// Cliente de MyMemory. Reglas del servicio: https://mymemory.translated.net/doc/usagelimits.php
const URL_API = 'https://api.mymemory.translated.net/get';
const ESPERA_MAXIMA = 10_000;
const PAUSA_POR_LIMITE = 60_000;
const MAX_EN_MEMORIA = 200;
export const MAX_BYTES = 500;

const MENSAJES = {
  red: 'No se pudo traducir. Verificá tu conexión.',
  tiempo: 'La traducción tardó demasiado. Probá de nuevo.',
  largo: 'El texto es muy largo. Probá con una frase más corta.',
  limite: 'Se alcanzó el límite de traducciones gratuitas. Probá de nuevo más tarde.',
  servicio: 'El servicio no pudo traducir ese texto.',
  cancelado: 'Traducción cancelada.',
};

export class ErrorTraduccion extends Error {
  constructor(public tipo: keyof typeof MENSAJES) {
    super(MENSAJES[tipo]);
  }
}

export const fueCancelado = (e: unknown) =>
  e instanceof ErrorTraduccion && e.tipo === 'cancelado';

export const mensajeDeError = (e: unknown) =>
  e instanceof ErrorTraduccion ? e.message : MENSAJES.servicio;

const memoria = new Map<string, string>();
let pausadoHasta = 0;

// Solo para las pruebas: deja el servicio como recién abierto
export function reiniciar() {
  memoria.clear();
  pausadoHasta = 0;
}

const ENTIDADES: Record<string, string> = {
  '&#39;': "'", '&#10;': '\n', '&quot;': '"', '&lt;': '<', '&gt;': '>', '&amp;': '&',
};

// MyMemory devuelve "It&#39;s" en lugar de "It's"
const limpiarEntidades = (texto: string) =>
  texto.replace(/&(#39|#10|quot|lt|gt|amp);/g, entidad => ENTIDADES[entidad]);

function interpretar(estadoHttp: number, data: any): string {
  const estado = Number(data?.responseStatus ?? estadoHttp); // llega como número o como texto
  const texto = data?.responseData?.translatedText;
  // Sin cupo puede responder 429, o 200 con el aviso en lugar de la traducción
  const avisoDeCupo = typeof texto === 'string' && texto.startsWith('MYMEMORY WARNING');
  if (estadoHttp === 429 || estado === 429 || avisoDeCupo) throw new ErrorTraduccion('limite');
  if (estadoHttp !== 200 || estado !== 200 || typeof texto !== 'string' || !texto.trim()) {
    throw new ErrorTraduccion('servicio');
  }
  return limpiarEntidades(texto);
}

async function pedir(url: string, cancelar?: AbortSignal): Promise<string> {
  const control = new AbortController();
  const abortar = () => control.abort();
  const reloj = setTimeout(abortar, ESPERA_MAXIMA);
  cancelar?.addEventListener('abort', abortar);
  try {
    const respuesta = await fetch(url, { signal: control.signal });
    // Un error del servidor puede venir como HTML: ahí alcanza con el estado HTTP
    const data = respuesta.ok ? await respuesta.json() : null;
    return interpretar(respuesta.status, data);
  } catch (e) {
    if (cancelar?.aborted) throw new ErrorTraduccion('cancelado');
    if (control.signal.aborted) throw new ErrorTraduccion('tiempo');
    throw e instanceof ErrorTraduccion ? e : new ErrorTraduccion('red');
  } finally {
    clearTimeout(reloj);
    cancelar?.removeEventListener('abort', abortar);
  }
}

export async function traducir(
  textoOriginal: string, desde: string, hacia: string, cancelar?: AbortSignal,
): Promise<string> {
  const texto = textoOriginal.trim();
  if (!texto || desde === hacia) return texto;

  const clave = `${desde}|${hacia}|${texto}`;
  const guardado = memoria.get(clave);
  if (guardado !== undefined) return guardado;

  // El límite es en bytes: un carácter japonés ocupa 3
  if (new TextEncoder().encode(texto).length > MAX_BYTES) throw new ErrorTraduccion('largo');
  if (Date.now() < pausadoHasta) throw new ErrorTraduccion('limite');
  if (cancelar?.aborted) throw new ErrorTraduccion('cancelado');

  const consulta = `q=${encodeURIComponent(texto)}&langpair=${encodeURIComponent(`${desde}|${hacia}`)}`;
  try {
    const traducido = await pedir(`${URL_API}?${consulta}`, cancelar);
    if (memoria.size >= MAX_EN_MEMORIA) memoria.delete(memoria.keys().next().value!);
    memoria.set(clave, traducido);
    return traducido;
  } catch (e) {
    // Sin cupo no tiene sentido insistir con cada tecla
    if (e instanceof ErrorTraduccion && e.tipo === 'limite') pausadoHasta = Date.now() + PAUSA_POR_LIMITE;
    throw e;
  }
}
