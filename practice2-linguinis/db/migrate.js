// MIGRACIONES: ejecuta en orden los archivos db/migrations/001_..., 002_...
// Apunta en la tabla schema_migrations cuáles ya se han aplicado, para no repetirlas.
// Uso: npm run db:migrate
const fs = require('node:fs');
const path = require('node:path');
const pool = require('../src/db');

async function migrate() {
  await pool.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
    name TEXT PRIMARY KEY,
    applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
  )`);

  const carpeta = path.join(__dirname, 'migrations');
  const archivos = fs.readdirSync(carpeta).filter(f => f.endsWith('.sql')).sort();
  const { rows } = await pool.query('SELECT name FROM schema_migrations');
  const aplicadas = new Set(rows.map(r => r.name));

  for (const archivo of archivos) {
    if (aplicadas.has(archivo)) continue;
    const sql = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
    const client = await pool.connect();
    try {
      // Transacción: o se aplica la migración entera, o no se aplica nada.
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [archivo]);
      await client.query('COMMIT');
      console.log(`Aplicada ${archivo}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
  console.log('Migraciones al día.');
}

// Si se ejecuta con "node db/migrate.js" migra y cierra; si otro archivo lo importa, solo exporta.
if (require.main === module) {
  migrate()
    .catch(err => { console.error(err.message); process.exitCode = 1; })
    .finally(() => pool.end());
}

module.exports = { migrate };
