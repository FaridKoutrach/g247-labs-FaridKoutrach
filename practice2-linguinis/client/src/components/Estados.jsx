// ESTADOS DE LA INTERFAZ: cargando, error y vacío. Se usan en todas las páginas.

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <p className="estado estado-cargando" role="status">
      <span className="spinner" aria-hidden="true" /> {texto}
    </p>
  );
}

export function ErrorMensaje({ error, onRetry }) {
  return (
    <div className="estado estado-error" role="alert">
      <p>{error?.message || 'Algo ha ido mal.'}</p>
      {onRetry && (
        <button type="button" className="button secondary" onClick={onRetry}>Reintentar</button>
      )}
    </div>
  );
}

export function Vacio({ children }) {
  return <div className="estado estado-vacio">{children}</div>;
}
