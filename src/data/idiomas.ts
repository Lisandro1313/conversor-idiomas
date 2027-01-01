export interface Idioma {
  codigo: string;      // para MyMemory API
  codigoVoz: string;  // para expo-speech TTS
  nombre: string;
  bandera: string;
}

export const IDIOMAS: Idioma[] = [
  { codigo: 'es', codigoVoz: 'es-ES', nombre: 'Español', bandera: '🇪🇸' },
  { codigo: 'en', codigoVoz: 'en-US', nombre: 'Inglés', bandera: '🇺🇸' },
  { codigo: 'pt', codigoVoz: 'pt-BR', nombre: 'Portugués', bandera: '🇧🇷' },
  { codigo: 'fr', codigoVoz: 'fr-FR', nombre: 'Francés', bandera: '🇫🇷' },
  { codigo: 'de', codigoVoz: 'de-DE', nombre: 'Alemán', bandera: '🇩🇪' },
  { codigo: 'it', codigoVoz: 'it-IT', nombre: 'Italiano', bandera: '🇮🇹' },
  { codigo: 'ja', codigoVoz: 'ja-JP', nombre: 'Japonés', bandera: '🇯🇵' },
  { codigo: 'zh-CN', codigoVoz: 'zh-CN', nombre: 'Chino', bandera: '🇨🇳' },
  { codigo: 'ko', codigoVoz: 'ko-KR', nombre: 'Coreano', bandera: '🇰🇷' },
  { codigo: 'ru', codigoVoz: 'ru-RU', nombre: 'Ruso', bandera: '🇷🇺' },
  { codigo: 'ar', codigoVoz: 'ar-SA', nombre: 'Árabe', bandera: '🇸🇦' },
  { codigo: 'hi', codigoVoz: 'hi-IN', nombre: 'Hindi', bandera: '🇮🇳' },
];

export async function traducir(texto: string, desde: string, hacia: string): Promise<string> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(texto)}&langpair=${desde}|${hacia}`;
  let data;
  try {
    data = await (await fetch(url)).json();
  } catch {
    throw new Error('No se pudo traducir. Verificá tu conexión.');
  }
  // MyMemory manda el estado como número o como texto según el caso
  const estado = Number(data.responseStatus);
  if (estado === 429) throw new Error('Se alcanzó el límite diario de traducciones. Probá de nuevo mañana.');
  if (estado !== 200) throw new Error('El servicio no pudo traducir ese texto.');
  return data.responseData.translatedText;
}

// Sugerencias de respuesta según contexto básico
export const SUGERENCIAS: { [key: string]: string[] } = {
  saludo: ['Hola, ¿cómo estás?', 'Mucho gusto', 'Buenos días', '¿Hablas español?'],
  afirmacion: ['Sí, entiendo', 'De acuerdo', 'Por supuesto', 'Está bien'],
  negacion: ['No entiendo', 'Por favor repite', 'Habla más despacio', 'No, gracias'],
  ayuda: ['¿Puedes ayudarme?', '¿Dónde está...?', 'Necesito ayuda', '¿Cuánto cuesta?'],
  despedida: ['Hasta luego', 'Gracias', 'Fue un placer', 'Adiós'],
};

export function getSugerencias(texto: string): string[] {
  // Por palabra entera: con includes(), "no" aparecía en "noche" y "hi" en "chico"
  const palabras = texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').split(/[^a-z]+/);
  const contiene = (...claves: string[]) => claves.some(c => palabras.includes(c));

  if (contiene('hola', 'hello', 'hi', 'buenos', 'buenas')) return SUGERENCIAS.saludo;
  if (contiene('gracias', 'thank', 'thanks', 'adios', 'bye')) return SUGERENCIAS.despedida;
  if (contiene('ayuda', 'help', 'donde', 'where')) return SUGERENCIAS.ayuda;
  if (contiene('no', 'repeat', 'slow')) return SUGERENCIAS.negacion;
  return SUGERENCIAS.afirmacion;
}
