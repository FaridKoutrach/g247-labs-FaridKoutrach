// CONTROLADOR DE PLATOS: el "camarero", como en P1.
// Novedades: es async (la base de datos tarda), usa try/catch + next(err),
// y decide los permisos: 404 si no existe, 403 si no es tuyo.
const { platos } = require('../models');
const { toDTO, toRow, statsToDTO } = require('../mappers/platoMapper');

// Un id que no tiene forma de UUID no puede existir → 404 (y no un error 500 de PostgreSQL).
const esUuid = (id) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);

// ¿Puede este usuario modificar este plato? Su dueño o un admin.
function puedeModificar(user, fila) {
  return user.role === 'admin' || Number(fila.owner_id) === Number(user.sub);
}

// Pasa de { mios: true, ... } (query) a filtros del modelo { ownerId: 3, ... }.
// Devuelve null si pide "mios" sin haber iniciado sesión.
function aFiltros({ mios, ...resto }, user) {
  if (!mios) return resto;
  if (!user) return null;
  return { ...resto, ownerId: user.sub };
}

// Busca el plato y comprueba permisos. Si algo falla, ya responde y devuelve undefined.
async function cargarParaModificar(req, res) {
  if (!esUuid(req.params.id)) {
    res.status(404).json({ error: 'Plato no encontrado.' });
    return undefined;
  }
  const fila = await platos.findById(req.params.id);
  if (!fila) {
    res.status(404).json({ error: 'Plato no encontrado.' });
    return undefined;
  }
  if (!puedeModificar(req.user, fila)) {
    res.status(403).json({ error: 'Solo puedes modificar tus propios platos.' });
    return undefined;
  }
  return fila;
}

// GET /platos → { page, limit, total, items }
async function list(req, res, next) {
  try {
    const { page, limit, sort, order, ...query } = req.query; // ya validado por Zod
    const filtros = aFiltros(query, req.user);
    if (!filtros) return res.status(401).json({ error: 'Inicia sesión para ver tus platos.' });

    const { total, rows } = await platos.list({ ...filtros, page, limit, sort, order });
    res.json({ page, limit, total, items: rows.map(toDTO) });
  } catch (err) {
    next(err);
  }
}

// GET /platos/stats → mismos filtros que el listado = mismo alcance.
async function stats(req, res, next) {
  try {
    const filtros = aFiltros(req.query, req.user);
    if (!filtros) return res.status(401).json({ error: 'Inicia sesión para ver tus platos.' });
    res.json(statsToDTO(await platos.stats(filtros)));
  } catch (err) {
    next(err);
  }
}

// GET /platos/:id
async function get(req, res, next) {
  try {
    const fila = esUuid(req.params.id) ? await platos.findById(req.params.id) : undefined;
    if (!fila) return res.status(404).json({ error: 'Plato no encontrado.' });
    res.json(toDTO(fila));
  } catch (err) {
    next(err);
  }
}

// POST /platos → 201 + Location. El dueño sale del TOKEN, nunca del cuerpo.
async function create(req, res, next) {
  try {
    const fila = await platos.create(toRow(req.body), req.user.sub);
    res.status(201).location(`/platos/${fila.id}`).json(toDTO(fila));
  } catch (err) {
    next(err);
  }
}

// PUT /platos/:id (cuerpo completo) y PATCH /platos/:id (solo lo que llegue).
// La diferencia está en el esquema Zod de la ruta; aquí el código es el mismo.
async function update(req, res, next) {
  try {
    const actual = await cargarParaModificar(req, res);
    if (!actual) return;
    const fila = await platos.update(actual.id, toRow(req.body));
    res.json(toDTO(fila));
  } catch (err) {
    next(err);
  }
}

// DELETE /platos/:id → 204
async function remove(req, res, next) {
  try {
    const actual = await cargarParaModificar(req, res);
    if (!actual) return;
    await platos.remove(actual.id);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
}

module.exports = { list, stats, get, create, update, remove };
