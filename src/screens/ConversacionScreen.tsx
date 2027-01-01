import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, ActivityIndicator, Animated, KeyboardAvoidingView,
} from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useVoice } from '../hooks/useVoice';
import { useVistaPrevia } from '../hooks/useVistaPrevia';
import { IDIOMAS, Idioma, getSugerencias } from '../data/idiomas';
import { mensajeDeError, traducir } from '../services/traduccion';
import { Mensaje } from '../services/historial';
import { historial } from '../services/historialLocal';
import { decir } from '../services/voz';
import SelectorIdioma from './SelectorIdioma';

type Lado = Mensaje['lado'];

export default function ConversacionScreen() {
  const [idiomaIzq, setIdiomaIzq] = useState<Idioma>(IDIOMAS[0]); // Español
  const [idiomaDer, setIdiomaDer] = useState<Idioma>(IDIOMAS[1]); // Inglés
  const [mensajes, setMensajes] = useState<Mensaje[]>([]);
  const [traduciendo, setTraduciendo] = useState(false);
  const [ladoActivo, setLadoActivo] = useState<Lado>('izquierda');
  const [sugerencias, setSugerencias] = useState<string[]>([]);
  const [modalIdioma, setModalIdioma] = useState<'izq' | 'der' | null>(null);
  const [errorTraduccion, setErrorTraduccion] = useState('');
  const [borrador, setBorrador] = useState('');
  const [pulseAnim] = useState(() => new Animated.Value(1));
  const listaRef = useRef<ScrollView>(null);
  const altoHeader = useHeaderHeight();

  // Al enviar se apaga la vista previa, para no pedir dos veces lo mismo
  const vista = useVistaPrevia(traduciendo ? '' : borrador, idiomaIzq.codigo, idiomaDer.codigo);
  const { escuchando, parcial, error, iniciarEscucha, detenerEscucha } = useVoice(
    texto => procesarTexto(texto, ladoActivo),
  );

  // Animación pulso micrófono
  useEffect(() => {
    if (!escuchando) return;
    const pulso = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.05, duration: 600, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])
    );
    pulso.start();
    return () => { pulso.stop(); pulseAnim.setValue(1); };
  }, [escuchando]);

  // Devuelve si se pudo traducir, para no perder lo escrito cuando falla
  const traducirYGuardar = async (texto: string, desde: Idioma, hacia: Idioma, lado: Lado) => {
    setTraduciendo(true);
    setErrorTraduccion('');
    try {
      const traducido = await traducir(texto, desde.codigo, hacia.codigo);
      const nuevoMensaje: Mensaje = {
        id: Date.now(),
        original: texto,
        traducido,
        lado,
        idiomaOrig: desde.nombre,
        idiomaTrad: hacia.nombre,
        fecha: new Date().toLocaleString('es-AR', {
          day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit',
        }),
      };
      setMensajes(prev => [...prev, nuevoMensaje]);
      setSugerencias(getSugerencias(texto));
      decir(traducido, hacia.codigoVoz);
      // Si no se puede guardar, la traducción igual sirve: no se muestra como error
      historial.agregar(nuevoMensaje).catch(() => {});
      return true;
    } catch (e) {
      setErrorTraduccion(mensajeDeError(e));
      return false;
    } finally {
      setTraduciendo(false);
    }
  };

  const procesarTexto = (texto: string, lado: Lado) =>
    lado === 'izquierda'
      ? traducirYGuardar(texto, idiomaIzq, idiomaDer, lado)
      : traducirYGuardar(texto, idiomaDer, idiomaIzq, lado);

  const enviarBorrador = async () => {
    const texto = borrador.trim();
    if (!texto || ocupado) return;
    const salioBien = await procesarTexto(texto, 'izquierda');
    // Si mientras tanto siguió escribiendo, eso no se borra
    if (salioBien) setBorrador(actual => (actual.trim() === texto ? '' : actual));
  };

  // Las sugerencias están escritas en español, sin importar los idiomas elegidos
  const reproducirSugerencia = (texto: string) => {
    const hacia = idiomaDer.codigo === 'es' ? idiomaIzq : idiomaDer;
    const lado = idiomaDer.codigo === 'es' ? 'derecha' : 'izquierda';
    return traducirYGuardar(texto, IDIOMAS[0], hacia, lado);
  };

  const elegirIdioma = (idioma: Idioma) => {
    const [actual, otro] = modalIdioma === 'izq' ? [idiomaIzq, idiomaDer] : [idiomaDer, idiomaIzq];
    const [setActual, setOtro] = modalIdioma === 'izq'
      ? [setIdiomaIzq, setIdiomaDer]
      : [setIdiomaDer, setIdiomaIzq];
    // Elegir el idioma del otro lado los intercambia: nunca quedan los dos iguales
    if (idioma.codigo === otro.codigo) setOtro(actual);
    setActual(idioma);
    setModalIdioma(null);
  };

  const hablar = async (lado: Lado) => {
    if (escuchando) {
      detenerEscucha();
      return;
    }
    setErrorTraduccion('');
    const idioma = lado === 'izquierda' ? idiomaIzq : idiomaDer;
    setLadoActivo(lado);
    await iniciarEscucha(idioma.codigoVoz);
  };

  // De a una por vez: así los mensajes quedan en el orden de la charla
  const ocupado = traduciendo || escuchando;
  const mensajeError = error || errorTraduccion || vista.error;

  return (
    <KeyboardAvoidingView style={styles.container} behavior="padding" keyboardVerticalOffset={altoHeader}>
      {/* Header idiomas */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.idiomaBtn} disabled={ocupado} onPress={() => setModalIdioma('izq')}
          accessibilityRole="button" accessibilityLabel={`Cambiar ${idiomaIzq.nombre}`}
        >
          <Text style={styles.idiomaBandera}>{idiomaIzq.bandera}</Text>
          <Text style={styles.idiomaNombre}>{idiomaIzq.nombre}</Text>
          <Text style={styles.idiomaArrow}>▾</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.swapBtn} disabled={ocupado}
          accessibilityRole="button" accessibilityLabel="Intercambiar idiomas"
          onPress={() => { setIdiomaIzq(idiomaDer); setIdiomaDer(idiomaIzq); }}
        >
          <Text style={styles.swapText}>⇄</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.idiomaBtn} disabled={ocupado} onPress={() => setModalIdioma('der')}
          accessibilityRole="button" accessibilityLabel={`Cambiar ${idiomaDer.nombre}`}
        >
          <Text style={styles.idiomaBandera}>{idiomaDer.bandera}</Text>
          <Text style={styles.idiomaNombre}>{idiomaDer.nombre}</Text>
          <Text style={styles.idiomaArrow}>▾</Text>
        </TouchableOpacity>
      </View>

      {/* Conversación */}
      <ScrollView
        ref={listaRef}
        style={styles.conversacion}
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => listaRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={styles.conversacionContent}
      >
        {mensajes.length === 0 && (
          <View style={styles.placeholder}>
            <Text style={styles.placeholderEmoji}>🎙️</Text>
            <Text style={styles.placeholderTexto}>
              Hablá con el micrófono o escribí una frase
            </Text>
            <Text style={styles.placeholderSub}>
              La traducción se lee en voz alta. El texto se envía a MyMemory para traducirlo.
            </Text>
          </View>
        )}

        {mensajes.map(m => (
          <View key={m.id} style={[styles.mensajeBurbuja, m.lado === 'derecha' && styles.mensajeDerecha]}>
            <Text style={styles.mensajeOriginal}>{m.original}</Text>
            <View style={styles.mensajeDivider} />
            <Text style={styles.mensajeTraducido}>{m.traducido}</Text>
          </View>
        ))}

        {escuchando && <Text style={styles.parcial}>{parcial || 'Te escucho...'}</Text>}

        {traduciendo && (
          <View style={styles.traduciendo}>
            <ActivityIndicator size="small" color="#4FC3F7" />
            <Text style={styles.traduciendoText}>Traduciendo...</Text>
          </View>
        )}
      </ScrollView>

      {/* Sugerencias */}
      {sugerencias.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.sugerenciasScroll} keyboardShouldPersistTaps="handled">
          {sugerencias.map((s, i) => (
            <TouchableOpacity
              key={i} style={styles.sugerenciaBtn} disabled={ocupado}
              onPress={() => reproducirSugerencia(s)} accessibilityRole="button"
            >
              <Text style={styles.sugerenciaText}>💬 {s}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {mensajeError ? (
        <Text style={styles.errorText} accessibilityRole="alert">{mensajeError}</Text>
      ) : null}

      {/* Escribir */}
      <View style={styles.escribir}>
        {(vista.cargando || vista.texto !== '') && (
          <Text style={styles.vistaPrevia} numberOfLines={3}>
            {vista.cargando ? 'Traduciendo...' : vista.texto}
          </Text>
        )}
        <View style={styles.escribirFila}>
          <TextInput
            style={styles.entrada}
            value={borrador}
            onChangeText={setBorrador}
            onSubmitEditing={enviarBorrador}
            placeholder={`Escribí en ${idiomaIzq.nombre.toLowerCase()}`}
            placeholderTextColor={GRIS}
            accessibilityLabel={`Texto en ${idiomaIzq.nombre.toLowerCase()}`}
            maxLength={500}
            returnKeyType="send"
            submitBehavior="submit"
          />
          <TouchableOpacity
            style={[styles.enviar, (!borrador.trim() || ocupado) && styles.apagado]}
            disabled={!borrador.trim() || ocupado}
            onPress={enviarBorrador}
            accessibilityRole="button"
          >
            <Text style={styles.enviarTexto}>Traducir</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Micrófonos */}
      <View style={styles.micRow}>
        {([['izquierda', idiomaIzq], ['derecha', idiomaDer]] as const).map(([lado, idioma]) => {
          const activo = escuchando && ladoActivo === lado;
          const bloqueado = traduciendo || (escuchando && !activo);
          return (
            <Animated.View key={lado} style={[styles.micWrapper, activo && { transform: [{ scale: pulseAnim }] }]}>
              <TouchableOpacity
                style={[styles.micBtn, activo && styles.micBtnActivo, bloqueado && styles.apagado]}
                disabled={bloqueado}
                onPress={() => hablar(lado)}
                accessibilityRole="button"
                accessibilityLabel={activo ? 'Dejar de escuchar' : `Hablar en ${idioma.nombre.toLowerCase()}`}
              >
                <Text style={styles.micEmoji}>{activo ? '⏹' : '🎙️'}</Text>
                <Text style={styles.micLabel}>{idioma.bandera} {idioma.nombre}</Text>
              </TouchableOpacity>
            </Animated.View>
          );
        })}
      </View>

      {/* Modal selector idioma */}
      {modalIdioma && (
        <SelectorIdioma
          actual={modalIdioma === 'izq' ? idiomaIzq : idiomaDer}
          onSelect={elegirIdioma}
          onClose={() => setModalIdioma(null)}
        />
      )}
    </KeyboardAvoidingView>
  );
}

