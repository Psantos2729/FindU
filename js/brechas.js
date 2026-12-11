// Vista #brechas: qué te falta frente a lo que piden las universidades que te gustaron.
import { el, fmtNumero } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, leerDecisiones } from './store.js';
import { brechaIngles, brechaSAT, brechaPromedio, brechaIdioma, brechaPresupuesto, prioridades } from './brechas.items.js';

const nombres = (unis) => unis.map((u) => u.nombre).join(', ');

function bloque(titulo, estado, ...hijos) {
  return el('section', { class: `brecha brecha--${estado}` },
    el('h2', { class: 'brecha__titulo' }, titulo,
      el('span', { class: 'brecha__estado', text: { ok: 'Al día', falta: 'Por mejorar', vacio: 'Sin datos' }[estado] })),
    ...hijos);
}

const lista = (items) => el('ul', { class: 'brecha__lista' }, items.map((t) => el('li', {}, t)));

function seccionIngles(b) {
  if (!b.tienePuntaje && !b.faltan.length) return null;
  if (!b.tienePuntaje) {
    return bloque('Inglés', 'falta', el('p', { text: 'Aún no tienes puntaje en tu perfil. Estos son los mínimos:' }),
      lista(b.faltan.map((f) => `${f.uni.nombre}: ${f.examen} ${f.minimo}`)),
      el('p', {}, el('a', { href: '#perfil', text: 'Agregar tu puntaje' })));
  }
  return bloque('Inglés', b.faltan.length ? 'falta' : 'ok',
    el('p', { text: `Tu ${b.examen} (${b.puntaje}) cumple en ${b.cumple.length} de ${b.cumple.length + b.faltan.length} que piden ese examen.` }),
    b.metas.length ? lista(b.metas.map((m) => `Con ${m.puntaje} cumplirías en ${m.abre} más (${nombres(b.faltan.filter((f) => f.minimo <= m.puntaje).map((f) => f.uni))}).`)) : null,
    b.otros.length ? el('p', { class: 'nota', text: `Piden otro examen o escala: ${b.otros.map((o) => `${o.uni.nombre} (${o.texto})`).join('; ')}.` }) : null);
}

function seccionSAT(b, perfil) {
  if (!b.piden.length) return bloque('SAT', 'ok', el('p', { text: 'Ninguna de tus universidades pide SAT.' }));
  if (!b.tieneSAT) {
    return bloque('SAT', 'falta', el('p', { text: `Lo piden ${b.piden.length}. Aún no tienes puntaje en tu perfil.` }),
      lista(b.piden.map((s) => `${s.uni.nombre}${s.meta ? `: ${s.tipo} ${s.meta}` : ''}`)));
  }
  return bloque('SAT', b.bajo.length ? 'falta' : 'ok',
    el('p', { text: `Tu SAT (${perfil.sat}) alcanza la meta en ${b.ok.length} de ${b.piden.length}.` }),
    b.bajo.length ? lista(b.bajo.map((s) => `${s.uni.nombre}: ${s.tipo} ${s.meta} (te faltan ${s.meta - perfil.sat})`)) : null);
}

function seccionPromedio(b, perfil) {
  if (typeof perfil.promedio !== 'number') {
    return bloque('Promedio', 'vacio', el('p', {}, el('a', { href: '#perfil', text: 'Agrega tu promedio' }), ' para compararlo.'));
  }
  const comparadas = b.ok.length + b.bajo.length;
  if (!comparadas) return bloque('Promedio', 'vacio', el('p', { text: 'Ninguna de tus universidades publica un promedio de referencia.' }));
  return bloque('Promedio', b.bajo.length ? 'falta' : 'ok',
    el('p', { text: `Tu promedio está a la altura de la referencia en ${b.ok.length} de ${comparadas}. Comparación en escala 0–100, aproximada.` }),
    b.bajo.length ? lista(b.bajo.map((p) => `${p.uni.nombre}: referencia ${p.ref}, el tuyo ${p.tuyo}`)) : null,
    b.sinReferencia ? el('p', { class: 'nota', text: `${b.sinReferencia} no publican referencia.` }) : null);
}

function seccionIdioma(idiomas) {
  if (!idiomas.length) return bloque('Idioma local', 'ok', el('p', { text: 'Todas tus carreras se enseñan en inglés o español.' }));
  return bloque('Idioma local', 'falta', lista(idiomas.map(({ idioma, unis }) => `Certificar ${idioma}: ${nombres(unis)}`)));
}

function seccionPresupuesto(faltan, perfil) {
  if (typeof perfil.presupuesto_usd !== 'number') {
    return bloque('Presupuesto', 'vacio', el('p', {}, 'Pon tu presupuesto en la pestaña ', el('a', { href: '#presupuesto', text: 'Presupuesto' }), '.'));
  }
  if (!faltan.length) return bloque('Presupuesto', 'ok', el('p', { text: 'Todas las que tienen costo publicado caben en tu presupuesto.' }));
  return bloque('Presupuesto', 'falta', lista(faltan.map((c) => `${c.uni.nombre}: faltan US$ ${fmtNumero(c.falta)} al año`)),
    el('p', {}, 'Revisa las ', el('a', { href: '#becas', text: 'becas' }), ' de cada una.'));
}

export async function montarBrechas(contenedor) {
  const { universidades, cambio } = await cargarDatos();
  const perfil = leerPerfil();
  const decisiones = leerDecisiones();
  let conNeutrales = false;
  const cuerpo = el('div', { class: 'brechas__cuerpo' });

  function pintar() {
    const votos = conNeutrales ? ['gusta', 'neutral'] : ['gusta'];
    const unis = universidades.filter((u) => votos.includes(decisiones[u.id]?.voto));
    if (!unis.length) {
      cuerpo.replaceChildren(el('p', { class: 'nota' }, 'Aún no hay universidades que te gustaran. Vota en el ',
        el('a', { href: '#mazo', text: 'mazo' }), ' y vuelve aquí.'));
      return;
    }
    const b = { ingles: { ...brechaIngles(unis, perfil), puntaje: perfil.ingles_puntaje }, sat: brechaSAT(unis, perfil),
      promedio: brechaPromedio(unis, perfil), idiomas: brechaIdioma(unis, perfil),
      presupuesto: brechaPresupuesto(unis, perfil, cambio) };
    const pasos = prioridades(b, unis.length);
    cuerpo.replaceChildren(
      el('section', { class: 'brechas__prioridades' },
        el('h2', { text: pasos.length ? 'Por dónde empezar' : 'Vas al día' }),
        pasos.length ? el('ol', {}, pasos.map((t) => el('li', { text: t })))
          : el('p', { text: 'Con los datos publicados, tu perfil cumple lo que piden tus universidades.' })),
      ...[seccionIngles(b.ingles), seccionSAT(b.sat, perfil), seccionPromedio(b.promedio, perfil),
        seccionIdioma(b.idiomas), seccionPresupuesto(b.presupuesto, perfil)].filter(Boolean));
  }

  contenedor.append(
    el('h1', { text: 'Brechas' }),
    el('p', { class: 'nota', text: 'Tu perfil frente a lo que publican las universidades que te gustaron. Donde no hay dato publicado, no se compara.' }),
    el('label', { class: 'filtro filtro--casilla' },
      el('input', { type: 'checkbox', onChange: (e) => { conNeutrales = e.target.checked; pintar(); } }),
      el('span', { text: 'Incluir las neutrales' })),
    cuerpo);
  pintar();
  return null;
}
