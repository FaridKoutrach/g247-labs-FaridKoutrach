// Pruebas de caja negra de la API de Linguinis (Práctica 2).
// Solo se habla con la API por HTTP, como lo haría cualquier cliente.
// Uso: con la base recién reseteada y la API arrancada, `npm test`.
'use strict';

const assert = require('node:assert/strict');
const crypto = require('node:crypto');

const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

// Prefijo único de esta ejecución: va en el nombre de los platos y en los correos.
const RUN = crypto.randomUUID();
const PREFIX = `BB-${RUN}`;
const email = (tag) => `bb-${RUN}-${tag}@test.local`;

// Credenciales de demostración (README §2).
const DEMO = {
  admin: { email: 'admin@linguinis.test', password: 'Admin1234' },
  farid: { email: 'farid@linguinis.test', password: 'Farid1234' },
  jorge: { email: 'jorge@linguinis.test', password: 'Jorge1234' },
};

const tokens = {};          // admin, farid, jorge
const owned = new Set();    // ids de los platos creados por esta prueba
let responsesChecked = 0;
let passed = 0;
let failed = 0;

// ---------- Utilidades ----------

// Hace una petición y devuelve { status, headers, body, text, req }.
// raw: cuerpo tal cual (texto); type: Content-Type a mano.
async function request(path, { method = 'GET', body, token, raw, type } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let payload;
  if (raw !== undefined) payload = raw;
  else if (body !== undefined) payload = JSON.stringify(body);
  if (payload !== undefined) headers['Content-Type'] = type || 'application/json';

  const res = await fetch(BASE_URL + path, { method, headers, body: payload });
  const text = await res.text();
  let json = null;
  try { json = text ? JSON.parse(text) : null; } catch { json = null; }
  responsesChecked++;
  return { status: res.status, headers: res.headers, body: json, text, req: `${method} ${path}` };
}

// Comprueba el código de estado y, si falla, explica petición, esperado y real.
function expectStatus(res, expected) {
  if (res.status !== expected) {
    throw new Error(`${res.req} → esperado ${expected}, llegó ${res.status}: ${res.text.slice(0, 300)}`);
  }
  if (expected !== 204) {
    assert.match(res.headers.get('content-type') || '', /application\/json/, `${res.req}: Content-Type no es JSON`);
  }
}

// Error 400: { errors: [{ field, message }] } y se comprueba que estén los campos esperados.
function expect400(res, fields) {
  expectStatus(res, 400);
  assert.ok(Array.isArray(res.body?.errors), `${res.req}: falta errors[] → ${res.text}`);
  const got = res.body.errors.map((e) => e.field);
  for (const f of fields) {
    assert.ok(got.includes(f), `${res.req}: falta el campo "${f}" en errors (llegó ${JSON.stringify(got)})`);
  }
  for (const e of res.body.errors) assert.equal(typeof e.message, 'string');
}

// Resto de errores: { error: '...' } sin stack.
function expectError(res, status) {
  expectStatus(res, status);
  assert.equal(typeof res.body?.error, 'string', `${res.req}: falta "error" → ${res.text}`);
  assert.ok(!('stack' in res.body), `${res.req}: el error enseña stack`);
}

// Forma de un plato (README §6.4).
function checkPlato(p) {
  assert.match(p.id, /^[0-9a-f-]{36}$/i);
  assert.equal(typeof p.nombre, 'string');
  assert.equal(typeof p.precio, 'number');
  assert.equal(typeof p.disponible, 'boolean');
  assert.ok(['pizza', 'pasta'].includes(p.categoria));
  assert.ok(p.imagen === null || typeof p.imagen === 'string');
  assert.ok(p.propietario && 'id' in p.propietario && typeof p.propietario.email === 'string');
  assert.ok(!Number.isNaN(Date.parse(p.creadoEn)) && !Number.isNaN(Date.parse(p.actualizadoEn)));
}

