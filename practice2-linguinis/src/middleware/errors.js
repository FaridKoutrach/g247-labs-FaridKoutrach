// ERRORES: respuestas comunes cuando algo va mal. Siempre en JSON. (Igual que en P1.)

// Ninguna ruta ha respondido: la dirección no existe.
function notFound(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada.' });
}

// Manejador de errores: siempre el último app.use. Express lo reconoce por sus 4 parámetros.
// Los controladores le pasan los errores con next(err) desde su catch.
function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ errors: [{ field: 'body', message: 'El cuerpo no contiene JSON válido.' }] });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'El cuerpo supera el límite de 16 KB.' });
  }
  if (err.status === 415) {
    return res.status(415).json({ error: 'Utiliza Content-Type: application/json.' });
  }
  // Cualquier otro fallo (por ejemplo, la base de datos está apagada) es culpa nuestra: 500.
  // El detalle se escribe en la terminal, pero al cliente no se le enseña (podría revelar el SQL).
  console.error(err);
  res.status(500).json({ error: 'Error interno del servidor.' });
}

module.exports = { notFound, errorHandler };
