// PÁGINA NO ENCONTRADA (404): para cualquier ruta que no existe.
import { Link } from 'react-router-dom';

export default function NotFoundPage({ texto = 'Esta página no existe.' }) {
  return (
    <section className="not-found">
      <p className="not-found-code" aria-hidden="true">404</p>
      <h1>No encontramos lo que buscas</h1>
      <p>{texto}</p>
      <Link className="button primary" to="/">Volver a la carta</Link>
    </section>
  );
}
