import AsyncStorage from '@react-native-async-storage/async-storage';
import { crearHistorial } from './historial';

export const historial = crearHistorial(AsyncStorage);
