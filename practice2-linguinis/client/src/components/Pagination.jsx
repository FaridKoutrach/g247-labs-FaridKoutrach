// PAGINACIÓN: usa el "total" que devuelve la API para saber cuántas páginas hay.
export default function Pagination({ page, limit, total, onChange }) {
  const totalPaginas = Math.max(1, Math.ceil(total / limit));
  if (total <= limit) return null; // todo cabe en una página: no hace falta

  return (
    <nav className="pagination" aria-label="Paginación">
      <button type="button" className="button secondary" onClick={() => onChange(page - 1)} disabled={page <= 1}>
        ← Anterior
      </button>
      <span aria-live="polite">Página <b>{page}</b> de <b>{totalPaginas}</b></span>
      <button type="button" className="button secondary" onClick={() => onChange(page + 1)} disabled={page >= totalPaginas}>
        Siguiente →
      </button>
    </nav>
  );
}
