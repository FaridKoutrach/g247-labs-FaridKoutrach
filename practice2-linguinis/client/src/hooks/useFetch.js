// HOOK useFetch: pide datos a la API y devuelve { data, loading, error, reload }.
// Se reutiliza en la lista, las estadísticas, el detalle y el formulario de edición.
//
//   const { data, loading, error, reload } = useFetch(`/platos/${id}`);
//
// - Cuando cambia la ruta (otro id, otros filtros), vuelve a pedir los datos.
// - Mientras carga, CONSERVA los datos anteriores: la lista no parpadea ni se vacía
//   (era uno de los comentarios del profesor sobre P1).
// - reload() repite la petición (botón "Reintentar" o después de borrar).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';

export function useFetch(ruta) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(Boolean(ruta));
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0); // cambiarlo fuerza a repetir la petición

  useEffect(() => {
    if (!ruta) {
      setLoading(false);
      return undefined;
    }
    // AbortController: si la ruta cambia antes de que llegue la respuesta, se cancela la vieja.
    // Así una respuesta lenta y antigua no pisa a la nueva.
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    api(ruta, { signal: controller.signal })
      .then((datos) => setData(datos))
      .catch((err) => {
        if (err.name !== 'AbortError') setError(err);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort(); // "limpieza" del efecto
  }, [ruta, intento]);

  const reload = useCallback(() => setIntento((n) => n + 1), []);

  return { data, loading, error, reload };
}
