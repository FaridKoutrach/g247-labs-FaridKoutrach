// DETALLE DE UN PLATO. Si cambia el :id de la URL, useFetch vuelve a pedir el plato.
// Mejorado con la propuesta del agente UX/UI (AI/ux/PlatoDetail.proposal.jsx, ver AI/review-log.md).
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { puedeModificar, useAuth } from '../auth/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { Cargando, ErrorMensaje } from '../components/Estados.jsx';
import NotFoundPage from './NotFoundPage.jsx';
import { euros, fotoDe } from '../lib/platos.js';

const formatoFecha = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeStyle: 'short' });

export default function PlatoDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { data, error, reload } = useFetch(`/platos/${id}`);
  // useFetch conserva los datos anteriores mientras carga: solo valen si son de ESTE id.
  // (En minúsculas: PostgreSQL devuelve el UUID en minúsculas aunque la URL venga en mayúsculas.)
  const plato = data && data.id === id.toLowerCase() ? data : null;

  const [confirmando, setConfirmando] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [errorBorrar, setErrorBorrar] = useState('');

  // replace: el botón "atrás" no vuelve a un plato que ya no existe.
  const irALaCarta = (aviso) => navigate('/', { replace: true, state: { aviso } });

  async function borrar() {
    setBorrando(true);
    setErrorBorrar('');
    try {
      await api(`/platos/${id}`, { method: 'DELETE' });
      irALaCarta(`«${plato.nombre}» se ha borrado de la carta.`);
    } catch (err) {
      // 404: otra persona (u otra pestaña) ya lo había borrado → el resultado es el mismo.
      if (err.status === 404) return irALaCarta('Ese plato ya no existía.');
      setErrorBorrar(err.message); // 403, 401, API apagada… se enseña DENTRO del diálogo
      setBorrando(false);
    }
  }

  function abrirConfirmacion() {
    setErrorBorrar('');
    setConfirmando(true);
  }

  if (error?.status === 404) return <NotFoundPage texto="Ese plato no existe o se ha borrado." />;
  if (error) return <ErrorMensaje error={error} onRetry={reload} />;
  if (!plato) return <Cargando texto="Cargando el plato…" />;

  const editable = puedeModificar(user, plato);

  return (
    <article className="detalle" aria-labelledby="plato-nombre">
      {/* React 19 lleva <title> al <head>: la pestaña muestra el nombre del plato. */}
      <title>{`${plato.nombre} · Linguinis`}</title>
      <p><Link to="/" className="volver">← Volver a la carta</Link></p>
      <div className="detalle-grid">
        <img className="detalle-foto" src={fotoDe(plato)} alt={plato.imagen ? `Foto de ${plato.nombre}` : ''} />
        <div className="detalle-info">
          <p className="eyebrow">{plato.categoria.toUpperCase()}</p>
          <h1 id="plato-nombre">{plato.nombre}</h1>
          <p className="detalle-precio"><span className="sr-only">Precio: </span>{euros(plato.precio)}</p>
          <p className={plato.disponible ? 'disponible' : 'no-disponible'}>
            {plato.disponible ? '✓ Disponible hoy' : '✗ Agotado hoy'}
          </p>
          <dl className="detalle-datos">
            <dt>Añadido por</dt><dd>{plato.propietario.email}</dd>
            <dt>Última modificación</dt>
            <dd><time dateTime={plato.actualizadoEn}>{formatoFecha.format(new Date(plato.actualizadoEn))}</time></dd>
          </dl>

          {editable && (
            <div className="acciones">
              <Link className="button primary" to={`/platos/${plato.id}/editar`}>Editar</Link>
              <button type="button" className="button danger-outline" onClick={abrirConfirmacion}>
                Borrar
              </button>
            </div>
          )}
          {user && !editable && <p className="muted">Solo su autor o un administrador pueden modificar este plato.</p>}
        </div>
      </div>

      <ConfirmDialog
        open={confirmando}
        titulo="¿Borrar este plato?"
        textoConfirmar="Sí, borrar"
        ocupado={borrando}
        onConfirm={borrar}
        onCancel={() => setConfirmando(false)}
      >
        <p>«{plato.nombre}» desaparecerá de la carta. Esta acción no se puede deshacer.</p>
        {/* El error del borrado sale DENTRO del diálogo, que es donde está el foco. */}
        {errorBorrar && <p className="field-error" role="alert">{errorBorrar}</p>}
      </ConfirmDialog>
    </article>
  );
}
