// CONEXIÓN A POSTGRESQL. Sustituye a src/data/store.js de P1.
// Un Pool es un grupo de conexiones abiertas que se reutilizan entre peticiones.
const { Pool } = require('pg');
const { databaseUrl } = require('./config');

const pool = new Pool({ connectionString: databaseUrl });

module.exports = pool;
