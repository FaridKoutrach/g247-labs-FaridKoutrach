// HOOK useDebounce: devuelve el valor solo cuando el usuario deja de escribir durante "espera" ms.
// En P1 cada letra lanzaba una búsqueda y la lista parpadeaba. Ahora se busca al parar de escribir.
import { useEffect, useState } from 'react';

export function useDebounce(valor, espera = 350) {
  const [retrasado, setRetrasado] = useState(valor);

  useEffect(() => {
    const temporizador = setTimeout(() => setRetrasado(valor), espera);
    return () => clearTimeout(temporizador); // si escribe otra letra antes, se cancela
  }, [valor, espera]);

  return retrasado;
}
