// RESET: borra las tablas y lo vuelve a crear todo (migraciones + datos iniciales).
// Útil para empezar de cero o antes de pasar las pruebas de caja negra.
// Uso: npm run db:reset   ¡Borra todos los datos!
const pool = require('../src/db');
const { migrate } = require('./migrate');
const { seed } = require('./seed');

async function reset() {
  await pool.query('DROP TABLE IF EXISTS platos, users, schema_migrations CASCADE');
  console.log('Tablas borradas.');
  await migrate();
  await seed();
}

reset()
  .catch(err => { console.error(err.message); process.exitCode = 1; })
  .finally(() => pool.end());
