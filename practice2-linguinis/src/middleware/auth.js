// AUTENTICACIÓN con JWT: "¿quién eres?". Si falla → 401.
// El cliente manda la cabecera  Authorization: Bearer <token>
const jwt = require('jsonwebtoken');
const { jwtSecret } = require('../config');

// Lee el token de la cabecera. Devuelve '' si no hay.
function leerToken(req) {
  const cabecera = req.headers.authorization || '';
  return cabecera.startsWith('Bearer ') ? cabecera.slice(7).trim() : '';
}

// Para las ESCRITURAS: sin token válido no se pasa.
function requireAuth(req, res, next) {
  const token = leerToken(req);
  if (!token) return res.status(401).json({ error: 'Necesitas iniciar sesión.' });
  try {
    // verify comprueba la firma y la caducidad. Si algo falla, lanza un error.
    // algorithms: solo se aceptan tokens firmados con HS256 (el algoritmo con el que los firmamos).
    req.user = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] }); // { sub: 2, role: 'user', iat, exp }
    next();
  } catch {
    res.status(401).json({ error: 'Token no válido o caducado. Vuelve a iniciar sesión.' });
  }
}

// Para las LECTURAS (son públicas): si no hay token, se sigue como anónimo;
// si hay token, tiene que ser válido (si no, 401: el cliente sabrá que su sesión caducó).
function optionalAuth(req, res, next) {
  if (!leerToken(req)) return next();
  return requireAuth(req, res, next);
}

module.exports = { requireAuth, optionalAuth };
