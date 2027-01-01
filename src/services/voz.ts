import * as Speech from 'expo-speech';

// Corta lo que esté sonando: si no, los audios se acumulan y suenan uno tras otro
export function decir(texto: string, codigoVoz?: string) {
  Speech.stop();
  Speech.speak(texto, { language: codigoVoz, rate: 0.9 });
}
