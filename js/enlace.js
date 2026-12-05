// Pasa tus datos a otro aparato con un enlace. El respaldo va comprimido dentro del enlace, después de "#",
// así que el navegador no lo manda a ningún servidor al abrirlo. Sin servidor ni dependencias.
import { crearRespaldo, restaurarRespaldo } from './store.js';
import { aviso } from './ui.js';

const PREFIJO = '#importar=';

async function comprimir(texto) {
  const flujo = new Blob([texto]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(flujo).arrayBuffer());
  let binario = '';
  for (const b of bytes) binario += String.fromCharCode(b);
  return btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

async function descomprimir(codigo) {
  const binario = atob(codigo.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(binario, (c) => c.charCodeAt(0));
  const flujo = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(flujo).text();
}

/** Enlace a esta misma app con tu perfil, votos, comparador y checklist dentro. */
export async function crearEnlace() {
  return `${location.origin}${location.pathname}${PREFIJO}${await comprimir(JSON.stringify(crearRespaldo()))}`;
}

/** En el teléfono abre el menú de compartir; en la computadora copia el enlace. */
export async function compartirEnlace() {
  const url = await crearEnlace();
  if (navigator.share && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ title: 'Mis universidades', url });
      return;
    } catch (error) {
      if (error.name === 'AbortError') return; // la persona cerró el menú
    }
  }
  await navigator.clipboard.writeText(url);
  aviso('Enlace copiado. Mándatelo y ábrelo en el otro aparato.', 5000);
}

/** Si la página se abrió con un enlace de datos, pregunta y los importa. Devuelve true si importó. */
export async function revisarEnlace() {
  if (!location.hash.startsWith(PREFIJO)) return false;
  const codigo = location.hash.slice(PREFIJO.length);
  // Quita los datos de la barra de direcciones y del historial antes de seguir.
  history.replaceState(null, '', `${location.pathname}${location.search}#inicio`);
  let datos;
  try {
    datos = JSON.parse(await descomprimir(codigo));
  } catch {
    aviso('El enlace está incompleto o dañado. Cópialo entero otra vez.', 6000);
    return false;
  }
  const votos = Object.keys(datos?.decisiones ?? {}).length;
  const pregunta = `Este enlace trae ${datos?.perfil ? 'un perfil y ' : ''}${votos} ${votos === 1 ? 'voto' : 'votos'}.\n`
    + '¿Reemplazar los datos de este aparato con los del enlace?';
  if (!confirm(pregunta)) return false;
  try {
    restaurarRespaldo(datos);
  } catch {
    aviso('El enlace no es de esta app.', 6000);
    return false;
  }
  aviso('Datos importados');
  return true;
}
