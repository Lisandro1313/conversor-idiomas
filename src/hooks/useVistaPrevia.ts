import { useEffect, useState } from 'react';
import { VISTA_VACIA, crearVistaPrevia } from '../services/vistaPrevia';

export function useVistaPrevia(texto: string, desde: string, hacia: string) {
  const [vista, setVista] = useState(VISTA_VACIA);
  const [previa] = useState(() => crearVistaPrevia(setVista));

  useEffect(() => {
    previa.escribir(texto, desde, hacia);
    return previa.cancelar;
  }, [texto, desde, hacia]);

  return vista;
}
