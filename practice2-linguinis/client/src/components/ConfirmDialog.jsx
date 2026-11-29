// DIÁLOGO DE CONFIRMACIÓN propio. Sustituye al confirm() nativo de P1 (comentario del profesor):
// tiene el estilo de la web, se cierra con Esc y el foco queda atrapado dentro mientras está abierto.
// Usa el elemento <dialog> de HTML con showModal().
import { useEffect, useRef } from 'react';

export default function ConfirmDialog({ open, titulo, children, textoConfirmar = 'Confirmar', ocupado = false, onConfirm, onCancel }) {
  const ref = useRef(null);

  // Abrir o cerrar el <dialog> cuando cambia "open".
  useEffect(() => {
    const dialogo = ref.current;
    if (!dialogo) return;
    if (open && !dialogo.open) dialogo.showModal();
    if (!open && dialogo.open) dialogo.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby="dialog-titulo"
      onCancel={(e) => { e.preventDefault(); onCancel(); }} // tecla Esc
    >
      <h2 id="dialog-titulo">{titulo}</h2>
      <div className="dialog-body">{children}</div>
      <div className="dialog-actions">
        {/* autoFocus en Cancelar: la opción segura es la que tiene el foco al abrir. */}
        <button type="button" className="button secondary" onClick={onCancel} autoFocus disabled={ocupado}>
          Cancelar
        </button>
        <button type="button" className="button danger" onClick={onConfirm} disabled={ocupado}>
          {ocupado ? 'Borrando…' : textoConfirmar}
        </button>
      </div>
    </dialog>
  );
}
