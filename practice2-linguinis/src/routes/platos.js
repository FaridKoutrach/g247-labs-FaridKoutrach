// RUTAS DE PLATOS. Cada ruta es una cadena de piezas que se ejecutan en orden:
//   1) auth      → ¿quién eres?          (401 si hace falta sesión y no la hay)
//   2) validate  → ¿los datos son válidos? (400 con errores por campo)
//   3) controlador → ¿existe? ¿es tuyo?  (404 / 403) y responde.
const express = require('express');
const controller = require('../controllers/platosController');
const { validate } = require('../middleware/validate');
const { requireAuth, optionalAuth } = require('../middleware/auth');
const {
  platoCompletoSchema, platoParcialSchema, listQuerySchema, statsQuerySchema
} = require('../schemas/platoSchemas');

const router = express.Router();

// Si el cliente manda datos (POST, PUT o PATCH), tienen que venir en JSON (igual que en P1).
router.use((req, res, next) => {
  const mandaDatos = ['POST', 'PUT', 'PATCH'].includes(req.method);
  if (mandaDatos && !req.is('application/json')) {
    return res.status(415).json({ error: 'Utiliza Content-Type: application/json.' });
  }
  next();
});

// LECTURAS: públicas (optionalAuth solo hace falta para ?mios=true).
router.get('/', optionalAuth, validate(listQuerySchema, 'query'), controller.list);
router.get('/stats', optionalAuth, validate(statsQuerySchema, 'query'), controller.stats); // antes de /:id
router.get('/:id', controller.get);

// ESCRITURAS: siempre con sesión.
router.post('/', requireAuth, validate(platoCompletoSchema), controller.create);
router.put('/:id', requireAuth, validate(platoCompletoSchema), controller.update);   // completa
router.patch('/:id', requireAuth, validate(platoParcialSchema), controller.update);  // parcial
router.delete('/:id', requireAuth, controller.remove);

module.exports = router;
