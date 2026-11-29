// APP: se monta el servidor pieza a pieza. El ORDEN importa (igual que en P1).
const express = require('express');
const cors = require('cors');
const { corsOrigins } = require('./config');
const logger = require('./middleware/logger');
const authRouter = require('./routes/auth');
const platosRouter = require('./routes/platos');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();

// 1) NUEVO: CORS. React corre en localhost:5173 y la API en localhost:3000: son "orígenes" distintos.
//    Sin esto, el navegador bloquearía las respuestas. Solo se permiten los orígenes de la lista.
app.use(cors({ origin: corsOrigins }));

// 2) Escribe cada petición en la terminal.
app.use(logger);

// 3) Lee el JSON del cuerpo → req.body (máximo 16 KB).
app.use(express.json({ limit: '16kb' }));

// 4) NUEVO: la raíz ya no es la web (en P1 sí). Para no confundir, dice dónde está cada cosa.
app.get('/', (req, res) => {
  res.json({
    mensaje: 'Esta es la API de Linguinis. La web (React) está en http://localhost:5173',
    rutas: ['/platos', '/platos/stats', '/platos/:id', '/auth/register', '/auth/login', '/auth/me']
  });
});

// 5) NUEVO: registro, login y "quién soy". Va antes que /platos.
app.use('/auth', authRouter);

// 6) La API de platos. La protección va DENTRO del router, ruta a ruta
//    (las lecturas son públicas y las escrituras piden token).
app.use('/platos', platosRouter);

// (En P1 aquí se servía la carpeta public/. Ahora la web es la app React de client/.)

// 7) Ruta inexistente → 404.  8) Manejador de errores, siempre el último.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
