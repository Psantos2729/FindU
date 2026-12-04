// Vista #calendario: plazos de solicitud y becas de las universidades que te gustaron.
import { el, fmtFecha, hoyISO, descargar } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerDecisiones } from './store.js';
import { agruparPlazos, porMes, diasHasta } from './calendar.items.js';
import { aICS } from './calendar.ics.js';

const URGENTE_DIAS = 14;
const TIPOS = { solicitud: 'Solicitud', apertura: 'Abre', beca: 'Beca', documentos: 'Documentos' };

function nombreMes(mes) {
  const texto = new Date(`${mes}-01T12:00:00`).toLocaleDateString('es-GT', { month: 'long', year: 'numeric' });
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

function cuenta(dias) {
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'mañana';
  return dias > 0 ? `en ${dias} días` : `hace ${-dias} días`;
}

function etiquetas(p) {
  return [
    el('span', { class: `plazo__tipo plazo__tipo--${p.tipo}`, text: TIPOS[p.tipo] ?? p.tipo }),
    p.origen === 'pais' && el('span', { class: 'marca', text: 'del país' }),
    p.aproximado && el('span', { class: 'marca', text: '≈ no oficial' }),
  ];
}

function itemPlazo(p, hoy, { conAnio = false } = {}) {
  const dias = diasHasta(p.fecha, hoy);
  const urgente = !p.referencia && dias >= 0 && dias <= URGENTE_DIAS;
  const fecha = new Date(`${p.fecha}T12:00:00`);
  return el('li', { class: `plazo${urgente ? ' plazo--urgente' : ''}` },
    el('time', { class: 'plazo__dia', datetime: p.fecha },
      el('span', { text: fecha.getDate() }),
      el('span', { class: 'plazo__mes', text: fecha.toLocaleDateString('es-GT', { month: 'short' }) })),
    el('div', {},
      el('p', { class: 'plazo__uni' }, p.uni.nombre, ...etiquetas(p)),
      el('p', { class: 'plazo__nombre', text: p.nombre }),
      el('p', { class: 'nota' },
        p.referencia || conAnio ? fmtFecha(p.fecha) : cuenta(dias),
        p.ingreso ? ` · ingreso ${p.ingreso}` : '', ' · ',
        el('a', { href: p.fuente, target: '_blank', rel: 'noopener', text: 'fuente' }))));
}

function proximo(p, hoy) {
  const dias = diasHasta(p.fecha, hoy);
  return el('div', { class: `plazo-proximo${dias <= URGENTE_DIAS ? ' plazo-proximo--urgente' : ''}` },
    el('p', { class: 'plazo-proximo__cuenta', text: `Próximo plazo ${cuenta(dias)}` }),
    el('p', { class: 'plazo-proximo__que', text: `${p.uni.nombre}: ${p.nombre}` }),
    el('p', { class: 'nota', text: fmtFecha(p.fecha) }));
}

function plegable(titulo, explicacion, items, hoy, opciones) {
  if (!items.length) return null;
  return el('details', { class: 'plazos__extra' },
    el('summary', { text: `${titulo} (${items.length})` }),
    el('p', { class: 'nota', text: explicacion }),
    el('ul', { class: 'plazos__lista' }, items.map((p) => itemPlazo(p, hoy, opciones))));
}

function sinPlazo(lista) {
  if (!lista.length) return null;
  return el('details', { class: 'plazos__extra' },
    el('summary', { text: `Sin cierre de solicitud publicado (${lista.length})` }),
    el('ul', { class: 'plazos__sin' }, lista.map(({ uni, razon }) =>
      el('li', {}, el('strong', { text: uni.nombre }), razon ? `: ${razon}` : ''))));
}

function contenido(unis, hoy) {
  const { proximos, vencidos, anteriores, sinPlazo: sin } = agruparPlazos(unis, hoy);
  return [
    proximos[0] && proximo(proximos[0], hoy),
    proximos.length && el('button', { type: 'button', class: 'boton boton--secundario',
      onClick: () => descargar('plazos-universidades.ics', aICS(proximos), 'text/calendar') },
    'Agregar a mi calendario (.ics)'),
    ...porMes(proximos).map(([mes, items]) => el('section', { class: 'plazos__mes' },
      el('h2', { text: nombreMes(mes) }),
      el('ul', { class: 'plazos__lista' }, items.map((p) => itemPlazo(p, hoy))))),
    !proximos.length && el('p', { class: 'nota', text: 'No hay plazos confirmados por venir para estas universidades.' }),
    plegable('Fechas por confirmar', 'Son del ciclo anterior o la fuente no dice el año. Suelen repetirse cerca de la misma fecha: revisa la fuente unos meses antes.', anteriores, hoy),
    plegable('Ya vencidos', 'Plazos de este ciclo que ya pasaron.', vencidos, hoy, { conAnio: true }),
    sinPlazo(sin),
  ].filter(Boolean);
}

export async function montarCalendario(contenedor) {
  const { universidades } = await cargarDatos();
  const decisiones = leerDecisiones();
  const hoy = hoyISO();
  let conNeutrales = false;
  const cuerpo = el('div', { class: 'plazos__cuerpo' });

  function pintar() {
    const votos = conNeutrales ? ['gusta', 'neutral'] : ['gusta'];
    const elegidas = universidades.filter((u) => votos.includes(decisiones[u.id]?.voto));
    cuerpo.replaceChildren(...(elegidas.length ? contenido(elegidas, hoy)
      : [el('p', { class: 'nota' }, 'Aún no hay universidades que te gustaran. Vota en el ',
        el('a', { href: '#mazo', text: 'mazo' }), ' y vuelve aquí.')]));
  }

  contenedor.append(
    el('h1', { text: 'Calendario' }),
    el('p', { class: 'nota',
      text: 'Cierres de solicitud y de becas de las universidades que te gustaron. Las fechas cambian cada año: confírmalas en la fuente.' }),
    el('label', { class: 'filtro filtro--casilla' },
      el('input', { type: 'checkbox', onChange: (e) => { conNeutrales = e.target.checked; pintar(); } }),
      el('span', { text: 'Incluir las neutrales' })),
    cuerpo);
  pintar();
  return null;
}