const GRIS = '#9090b0';

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  header: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#111128', paddingVertical: 14, paddingHorizontal: 16,
    borderBottomWidth: 1, borderBottomColor: '#1a1a3a',
  },
  idiomaBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', gap: 6,
  },
  idiomaBandera: { fontSize: 24 },
  idiomaNombre: { color: '#fff', fontSize: 15, fontWeight: '700' },
  idiomaArrow: { color: '#4FC3F7', fontSize: 14 },
  swapBtn: {
    backgroundColor: '#1a1a3a', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 8, marginHorizontal: 8,
  },
  swapText: { color: '#4FC3F7', fontSize: 22, fontWeight: '700' },
  conversacion: { flex: 1 },
  conversacionContent: { padding: 16, gap: 12, flexGrow: 1 },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: 60 },
  placeholderEmoji: { fontSize: 60, marginBottom: 16 },
  placeholderTexto: { color: '#ccc', fontSize: 17, textAlign: 'center', fontWeight: '600' },
  placeholderSub: { color: GRIS, fontSize: 14, marginTop: 8, textAlign: 'center' },
  mensajeBurbuja: {
    backgroundColor: '#111128', borderRadius: 16,
    padding: 14, borderLeftWidth: 3, borderLeftColor: '#4FC3F7',
    maxWidth: '85%', alignSelf: 'flex-start',
  },
  mensajeDerecha: {
    alignSelf: 'flex-end', borderLeftWidth: 0,
    borderRightWidth: 3, borderRightColor: '#7C4DFF',
  },
  mensajeOriginal: { color: '#aaa', fontSize: 14, fontStyle: 'italic' },
  mensajeDivider: { height: 1, backgroundColor: '#1a1a3a', marginVertical: 8 },
  mensajeTraducido: { color: '#fff', fontSize: 17, fontWeight: '600' },
  traduciendo: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    alignSelf: 'center', paddingVertical: 8,
  },
  traduciendoText: { color: '#4FC3F7', fontSize: 14 },
  sugerenciasScroll: {
    maxHeight: 52, paddingHorizontal: 12,
    backgroundColor: '#111128', borderTopWidth: 1, borderTopColor: '#1a1a3a',
  },
  sugerenciaBtn: {
    backgroundColor: '#1a1a3a', borderRadius: 20,
    paddingHorizontal: 14, paddingVertical: 10, marginRight: 8, marginVertical: 8,
  },
  sugerenciaText: { color: '#4FC3F7', fontSize: 13, fontWeight: '600' },
  parcial: { color: '#ccc', fontSize: 16, fontStyle: 'italic', textAlign: 'center' },
  escribir: {
    paddingHorizontal: 16, paddingTop: 12, gap: 8,
    backgroundColor: '#111128', borderTopWidth: 1, borderTopColor: '#1a1a3a',
  },
  vistaPrevia: { color: '#4FC3F7', fontSize: 15 },
  escribirFila: { flexDirection: 'row', gap: 8 },
  entrada: {
    flex: 1, minWidth: 0, color: '#fff', fontSize: 16, backgroundColor: '#1a1a3a',
    borderRadius: 12, borderWidth: 1, borderColor: '#2a2a5a',
    paddingHorizontal: 14, paddingVertical: 11,
  },
  enviar: {
    backgroundColor: '#4FC3F7', borderRadius: 12,
    paddingHorizontal: 16, justifyContent: 'center',
  },
  enviarTexto: { color: '#0a0a1a', fontSize: 15, fontWeight: '700' },
  apagado: { opacity: 0.4 },
  micWrapper: { flex: 1 },
  micRow: {
    flexDirection: 'row', gap: 12, padding: 16, paddingTop: 12,
    backgroundColor: '#111128',
  },
  micBtn: {
    flex: 1, alignItems: 'center', backgroundColor: '#1a1a3a',
    borderRadius: 18, paddingVertical: 10,
    borderWidth: 2, borderColor: '#2a2a5a',
  },
  micBtnActivo: { borderColor: '#4FC3F7', backgroundColor: '#0d1f3a' },
  micEmoji: { color: '#fff', fontSize: 26, marginBottom: 4 },
  micLabel: { color: '#ccc', fontSize: 13, fontWeight: '600' },
  errorText: {
    color: '#FF8A80', textAlign: 'center', paddingHorizontal: 16,
    paddingVertical: 8, backgroundColor: '#111128',
  },
});
