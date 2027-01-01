import React, { useState, useCallback } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, FlatList, Switch } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { IDIOMAS } from '../data/idiomas';
import { Mensaje } from '../services/historial';
import { historial } from '../services/historialLocal';
import { decir } from '../services/voz';

export default function HistorialScreen() {
  const [lista, setLista] = useState<Mensaje[]>([]);
  const [guardar, setGuardar] = useState(true);
  const [confirmando, setConfirmando] = useState(false);

  const cargar = async () => {
    setLista(await historial.leer());
    setGuardar(await historial.guarda());
  };

  useFocusEffect(useCallback(() => {
    setConfirmando(false);
    cargar();
  }, []));

  const cambiarGuardar = async (activo: boolean) => {
    setGuardar(activo);
    await historial.activar(activo);
  };

  const borrar = async (id: number) => {
    await historial.borrar(id);
    await cargar();
  };

  const limpiar = async () => {
    await historial.limpiar();
    setConfirmando(false);
    await cargar();
  };

  const reproducir = (m: Mensaje) =>
    decir(m.traducido, IDIOMAS.find(i => i.nombre === m.idiomaTrad)?.codigoVoz);

  return (
    <View style={styles.container}>
      <View style={styles.privacidad}>
        <View style={styles.privacidadTextos}>
          <Text style={styles.privacidadTitulo}>Guardar historial</Text>
          <Text style={styles.privacidadSub}>
            Queda solo en este dispositivo, sin cifrar. Se guardan las últimas 50.
          </Text>
        </View>
        <Switch
          value={guardar} onValueChange={cambiarGuardar}
          accessibilityLabel="Guardar historial"
          trackColor={{ true: '#2b7fa8', false: '#3a3a5a' }} thumbColor="#fff"
        />
      </View>

      {lista.length > 0 && (
        <View style={styles.headerRow}>
          <Text style={styles.headerContador}>
            {confirmando ? '¿Borrar todo?' : lista.length === 1 ? '1 traducción' : `${lista.length} traducciones`}
          </Text>
          {confirmando ? (
            <View style={styles.botones}>
              <TouchableOpacity onPress={() => setConfirmando(false)} style={styles.btn} accessibilityRole="button">
                <Text style={styles.btnText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={limpiar} style={styles.btn} accessibilityRole="button">
                <Text style={styles.btnLimpiarText}>Borrar</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity onPress={() => setConfirmando(true)} style={styles.btn} accessibilityRole="button">
              <Text style={styles.btnLimpiarText}>Borrar todo</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      <FlatList
        data={lista}
        keyExtractor={item => item.id.toString()}
        contentContainerStyle={styles.lista}
        ListEmptyComponent={
          <View style={styles.vacio}>
            <Text style={styles.vacioTexto}>Sin historial todavía</Text>
            <Text style={styles.vacioSub}>
              {guardar ? 'Las traducciones aparecerán acá' : 'El guardado está apagado'}
            </Text>
          </View>
        }
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.idiomas}>
                {item.idiomaOrig} → {item.idiomaTrad}
              </Text>
              {item.fecha && <Text style={styles.fecha}>{item.fecha}</Text>}
            </View>
            <Text style={styles.original}>{item.original}</Text>
            <View style={styles.divider} />
            <View style={styles.tradRow}>
              <Text style={styles.traducido}>{item.traducido}</Text>
              <TouchableOpacity
                onPress={() => reproducir(item)} style={styles.iconoBtn}
                accessibilityRole="button" accessibilityLabel={`Escuchar ${item.traducido}`}
              >
                <Text style={styles.icono}>🔊</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => borrar(item.id)} style={styles.iconoBtn}
                accessibilityRole="button" accessibilityLabel={`Borrar ${item.traducido}`}
              >
                <Text style={styles.icono}>✕</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a1a' },
  privacidad: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    padding: 14, backgroundColor: '#111128',
  },
  privacidadTextos: { flex: 1 },
  privacidadTitulo: { color: '#fff', fontSize: 15, fontWeight: '600' },
  privacidadSub: { color: '#9090b0', fontSize: 13, marginTop: 2 },
  vacio: { alignItems: 'center', paddingVertical: 120 },
  vacioTexto: { color: '#a0a0bc', fontSize: 18, fontWeight: '600' },
  vacioSub: { color: '#9090b0', fontSize: 14, marginTop: 6 },
  headerRow: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    padding: 14, backgroundColor: '#111128',
    borderBottomWidth: 1, borderBottomColor: '#1a1a3a',
  },
  headerContador: { color: '#a0a0bc', fontSize: 13 },
  botones: { flexDirection: 'row', gap: 8 },
  btn: { backgroundColor: '#1a1a3a', borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10 },
  btnText: { color: '#ccc', fontSize: 13, fontWeight: '600' },
  btnLimpiarText: { color: '#FF8A80', fontSize: 13, fontWeight: '600' },
  lista: { padding: 12, gap: 8 },
  card: {
    backgroundColor: '#111128', borderRadius: 14, padding: 14,
    borderLeftWidth: 3, borderLeftColor: '#4FC3F7',
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  idiomas: { color: '#4FC3F7', fontSize: 12, fontWeight: '700' },
  fecha: { color: '#9090b0', fontSize: 11 },
  original: { color: '#a0a0bc', fontSize: 14, fontStyle: 'italic', marginBottom: 8 },
  divider: { height: 1, backgroundColor: '#1a1a3a', marginBottom: 8 },
  tradRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  traducido: { flex: 1, color: '#fff', fontSize: 16, fontWeight: '600' },
  iconoBtn: { minWidth: 40, minHeight: 40, alignItems: 'center', justifyContent: 'center' },
  icono: { color: '#9090b0', fontSize: 20 },
});
