// RUTAS DE AUTENTICACIÓN: /auth/...
const express = require('express');
const controller = require('../controllers/authController');
const { validate } = require('../middleware/validate');
const { requireAuth } = require('../middleware/auth');
const { registerSchema, loginSchema } = require('../schemas/authSchemas');

const router = express.Router();

router.post('/register', validate(registerSchema), controller.register); // POST /auth/register
router.post('/login', validate(loginSchema), controller.login);          // POST /auth/login
router.get('/me', requireAuth, controller.me);                           // GET  /auth/me

module.exports = router;
