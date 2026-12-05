// Vista #inicio: portada con el resumen de todo y el siguiente paso de cada herramienta.
// Orden: frase de estado, avance del mazo, el próximo cierre destacado y una tarjeta por herramienta.
import { el, fmtFecha, hoyISO } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, leerDecisiones, leerChecklist } from './store.js';
import { resumenInicio } from './home.items.js';

const URGENTE_DIAS = 14;
const ESTADOS = { bien: 'Bien', aviso: 'Revisar', urgente: 'Urgente' };

const mayuscula = (texto) => texto.charAt(0).toUpperCase() + texto.slice(1);

function cuandoFalta(dias) {
  if (dias === 0) return 'hoy';
  if (dias === 1) return 'mañana';
  return `en ${dias} días`;
}

function barra(pct, nombre) {
  return el('div', { class: 'inicio__barra', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': 100,
    'aria-valuenow': pct, 'aria-label': nombre }, el('span', { style: `width:${pct}%` }));
}

function tarjeta({ titulo, dato, detalle, enlace, texto, tono = '', pct = null }) {
  return el('a', { class: `inicio__tarjeta${tono ? ` inicio__tarjeta--${tono}` : ''}`, href: enlace },
    el('span', { class: 'inicio__titulo' }, titulo,
      tono ? el('span', { class: 'inicio__estado', text: ESTADOS[tono] }) : null),
    el('span', { class: 'inicio__dato', text: dato }),
    pct === null ? null : barra(pct, titulo),
    detalle ? el('span', { class: 'inicio__detalle', text: detalle }) : null,
    el('span', { class: 'inicio__ir', text: `${texto} →` }));
}

function encabezado(r, hoy) {
  const fecha = new Date(`${hoy}T12:00:00`).toLocaleDateString('es-GT', { weekday: 'long', day: 'numeric', month: 'long' });
  let frase = 'Empieza votando en el mazo.';
  if (r.plazo && r.plazo.dias <= URGENTE_DIAS) frase = `Tu próximo cierre es ${cuandoFalta(r.plazo.dias)}.`;
  else if (r.gustan) frase = `Vas con ${r.gustan} ${r.gustan === 1 ? 'universidad' : 'universidades'}.`;
  return el('header', { class: 'inicio__cabeza' },
    el('p', { class: 'inicio__fecha', text: `Inicio · ${mayuscula(fecha)}` }),
    el('h1', { class: 'inicio__frase', text: frase }));
}

function avance(r) {
  const pct = r.total ? Math.round((r.votadas / r.total) * 100) : 0;
  return el('section', { class: 'inicio__avance', 'aria-label': 'Tu avance en el mazo' },
    el('p', { class: 'inicio__cifra' }, el('strong', { text: `${r.gustan}` }),
      el('span', { text: r.gustan === 1 ? 'te gustó' : 'te gustaron' })),
    el('div', { class: 'inicio__votos' },
      el('p', { class: 'inicio__etiqueta', text: `Votaste ${r.votadas} de ${r.total}` }),
      barra(pct, 'Universidades votadas')),
    el('div', { class: 'inicio__acciones' },
      el('a', { class: 'boton', href: '#mazo', text: r.votadas < r.total ? 'Seguir votando' : 'Ver el mazo' }),
      r.gustan ? el('a', { class: 'boton boton--secundario', href: '#resultados', text: 'Lista final' }) : null));
}

