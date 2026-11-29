// MODELO DE PLATOS: el único archivo que escribe SQL sobre la tabla platos.
// Sustituye a src/data/store.js + la parte de filtrar/ordenar/paginar de platosService.js de P1:
// ahora todo eso lo hace PostgreSQL.
//
// "db inyectable": no hace require del pool. Recibe la conexión desde fuera
// (createPlatosModel(pool)), así se puede usar con otra base de datos o en pruebas.
//
// Devuelve FILAS de la base de datos (name, price, owner_id...). El mapper las traduce al contrato HTTP.

// Lista blanca para ORDER BY: el nombre que llega por la URL → la columna real.
// Las columnas NO se pueden pasar como $1, así que solo se aceptan estas.
const COLUMNAS_ORDEN = {
  nombre: 'p.name',
  precio: 'p.price',
  creadoEn: 'p.created_at'
};

const SELECT_PLATO = `
  SELECT p.id, p.name, p.price, p.is_available, p.category, p.image_url,
         p.owner_id, u.email AS owner_email, p.created_at, p.updated_at
  FROM platos p
  JOIN users u ON u.id = p.owner_id`;

// Construye el WHERE a partir de los filtros. Los VALORES van siempre como $1, $2...
// (consulta parametrizada: PostgreSQL nunca mezcla el texto del usuario con el SQL → sin inyección SQL).
// Lo usan list() y stats(), así el listado, su total y las estadísticas tienen el MISMO alcance.
function construirWhere({ search, categoria, disponible, ownerId } = {}) {
  const condiciones = [];
  const valores = [];

  if (search) {
    // Escapamos % y _ para que se busquen como letras normales, no como comodines.
    const limpio = search.replace(/[\\%_]/g, c => '\\' + c);
    valores.push(`%${limpio}%`);
    condiciones.push(`p.name ILIKE $${valores.length}`); // ILIKE = LIKE sin distinguir mayúsculas
  }
  if (categoria) {
    valores.push(categoria);
    condiciones.push(`p.category = $${valores.length}`);
  }
  if (disponible !== undefined) {
    valores.push(disponible);
    condiciones.push(`p.is_available = $${valores.length}`);
  }
  if (ownerId !== undefined) {
    valores.push(ownerId);
    condiciones.push(`p.owner_id = $${valores.length}`);
  }

  const where = condiciones.length > 0 ? `WHERE ${condiciones.join(' AND ')}` : '';
  return { where, valores };
}

function createPlatosModel(db) {
  // Listado filtrado, ordenado y paginado. Devuelve { total, rows }.
  // total = cuántos cumplen los filtros ANTES de paginar (para saber cuántas páginas hay).
  async function list({ page = 1, limit = 20, sort = 'nombre', order = 'asc', ...filtros } = {}) {
    const { where, valores } = construirWhere(filtros);

    const columna = COLUMNAS_ORDEN[sort] || COLUMNAS_ORDEN.nombre;
    const direccion = order === 'desc' ? 'DESC' : 'ASC';
    const offset = (page - 1) * limit;

    const totalResult = await db.query(`SELECT COUNT(*)::int AS total FROM platos p ${where}`, valores);

    // 1º los platos CON foto: (image_url IS NULL) es false para ellos, y false va antes que true.
    // 2º el orden elegido (nombre, precio o fecha) dentro de cada grupo.
    // 3º p.id: si dos platos empatan (mismo precio), el orden sigue siendo siempre el mismo
    //    y ningún plato se repite ni se pierde al pasar de página.
    const itemsResult = await db.query(
      `${SELECT_PLATO} ${where}
       ORDER BY (p.image_url IS NULL), ${columna} ${direccion}, p.id
       LIMIT $${valores.length + 1} OFFSET $${valores.length + 2}`,
      [...valores, limit, offset]
    );

    return { total: totalResult.rows[0].total, rows: itemsResult.rows };
  }

  // Consulta paginada por propietario: los platos de un usuario.
  function listByOwner(ownerId, opciones = {}) {
    return list({ ...opciones, ownerId });
  }

  async function findById(id) {
    const { rows } = await db.query(`${SELECT_PLATO} WHERE p.id = $1`, [id]);
    return rows[0]; // undefined si no existe
  }

  async function create({ name, price, is_available, category, image_url }, ownerId) {
    const { rows } = await db.query(
      `INSERT INTO platos (name, price, is_available, category, image_url, owner_id)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING id`,
      [name, price, is_available, category, image_url ?? null, ownerId]
    );
    return findById(rows[0].id);
  }

  // Actualiza SOLO las columnas que lleguen (sirve para PUT y para PATCH).
  // Los nombres de columna salen de esta lista fija, nunca del cliente.
  async function update(id, cambios) {
    const permitidas = ['name', 'price', 'is_available', 'category', 'image_url'];
    const sets = [];
    const valores = [];
    for (const columna of permitidas) {
      if (cambios[columna] !== undefined) {
        valores.push(cambios[columna]);
        sets.push(`${columna} = $${valores.length}`);
      }
    }
    if (sets.length === 0) return findById(id);

    valores.push(id);
    const { rowCount } = await db.query(
      `UPDATE platos SET ${sets.join(', ')}, updated_at = now() WHERE id = $${valores.length}`,
      valores
    );
    if (rowCount === 0) return undefined;
    return findById(id);
  }

  async function remove(id) {
    const { rowCount } = await db.query('DELETE FROM platos WHERE id = $1', [id]);
    return rowCount > 0;
  }

  // CONSULTA AGREGADA PROPIA: las estadísticas las calcula PostgreSQL en una sola consulta.
  // Recibe los mismos filtros que el listado → mismo alcance que el listado y su total.
  async function stats(filtros = {}) {
    const { where, valores } = construirWhere(filtros);
    const { rows } = await db.query(
      `SELECT COUNT(*)::int                                          AS total,
              COUNT(*) FILTER (WHERE p.is_available)::int            AS disponibles,
              COALESCE(ROUND(AVG(p.price), 2), 0)::float             AS precio_medio,
              COALESCE(MIN(p.price), 0)::float                       AS precio_min,
              COALESCE(MAX(p.price), 0)::float                       AS precio_max,
              COUNT(*) FILTER (WHERE p.category = 'pizza')::int      AS pizzas,
              COUNT(*) FILTER (WHERE p.category = 'pasta')::int      AS pastas
       FROM platos p ${where}`,
      valores
    );
    return rows[0];
  }

  return { list, listByOwner, findById, create, update, remove, stats };
}

module.exports = { createPlatosModel, COLUMNAS_ORDEN };
