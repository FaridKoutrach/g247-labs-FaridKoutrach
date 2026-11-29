// FORMULARIO: crear (POST /platos) o editar (PUT /platos/:id). Solo con sesión (ruta protegida).
// Los errores de Zod que devuelve la API (400) se enseñan debajo de cada campo.
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { puedeModificar, useAuth } from '../auth/AuthContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { Cargando, ErrorMensaje } from '../components/Estados.jsx';
import NotFoundPage from './NotFoundPage.jsx';
import { IMAGENES, fotoDe } from '../lib/platos.js';

const VACIO = { nombre: '', precio: '', categoria: 'pizza', disponible: true, imagen: '' };

export default function PlatoFormPage() {
  const { id } = useParams(); // undefined en /platos/nuevo
  const { user } = useAuth();
  // Al editar, se cargan los datos actuales con el mismo hook que la lista y el detalle.
  const { data: plato, loading, error, reload } = useFetch(id ? `/platos/${id}` : null);

  if (!id) return <Formulario inicial={VACIO} />;
  if (error?.status === 404) return <NotFoundPage texto="Ese plato no existe o se ha borrado." />;
  if (error) return <ErrorMensaje error={error} onRetry={reload} />;
  if (loading || !plato || plato.id !== id.toLowerCase()) return <Cargando texto="Cargando el plato…" />;
  if (!puedeModificar(user, plato)) {
    return <ErrorMensaje error={{ message: 'Solo puedes editar tus propios platos (403).' }} />;
  }

  const inicial = {
    nombre: plato.nombre,
    precio: String(plato.precio),
    categoria: plato.categoria,
    disponible: plato.disponible,
    imagen: plato.imagen || ''
  };
  // key: si cambia el plato, el formulario se reinicia con sus datos.
  return <Formulario key={plato.id} id={plato.id} inicial={inicial} />;
}

function Formulario({ id, inicial }) {
  const navigate = useNavigate();
  const [valores, setValores] = useState(inicial);
  const [errores, setErrores] = useState({}); // { precio: 'mensaje de Zod', ... }
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const editando = Boolean(id);

  function cambiar(campo, valor) {
    setValores((v) => ({ ...v, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined })); // al corregir, se quita su error
  }

  async function guardar(e) {
    e.preventDefault();
    setEnviando(true);
    setErrores({});
    setErrorGeneral('');

    const cuerpo = {
      nombre: valores.nombre,
      // Un input vacío se manda como null: así Zod responde "debe ser un número" en su campo.
      precio: valores.precio === '' ? null : Number(valores.precio),
      categoria: valores.categoria,
      disponible: valores.disponible,
      imagen: valores.imagen || null // la foto se GUARDA con el plato
    };

    try {
      const guardado = editando
        ? await api(`/platos/${id}`, { method: 'PUT', body: cuerpo })
        : await api('/platos', { method: 'POST', body: cuerpo });
      navigate(`/platos/${guardado.id}`);
    } catch (err) {
      setErrores(err.fieldErrors || {});
      setErrorGeneral(err.status === 400 ? 'Revisa los campos marcados.' : err.message);
      setEnviando(false);
    }
  }

  // Props comunes para enlazar cada campo con su mensaje de error (accesibilidad).
  const ayuda = (campo) => ({
    'aria-invalid': errores[campo] ? true : undefined,
    'aria-describedby': errores[campo] ? `${campo}-error` : undefined
  });

  return (
    <section className="form-page" aria-labelledby="form-titulo">
      <p><Link to={editando ? `/platos/${id}` : '/'} className="volver">← Volver</Link></p>
      <h1 id="form-titulo">{editando ? 'Editar plato' : 'Nuevo plato'}</h1>

      {/* noValidate: dejamos que valide la API (Zod) para enseñar sus mensajes junto a cada campo. */}
      <form className="editor" onSubmit={guardar} noValidate>
        <div className="field">
          <label htmlFor="nombre">Nombre del plato *</label>
          <input id="nombre" maxLength={80} placeholder="Ej. Pizza Quattro Formaggi"
            value={valores.nombre} onChange={(e) => cambiar('nombre', e.target.value)} {...ayuda('nombre')} />
          <ErrorCampo campo="nombre" errores={errores} />
        </div>

        <div className="form-pair">
          <div className="field">
            <label htmlFor="precio">Precio (€) *</label>
            <input id="precio" type="number" min="0.01" max="100" step="0.01" inputMode="decimal"
              value={valores.precio} onChange={(e) => cambiar('precio', e.target.value)} {...ayuda('precio')} />
            <ErrorCampo campo="precio" errores={errores} />
          </div>
          <div className="field">
            <label htmlFor="categoria">Categoría *</label>
            <select id="categoria" value={valores.categoria} onChange={(e) => cambiar('categoria', e.target.value)} {...ayuda('categoria')}>
              <option value="pizza">Pizza</option>
              <option value="pasta">Pasta</option>
            </select>
            <ErrorCampo campo="categoria" errores={errores} />
          </div>
        </div>

        <div className="field">
          <label htmlFor="imagen">Foto</label>
          <div className="foto-picker">
            <select id="imagen" value={valores.imagen} onChange={(e) => cambiar('imagen', e.target.value)} {...ayuda('imagen')}>
              <option value="">Sin foto propia (ilustración genérica)</option>
              {IMAGENES.map((img) => <option key={img.valor} value={img.valor}>{img.texto}</option>)}
            </select>
            <img src={fotoDe({ imagen: valores.imagen, categoria: valores.categoria })} alt="" className="foto-preview" />
          </div>
          <small className="hint">La foto se guarda con el plato: aunque cambies el nombre, no se pierde.</small>
          <ErrorCampo campo="imagen" errores={errores} />
        </div>

        <div className="availability">
          <label className="check">
            <input type="checkbox" checked={valores.disponible} onChange={(e) => cambiar('disponible', e.target.checked)} {...ayuda('disponible')} />
            Disponible hoy
          </label>
          <ErrorCampo campo="disponible" errores={errores} />
        </div>

        {errorGeneral && <p className="estado estado-error" role="alert">{errorGeneral}</p>}

        <button className="button primary" type="submit" disabled={enviando}>
          {enviando ? 'Guardando…' : editando ? 'Guardar cambios' : 'Añadir plato'}
        </button>
        <p className="form-note">* Obligatorio. Precio entre 0,01 y 100 €.</p>
      </form>
    </section>
  );
}

function ErrorCampo({ campo, errores }) {
  if (!errores[campo]) return null;
  return <small id={`${campo}-error`} className="field-error">{errores[campo]}</small>;
}
