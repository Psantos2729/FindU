// Pasos para aplicar a una universidad, sacados de sus datos. Función pura, sin DOM.
// Cada paso: { id, titulo, detalle?, enlace?, marca?, perfil?: { ok, texto } }.
// `id` es estable para que lo que marques siga marcado aunque cambie el texto.
import { minimoIngles, mismoExamen } from './normalize.js';
import { carrerasDeInteres } from './datos.js';
import { fmtNumero, fmtFecha, hoyISO } from './ui.js';

// Idiomas que, si aparecen en la carrera, piden certificar algo distinto al inglés.
export const IDIOMAS_LOCALES = ['alemán', 'chino', 'francés', 'sueco', 'japonés', 'coreano', 'ruso',
  'portugués', 'italiano', 'danés', 'noruego', 'neerlandés', 'griego', 'catalán', 'finés', 'turco'];

function pasoIngles(uni, perfil) {
  const ing = uni.requisitos?.ingles ?? {};
  const { examen, minimo, escalaDistinta } = minimoIngles(ing, perfil);
  const partes = [];
  if (typeof ing.minimo === 'number') partes.push(`TOEFL iBT ${ing.minimo}${ing.escala === '1-6' ? ' (escala nueva)' : ''}`);
  else if (ing.minimo_escala_anterior) partes.push(`TOEFL iBT ${ing.minimo_escala_anterior}`);
  if (typeof ing.ielts === 'number') partes.push(`IELTS ${ing.ielts}`);
  if (!partes.length && !ing.aceptados) return null;
  let estado;
  if (typeof minimo === 'number' && typeof perfil?.ingles_puntaje === 'number'
      && !escalaDistinta && mismoExamen(perfil.ingles_examen, examen)) {
    estado = perfil.ingles_puntaje >= minimo
      ? { ok: true, texto: `Tu ${examen} (${perfil.ingles_puntaje}) alcanza.` }
      : { ok: false, texto: `Tu ${examen} (${perfil.ingles_puntaje}) no llega a ${minimo}.` };
  }
  return { id: 'ingles', titulo: `Examen de inglés${partes.length ? `: ${partes.join(' o ')}` : ''}`,
    detalle: ing.aceptados && ing.aceptados !== partes.join(', ') ? `Aceptan: ${ing.aceptados}` : null,
    perfil: estado };
}

function pasoIdioma(uni, perfil) {
  const idiomas = carrerasDeInteres(uni, perfil).map((c) => (c.idioma ?? '').toLowerCase());
  const locales = IDIOMAS_LOCALES.filter((i) => idiomas.some((t) => t.includes(i)));
  if (!locales.length) return null;
  return { id: 'idioma', titulo: `Certificar ${locales.join(' o ')}`,
    detalle: 'La carrera se enseña (al menos en parte) en ese idioma. Revisa el nivel que piden en las notas de requisitos.' };
}

function pasoSAT(uni, perfil) {
  const sat = uni.requisitos?.sat ?? {};
  const pide = sat.requerido === true || typeof sat.minimo === 'number';
  if (!pide) return null;
  const meta = sat.minimo ?? sat.p25 ?? null;
  let estado;
  if (typeof meta === 'number' && typeof perfil?.sat === 'number') {
    estado = perfil.sat >= meta
      ? { ok: true, texto: `Tu SAT (${perfil.sat}) alcanza ${meta}.` }
      : { ok: false, texto: `Tu SAT (${perfil.sat}) está bajo ${meta}.` };
  }
  return { id: 'sat', titulo: meta ? `SAT: ${sat.minimo ? `mínimo ${meta}` : `admitidos desde ${meta}`}` : 'SAT',
    perfil: estado };
}

function pasoFondos(uni) {
  const vida = uni.costo_anual?.vida;
  if (!vida?.valor || !/requisito-visa/.test(vida.nota ?? '')) return null;
  return { id: 'fondos', titulo: 'Demostrar fondos para la visa',
    detalle: `Monto de referencia del país: ${uni.costo_anual.moneda} ${fmtNumero(vida.valor)} al año, además de la matrícula.`,
    enlace: vida.fuente };
}

/** Próximo cierre de solicitud confirmado, o el del ciclo anterior como referencia. */
function cierreSolicitud(uni) {
  const hoy = hoyISO();
  const cierres = (uni.plazos ?? []).filter((p) => p.tipo === 'solicitud')
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const prox = cierres.find((p) => !p.referencia && p.fecha >= hoy);
  if (prox) return `Próximo cierre: ${fmtFecha(prox.fecha)} — ${prox.nombre}.`;
  const ref = cierres.find((p) => p.referencia);
  return ref ? `Fecha por confirmar: ${fmtFecha(ref.fecha)} (del ciclo anterior o sin año en la fuente).` : null;
}

/** Pasos de una universidad, en el orden en que suelen hacerse. */
export function pasosDe(uni, perfil) {
  const carrera = carrerasDeInteres(uni, perfil)[0];
  const becas = (uni.becas ?? []).map((b) => ({
    id: `beca:${b.nombre}`,
    titulo: /^beca/i.test(b.nombre) ? `Postular a la ${b.nombre.replace(/^Beca/, 'beca')}` : `Postular a la beca ${b.nombre}`,
    detalle: b.convocatoria ?? b.cobertura ?? null, enlace: b.url ?? null,
    marca: b.via_indesgua ? 'INDESGUA' : null,
  }));
  return [
    pasoIngles(uni, perfil),
    pasoIdioma(uni, perfil),
    pasoSAT(uni, perfil),
    { id: 'notas', titulo: 'Certificado de notas del bachillerato',
      detalle: 'Pregunta si lo piden traducido, apostillado o convertido a su escala.' },
    { id: 'pasaporte', titulo: 'Pasaporte vigente' },
    { id: 'solicitud', titulo: `Enviar la solicitud${carrera ? ` a ${carrera.nombre}` : ''}`,
      detalle: [cierreSolicitud(uni), uni.requisitos?.nota].filter(Boolean).join(' ') || null, enlace: carrera?.url ?? uni.sitio_web ?? null },
    ...becas,
    pasoFondos(uni),
    { id: 'visa', titulo: 'Visa de estudiante (después de ser admitido)' },
  ].filter(Boolean);
}
