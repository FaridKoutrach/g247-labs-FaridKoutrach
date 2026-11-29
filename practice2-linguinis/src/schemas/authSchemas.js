// ESQUEMAS ZOD DE AUTENTICACIÓN.
const { z } = require('zod');

// El correo se guarda en minúsculas y sin espacios: "Farid@X.com " y "farid@x.com" son el mismo.
const email = z.string('Escribe un correo.').trim().toLowerCase()
  .pipe(z.email('Escribe un correo válido.').max(254, 'Correo demasiado largo.'));

const CUERPO = { error: 'El cuerpo debe ser un objeto JSON.' };

const registerSchema = z.object({
  email,
  // bcrypt solo usa los primeros 72 bytes: si es más larga, se rechaza.
  password: z.string('Escribe una contraseña.')
    .min(8, 'La contraseña debe tener al menos 8 caracteres.')
    .refine((p) => Buffer.byteLength(p, 'utf8') <= 72, 'La contraseña no puede superar los 72 bytes.')
}, CUERPO);

// En el login no se repiten las reglas de la contraseña: si no coincide, 401 y punto.
const loginSchema = z.object({
  email,
  password: z.string('Escribe una contraseña.').min(1, 'Escribe una contraseña.')
}, CUERPO);

module.exports = { registerSchema, loginSchema };