// Crea un plato con el token dado y apunta su id para borrarlo al final.
async function crearPlato(token, extra = {}) {
  const body = { nombre: `${PREFIX} plato`, precio: 9.5, disponible: true, categoria: 'pizza', ...extra };
  const res = await request('/platos', { method: 'POST', body, token });
  if (res.status === 201 && res.body?.id) owned.add(res.body.id);
  return res;
}

// Apunta el id si una petición creó un plato aunque no debiera.
function track(res) {
  if (res.status === 201 && res.body?.id) owned.add(res.body.id);
}

// Token firmado con un secreto que no es el del servidor (intento de hacerse admin).
function tokenFalsificado() {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
  const head = b64({ alg: 'HS256', typ: 'JWT' });
  const body = b64({ sub: 1, role: 'admin', exp: Math.floor(Date.now() / 1000) + 3600 });
  const sig = crypto.createHmac('sha256', 'otro-secreto').update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}

async function group(name, fn) {
  try {
    await fn();
    passed++;
    console.log(`PASS  ${name}`);
  } catch (err) {
    failed++;
    console.log(`FAIL  ${name}\n      ${err.message.split('\n').join('\n      ')}`);
  }
}

// ---------- Pruebas ----------

async function main() {
  console.log(`BASE_URL=${BASE_URL}  prefijo=${PREFIX}\n`);

  // Login de los tres usuarios de demostración. Sin ellos no se puede seguir.
  for (const [k, cred] of Object.entries(DEMO)) {
    const res = await request('/auth/login', { method: 'POST', body: cred });
    if (res.status !== 200 || !res.body?.token) {
      throw new Error(`No se pudo hacer login como ${cred.email}: ${res.status} ${res.text}`);
    }
    tokens[k] = res.body.token;
  }

  // 1. Registro
  await group('Registro: 201 {id,email}, correo en minúsculas, 409 duplicado, 400 inválidos', async () => {
    const r = await request('/auth/register', {
      method: 'POST', body: { email: email('Reg').toUpperCase(), password: 'Secreta123' },
    });
    expectStatus(r, 201);
    assert.deepEqual(Object.keys(r.body).sort(), ['email', 'id'], 'el 201 debe ser solo {id, email}');
    assert.equal(r.body.email, email('reg'), 'el correo se guarda en minúsculas');

    // El mismo correo en minúsculas ya existe → 409
    const dup = await request('/auth/register', { method: 'POST', body: { email: email('reg'), password: 'Secreta123' } });
    expectError(dup, 409);

    expect400(await request('/auth/register', { method: 'POST', body: { email: 'no-es-un-correo', password: 'Secreta123' } }), ['email']);
    expect400(await request('/auth/register', { method: 'POST', body: { email: email('corta'), password: '1234567' } }), ['password']);
    // 73 bytes: más que el límite de bcrypt
    expect400(await request('/auth/register', { method: 'POST', body: { email: email('larga'), password: 'a'.repeat(73) } }), ['password']);
    expect400(await request('/auth/register', { method: 'POST', body: {} }), ['email', 'password']);
  });

  // 2. El rol del cuerpo se ignora
  await group('Registro: el "role" enviado en el cuerpo se ignora (queda user)', async () => {
    const cred = { email: email('rol'), password: 'Secreta123' };
    expectStatus(await request('/auth/register', { method: 'POST', body: { ...cred, role: 'admin' } }), 201);
    const login = await request('/auth/login', { method: 'POST', body: cred });
    expectStatus(login, 200);
    assert.equal(login.body.user.role, 'user');

    // Con ese token no puede tocar un plato ajeno → 403
    const ajeno = await crearPlato(tokens.jorge, { nombre: `${PREFIX} ajeno-rol` });
    expectStatus(ajeno, 201);
    expectError(await request(`/platos/${ajeno.body.id}`, { method: 'PATCH', body: { precio: 1 }, token: login.body.token }), 403);
  });

  // 3. Login y /auth/me
  await group('Login 200 con token {sub, role}; 401 con el mismo mensaje; 400 faltan campos; /auth/me', async () => {
    const ok = await request('/auth/login', { method: 'POST', body: DEMO.farid });
    expectStatus(ok, 200);
    assert.equal(typeof ok.body.token, 'string');
    assert.deepEqual(Object.keys(ok.body.user).sort(), ['email', 'id', 'role']);
    assert.equal(ok.body.user.email, DEMO.farid.email);
    assert.equal(ok.body.user.role, 'user');
    // Contenido del JWT (se lee la parte central, sin verificar la firma)
    const payload = JSON.parse(Buffer.from(ok.body.token.split('.')[1], 'base64url').toString());
    assert.equal(String(payload.sub), String(ok.body.user.id), 'sub = id del usuario');
    assert.equal(payload.role, 'user');

    const malaPass = await request('/auth/login', { method: 'POST', body: { email: DEMO.farid.email, password: 'Mala12345' } });
    const noExiste = await request('/auth/login', { method: 'POST', body: { email: email('nadie'), password: 'Mala12345' } });
    expectError(malaPass, 401);
    expectError(noExiste, 401);
    assert.equal(malaPass.body.error, noExiste.body.error, 'los dos 401 deben tener el mismo mensaje');

    expect400(await request('/auth/login', { method: 'POST', body: { email: DEMO.farid.email } }), ['password']);

    const me = await request('/auth/me', { token: tokens.admin });
    expectStatus(me, 200);
    assert.deepEqual(me.body && { email: me.body.email, role: me.body.role }, { email: DEMO.admin.email, role: 'admin' });
    assert.ok('id' in me.body);
    expectError(await request('/auth/me'), 401);
    expectError(await request('/auth/me', { token: 'esto.no.vale' }), 401);
  });

  // 4. Lecturas públicas
  await group('Lecturas públicas: listado {page,limit,total,items}, detalle, 404', async () => {
    const list = await request('/platos');
    expectStatus(list, 200);
    assert.deepEqual(Object.keys(list.body).sort(), ['items', 'limit', 'page', 'total']);
    assert.equal(list.body.page, 1, 'page por defecto 1');
    assert.equal(list.body.limit, 12, 'limit por defecto 12');
    assert.ok(list.body.items.length <= 12 && list.body.total >= list.body.items.length);
    list.body.items.forEach(checkPlato);

    const id = list.body.items[0].id;
    const det = await request(`/platos/${id}`);
    expectStatus(det, 200);
    checkPlato(det.body);
    assert.equal(det.body.id, id);

    expectError(await request(`/platos/${crypto.randomUUID()}`), 404);
    expectError(await request('/platos/no-es-un-uuid'), 404);
    const ruta = await request('/no-existe');
    expectError(ruta, 404);
    assert.equal(ruta.body.error, 'Ruta no encontrada.');
  });

  // 5. Escrituras sin token o con token falso
  await group('Escrituras sin token, con token basura o firmado con otro secreto → 401', async () => {
    const mio = await crearPlato(tokens.farid, { nombre: `${PREFIX} objetivo-401` });
    expectStatus(mio, 201);
    const url = `/platos/${mio.body.id}`;
    const valido = { nombre: `${PREFIX} x`, precio: 5, disponible: true, categoria: 'pasta' };

    for (const token of [undefined, 'esto.no.vale', tokenFalsificado()]) {
      const post = await request('/platos', { method: 'POST', body: valido, token });
      track(post);
      expectError(post, 401);
      expectError(await request(url, { method: 'PUT', body: valido, token }), 401);
      expectError(await request(url, { method: 'PATCH', body: { precio: 1 }, token }), 401);
      expectError(await request(url, { method: 'DELETE', token }), 401);
    }
    // 401 va antes que 400: cuerpo inválido sin token sigue siendo 401
    expectError(await request('/platos', { method: 'POST', body: {} }), 401);
    // El plato sigue igual
    const det = await request(url);
    expectStatus(det, 200);
    assert.equal(det.body.precio, 9.5);
  });

  // 6. Crear: propietario desde el token
  await group('POST /platos: 201 + Location, propietario del token, id/propietario del cuerpo ignorados', async () => {
    const idFalso = crypto.randomUUID();
    const res = await crearPlato(tokens.farid, {
      nombre: `  ${PREFIX} crear  `, id: idFalso, propietario: { id: 999, email: 'otro@x.com' }, color: 'rojo',
    });
    expectStatus(res, 201);
    checkPlato(res.body);
    assert.equal(res.headers.get('location'), `/platos/${res.body.id}`);
    assert.notEqual(res.body.id, idFalso, 'el id del cuerpo se ignora');
    assert.equal(res.body.propietario.email, DEMO.farid.email, 'el propietario sale del token');
    assert.equal(res.body.nombre, `${PREFIX} crear`, 'se quitan los espacios de los extremos');
    assert.equal(res.body.imagen, null, 'sin imagen se guarda null');
    assert.ok(!('color' in res.body), 'los campos desconocidos se descartan');

    const det = await request(res.headers.get('location'));
    expectStatus(det, 200);
    assert.deepEqual(det.body, res.body);
  });

  // 7. Usuario sobre lo suyo
  await group('Usuario sobre su plato: PUT 200, PATCH 200, DELETE 204 sin cuerpo', async () => {
    const c = await crearPlato(tokens.jorge, { nombre: `${PREFIX} propio`, imagen: '/images/a.jpg' });
    expectStatus(c, 201);
    const url = `/platos/${c.body.id}`;

    const put = await request(url, {
      method: 'PUT', token: tokens.jorge,
      body: { nombre: `${PREFIX} propio-put`, precio: 12.25, disponible: false, categoria: 'pasta' },
    });
    expectStatus(put, 200);
    checkPlato(put.body);
    assert.equal(put.body.precio, 12.25);
    assert.equal(put.body.categoria, 'pasta');
    assert.equal(put.body.imagen, null, 'PUT sustituye: sin imagen queda null');
    assert.equal(put.body.propietario.email, DEMO.jorge.email);

    const patch = await request(url, { method: 'PATCH', token: tokens.jorge, body: { disponible: true } });
    expectStatus(patch, 200);
    assert.equal(patch.body.disponible, true);
    assert.equal(patch.body.nombre, `${PREFIX} propio-put`, 'PATCH no toca el resto');

    const del = await request(url, { method: 'DELETE', token: tokens.jorge });
    expectStatus(del, 204);
    assert.equal(del.text, '', 'el 204 no lleva cuerpo');
    owned.delete(c.body.id);
    expectError(await request(url), 404);
  });

  // 8. Usuario sobre lo ajeno
  await group('Usuario sobre plato ajeno: PUT, PATCH y DELETE → 403 y el plato no cambia', async () => {
    const c = await crearPlato(tokens.jorge, { nombre: `${PREFIX} de-jorge` });
    expectStatus(c, 201);
    const url = `/platos/${c.body.id}`;
    const valido = { nombre: `${PREFIX} robado`, precio: 1, disponible: false, categoria: 'pasta' };

    expectError(await request(url, { method: 'PUT', token: tokens.farid, body: valido }), 403);
    expectError(await request(url, { method: 'PATCH', token: tokens.farid, body: { precio: 1 } }), 403);
    expectError(await request(url, { method: 'DELETE', token: tokens.farid }), 403);

    const det = await request(url);
    expectStatus(det, 200);
    assert.deepEqual(det.body, c.body, 'el plato ajeno no debe cambiar');
  });

  // 9. Admin sobre lo ajeno
  await group('Admin sobre plato ajeno: PUT 200, PATCH 200, DELETE 204 (propietario se mantiene)', async () => {
    const c = await crearPlato(tokens.farid, { nombre: `${PREFIX} para-admin` });
    expectStatus(c, 201);
    const url = `/platos/${c.body.id}`;

    const put = await request(url, {
      method: 'PUT', token: tokens.admin,
      body: { nombre: `${PREFIX} admin-put`, precio: 20, disponible: true, categoria: 'pizza', propietario: { id: 1 } },
    });
    expectStatus(put, 200);
    assert.equal(put.body.nombre, `${PREFIX} admin-put`);
    assert.equal(put.body.propietario.email, DEMO.farid.email, 'editar no cambia el propietario');

    const patch = await request(url, { method: 'PATCH', token: tokens.admin, body: { precio: 21.5 } });
    expectStatus(patch, 200);
    assert.equal(patch.body.precio, 21.5);
    assert.equal(patch.body.propietario.email, DEMO.farid.email);

    expectStatus(await request(url, { method: 'DELETE', token: tokens.admin }), 204);
    owned.delete(c.body.id);
    expectError(await request(url), 404);
  });

  // 10. Orden 401 → 400 → 404 → 403
  await group('Orden de comprobación: 400 antes de 404 y de 403; 404 antes de 403', async () => {
    const noExiste = `/platos/${crypto.randomUUID()}`;
    expect400(await request(noExiste, { method: 'PUT', token: tokens.farid, body: { nombre: '' } }), ['nombre']);
    expectError(await request(noExiste, { method: 'PATCH', token: tokens.farid, body: { precio: 3 } }), 404);
    expectError(await request(noExiste, { method: 'DELETE', token: tokens.farid }), 404);
    expectError(await request('/platos/no-es-uuid', { method: 'PATCH', token: tokens.farid, body: { precio: 3 } }), 404);

    const c = await crearPlato(tokens.jorge, { nombre: `${PREFIX} orden` });
    expectStatus(c, 201);
    // Cuerpo inválido sobre un plato ajeno → 400 (va antes que 403)
    expect400(await request(`/platos/${c.body.id}`, { method: 'PATCH', token: tokens.farid, body: { precio: -1 } }), ['precio']);
  });

  // 11. Validación de POST
  await group('Validación POST: 400 por campo (obligatorios, límites de precio, categoria, nombre, imagen)', async () => {
    const base = { nombre: `${PREFIX} val`, precio: 10, disponible: true, categoria: 'pizza' };
    const post = async (body) => { const r = await request('/platos', { method: 'POST', token: tokens.farid, body }); track(r); return r; };

    expect400(await post({}), ['nombre', 'precio', 'disponible', 'categoria']);
    expect400(await post({ ...base, precio: 0 }), ['precio']);
    expect400(await post({ ...base, precio: 100.01 }), ['precio']);
    expect400(await post({ ...base, precio: 1.234 }), ['precio']);
    expect400(await post({ ...base, precio: '10' }), ['precio']);
    expect400(await post({ ...base, categoria: 'postre' }), ['categoria']);
    expect400(await post({ ...base, disponible: 'true' }), ['disponible']);
    expect400(await post({ ...base, nombre: '   ' }), ['nombre']);
    expect400(await post({ ...base, nombre: 'x'.repeat(81) }), ['nombre']);
    expect400(await post({ ...base, imagen: 'ftp://x.com/a.jpg' }), ['imagen']);
    expect400(await post({ ...base, imagen: '/images/a.gif' }), ['imagen']);
    expect400(await post({ ...base, imagen: 'https://x.com/' + 'a'.repeat(300) }), ['imagen']);
    // Dos errores a la vez → dos campos
    expect400(await post({ ...base, precio: 0, categoria: 'postre' }), ['precio', 'categoria']);

    // Límites válidos
    const min = await post({ ...base, nombre: `${PREFIX} min`, precio: 0.01, imagen: 'https://example.com/a.webp' });
    expectStatus(min, 201);
    const max = await post({ ...base, nombre: `${PREFIX} ${'m'.repeat(80 - PREFIX.length - 1)}`, precio: 100, imagen: '/images/b.svg' });
    expectStatus(max, 201);
    assert.equal(max.body.nombre.length, 80);
  });

  // 12. PUT completo frente a PATCH parcial
  await group('PUT exige el plato completo; PATCH parcial (≥1 campo) y conserva lo demás', async () => {
    const c = await crearPlato(tokens.farid, { nombre: `${PREFIX} put-patch`, imagen: '/images/foto.png' });
    expectStatus(c, 201);
    const url = `/platos/${c.body.id}`;

    expect400(await request(url, { method: 'PUT', token: tokens.farid, body: { nombre: `${PREFIX} solo-nombre` } }),
      ['precio', 'disponible', 'categoria']);
    expect400(await request(url, { method: 'PATCH', token: tokens.farid, body: {} }), []);
    expect400(await request(url, { method: 'PATCH', token: tokens.farid, body: { categoria: 'postre' } }), ['categoria']);

    const p = await request(url, { method: 'PATCH', token: tokens.farid, body: { nombre: `${PREFIX} renombrado`, color: 'rojo' } });
    expectStatus(p, 200);
    assert.equal(p.body.nombre, `${PREFIX} renombrado`);
    assert.equal(p.body.imagen, '/images/foto.png', 'renombrar mantiene la foto');
    assert.equal(p.body.precio, 9.5);
    assert.ok(!('color' in p.body));
  });

  // 13. Paginación
  await group('Paginación: rangos de page/limit (400), total antes de paginar, orden estable', async () => {
    expect400(await request('/platos?page=0'), ['page']);
    expect400(await request('/platos?page=abc'), ['page']);
    expect400(await request('/platos?page=1.5'), ['page']);
    expect400(await request('/platos?limit=0'), ['limit']);
    expect400(await request('/platos?limit=101'), ['limit']);

    const all = await request('/platos?limit=100');
    expectStatus(all, 200);
    assert.equal(all.body.limit, 100);
    const total = all.body.total;
    assert.equal(all.body.items.length, Math.min(total, 100));

    const p1 = await request('/platos?limit=5&page=1');
    const p2 = await request('/platos?limit=5&page=2');
    const doble = await request('/platos?limit=10&page=1');
    for (const r of [p1, p2, doble]) { expectStatus(r, 200); assert.equal(r.body.total, total, 'total no depende de la página'); }
    const ids = [...p1.body.items, ...p2.body.items].map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, 'las páginas no se solapan');
    assert.deepEqual(ids, doble.body.items.map((x) => x.id), 'páginas 1+2 de 5 = página 1 de 10');

    const lejos = await request('/platos?page=9999&limit=10');
    expectStatus(lejos, 200);
    assert.deepEqual(lejos.body.items, []);
    assert.equal(lejos.body.total, total);
    assert.equal(lejos.body.page, 9999);
  });

  // 14. Filtros, búsqueda y orden
  await group('Filtros combinados, búsqueda sin mayúsculas, orden por lista blanca y parámetros inválidos', async () => {
    // Dos platos propios fáciles de encontrar
    const tag = `${PREFIX}-busca`;
    expectStatus(await crearPlato(tokens.farid, { nombre: `${tag} uno`, precio: 3.1, categoria: 'pasta', disponible: false }), 201);
    expectStatus(await crearPlato(tokens.farid, { nombre: `${tag} dos`, precio: 4.2, categoria: 'pasta', disponible: true }), 201);

    const s = await request(`/platos?search=${encodeURIComponent(tag.toLowerCase())}`);
    expectStatus(s, 200);
    assert.equal(s.body.total, 2, 'la búsqueda no distingue mayúsculas');
    const sd = await request(`/platos?search=${encodeURIComponent(tag)}&disponible=false&categoria=pasta`);
    expectStatus(sd, 200);
    assert.equal(sd.body.total, 1, 'los filtros se combinan con Y');
    assert.equal(sd.body.items[0].nombre, `${tag} uno`);

    const piz = await request('/platos?categoria=pizza&limit=100');
    expectStatus(piz, 200);
    assert.ok(piz.body.items.every((p) => p.categoria === 'pizza'));
    const comb = await request('/platos?categoria=pizza&disponible=false&limit=100');
    expectStatus(comb, 200);
    assert.ok(comb.body.items.every((p) => p.categoria === 'pizza' && p.disponible === false));
    assert.ok(comb.body.total <= piz.body.total);

    // Contrato actualizado el 29-11 (README §6.3): los platos con foto van siempre primero
    // y el orden pedido se aplica dentro de cada grupo (con foto / sin foto).
    const conFotoPrimero = (items) => {
      const primeroSinFoto = items.findIndex((p) => !p.imagen);
      return primeroSinFoto === -1 || items.slice(primeroSinFoto).every((p) => !p.imagen);
    };
    const grupos = (items) => [items.filter((p) => p.imagen), items.filter((p) => !p.imagen)];

    const desc = await request('/platos?sort=precio&order=desc&limit=100');
    expectStatus(desc, 200);
    assert.ok(conFotoPrimero(desc.body.items), 'los platos con foto van primero');
    for (const g of grupos(desc.body.items)) {
      const precios = g.map((p) => p.precio);
      assert.deepEqual(precios, [...precios].sort((a, b) => b - a), 'sort=precio&order=desc');
    }
    const fecha = await request('/platos?sort=creadoEn&order=asc&limit=100');
    expectStatus(fecha, 200);
    assert.ok(conFotoPrimero(fecha.body.items), 'los platos con foto van primero');
    for (const g of grupos(fecha.body.items)) {
      const fechas = g.map((p) => Date.parse(p.creadoEn));
      assert.deepEqual(fechas, [...fechas].sort((a, b) => a - b), 'sort=creadoEn&order=asc');
    }

    expect400(await request('/platos?sort=color'), ['sort']);
    expect400(await request('/platos?order=arriba'), ['order']);
    expect400(await request('/platos?categoria=postre'), ['categoria']);
    expect400(await request('/platos?disponible=si'), ['disponible']);
    expect400(await request(`/platos?search=${'a'.repeat(81)}`), ['search']);
    expect400(await request('/platos?color=rojo'), ['color']);
    expect400(await request('/platos?color=rojo&page=0'), ['color', 'page']);
  });

  // 15. mios=true
  await group('mios=true: 401 sin sesión o con token falso; con sesión solo los platos propios', async () => {
    expectError(await request('/platos?mios=true'), 401);
    expectError(await request('/platos?mios=true', { token: 'esto.no.vale' }), 401);
    expect400(await request('/platos?mios=quiza', { token: tokens.farid }), ['mios']);

    const f = await request('/platos?mios=true&limit=100', { token: tokens.farid });
    expectStatus(f, 200);
    assert.ok(f.body.total >= 1);
    assert.ok(f.body.items.every((p) => p.propietario.email === DEMO.farid.email), 'solo platos de farid');

    // Usuario nuevo: 0 platos, y 1 después de crear uno
    const cred = { email: email('mios'), password: 'Secreta123' };
    expectStatus(await request('/auth/register', { method: 'POST', body: cred }), 201);
    const tok = (await request('/auth/login', { method: 'POST', body: cred })).body.token;
    const antes = await request('/platos?mios=true', { token: tok });
    expectStatus(antes, 200);
    assert.equal(antes.body.total, 0);
    const c = await crearPlato(tok, { nombre: `${PREFIX} del-nuevo` });
    expectStatus(c, 201);
    assert.equal(c.body.propietario.email, cred.email);
    const despues = await request('/platos?mios=true', { token: tok });
    assert.equal(despues.body.total, 1);
    assert.equal(despues.body.items[0].id, c.body.id);
  });

  // 16. /platos/stats con el mismo alcance que el listado
  await group('/platos/stats: forma, mismo total que el listado con los mismos filtros, 400/401', async () => {
    const consultas = ['', 'categoria=pizza', 'categoria=pasta&disponible=true', `search=${encodeURIComponent(PREFIX)}`];
    for (const q of consultas) {
      const st = await request(`/platos/stats?${q}`);
      const li = await request(`/platos?${q}`);
      expectStatus(st, 200);
      expectStatus(li, 200);
      assert.equal(st.body.total, li.body.total, `stats y listado deben coincidir con "${q}"`);
      assert.equal(st.body.porCategoria.pizza + st.body.porCategoria.pasta, st.body.total);
      assert.ok(st.body.disponibles <= st.body.total);
      if (st.body.total > 0) assert.ok(st.body.precioMin <= st.body.precioMedio && st.body.precioMedio <= st.body.precioMax);
    }
    const st = await request('/platos/stats');
    for (const k of ['total', 'disponibles', 'precioMedio', 'precioMin', 'precioMax', 'porCategoria']) {
      assert.ok(k in st.body, `stats sin "${k}"`);
    }

    // Valores exactos sobre los dos platos de la búsqueda del grupo 14
    const tag = `${PREFIX}-busca`;
    const mine = await request(`/platos/stats?search=${encodeURIComponent(tag)}`);
    expectStatus(mine, 200);
    assert.deepEqual(
      { t: mine.body.total, d: mine.body.disponibles, min: mine.body.precioMin, max: mine.body.precioMax, pasta: mine.body.porCategoria.pasta },
      { t: 2, d: 1, min: 3.1, max: 4.2, pasta: 2 });
    assert.ok(Math.abs(mine.body.precioMedio - 3.65) < 0.006, `precioMedio esperado 3.65, llegó ${mine.body.precioMedio}`);

    const mf = await request('/platos/stats?mios=true', { token: tokens.farid });
    const lf = await request('/platos?mios=true', { token: tokens.farid });
    expectStatus(mf, 200);
    assert.equal(mf.body.total, lf.body.total, 'stats con mios=true = listado con mios=true');

    expectError(await request('/platos/stats?mios=true'), 401);
    expect400(await request('/platos/stats?categoria=postre'), ['categoria']);
    expect400(await request('/platos/stats?color=rojo'), ['color']);
  });

  // 17. Cuerpos mal formados
  await group('JSON mal formado 400 (field body), Content-Type incorrecto 415, cuerpo > 16 KB 413', async () => {
    const mal = await request('/platos', { method: 'POST', token: tokens.farid, raw: '{"nombre": "x",' });
    track(mal);
    expect400(mal, ['body']);

    const txt = await request('/platos', {
      method: 'POST', token: tokens.farid, type: 'text/plain',
      raw: JSON.stringify({ nombre: `${PREFIX} txt`, precio: 5, disponible: true, categoria: 'pizza' }),
    });
    track(txt);
    expectError(txt, 415);

    const c = await crearPlato(tokens.farid, { nombre: `${PREFIX} 415` });
    expectStatus(c, 201);
    expectError(await request(`/platos/${c.body.id}`, { method: 'PATCH', token: tokens.farid, type: 'text/plain', raw: '{"precio":2}' }), 415);

    const grande = await request('/platos', {
      method: 'POST', token: tokens.farid,
      body: { nombre: `${PREFIX} grande`, precio: 5, disponible: true, categoria: 'pizza', relleno: 'x'.repeat(17 * 1024) },
    });
    track(grande);
    expectError(grande, 413);
  });
}

// ---------- Ejecución y limpieza ----------

(async () => {
  let fatal = null;
  try {
    await main();
  } catch (err) {
    fatal = err;
    console.log(`\nERROR FATAL: ${err.message}`);
  } finally {
    // Se borran SOLO los platos creados por esta ejecución, con el token de admin.
    for (const id of [...owned]) {
      try {
        const r = await request(`/platos/${id}`, { method: 'DELETE', token: tokens.admin });
        if (r.status === 204 || r.status === 404) owned.delete(id);
      } catch { /* se queda en leftoverOwnedIds */ }
    }
  }
  const resumen = { groups: passed + failed, passed, failed, responsesChecked, leftoverOwnedIds: [...owned] };
  console.log('\n' + JSON.stringify(resumen, null, 2));
  console.log('Nota: los usuarios registrados (bb-<uuid>-...@test.local) no se pueden borrar por la API.');
  process.exitCode = fatal || failed > 0 || owned.size > 0 ? 1 : 0;
})();
