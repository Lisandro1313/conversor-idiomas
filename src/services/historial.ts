export interface Mensaje {
  id: number;
  original: string;
  traducido: string;
  lado: 'izquierda' | 'derecha';
  idiomaOrig: string;
  idiomaTrad: string;
  fecha?: string;
}

// Lo mínimo que usamos de AsyncStorage: en las pruebas se reemplaza por uno en memoria
export interface Almacen {
  getItem(clave: string): Promise<string | null>;
  setItem(clave: string, valor: string): Promise<void>;
  removeItem(clave: string): Promise<void>;
}

const CLAVE = 'conversor_historial';
const CLAVE_PAUSA = 'conversor_historial_pausado';
export const MAX_HISTORIAL = 50;

const esMensaje = (m: any): m is Mensaje =>
  typeof m?.id === 'number' && typeof m.original === 'string' && typeof m.traducido === 'string';

export function crearHistorial(almacen: Almacen) {
  // Los cambios van de a uno: dos a la vez leerían la misma lista y se perdería uno
  let cola: Promise<unknown> = Promise.resolve();
  const enOrden = <T>(tarea: () => Promise<T>): Promise<T> => {
    const resultado = cola.then(tarea);
    cola = resultado.catch(() => {});
    return resultado;
  };

  const leer = async (): Promise<Mensaje[]> => {
    try {
      const lista = JSON.parse((await almacen.getItem(CLAVE)) ?? '[]');
      return Array.isArray(lista) ? lista.filter(esMensaje) : [];
    } catch {
      return []; // datos dañados: mejor empezar de cero que romper la pantalla
    }
  };

  const guarda = async () => (await almacen.getItem(CLAVE_PAUSA)) !== 'si';

  return {
    leer,
    guarda,
    activar: (activo: boolean) => enOrden(() =>
      activo ? almacen.removeItem(CLAVE_PAUSA) : almacen.setItem(CLAVE_PAUSA, 'si')),
    agregar: (mensaje: Mensaje) => enOrden(async () => {
      if (!(await guarda())) return;
      const lista = [mensaje, ...(await leer())].slice(0, MAX_HISTORIAL);
      await almacen.setItem(CLAVE, JSON.stringify(lista));
    }),
    borrar: (id: number) => enOrden(async () => {
      const lista = (await leer()).filter(m => m.id !== id);
      await almacen.setItem(CLAVE, JSON.stringify(lista));
    }),
    limpiar: () => enOrden(() => almacen.removeItem(CLAVE)),
  };
}