function proximoCierre(r) {
  const p = r.plazo;
  if (!p) {
    return el('a', { class: 'inicio__plazo', href: '#calendario' },
      el('div', { class: 'inicio__plazo-texto' },
        el('span', { class: 'inicio__titulo', text: 'Próximo cierre' }),
        el('span', { class: 'inicio__uni', text: 'Sin fechas confirmadas' }),
        el('span', { class: 'inicio__detalle', text: 'Revisa las fechas por confirmar.' }),
        el('span', { class: 'inicio__ir', text: 'Ver calendario →' })));
  }
  const fecha = new Date(`${p.fecha}T12:00:00`);
  const mas = r.plazosMes - 1;
  return el('a', { class: `inicio__plazo${p.dias <= URGENTE_DIAS ? ' inicio__plazo--urgente' : ''}`, href: '#calendario' },
    el('time', { class: 'inicio__sello', datetime: p.fecha, title: fmtFecha(p.fecha) },
      el('span', { class: 'inicio__sello-dia', text: fecha.getDate() }),
      el('span', { class: 'inicio__sello-mes', text: fecha.toLocaleDateString('es-GT', { month: 'short' }).replace('.', '') })),
    el('div', { class: 'inicio__plazo-texto' },
      el('span', { class: 'inicio__titulo', text: `Próximo cierre · ${cuandoFalta(p.dias)}` }),
      el('span', { class: 'inicio__uni', text: p.uni.nombre }),
      el('span', { class: 'inicio__detalle inicio__recorte', text: p.nombre }),
      el('span', { class: 'inicio__ir', text: mas > 0 ? `Ver calendario · ${mas} más en 30 días →` : 'Ver calendario →' })));
}

function presupuesto(r) {
  if (!r.presupuesto) {
    return tarjeta({ titulo: 'Presupuesto', dato: 'Sin presupuesto', detalle: 'Escribe cuánto puedes pagar al año.',
      enlace: '#presupuesto', texto: 'Poner presupuesto' });
  }
  if (!r.presupuesto.conCosto) {
    return tarjeta({ titulo: 'Presupuesto', dato: 'Sin costo completo', enlace: '#presupuesto', texto: 'Ver presupuesto',
      detalle: 'Ninguna de tus universidades publica matrícula y costo de vida a la vez.' });
  }
  const { alcanzan, conCosto } = r.presupuesto;
  return tarjeta({ titulo: 'Presupuesto', dato: `${alcanzan} de ${conCosto} alcanzan`,
    detalle: 'Entre las que tienen costo completo publicado.', enlace: '#presupuesto', texto: 'Ver presupuesto',
    tono: alcanzan * 2 >= conCosto ? 'bien' : 'aviso', pct: Math.round((alcanzan / conCosto) * 100) });
}

function tarjetas(r) {
  const pct = r.checklist.pasos ? Math.round((r.checklist.hechos / r.checklist.pasos) * 100) : 0;
  return [
    presupuesto(r),
    tarjeta({ titulo: 'Qué mejorar', dato: r.brechas ? `${r.brechas} ${r.brechas === 1 ? 'cosa' : 'cosas'} por mejorar` : 'Vas al día',
      detalle: r.brecha ? `Primero: ${r.brecha}` : 'Tu perfil cumple lo que publican tus universidades.',
      enlace: '#brechas', texto: 'Ver brechas', tono: r.brechas ? 'aviso' : 'bien' }),
    tarjeta({ titulo: 'Checklist', dato: `${pct} % hecho`, pct,
      detalle: `${r.checklist.hechos} de ${r.checklist.pasos} pasos en tus ${r.gustan} universidades.`,
      enlace: '#checklist', texto: 'Ver pasos' }),
    tarjeta({ titulo: 'Becas', dato: `${r.becas.programas} ${r.becas.programas === 1 ? 'programa' : 'programas'}`,
      detalle: r.becas.indesgua ? `${r.becas.indesgua} vía INDESGUA.` : 'Ninguno vía INDESGUA.', enlace: '#becas', texto: 'Ver becas' }),
  ];
}

export async function montarInicio(contenedor) {
  const { universidades, cambio } = await cargarDatos();
  const hoy = hoyISO();
  const r = resumenInicio({ universidades, cambio, perfil: leerPerfil(), decisiones: leerDecisiones(),
    checklist: leerChecklist(), hoy });
  contenedor.append(
    encabezado(r, hoy),
    avance(r),
    ...(r.gustan
      ? [proximoCierre(r), el('h2', { class: 'inicio__seccion', text: 'Tu plan' }), el('div', { class: 'inicio__tarjetas' }, tarjetas(r))]
      : [el('p', { class: 'nota', text: 'Cuando marques "Me gusta" en el mazo, aquí verás tu próximo cierre, cuáles caben en tu presupuesto, qué mejorar primero y tus becas.' })]));
  return null;
}
