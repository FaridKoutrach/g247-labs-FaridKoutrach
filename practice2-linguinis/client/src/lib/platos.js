// Utilidades de presentación de los platos.

// Fotos disponibles en client/public/images. El formulario deja elegir una.
export const IMAGENES = [
  { valor: '/images/margherita.jpg', texto: 'Margherita' },
  { valor: '/images/diavola.webp', texto: 'Diavola' },
  { valor: '/images/napolitana.webp', texto: 'Napolitana' },
  { valor: '/images/carbonara.png', texto: 'Carbonara' },
  { valor: '/images/bolognese.jpg', texto: 'Bolognese' },
  { valor: '/images/alfredo.jpg', texto: 'Alfredo' }
];

// LA FOTO DE UN PLATO. En P1 era  fotos[plato.nombre.toLowerCase()]  → al renombrar se perdía.
// Ahora la foto viene GUARDADA en el propio plato (plato.imagen). Si no tiene, la genérica.
export function fotoDe(plato) {
  return plato.imagen || `/images/${plato.categoria}-generica.svg`;
}

const formatoEuros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
export function euros(numero) {
  return formatoEuros.format(numero);
}
