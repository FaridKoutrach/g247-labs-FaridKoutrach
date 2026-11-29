// TARJETA DE UN PLATO en la lista. Toda la tarjeta enlaza al detalle.
import { Link } from 'react-router-dom';
import { euros, fotoDe } from '../lib/platos.js';

export default function PlatoCard({ plato, esMio }) {
  return (
    <article className={`card${plato.disponible ? '' : ' agotado'}`}>
      {/* alt="" porque el nombre ya está escrito justo debajo: la foto es decorativa aquí. */}
      <img className="card-foto" src={fotoDe(plato)} alt="" loading="lazy" />
      <div className="card-body">
        <h3>
          <Link to={`/platos/${plato.id}`} className="card-link">{plato.nombre}</Link>
        </h3>
        <p className="card-meta">
          <span className={`chip ${plato.categoria}`}>{plato.categoria}</span>
          {!plato.disponible && <span className="chip agotado">agotado</span>}
          {esMio && <span className="chip mio">tuyo</span>}
        </p>
        <p className="card-precio">{euros(plato.precio)}</p>
      </div>
    </article>
  );
}
