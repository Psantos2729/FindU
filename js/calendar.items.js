// Plazos de las universidades elegidas, ordenados para el calendario. Función pura, sin DOM.
// Las fechas del ciclo anterior (`referencia`) van aparte: no son fechas confirmadas.

const DIA_MS = 86400000;

/** Días enteros de `hoy` a `fecha` (ambas AAAA-MM-DD); negativo si ya pasó. */
export const diasHasta = (fecha, hoy) => Math.round((Date.parse(fecha) - Date.parse(hoy)) / DIA_MS);

/**
 * @returns {{ proximos, vencidos, anteriores, sinPlazo }}
 * proximos: confirmados desde hoy, del más cercano al más lejano.
 * vencidos: confirmados que ya pasaron, del más reciente al más viejo.
 * anteriores: fechas por confirmar (ciclo anterior o sin año en la fuente), ordenadas por el próximo mes y día en que caerían.
 * sinPlazo: universidades sin cierre de solicitud, con la razón si la hay.
 */
export function agruparPlazos(unis, hoy) {
  const items = unis.flatMap((uni) => (uni.plazos ?? []).map((p) => ({ ...p, uni })));
  const confirmados = items.filter((p) => !p.referencia);
  const mesDiaHoy = hoy.slice(5);
  const claveAnual = (p) => `${p.fecha.slice(5) < mesDiaHoy ? 1 : 0}${p.fecha.slice(5)}`;
  return {
    proximos: confirmados.filter((p) => p.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha)),
    vencidos: confirmados.filter((p) => p.fecha < hoy).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    anteriores: items.filter((p) => p.referencia).sort((a, b) => claveAnual(a).localeCompare(claveAnual(b))),
    sinPlazo: unis.filter((u) => !u.plazos?.some((p) => p.tipo === 'solicitud'))
      .map((uni) => ({ uni, razon: uni.sin_dato?.plazos ?? null })),
  };
}

/** Agrupa una lista ya ordenada por mes: [['2027-01', [...]], ...]. */
export function porMes(items) {
  const meses = new Map();
  for (const p of items) {
    const mes = p.fecha.slice(0, 7);
    if (!meses.has(mes)) meses.set(mes, []);
    meses.get(mes).push(p);
  }
  return [...meses];
}
