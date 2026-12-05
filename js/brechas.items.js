// Brechas entre tu perfil y lo que piden las universidades elegidas. Funciones puras, sin DOM.
import { minimoIngles, mismoExamen, normalizarGPA } from './normalize.js';
import { carrerasDeInteres } from './datos.js';
import { IDIOMAS_LOCALES } from './checklist.items.js';
import { costoDe } from './budget.items.js';

const valor = (dato) => (dato && dato.valor !== undefined ? dato.valor : null);

/**
 * Inglés: { tienePuntaje, examen, cumple[], faltan[{uni,minimo,examen}], otros[{uni,texto}], metas[{puntaje,abre}] }.
 * `otros` son las que piden un examen o escala distinta al de tu perfil.
 * `metas`: cada puntaje que aún no alcanzas y cuántas universidades más cumplirías con él.
 */
export function brechaIngles(unis, perfil) {
  const tienePuntaje = typeof perfil?.ingles_puntaje === 'number';
  const r = { tienePuntaje, examen: perfil?.ingles_examen ?? null, cumple: [], faltan: [], otros: [], metas: [] };
  for (const uni of unis) {
    const ing = uni.requisitos?.ingles;
    if (!ing || (typeof ing.minimo !== 'number' && typeof ing.ielts !== 'number')) continue;
    const { examen, minimo, escalaDistinta } = minimoIngles(ing, perfil);
    if (typeof minimo !== 'number') continue;
    if (!tienePuntaje) r.faltan.push({ uni, minimo, examen });
    else if (escalaDistinta || !mismoExamen(perfil.ingles_examen, examen)) r.otros.push({ uni, texto: `${examen} ${minimo}` });
    else if (perfil.ingles_puntaje >= minimo) r.cumple.push(uni);
    else r.faltan.push({ uni, minimo, examen });
  }
  if (tienePuntaje) {
    const puntajes = [...new Set(r.faltan.map((f) => f.minimo))].sort((a, b) => a - b);
    r.metas = puntajes.map((p) => ({ puntaje: p, abre: r.faltan.filter((f) => f.minimo <= p).length }));
  }
  return r;
}

/** SAT: { tieneSAT, piden[{uni,meta,tipo}], bajo[], ok[] }. tipo es 'mínimo' o 'admitidos desde' (percentil 25). */
export function brechaSAT(unis, perfil) {
  const tieneSAT = typeof perfil?.sat === 'number';
  const r = { tieneSAT, piden: [], bajo: [], ok: [] };
  for (const uni of unis) {
    const sat = uni.requisitos?.sat ?? {};
    if (sat.requerido !== true && typeof sat.minimo !== 'number') continue;
    const meta = sat.minimo ?? sat.p25 ?? null;
    const item = { uni, meta, tipo: typeof sat.minimo === 'number' ? 'mínimo' : 'admitidos desde' };
    r.piden.push(item);
    if (tieneSAT && typeof meta === 'number') (perfil.sat >= meta ? r.ok : r.bajo).push(item);
  }
  return r;
}

/** Promedio frente a la referencia publicada: { bajo[{uni,ref,tuyo}], ok[], sinReferencia }. En 0–100. */
export function brechaPromedio(unis, perfil) {
  const tuyo = normalizarGPA(perfil?.promedio, perfil?.escala);
  const r = { bajo: [], ok: [], sinReferencia: 0 };
  for (const uni of unis) {
    const dato = uni.requisitos?.gpa_referencia;
    const ref = dato ? normalizarGPA(valor(dato), dato.escala) : null;
    if (ref === null || tuyo === null) { r.sinReferencia += 1; continue; }
    const item = { uni, ref: Math.round(ref * 100), tuyo: Math.round(tuyo * 100) };
    (tuyo >= ref ? r.ok : r.bajo).push(item);
  }
  return r;
}

/** Idiomas locales que piden tus carreras: [{ idioma, unis[] }], del que más universidades pide al que menos. */
export function brechaIdioma(unis, perfil) {
  const mapa = new Map();
  for (const uni of unis) {
    const textos = carrerasDeInteres(uni, perfil).map((c) => (c.idioma ?? '').toLowerCase());
    for (const idioma of IDIOMAS_LOCALES.filter((i) => textos.some((t) => t.includes(i)))) {
      if (!mapa.has(idioma)) mapa.set(idioma, []);
      mapa.get(idioma).push(uni);
    }
  }
  return [...mapa].map(([idioma, lista]) => ({ idioma, unis: lista })).sort((a, b) => b.unis.length - a.unis.length);
}

/** Presupuesto: universidades cuyo costo anual pasa tu presupuesto, de la más cercana a la más lejana. */
export function brechaPresupuesto(unis, perfil, cambio) {
  return unis.map((u) => costoDe(u, perfil, cambio)).filter((c) => c.estado === 'falta').sort((a, b) => a.falta - b.falta);
}

/** Lista corta de qué hacer primero, de lo que más universidades destraba a lo que menos. */
export function prioridades({ ingles, sat, promedio, idiomas, presupuesto }, total) {
  const lista = [];
  if (!ingles.tienePuntaje && ingles.faltan.length) {
    lista.push({ peso: ingles.faltan.length, texto: `Toma un examen de inglés: lo piden ${ingles.faltan.length} de ${total}.` });
  } else if (ingles.metas.length) {
    const meta = ingles.metas.at(-1);
    lista.push({ peso: meta.abre, texto: `Sube tu ${ingles.examen} a ${meta.puntaje}: cumplirías en ${meta.abre} más.` });
  }
  if (!sat.tieneSAT && sat.piden.length) lista.push({ peso: sat.piden.length, texto: `Toma el SAT: lo piden ${sat.piden.length} de ${total}.` });
  else if (sat.bajo.length) {
    const meta = Math.max(...sat.bajo.map((s) => s.meta));
    lista.push({ peso: sat.bajo.length, texto: `Sube tu SAT a ${meta}: hoy quedas bajo la meta en ${sat.bajo.length}.` });
  }
  if (promedio.bajo.length) lista.push({ peso: promedio.bajo.length, texto: `Cuida tu promedio: está bajo la referencia en ${promedio.bajo.length}.` });
  for (const { idioma, unis } of idiomas) {
    lista.push({ peso: unis.length, texto: `Certifica ${idioma}: lo necesitas en ${unis.length === 1 ? unis[0].nombre : `${unis.length} universidades`}.` });
  }
  if (presupuesto.length) lista.push({ peso: presupuesto.length, texto: `Busca beca o más fondos: ${presupuesto.length} ${presupuesto.length === 1 ? 'pasa' : 'pasan'} tu presupuesto.` });
  return lista.sort((a, b) => b.peso - a.peso).map((p) => p.texto);
}
