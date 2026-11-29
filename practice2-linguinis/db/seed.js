// DATOS INICIALES: 3 usuarios y 26 platos repartidos entre ellos.
// Borra lo que hubiera en las tablas y vuelve a meter estos datos.
// Uso: npm run db:seed   (después de npm run db:migrate)
const bcrypt = require('bcryptjs');
const pool = require('../src/db');

const COSTE_BCRYPT = 10; // Mínimo que pide el enunciado: 2^10 = 1024 vueltas.

// Credenciales de DEMOSTRACIÓN (solo para local; vienen en el README).
const USUARIOS = [
  { email: 'admin@linguinis.test', password: 'Admin1234', role: 'admin' },
  { email: 'farid@linguinis.test', password: 'Farid1234', role: 'user' },
  { email: 'jorge@linguinis.test', password: 'Jorge1234', role: 'user' }
];

// [nombre, precio, disponible, categoria, imagen, email del dueño]
// La imagen ya va GUARDADA con cada plato (null = sin foto propia → se usa la genérica).
const PLATOS = [
  ['Pizza Margherita', 9.9, true, 'pizza', '/images/margherita.jpg', 'farid@linguinis.test'],
  ['Pizza Diavola', 10.5, true, 'pizza', '/images/diavola.webp', 'farid@linguinis.test'],
  ['Pizza Napolitana', 8.6, true, 'pizza', '/images/napolitana.webp', 'farid@linguinis.test'],
  ['Pizza Mozzarella', 9.4, true, 'pizza', null, 'farid@linguinis.test'], // sin foto propia: no repetir la de la Margherita
  ['Pizza Cuatro Quesos', 11.2, true, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Prosciutto e Funghi', 11.5, true, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Capricciosa', 12, true, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Marinara', 7.5, true, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Calzone', 11.9, false, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Vegetariana', 10.8, true, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Tartufo', 14.5, false, 'pizza', null, 'farid@linguinis.test'],
  ['Pizza Hawaiana', 10.2, true, 'pizza', null, 'farid@linguinis.test'],
  ['Pasta Carbonara', 8.9, true, 'pasta', '/images/carbonara.png', 'jorge@linguinis.test'],
  ['Pasta Bolognese', 9.2, true, 'pasta', '/images/bolognese.jpg', 'jorge@linguinis.test'],
  ['Pasta Alfredo', 10, false, 'pasta', '/images/alfredo.jpg', 'jorge@linguinis.test'],
  ['Pasta al Pesto', 9.5, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Pasta Arrabbiata', 8.7, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Pasta Amatriciana', 9.8, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Pasta Puttanesca', 9.6, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Lasaña Boloñesa', 11.4, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Ravioli de Espinacas', 12.3, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Gnocchi alla Sorrentina', 10.9, false, 'pasta', null, 'jorge@linguinis.test'],
  ['Tagliatelle ai Funghi', 11.1, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Spaghetti alle Vongole', 13.5, true, 'pasta', null, 'jorge@linguinis.test'],
  ['Pizza del Chef', 13.9, true, 'pizza', null, 'admin@linguinis.test'],
  ['Pasta del Día', 9, false, 'pasta', null, 'admin@linguinis.test']
];

async function seed() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // Vacía las tablas y reinicia el contador de ids de users (vuelve a empezar en 1).
    await client.query('TRUNCATE platos, users RESTART IDENTITY CASCADE');

    const idPorEmail = {};
    for (const u of USUARIOS) {
      const hash = await bcrypt.hash(u.password, COSTE_BCRYPT);
      const { rows } = await client.query(
        'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) RETURNING id',
        [u.email, hash, u.role]
      );
      idPorEmail[u.email] = rows[0].id;
    }

    for (const [nombre, precio, disponible, categoria, imagen, email] of PLATOS) {
      await client.query(
        `INSERT INTO platos (name, price, is_available, category, image_url, owner_id)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [nombre, precio, disponible, categoria, imagen, idPorEmail[email]]
      );
    }

    await client.query('COMMIT');
    console.log(`Datos iniciales: ${USUARIOS.length} usuarios y ${PLATOS.length} platos.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  seed()
    .catch(err => { console.error(err.message); process.exitCode = 1; })
    .finally(() => pool.end());
}

module.exports = { seed };
