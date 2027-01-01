const MENSAJES: Record<string, string> = {
  'not-allowed': 'Falta el permiso del micrófono. Activalo en los ajustes.',
  'service-not-allowed': 'El reconocimiento de voz no está disponible. Podés escribir la frase.',
  'language-not-supported': 'El reconocimiento de voz no soporta ese idioma. Podés escribir la frase.',
  'audio-capture': 'No se pudo usar el micrófono.',
  'no-speech': 'No te escuché. Probá de nuevo.',
  'speech-timeout': 'No te escuché. Probá de nuevo.',
  network: 'El reconocimiento de voz necesita conexión.',
};

export function mensajeDeVoz(codigo: string): string {
  if (codigo === 'aborted') return '';
  return MENSAJES[codigo] ?? 'No te entendí. Probá de nuevo.';
}
