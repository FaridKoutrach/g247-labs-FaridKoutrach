// PROPUESTA (agente UX/UI) — Vista de DETALLE de un plato: ruta /platos/:id
// No está integrada: el equipo la revisa y la copia a client/src/pages/ a mano.
// Las rutas de import suponen que el archivo vive en client/src/pages/.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useFetch } from '../hooks/useFetch.js';
import { puedeModificar, useAuth } from '../auth/AuthContext.jsx';
import { Cargando, ErrorMensaje } from '../components/Estados.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { euros, fotoDe } from '../lib/platos.js';

// Fecha legible en español: "28 de noviembre de 2026, 15:05".
const formatoFecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short' });

const NOMBRE_CATEGORIA = { pizza: 'Pizza', pasta: 'Pasta' };

export default function PlatoDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  // useFetch vuelve a pedir el plato cada vez que cambia la ruta (es decir, el :id).
  const { data, error, reload } = useFetch(`/platos/${id}`);

  // Estado del borrado: diálogo abierto, petición en curso y error del DELETE.
  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [errorBorrar, setErrorBorrar] = useState(null);

  // DATOS DE UN ID ANTERIOR: useFetch conserva "data" mientras carga el nuevo id
  // (para que la lista no parpadee). En el detalle eso enseñaría el plato viejo
  // con la URL nueva, así que solo damos por bueno "data" si es ESTE plato.
  // Se compara en minúsculas porque PostgreSQL devuelve el UUID en minúsculas.
  const plato = data && String(data.id).toLowerCase() === id.toLowerCase() ? data : null;

  async function borrar() {
    setBorrando(true);
    setErrorBorrar(null);
    try {
      await api(`/platos/${id}`, { method: 'DELETE' }); // 204 sin cuerpo
      irALaCarta(`Se ha borrado «${plato.nombre}».`);
    } catch (err) {
      // 404: otra persona (u otra pestaña) ya lo había borrado → el resultado es el mismo.
      if (err.status === 404) {
        irALaCarta('Ese plato ya no existía.');
        return;
      }
      // 403 (ya no es tuyo), 401 (sesión caducada: api.js ya cierra la sesión), 0 (API apagada)...
      setErrorBorrar(err);
      setBorrando(false);
    }
  }

  function irALaCarta(aviso) {
    // replace: el botón "atrás" no debe volver a un plato que ya no existe.
    navigate('/', { replace: true, state: { aviso } });
  }

  function abrirConfirmacion() {
    setErrorBorrar(null);
    setConfirmando(true);
  }

  // ---- Contenido según el estado (el enlace "Volver" se ve en todos) ----
  let contenido;

  if (error?.status === 404) {
    // 404: el id no existe o no es un UUID válido (la API responde 404 en los dos casos).
    contenido = (
      <div className="not-found">
        <p className="not-found-code" aria-hidden="true">404</p>
        <h1>No encontramos este plato</h1>
        <p className="muted">Puede que se haya borrado o que el enlace no sea correcto.</p>
        <Link to="/" className="button primary">Ver la carta</Link>
      </div>
    );
  } else if (error) {
    // Cualquier otro error (API apagada, 500...): mensaje + Reintentar (reload repite la petición).
    // Con sr-only el h1 existe para lectores de pantalla aunque no se vea.
    contenido = (
      <>
        <h1 className="sr-only">Detalle del plato</h1>
        <ErrorMensaje error={error} onRetry={reload} />
      </>
    );
  } else if (!plato) {
    // Cargando: primera carga, Reintentar, o el :id ha cambiado y aún no ha llegado el nuevo.
    contenido = <Cargando texto="Cargando el plato…" />;
  } else {
    const tieneFoto = Boolean(plato.imagen);
    contenido = (
      <article className="detalle-grid" aria-labelledby="plato-nombre">
        {/* React 19 sube <title> al <head>: la pestaña muestra el nombre del plato. */}
        <title>{`${plato.nombre} · Linguinis`}</title>

        {/* Foto propia → alt descriptivo. Ilustración genérica de la categoría → decorativa,
            no es una foto de ESTE plato, así que alt vacío. */}
        <img
          className="detalle-foto"
          src={fotoDe(plato)}
          alt={tieneFoto ? `Foto de ${plato.nombre}` : ''}
        />

        <div>
          <h1 id="plato-nombre">{plato.nombre}</h1>

          <p className="detalle-precio">
            <span className="sr-only">Precio: </span>
            {euros(plato.precio)}
          </p>

          {/* La disponibilidad se dice con texto, no solo con color. */}
          <p className={plato.disponible ? 'disponible' : 'no-disponible'}>
            {plato.disponible ? 'Disponible' : 'Agotado'}
          </p>

          {/* <dl>: pares dato-valor. */}
          <dl className="detalle-datos">
            <dt>Categoría</dt>
            <dd>{NOMBRE_CATEGORIA[plato.categoria] ?? plato.categoria}</dd>

            <dt>Propietario</dt>
            <dd>{plato.propietario.email}</dd>

            <dt>Última modificación</dt>
            <dd>
              <time dateTime={plato.actualizadoEn}>
                {formatoFecha.format(new Date(plato.actualizadoEn))}
              </time>
            </dd>
          </dl>

          {/* Permisos en la interfaz: solo el propietario o un admin ven las acciones.
              Es comodidad, no seguridad: la API vuelve a comprobarlo (403). */}
          {puedeModificar(user, plato) && (
            <div className="acciones">
              {/* Editar NAVEGA a otra página → <Link>. Borrar HACE una acción → <button>. */}
              <Link to={`/platos/${plato.id}/editar`} className="button primary">
                Editar plato
              </Link>
              <button type="button" className="button danger-outline" onClick={abrirConfirmacion}>
                Borrar plato
              </button>
            </div>
          )}
        </div>

        {/* Diálogo propio en lugar de window.confirm(): Cancelar tiene el foco al abrir,
            Esc cierra y, al cerrarse, el navegador devuelve el foco al botón "Borrar plato". */}
        <ConfirmDialog
          open={confirmando}
          titulo="¿Borrar este plato?"
          textoConfirmar="Sí, borrar"
          ocupado={borrando}
          onConfirm={borrar}
          onCancel={() => setConfirmando(false)}
        >
          <p>
            Vas a borrar <strong>{plato.nombre}</strong> de la carta. Esta acción no se puede deshacer.
          </p>
          {/* El error del DELETE se muestra DENTRO del diálogo: es donde está el foco. */}
          {errorBorrar && (
            <p className="field-error" role="alert">{errorBorrar.message}</p>
          )}
        </ConfirmDialog>
      </article>
    );
  }

  return (
    <section className="detalle">
      {/* Navegación → enlace, no botón. */}
      <Link to="/" className="volver">← Volver a la carta</Link>
      {contenido}
    </section>
  );
}
