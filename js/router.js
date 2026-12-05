// Enrutador por hash (sin hash abre #inicio): #inicio, #perfil, #mazo, #resultados, #comparar, #checklist, #calendario,
// #presupuesto, #becas, #brechas.

const vistas = new Map();
let limpiarAnterior = null;

/** Registra una vista. `montar(contenedor)` puede devolver una función de limpieza. */
export function registrar(ruta, montar) {
  vistas.set(ruta, montar);
}

export function irA(ruta) {
  if (location.hash === `#${ruta}`) mostrar();
  else location.hash = ruta;
}

const ESPERA_AVISO_MS = 250;

function nota(texto) {
  const p = document.createElement('p');
  p.className = 'nota';
  p.setAttribute('role', 'status');
  p.textContent = texto;
  return p;
}

async function mostrar() {
  const ruta = location.hash.slice(1) || 'inicio';
  const montar = vistas.get(ruta) ?? vistas.get('inicio');
  const contenedor = document.getElementById('vista');

  if (limpiarAnterior) limpiarAnterior();
  limpiarAnterior = null;
  // Cada vista monta en su propio lienzo: si cambias de vista antes de que termine de cargar,
  // lo que agregue después cae en un lienzo ya quitado y no se mezcla con la vista nueva.
  const lienzo = document.createElement('div');
  lienzo.style.display = 'contents';
  contenedor.replaceChildren(lienzo);

  for (const enlace of document.querySelectorAll('[data-ruta]')) {
    if (enlace.dataset.ruta === ruta) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }

  const cargando = nota('Cargando…');
  const temporizador = setTimeout(() => lienzo.prepend(cargando), ESPERA_AVISO_MS);
  try {
    const limpiar = (await montar(lienzo)) ?? null;
    if (lienzo.isConnected) limpiarAnterior = limpiar;
    else limpiar?.(); // la vista ya no se ve: suelta sus escuchas de una vez
  } catch (error) {
    console.error(error);
    lienzo.replaceChildren(nota(`No se pudo abrir esta vista: ${error.message}. Recarga la página.`));
  } finally {
    clearTimeout(temporizador);
    cargando.remove();
  }
}

export function iniciar() {
  window.addEventListener('hashchange', mostrar);
  mostrar();
}
