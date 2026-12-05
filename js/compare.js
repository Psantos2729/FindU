// Vista #comparar: 2 o 3 universidades lado a lado, con la mejor de cada fila resaltada.
import { el, aviso } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, leerDecisiones, leerComparar, alternarComparar, MAX_COMPARAR } from './store.js';
import { estimarAdmision } from './admission.js';
import { SELLOS } from './card.js';
import { FILAS } from './compare.rows.js';

/** Índices de las celdas ganadoras; ninguno si hay menos de 2 cifras o todas empatan. */
function mejores(celdas, sentido) {
  const nums = celdas.map((c) => (typeof c.numero === 'number' ? c.numero : null));
  const validos = nums.filter((n) => n !== null);
  if (!sentido || validos.length < 2) return new Set();
  const meta = sentido === 'min' ? Math.min(...validos) : Math.max(...validos);
  if (validos.every((n) => n === meta)) return new Set();
  return new Set(nums.flatMap((n, i) => (n === meta ? [i] : [])));
}

function celda(c, ganadora) {
  return el('td', { class: ganadora ? 'comparar__mejor' : null },
    c.texto ? el('span', { class: 'comparar__valor', text: c.texto })
      : el('span', { class: 'comparar__vacio', text: 'Sin dato' }),
    ganadora && el('span', { class: 'comparar__marca', text: 'Mejor' }),
    c.pie && el('span', { class: 'comparar__pie', text: c.pie }));
}

function tabla(items, ctx, alQuitar) {
  return el('div', { class: 'comparar__marco', tabindex: '0', role: 'region',
    'aria-label': 'Tabla comparativa; desplázate a los lados si no cabe' },
  el('table', { class: 'comparar' },
    el('thead', {}, el('tr', {},
      el('td', {}),
      items.map(({ uni }) => el('th', { scope: 'col' },
        el('span', { class: 'comparar__nombre', text: uni.nombre }),
        el('span', { class: 'comparar__pie', text: `${uni.ciudad}, ${uni.pais}` }),
        el('button', { type: 'button', class: 'comparar__quitar',
          'aria-label': `Quitar ${uni.nombre} del comparador`, onClick: () => alQuitar(uni.id) }, 'Quitar'))))),
    el('tbody', {}, FILAS.map((fila) => {
      const celdas = items.map(({ uni, est }) => fila.celda(uni, { ...ctx, est }));
      const ganan = mejores(celdas, fila.mejor);
      return el('tr', {},
        el('th', { scope: 'row', text: fila.titulo }),
        celdas.map((c, i) => celda(c, ganan.has(i))));
    }))));
}

/** Selector para sumar universidades ya votadas (primero las que gustaron). */
function selectorAgregar(universidades, decisiones, elegidas, alAgregar) {
  const orden = SELLOS.map((s) => s.voto);
  const opciones = universidades
    .filter((u) => decisiones[u.id] && !elegidas.includes(u.id))
    .sort((a, b) => orden.indexOf(decisiones[a.id].voto) - orden.indexOf(decisiones[b.id].voto)
      || a.nombre.localeCompare(b.nombre));
  if (!opciones.length) {
    return el('p', { class: 'nota' }, 'Vota universidades en el ', el('a', { href: '#mazo', text: 'mazo' }),
      ' para poder compararlas.');
  }
  const texto = Object.fromEntries(SELLOS.map((s) => [s.voto, s.texto]));
  const select = el('select', { id: 'comparar-agregar' },
    opciones.map((u) => el('option', { value: u.id, text: `${u.nombre} (${texto[decisiones[u.id].voto]})` })));
  return el('div', { class: 'comparar__agregar filtro' },
    el('label', { for: 'comparar-agregar', text: 'Agregar universidad' }),
    el('div', { class: 'fila-botones' }, select,
      el('button', { type: 'button', class: 'boton', onClick: () => alAgregar(select.value) }, 'Agregar')));
}

export async function montarComparar(contenedor) {
  const { universidades, cambio } = await cargarDatos();
  const perfil = leerPerfil();
  const decisiones = leerDecisiones();
  const cuerpo = el('div', { class: 'comparar__cuerpo' });

  function pintar() {
    const ids = leerComparar().filter((id) => universidades.some((u) => u.id === id));
    const items = ids.map((id) => {
      const uni = universidades.find((u) => u.id === id);
      return { uni, est: estimarAdmision(perfil, uni) };
    });
    const alternar = (id) => {
      if (!alternarComparar(id)) aviso(`Puedes comparar hasta ${MAX_COMPARAR} universidades.`);
      pintar();
    };
    cuerpo.replaceChildren(...[
      items.length < 2 && el('p', { class: 'nota',
        text: items.length ? 'Agrega una universidad más para compararlas.'
          : 'Elige 2 o 3 universidades: aquí abajo o con "Comparar" en tu lista final.' }),
      items.length > 0 && tabla(items, { perfil, cambio }, alternar),
      items.length < MAX_COMPARAR && selectorAgregar(universidades, decisiones, ids, alternar),
      items.length > 1 && el('p', { class: 'nota',
        text: '"Mejor" marca la cifra más favorable de cada fila. El costo total solo compite si incluye vida.' }),
    ].filter(Boolean));
  }

  contenedor.append(el('h1', { text: 'Comparar' }), cuerpo);
  pintar();
  return null;
}
