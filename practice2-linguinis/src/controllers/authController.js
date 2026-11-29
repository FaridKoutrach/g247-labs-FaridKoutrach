// CONTROLADOR DE AUTENTICACIÓN: registro, login y "quién soy".
// Los datos ya llegan validados y limpios por Zod (middleware validate).
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { users } = require('../models');
const { jwtSecret, jwtExpiresIn } = require('../config');

const COSTE_BCRYPT = 10;

// POST /auth/register → 201 { id, email } | 409 si el correo ya existe
async function register(req, res, next) {
  try {
    const { email, password } = req.body;
    if (await users.findByEmail(email)) {
      return res.status(409).json({ error: 'Ese correo ya está registrado.' });
    }
    const passwordHash = await bcrypt.hash(password, COSTE_BCRYPT); // nunca se guarda la contraseña
    const user = await users.create({ email, passwordHash }); // siempre con rol 'user'
    res.status(201).json({ id: user.id, email: user.email });
  } catch (err) {
    // 23505 = violación de UNIQUE: dos registros con el mismo correo a la vez.
    if (err.code === '23505') return res.status(409).json({ error: 'Ese correo ya está registrado.' });
    next(err);
  }
}

// POST /auth/login → 200 { token, user } | 401
async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await users.findByEmail(email);
    const ok = user && (await bcrypt.compare(password, user.password_hash));
    // Mismo mensaje si el correo no existe o la contraseña falla: no revelamos qué correos hay.
    if (!ok) return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });

    // El token lleva solo lo imprescindible: quién es (sub) y su rol.
    const token = jwt.sign({ sub: user.id, role: user.role }, jwtSecret, { expiresIn: jwtExpiresIn });
    res.json({ token, user: { id: user.id, email: user.email, role: user.role } });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me → 200 { id, email, role }. El cliente lo usa al recargar para comprobar su sesión.
async function me(req, res, next) {
  try {
    const user = await users.findById(req.user.sub);
    if (!user) return res.status(401).json({ error: 'El usuario ya no existe.' });
    res.json({ id: user.id, email: user.email, role: user.role });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login, me };
