// Vista #presupuesto: cuánto cuesta cada universidad que te gustó frente a lo que puedes pagar.
import { el, fmtNumero, fmtFecha } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, guardarPerfil, leerDecisiones } from './store.js';
import { costosOrdenados } from './budget.items.js';

const usd = (n) => `US$ ${fmtNumero(n)}`;

const ESTADOS = {
  alcanza: () => 'Alcanza',
  falta: (c) => `Faltan ${usd(c.falta)} al año`,
  completo: () => 'Pon tu presupuesto arriba',
  incompleto: () => 'Sin costo de vida',
  'sin-dato': () => 'Sin dato de matrícula',
};

/** Barra del costo anual con una marca donde está tu presupuesto. */
function barra(c, tope, presupuesto) {
  if (c.anual === null || !tope) return null;
  const pct = (n) => `${Math.min(100, (n / tope) * 100).toFixed(1)}%`;
  return el('div', { class: 'gasto__barra', 'aria-hidden': 'true' },
    el('span', { class: 'gasto__matricula', style: `width:${pct(c.matricula)}` }),
    c.vida !== null && el('span', { class: 'gasto__vida', style: `width:${pct(c.vida)}` }),
    presupuesto ? el('span', { class: 'gasto__tope', style: `left:${pct(presupuesto)}` }) : null);
}

function detalle(c) {
  if (c.anual === null) return c.uni.sin_dato?.costo_anual ?? 'La universidad no publica la matrícula internacional.';
  const partes = [`${c.desde ? 'desde ' : ''}${usd(c.anual)} al año`,
    c.vida !== null ? `(matrícula ${usd(c.matricula)} + vida ${usd(c.vida)})` : '(solo matrícula)'];
  if (c.anios) partes.push(`· carrera de ${c.anios} años: ${c.desde ? 'desde ' : ''}${usd(c.anual * c.anios)}`);
  return partes.join(' ');
}

function fila(c, tope, presupuesto) {
  return el('li', { class: `gasto gasto--${c.estado}` },
    el('div', { class: 'gasto__cabeza' },
      el('span', { class: 'gasto__nombre' }, c.uni.nombre,
        el('span', { class: 'nota', text: `${c.uni.ciudad}, ${c.uni.pais}` })),
      el('span', { class: 'gasto__estado', text: ESTADOS[c.estado](c) })),
    barra(c, tope, presupuesto),
    el('p', { class: 'nota', text: detalle(c) }),
    c.becas ? el('p', { class: 'nota' },
      `${c.becas} ${c.becas === 1 ? 'beca posible' : 'becas posibles'}`,
      c.indesgua ? `, ${c.indesgua} vía INDESGUA` : '', '. Pasos en el ',
      el('a', { href: '#checklist', text: 'checklist' }), '.') : null);
}

function resumen(costos, presupuesto) {
  if (!presupuesto) return el('p', { class: 'gasto-resumen', text: 'Escribe tu presupuesto para ver cuáles alcanzan.' });
  const alcanzan = costos.filter((c) => c.estado === 'alcanza').length;
  const faltan = costos.filter((c) => c.estado === 'falta').length;
  return el('p', { class: 'gasto-resumen' },
    el('strong', { text: `${alcanzan} de ${costos.length}` }), ' caben en tu presupuesto.',
    faltan ? ` En ${faltan} necesitarías beca o más fondos.` : '');
}

export async function montarPresupuesto(contenedor) {
  const { universidades, cambio } = await cargarDatos();
  const decisiones = leerDecisiones();
  let perfil = leerPerfil();
  let conNeutrales = false;
  const cuerpo = el('div', { class: 'gasto__cuerpo' });

  function pintar() {
    const votos = conNeutrales ? ['gusta', 'neutral'] : ['gusta'];
    const elegidas = universidades.filter((u) => votos.includes(decisiones[u.id]?.voto));
    if (!elegidas.length) {
      cuerpo.replaceChildren(el('p', { class: 'nota' }, 'Aún no hay universidades que te gustaran. Vota en el ',
        el('a', { href: '#mazo', text: 'mazo' }), ' y vuelve aquí.'));
      return;
    }
    const presupuesto = perfil.presupuesto_usd ?? null;
    const costos = costosOrdenados(elegidas, perfil, cambio);
    const tope = Math.max(presupuesto ?? 0, ...costos.map((c) => c.anual ?? 0));
    cuerpo.replaceChildren(resumen(costos, presupuesto),
      el('ul', { class: 'gastos' }, costos.map((c) => fila(c, tope, presupuesto))));
  }

  const entrada = el('input', { id: 'presupuesto-usd', type: 'number', min: 0, step: 500, inputmode: 'numeric',
    value: perfil.presupuesto_usd ?? '',
    onChange: (e) => {
      const n = e.target.value === '' ? null : Number(e.target.value);
      perfil = { ...perfil, presupuesto_usd: Number.isFinite(n) && n >= 0 ? n : null };
      guardarPerfil(perfil);
      pintar();
    } });

  contenedor.append(
    el('h1', { text: 'Presupuesto' }),
    el('p', { class: 'nota', text: `Costo al año en dólares: matrícula internacional más costo de vida. Sin pasaje, seguro ni visa. Tipo de cambio del ${fmtFecha(cambio?.fecha_tasas)}.` }),
    el('div', { class: 'filtros' },
      el('label', { class: 'filtro', for: 'presupuesto-usd' }, 'Tu presupuesto anual (USD)', entrada),
      el('label', { class: 'filtro filtro--casilla' },
        el('input', { type: 'checkbox', onChange: (e) => { conNeutrales = e.target.checked; pintar(); } }),
        el('span', { text: 'Incluir las neutrales' }))),
    el('p', { class: 'gasto-leyenda', 'aria-hidden': 'true' },
      el('span', { class: 'gasto-leyenda__matricula' }), 'Matrícula ',
      el('span', { class: 'gasto-leyenda__vida' }), 'Vida ',
      el('span', { class: 'gasto-leyenda__tope' }), 'Tu presupuesto'),
    cuerpo);
  pintar();
  return null;
}
