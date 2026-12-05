// Vista #inicio: portada con el resumen de todo y el siguiente paso de cada herramienta.
import { el, fmtFecha, hoyISO } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, leerDecisiones, leerChecklist } from './store.js';
import { resumenInicio } from './home.items.js';

const URGENTE_DIAS = 14;

function tarjeta({ titulo, dato, detalle, enlace, texto, tono = '' }) {
  return el('a', { class: `inicio__tarjeta${tono ? ` inicio__tarjeta--${tono}` : ''}`, href: enlace },
    el('span', { class: 'inicio__titulo', text: titulo }),
    el('span', { class: 'inicio__dato', text: dato }),
    detalle ? el('span', { class: 'inicio__detalle', text: detalle }) : null,
    el('span', { class: 'inicio__ir', text: `${texto} →` }));
}

function cuandoFalta(dias) {
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  return `En ${dias} días`;
}

function tarjetas(r) {
  const lista = [];
  if (r.plazo) {
    lista.push(tarjeta({ titulo: 'Próximo plazo', dato: cuandoFalta(r.plazo.dias),
      detalle: `${r.plazo.uni.nombre}: ${r.plazo.nombre} (${fmtFecha(r.plazo.fecha)}).${r.plazosMes > 1 ? ` ${r.plazosMes} plazos en los próximos 30 días.` : ''}`,
      enlace: '#calendario', texto: 'Ver calendario', tono: r.plazo.dias <= URGENTE_DIAS ? 'urgente' : '' }));
  } else {
    lista.push(tarjeta({ titulo: 'Próximo plazo', dato: 'Sin fechas confirmadas',
      detalle: 'Revisa las fechas por confirmar.', enlace: '#calendario', texto: 'Ver calendario' }));
  }
  if (r.presupuesto && !r.presupuesto.conCosto) {
    lista.push(tarjeta({ titulo: 'Presupuesto', dato: 'Sin costo completo',
      detalle: 'Ninguna de tus universidades publica matrícula y costo de vida a la vez.', enlace: '#presupuesto', texto: 'Ver presupuesto' }));
  } else lista.push(r.presupuesto
    ? tarjeta({ titulo: 'Presupuesto', dato: `${r.presupuesto.alcanzan} de ${r.presupuesto.conCosto} alcanzan`,
      detalle: 'Entre las que tienen costo completo publicado.', enlace: '#presupuesto', texto: 'Ver presupuesto',
      tono: r.presupuesto.alcanzan ? 'bien' : 'aviso' })
    : tarjeta({ titulo: 'Presupuesto', dato: 'Sin presupuesto', detalle: 'Escribe cuánto puedes pagar al año.',
      enlace: '#presupuesto', texto: 'Poner presupuesto' }));
  lista.push(tarjeta({ titulo: 'Qué mejorar primero', dato: r.brecha ? 'Hay brechas' : 'Vas al día',
    detalle: r.brecha ?? 'Tu perfil cumple lo que publican tus universidades.', enlace: '#brechas', texto: 'Ver brechas',
    tono: r.brecha ? 'aviso' : 'bien' }));
  const pct = r.checklist.pasos ? Math.round((r.checklist.hechos / r.checklist.pasos) * 100) : 0;
  lista.push(tarjeta({ titulo: 'Checklist', dato: `${pct} % hecho`,
    detalle: `${r.checklist.hechos} de ${r.checklist.pasos} pasos en tus ${r.gustan} universidades.`,
    enlace: '#checklist', texto: 'Ver pasos' }));
  lista.push(tarjeta({ titulo: 'Becas', dato: `${r.becas.programas} ${r.becas.programas === 1 ? 'programa' : 'programas'}`,
    detalle: r.becas.indesgua ? `${r.becas.indesgua} vía INDESGUA.` : 'Ninguno vía INDESGUA.', enlace: '#becas', texto: 'Ver becas' }));
  return lista;
}

function progreso(r) {
  const pct = r.total ? Math.round((r.votadas / r.total) * 100) : 0;
  return el('section', { class: 'inicio__mazo' },
    el('p', { class: 'inicio__conteo' }, el('strong', { text: `${r.gustan}` }),
      ` ${r.gustan === 1 ? 'universidad te gustó' : 'universidades te gustaron'} · votaste ${r.votadas} de ${r.total}`),
    el('div', { class: 'inicio__barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100,
      'aria-valuenow': pct, 'aria-label': 'Universidades votadas' }, el('span', { style: `width:${pct}%` })),
    el('a', { class: 'boton', href: '#mazo', text: r.votadas < r.total ? 'Seguir votando' : 'Ver el mazo' }),
    r.gustan ? el('a', { class: 'boton boton--secundario', href: '#resultados', text: 'Lista final' }) : null);
}

export async function montarInicio(contenedor) {
  const { universidades, cambio } = await cargarDatos();
  const r = resumenInicio({ universidades, cambio, perfil: leerPerfil(), decisiones: leerDecisiones(),
    checklist: leerChecklist(), hoy: hoyISO() });
  contenedor.append(
    el('h1', { text: 'Inicio' }),
    progreso(r),
    r.gustan ? el('div', { class: 'inicio__tarjetas' }, tarjetas(r))
      : el('p', { class: 'nota', text: 'Cuando marques "Me gusta" en el mazo, aquí verás tu próximo plazo, cuáles caben en tu presupuesto, qué mejorar primero y tus becas.' }));
  return null;
}
