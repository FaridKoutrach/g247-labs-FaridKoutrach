// MIDDLEWARE validate: UNO solo para todas las rutas. Recibe un esquema Zod y devuelve un middleware.
//   router.post('/', validate(platoCompletoSchema), controller.create)
//   router.get('/', validate(listQuerySchema, 'query'), controller.list)
// Si los datos no cumplen el esquema → 400 con los errores por campo, y la petición se para aquí.
// Si los cumplen → sustituye req.body (o req.query) por los datos LIMPIOS y sigue.

// Convierte los "issues" de Zod al formato de errores de P1: [{ field, message }].
function aErroresPorCampo(issues) {
  const errores = [];
  for (const issue of issues) {
    if (issue.code === 'unrecognized_keys') {
      // Parámetros de consulta que no existen (?color=rojo)
      for (const clave of issue.keys) {
        errores.push({ field: clave, message: 'Parámetro de consulta desconocido.' });
      }
    } else {
      errores.push({ field: issue.path.join('.') || 'body', message: issue.message });
    }
  }
  return errores;
}

function validate(schema, origen = 'body') {
  return (req, res, next) => {
    const resultado = schema.safeParse(req[origen]); // safeParse no lanza: devuelve success o error
    if (!resultado.success) {
      return res.status(400).json({ errors: aErroresPorCampo(resultado.error.issues) });
    }
    req[origen] = resultado.data; // datos limpios (sin campos desconocidos, recortados, convertidos)
    next();
  };
}

module.exports = { validate };
