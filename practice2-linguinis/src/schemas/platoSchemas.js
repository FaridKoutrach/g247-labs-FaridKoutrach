// ESQUEMAS ZOD DE PLATOS. Sustituyen a src/validators/platoValidator.js de P1.
// Las reglas son las mismas que en P1; lo que cambia es que ahora las describe Zod.
// Por defecto, z.object DESCARTA los campos desconocidos: si mandan "id" o "propietario", se ignoran.
const { z } = require('zod');

// Mensaje distinto si el campo falta o si está mal.
const mensaje = (textoSiEstaMal) => ({
  error: (issue) => (issue.input === undefined ? 'Este campo es obligatorio.' : textoSiEstaMal)
});

const MSG_NOMBRE = 'Escribe un nombre de entre 1 y 80 caracteres.';
const MSG_PRECIO = 'El precio debe ser un número entre 0,01 y 100, con hasta dos decimales.';

// ¿Tiene como mucho 2 decimales? (igual que en P1)
const tieneDosDecimales = (n) => Math.abs(n * 100 - Math.round(n * 100)) < 1e-8;

// Foto: una de las imágenes de la carta (/images/xxx.jpg) o una URL https.
const imagen = z
  .string(mensaje('La imagen debe ser una ruta /images/... o una URL https.'))
  .trim()
  .max(300, 'La imagen no puede superar los 300 caracteres.')
  .regex(/^(\/images\/[\w-]+\.(jpg|jpeg|png|webp|svg)|https:\/\/\S+)$/i,
    'La imagen debe ser una ruta /images/... o una URL https.');

const campos = {
  nombre: z.string(mensaje(MSG_NOMBRE)).trim().min(1, MSG_NOMBRE).max(80, MSG_NOMBRE),
  precio: z.number(mensaje(MSG_PRECIO)).min(0.01, MSG_PRECIO).max(100, MSG_PRECIO)
    .refine(tieneDosDecimales, MSG_PRECIO),
  disponible: z.boolean(mensaje('La disponibilidad debe ser true o false.')),
  categoria: z.enum(['pizza', 'pasta'], mensaje('Selecciona pizza o pasta.'))
};

// POST y PUT: validación COMPLETA. Los 4 campos son obligatorios; la imagen es opcional
// (si no llega, se guarda null = sin foto propia).
const CUERPO = { error: 'El cuerpo debe ser un objeto JSON.' };

const platoCompletoSchema = z.object({
  ...campos,
  imagen: imagen.nullable().default(null)
}, CUERPO);

// PATCH: validación PARCIAL. Todos opcionales, pero tiene que llegar al menos uno.
const platoParcialSchema = z
  .object({ ...campos, imagen: imagen.nullable() }, CUERPO)
  .partial()
  .refine((datos) => Object.keys(datos).length > 0, {
    message: 'Envía al menos un campo editable.'
  });

// Consulta del listado: GET /platos?search=&categoria=&disponible=&mios=&sort=&order=&page=&limit=
// En la URL todo llega como TEXTO; aquí se convierte ("2" → 2, "true" → true).
// .strict(): un parámetro desconocido → 400 (misma política que en P1).
const filtros = {
  search: z.string().trim().max(80, 'La búsqueda admite hasta 80 caracteres.').optional(),
  categoria: z.enum(['pizza', 'pasta'], 'Valor no permitido: usa pizza o pasta.').optional(),
  disponible: z.enum(['true', 'false'], 'Valor no permitido: usa true o false.')
    .transform((v) => v === 'true').optional(),
  mios: z.enum(['true', 'false'], 'Valor no permitido: usa true o false.')
    .transform((v) => v === 'true').optional()
};

const entero = (min, max, porDefecto, texto) =>
  z.coerce.number(texto).int(texto).min(min, texto).max(max, texto).default(porDefecto);

const listQuerySchema = z.object({
  ...filtros,
  sort: z.enum(['nombre', 'precio', 'creadoEn'], 'Ordena por nombre, precio o creadoEn.').default('nombre'),
  order: z.enum(['asc', 'desc'], 'El orden debe ser asc o desc.').default('asc'),
  page: entero(1, 100000, 1, 'page debe ser un entero mayor o igual que 1.'),
  limit: entero(1, 100, 12, 'limit debe ser un entero entre 1 y 100.')
}).strict();

// /stats acepta los mismos filtros que el listado (pero no orden ni página).
const statsQuerySchema = z.object(filtros).strict();

module.exports = { platoCompletoSchema, platoParcialSchema, listQuerySchema, statsQuerySchema };
