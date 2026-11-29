// CONFIGURACIÓN: lee las variables de entorno del archivo .env (que NO se sube a git).
// Si falta alguna obligatoria, el servidor no arranca y dice cuál falta.
require('dotenv').config({ quiet: true });

const obligatorias = ['DATABASE_URL', 'JWT_SECRET'];
for (const nombre of obligatorias) {
  if (!process.env[nombre]) {
    console.error(`Falta la variable de entorno ${nombre}. Copia .env.example a .env y rellénala.`);
    process.exit(1);
  }
}

module.exports = {
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1h',
  port: Number(process.env.PORT) || 3000,
  // Orígenes que pueden llamar a la API desde el navegador (CORS). Vite usa el 5173.
  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(',')
};
