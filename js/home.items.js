// Resumen para la pantalla de inicio. Función pura, sin DOM: junta lo que calculan las otras vistas.
import { agruparPlazos, diasHasta } from './calendar.items.js';
import { costosOrdenados } from './budget.items.js';
import { agruparBecas } from './becas.items.js';
import { pasosDe } from './checklist.items.js';
import { brechaIngles, brechaSAT, brechaPromedio, brechaIdioma, brechaPresupuesto, prioridades } from './brechas.items.js';

const PROXIMOS_DIAS = 30;

/**
 * @param {{universidades, cambio, perfil, decisiones, checklist, hoy}} datos
 * @returns {{ votadas, total, gustan, unis, plazo, plazosMes, presupuesto, brecha, brechas, checklist, becas }}
 * `brecha` es la primera prioridad (texto) y `brechas` cuántas hay.
 * Cada parte es null si no aplica (sin universidades elegidas, sin presupuesto, etc.).
 */
export function resumenInicio({ universidades, cambio, perfil, decisiones, checklist, hoy }) {
  const votadas = Object.keys(decisiones).filter((id) => universidades.some((u) => u.id === id)).length;
  const unis = universidades.filter((u) => decisiones[u.id]?.voto === 'gusta');
  const base = { votadas, total: universidades.length, gustan: unis.length, unis };
  if (!unis.length) return { ...base, plazo: null, plazosMes: 0, presupuesto: null, brecha: null, brechas: 0, checklist: null, becas: null };

  // Para la portada importan los cierres; las aperturas solo se ven en el calendario.
  const proximos = agruparPlazos(unis, hoy).proximos.filter((p) => p.tipo !== 'apertura');
  const plazo = proximos[0] ? { ...proximos[0], dias: diasHasta(proximos[0].fecha, hoy) } : null;
  const plazosMes = proximos.filter((p) => diasHasta(p.fecha, hoy) <= PROXIMOS_DIAS).length;

  const costos = costosOrdenados(unis, perfil, cambio);
  const presupuesto = typeof perfil?.presupuesto_usd === 'number'
    ? { alcanzan: costos.filter((c) => c.estado === 'alcanza').length,
      conCosto: costos.filter((c) => ['alcanza', 'falta'].includes(c.estado)).length }
    : null;

  const brechas = { ingles: brechaIngles(unis, perfil), sat: brechaSAT(unis, perfil), promedio: brechaPromedio(unis, perfil),
    idiomas: brechaIdioma(unis, perfil), presupuesto: brechaPresupuesto(unis, perfil, cambio) };
  const pendientes = prioridades(brechas, unis.length);
  const brecha = pendientes[0] ?? null;

  let hechos = 0;
  let pasos = 0;
  for (const uni of unis) {
    const lista = pasosDe(uni, perfil);
    pasos += lista.length;
    hechos += lista.filter((p) => checklist[uni.id]?.[p.id]).length;
  }

  const grupos = agruparBecas(unis);
  return { ...base, plazo, plazosMes, presupuesto, brecha, brechas: pendientes.length,
    checklist: { hechos, pasos }, becas: { programas: grupos.length, indesgua: grupos.filter((g) => g.indesgua).length } };
}
