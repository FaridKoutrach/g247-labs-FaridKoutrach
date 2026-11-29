// MAPPER: traduce entre la base de datos y el contrato HTTP.
// La tabla usa nombres en inglés (name, price, is_available...), pero la API
// sigue hablando como en P1 (nombre, precio, disponible...). Así el cliente no nota el cambio.

// Fila de PostgreSQL → objeto que se envía en JSON (DTO = "Data Transfer Object").
function toDTO(row) {
  return {
    id: row.id,
    nombre: row.name,
    precio: Number(row.price), // NUMERIC llega como texto ("9.90") → número (9.9)
    disponible: row.is_available,
    categoria: row.category,
    imagen: row.image_url, // null si no tiene foto propia
    propietario: { id: row.owner_id, email: row.owner_email },
    creadoEn: row.created_at,
    actualizadoEn: row.updated_at
  };
}

// Datos ya validados por Zod (nombres HTTP) → columnas de la tabla.
// Solo se copian los campos que llegan: sirve igual para POST/PUT (todos) y PATCH (algunos).
function toRow(datos) {
  const fila = {};
  if (datos.nombre !== undefined) fila.name = datos.nombre;
  if (datos.precio !== undefined) fila.price = datos.precio;
  if (datos.disponible !== undefined) fila.is_available = datos.disponible;
  if (datos.categoria !== undefined) fila.category = datos.categoria;
  if (datos.imagen !== undefined) fila.image_url = datos.imagen;
  return fila;
}

// Resultado de la consulta agregada → mismo formato de /stats que en P1 (+ mínimo y máximo).
function statsToDTO(row) {
  return {
    total: row.total,
    disponibles: row.disponibles,
    precioMedio: row.precio_medio,
    precioMin: row.precio_min,
    precioMax: row.precio_max,
    porCategoria: { pizza: row.pizzas, pasta: row.pastas }
  };
}

module.exports = { toDTO, toRow, statsToDTO };
