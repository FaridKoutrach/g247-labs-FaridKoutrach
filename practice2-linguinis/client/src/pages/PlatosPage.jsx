// LISTA DE PLATOS: búsqueda y filtros (los aplica la API en PostgreSQL), estadísticas y paginación.
// Los filtros viven en la URL (?search=pizza&categoria=pizza&page=2): se pueden compartir
// y el botón "atrás" del navegador funciona.
import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { useDebounce } from '../hooks/useDebounce.js';
import PlatoCard from '../components/PlatoCard.jsx';
import Pagination from '../components/Pagination.jsx';
import { Cargando, ErrorMensaje, Vacio } from '../components/Estados.jsx';
import { euros } from '../lib/platos.js';

const LIMITE = 12;

export default function PlatosPage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();

  const categoria = params.get('categoria') || '';
  const disponible = params.get('disponible') || '';
  const mios = params.get('mios') === 'true' && Boolean(user);
  const orden = params.get('orden') || 'nombre-asc';
  const page = Math.max(1, Number(params.get('page')) || 1);

  // El texto se guarda al momento (para el input), pero se busca 350 ms después de dejar de escribir.
  const [texto, setTexto] = useState(params.get('search') || '');
  const search = useDebounce(texto.trim(), 350);

  // Cambia un filtro en la URL y vuelve a la página 1.
  function cambiar(cambios) {
    const nuevos = new URLSearchParams(params);
    for (const [clave, valor] of Object.entries(cambios)) {
      if (valor === '' || valor === false || valor === undefined) nuevos.delete(clave);
      else nuevos.set(clave, String(valor));
    }
    if (!('page' in cambios)) nuevos.delete('page');
    setParams(nuevos, { replace: true });
  }

  // Cuando la búsqueda (ya con retraso) cambia, se lleva a la URL.
  useEffect(() => {
    if (search !== (params.get('search') || '')) cambiar({ search });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  // Filtros comunes a la lista y a las estadísticas → mismo alcance.
  const filtros = new URLSearchParams();
  if (search) filtros.set('search', search);
  if (categoria) filtros.set('categoria', categoria);
  if (disponible) filtros.set('disponible', disponible);
  if (mios) filtros.set('mios', 'true');

  const [sort, order] = orden.split('-');
  const consultaLista = new URLSearchParams(filtros);
  consultaLista.set('sort', sort);
  consultaLista.set('order', order);
  consultaLista.set('page', String(page));
  consultaLista.set('limit', String(LIMITE));

  // El MISMO hook, dos veces: la lista y las estadísticas.
  const lista = useFetch(`/platos?${consultaLista}`);
  const stats = useFetch(`/platos/stats?${filtros}`);

  const hayFiltros = Boolean(search || categoria || disponible || mios);
  // Aviso al volver del detalle (p. ej. "Plato borrado."). Se guarda aquí y se borra del historial:
  // si no, al recargar la página volvía a salir el aviso de algo que pasó antes.
  const [aviso] = useState(location.state?.aviso);
  useEffect(() => {
    if (location.state?.aviso) navigate(location.pathname + location.search, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function limpiar() {
    setTexto('');
    setParams({}, { replace: true });
  }

  return (
    <>
      <section className="intro" aria-labelledby="titulo">
        <div>
          <p className="eyebrow">{mios ? 'TUS PLATOS' : 'LA CARTA'}</p>
          <h1 id="titulo">{mios ? 'Mis platos' : 'La carta de Linguinis'}</h1>
          <p>
            Pizzas y pastas hechas al momento. {user
              ? 'Puedes añadir platos y editar los tuyos.'
              : 'Inicia sesión para añadir o editar platos.'}
          </p>
        </div>
        {user && <Link className="button hero-button" to="/platos/nuevo">+ Nuevo plato</Link>}
      </section>

      {aviso && <p className="aviso" role="status">{aviso}</p>}

      {/* Las estadísticas usan los mismos filtros que la lista. */}
      <section className="stats" aria-label="Resumen de los platos mostrados">
        {stats.data ? (
          <>
            <p><b>{stats.data.total}</b> platos</p>
            <p><b>{stats.data.disponibles}</b> disponibles</p>
            <p><b>{stats.data.porCategoria.pizza}</b> pizzas · <b>{stats.data.porCategoria.pasta}</b> pastas</p>
            <p>Precio medio <b>{euros(stats.data.precioMedio)}</b></p>
          </>
        ) : (
          <p className="muted">{stats.error ? 'No se pudieron cargar las estadísticas.' : 'Calculando…'}</p>
        )}
      </section>

      <form className="filters" role="search" onSubmit={(e) => e.preventDefault()}>
        <div className="field search-field">
          <label htmlFor="search">Buscar plato</label>
          <input id="search" type="search" maxLength={80} placeholder="Nombre del plato…"
            value={texto} onChange={(e) => setTexto(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="categoria">Categoría</label>
          <select id="categoria" value={categoria} onChange={(e) => cambiar({ categoria: e.target.value })}>
            <option value="">Todas</option>
            <option value="pizza">Pizzas</option>
            <option value="pasta">Pastas</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="disponible">Disponibilidad</label>
          <select id="disponible" value={disponible} onChange={(e) => cambiar({ disponible: e.target.value })}>
            <option value="">Todos</option>
            <option value="true">Disponibles</option>
            <option value="false">Agotados</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="orden">Ordenar por</label>
          <select id="orden" value={orden} onChange={(e) => cambiar({ orden: e.target.value === 'nombre-asc' ? '' : e.target.value })}>
            <option value="nombre-asc">Nombre (A-Z)</option>
            <option value="nombre-desc">Nombre (Z-A)</option>
            <option value="precio-asc">Precio: más barato</option>
            <option value="precio-desc">Precio: más caro</option>
            <option value="creadoEn-desc">Más recientes</option>
          </select>
        </div>
        {user && (
          <label className="check">
            <input type="checkbox" checked={mios} onChange={(e) => cambiar({ mios: e.target.checked })} />
            Solo mis platos
          </label>
        )}
        {hayFiltros && <button type="button" className="text-button" onClick={limpiar}>Limpiar filtros</button>}
      </form>

      {/* aria-busy: avisa de que se está actualizando, SIN vaciar la lista (no parpadea). */}
      <section aria-labelledby="titulo-lista" aria-busy={lista.loading}>
        <div className="list-caption">
          <h2 id="titulo-lista">{mios ? 'Tus platos' : 'Platos'}</h2>
          {lista.loading && lista.data && <span className="actualizando" role="status">Actualizando…</span>}
          {lista.data && !lista.loading && <span className="muted">{lista.data.total} resultados</span>}
        </div>

        {lista.error ? (
          <ErrorMensaje error={lista.error} onRetry={lista.reload} />
        ) : !lista.data ? (
          <Cargando texto="Cargando la carta…" />
        ) : lista.data.items.length === 0 ? (
          <Vacio>
            {lista.data.total > 0 ? (
              // Página más allá del final (p. ej. ?page=9, o tras borrar el último plato de la última página).
              <>
                <p>Esta página está vacía: solo hay {Math.ceil(lista.data.total / LIMITE)} páginas.</p>
                <button type="button" className="button secondary" onClick={() => cambiar({ page: '' })}>Ir a la página 1</button>
              </>
            ) : (
              <p>{hayFiltros ? 'No hay platos que coincidan con la búsqueda.' : 'Todavía no hay platos.'}</p>
            )}
            {hayFiltros && lista.data.total === 0 && <button type="button" className="button secondary" onClick={limpiar}>Ver todos</button>}
          </Vacio>
        ) : (
          <>
            <ul className="grid" aria-label="Platos">
              {/* key = id del plato: único y estable (nunca el índice del array). */}
              {lista.data.items.map((plato) => (
                <li key={plato.id}>
                  <PlatoCard plato={plato} esMio={user?.id === plato.propietario.id} />
                </li>
              ))}
            </ul>
            <Pagination page={lista.data.page} limit={lista.data.limit} total={lista.data.total}
              onChange={(nueva) => cambiar({ page: nueva > 1 ? nueva : '' })} />
          </>
        )}
      </section>
    </>
  );
}
