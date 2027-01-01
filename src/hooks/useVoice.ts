import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ExpoSpeechRecognitionModule as Reconocedor,
  useSpeechRecognitionEvent,
} from 'expo-speech-recognition';
import { mensajeDeVoz } from '../data/erroresVoz';

// Llama a onTexto una sola vez por frase, con el resultado final
export function useVoice(onTexto: (texto: string) => void) {
  const [escuchando, setEscuchando] = useState(false);
  const [parcial, setParcial] = useState('');
  const [error, setError] = useState('');
  const ultimoTexto = useRef('');

  useSpeechRecognitionEvent('result', e => {
    ultimoTexto.current = e.results[0]?.transcript.trim() ?? '';
    setParcial(ultimoTexto.current);
  });
  useSpeechRecognitionEvent('error', e => {
    ultimoTexto.current = '';
    setError(mensajeDeVoz(e.error));
  });
  // "end" llega siempre, también después de un error
  useSpeechRecognitionEvent('end', () => {
    const texto = ultimoTexto.current;
    ultimoTexto.current = '';
    setEscuchando(false);
    setParcial('');
    if (texto) onTexto(texto);
  });

  useEffect(() => () => Reconocedor.abort(), []);

  const iniciarEscucha = useCallback(async (codigoIdioma: string) => {
    setError('');
    setEscuchando(true);
    try {
      if (!Reconocedor.isRecognitionAvailable()) throw new Error('service-not-allowed');
      const permiso = await Reconocedor.requestPermissionsAsync();
      if (!permiso.granted) throw new Error('not-allowed');
      Reconocedor.start({ lang: codigoIdioma, interimResults: true });
    } catch (e) {
      setEscuchando(false);
      setError(mensajeDeVoz(e instanceof Error ? e.message : ''));
    }
  }, []);

  const detenerEscucha = useCallback(() => Reconocedor.stop(), []);

  return { escuchando, parcial, error, iniciarEscucha, detenerEscucha };
}
