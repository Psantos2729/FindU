// Cálculo del presupuesto por universidad. Función pura, sin DOM.
// Todo se pasa a USD con data/tipos_cambio.json; lo que no se puede calcular queda en null.
import { costoAnual, aUSD, carrerasDeInteres } from './datos.js';

/**
 * @returns {{ uni, anual, matricula, vida, desde, anios, carrera, falta, estado, becas, indesgua }}
 * anual: matrícula + vida al año en USD (null si falta la matrícula).
 * desde: true si la matrícula es el mínimo de un rango.
 * falta: USD al año que no cubre el presupuesto (0 si alcanza; null sin presupuesto o sin costo).
 * estado: 'alcanza' | 'falta' | 'completo' (sin presupuesto) | 'incompleto' (falta la vida) | 'sin-dato' (falta la matrícula).
 */
export function costoDe(uni, perfil, cambio) {
  const c = costoAnual(uni);
  const rango = uni.costo_anual?.matricula_rango;
  const desde = c.matricula === null && typeof rango?.min === 'number';
  const matricula = aUSD(desde ? rango.min : c.matricula, c.moneda, cambio);
  const vida = aUSD(c.vida, c.moneda, cambio);
  const anual = matricula === null ? null : matricula + (vida ?? 0);
  const carrera = carrerasDeInteres(uni, perfil)[0] ?? null;
  const anios = typeof carrera?.duracion_anios === 'number' ? carrera.duracion_anios : null;
  const presupuesto = typeof perfil?.presupuesto_usd === 'number' ? perfil.presupuesto_usd : null;
  const falta = anual === null || presupuesto === null ? null : Math.max(0, anual - presupuesto);
  let estado = 'sin-dato';
  if (anual !== null && vida === null) estado = 'incompleto';
  else if (anual !== null) estado = falta === null ? 'completo' : falta === 0 ? 'alcanza' : 'falta';
  const becas = uni.becas ?? [];
  return { uni, anual, matricula, vida, desde, anios, carrera, falta, estado,
    becas: becas.length, indesgua: becas.filter((b) => b.via_indesgua).length };
}

const ORDEN = { alcanza: 0, completo: 1, falta: 1, incompleto: 2, 'sin-dato': 3 };

/** Costos de varias universidades: primero las que alcanzan, luego por costo anual. */
export function costosOrdenados(unis, perfil, cambio) {
  return unis.map((u) => costoDe(u, perfil, cambio))
    .sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado] || (a.anual ?? Infinity) - (b.anual ?? Infinity));
}
