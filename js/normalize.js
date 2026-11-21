// Conversión de notas entre escalas. Sin estado ni DOM.

/**
 * Lleva un promedio a la escala 0–1.
 * Es una regla lineal (92/100 → 0.92; 3.7/4 → 0.925): sirve para comparar a grandes
 * rasgos, no reemplaza la conversión oficial de cada universidad.
 */
export function normalizarGPA(valor, escala) {
  if (typeof valor !== 'number' || typeof escala !== 'number' || escala <= 0) return null;
  return Math.min(1, Math.max(0, valor / escala));
}

/** ¿El examen de inglés del perfil es el mismo que pide la universidad? */
export function mismoExamen(delPerfil, deLaUniversidad) {
  if (!delPerfil || !deLaUniversidad) return false;
  const limpiar = (t) => t.toLowerCase().replace(/[^a-z]/g, '');
  const a = limpiar(delPerfil);
  const b = limpiar(deLaUniversidad);
  return a.startsWith(b) || b.startsWith(a);
}

/**
 * Mínimo de inglés comparable con el perfil: { examen, minimo, escalaDistinta }.
 * `ingles.minimo` es TOEFL iBT; `ingles.ielts` es el mínimo de IELTS si la universidad lo da.
 * TOEFL cambió de escala en 2026 (0–120 a 1–6): se usa el mínimo de la escala del perfil.
 */
export function minimoIngles(ingles, perfil) {
  const ing = ingles ?? {};
  const puntaje = perfil?.ingles_puntaje;
  const esIelts = mismoExamen(perfil?.ingles_examen, 'IELTS');
  if (typeof ing.ielts === 'number' && (esIelts || typeof ing.minimo !== 'number')) {
    return { examen: 'IELTS', minimo: ing.ielts, escalaDistinta: false };
  }
  const examen = ing.examen ?? 'TOEFL iBT';
  let minimo = ing.minimo;
  if (typeof minimo !== 'number' || typeof puntaje !== 'number' || esIelts) {
    return { examen, minimo, escalaDistinta: false };
  }
  const minimoNuevo = ing.escala === '1-6' || minimo <= 6;
  if (minimoNuevo && puntaje > 6) {
    minimo = ing.minimo_escala_anterior ?? minimo;
    return { examen, minimo, escalaDistinta: ing.minimo_escala_anterior == null };
  }
  return { examen, minimo, escalaDistinta: !minimoNuevo && puntaje <= 6 };
}

/** Cuenta líneas no vacías de un texto ("uno por línea"). */
export function contarLineas(texto) {
  return (texto ?? '').split('\n').filter((l) => l.trim()).length;
}
