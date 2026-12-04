// Becas agrupadas por programa, con las universidades donde aparece cada una. Función pura, sin DOM.

// Programas de gobierno que aparecen con nombres distintos según la ficha.
const PROGRAMAS = [
  { id: 'csc', nombre: 'Beca del Gobierno Chino (CSC)', patron: /\bCSC\b|Chinese Government Scholarship/i },
  { id: 'mext', nombre: 'Beca MEXT del Gobierno de Japón', patron: /\bMEXT\b|Monbukagakusho/i },
  { id: 'gks', nombre: 'Global Korea Scholarship (GKS-U)', patron: /\bGKS\b|Global Korea Scholarship/i },
  { id: 'iccr', nombre: 'Beca ICCR del Gobierno de la India', patron: /\bICCR\b/i },
  { id: 'turkiye', nombre: 'Becas Türkiye Burslari', patron: /T[üu]rkiye Burslar/i },
  { id: 'icdf', nombre: 'Becas MOFA / ICDF de Taiwán', patron: /\bICDF\b|MOFA/i },
  { id: 'taiwan-moe', nombre: 'Taiwan Scholarship (MOE)', patron: /Taiwan Scholarship/i },
  { id: 'rusia', nombre: 'Cuota del Gobierno de Rusia', patron: /Gobierno ruso|Federaci[óo]n de Rusia|Russian Government/i },
];

const programaDe = (nombre) => PROGRAMAS.find((p) => p.patron.test(nombre)) ?? null;

/**
 * @returns {object[]} [{ clave, nombre, gobierno, indesgua, cobertura, convocatoria, url, unis: [uni] }]
 * Ordenadas: primero vía INDESGUA, luego las que sirven en más universidades.
 */
export function agruparBecas(unis) {
  const grupos = new Map();
  for (const uni of unis) {
    for (const b of uni.becas ?? []) {
      const prog = programaDe(b.nombre);
      const clave = prog?.id ?? b.nombre.toLowerCase();
      if (!grupos.has(clave)) {
        grupos.set(clave, { clave, nombre: prog?.nombre ?? b.nombre, gobierno: Boolean(prog) || b.origen === 'pais',
          indesgua: false, cobertura: null, convocatoria: null, url: null, unis: [] });
      }
      const g = grupos.get(clave);
      g.indesgua ||= Boolean(b.via_indesgua);
      // El texto del país es el más completo; si no, se queda el primero que llegue.
      if (!g.url || b.origen === 'pais') Object.assign(g, { cobertura: b.cobertura, convocatoria: b.convocatoria, url: b.url });
      if (!g.unis.includes(uni)) g.unis.push(uni);
    }
  }
  return [...grupos.values()].sort((a, b) => b.indesgua - a.indesgua || b.unis.length - a.unis.length
    || a.nombre.localeCompare(b.nombre));
}
