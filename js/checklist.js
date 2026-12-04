// Vista #checklist: qué falta para aplicar a cada universidad que te gustó.
import { el } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, leerDecisiones, leerChecklist, marcarPaso } from './store.js';
import { pasosDe } from './checklist.items.js';

function enlace(url, texto) {
  return el('a', { href: url, target: '_blank', rel: 'noopener', text: texto });
}

function progreso(hechos, total) {
  const pct = total ? Math.round((hechos / total) * 100) : 0;
  return el('span', { class: 'pasos__progreso' },
    el('span', { class: 'pasos__conteo', text: `${hechos} de ${total}` }),
    el('span', { class: 'pasos__barra', 'aria-hidden': 'true' }, el('span', { style: `width:${pct}%` })));
}

function itemPaso(uni, paso, hecho, alCambiar) {
  const id = `paso-${uni.id}-${paso.id}`.replace(/[^\w-]/g, '_');
  return el('li', { class: `paso${hecho ? ' paso--hecho' : ''}` },
    el('input', { type: 'checkbox', id, checked: hecho,
      onChange: (e) => alCambiar(paso.id, e.target.checked) }),
    el('div', {},
      el('label', { for: id, class: 'paso__titulo' }, paso.titulo,
        paso.marca && el('span', { class: 'marca', text: paso.marca })),
      paso.perfil && el('p', { class: `paso__perfil paso__perfil--${paso.perfil.ok ? 'ok' : 'falta'}`,
        text: `${paso.perfil.ok ? '✓' : '!'} ${paso.perfil.texto}` }),
      paso.detalle && el('p', { class: 'nota', text: paso.detalle }),
      paso.enlace && el('p', {}, enlace(paso.enlace, 'Abrir enlace oficial'))));
}

function seccion(uni, perfil, abierta, alCambiar) {
  const pasos = pasosDe(uni, perfil);
  const marcados = leerChecklist()[uni.id] ?? {};
  const hechos = pasos.filter((p) => marcados[p.id]).length;
  return el('details', { class: 'pasos', open: abierta },
    el('summary', {},
      el('span', { class: 'pasos__nombre' }, uni.nombre,
        el('span', { class: 'nota', text: `${uni.ciudad}, ${uni.pais}` })),
      progreso(hechos, pasos.length)),
    el('ul', { class: 'pasos__lista' },
      pasos.map((p) => itemPaso(uni, p, Boolean(marcados[p.id]), (pasoId, hecho) => alCambiar(uni.id, pasoId, hecho)))));
}

export async function montarChecklist(contenedor) {
  const { universidades } = await cargarDatos();
  const perfil = leerPerfil();
  const decisiones = leerDecisiones();
  let conNeutrales = false;
  const cuerpo = el('div', { class: 'pasos__grupo' });
  const abiertas = new Set();

  function pintar() {
    const votos = conNeutrales ? ['gusta', 'neutral'] : ['gusta'];
    const elegidas = universidades
      .filter((u) => votos.includes(decisiones[u.id]?.voto))
      .sort((a, b) => votos.indexOf(decisiones[a.id].voto) - votos.indexOf(decisiones[b.id].voto)
        || a.nombre.localeCompare(b.nombre));
    if (!elegidas.length) {
      cuerpo.replaceChildren(el('p', { class: 'nota' }, 'Aún no hay universidades que te gustaran. Vota en el ',
        el('a', { href: '#mazo', text: 'mazo' }), ' y vuelve aquí.'));
      return;
    }
    if (!abiertas.size) abiertas.add(elegidas[0].id);
    cuerpo.replaceChildren(...elegidas.map((uni) => {
      const nodo = seccion(uni, perfil, abiertas.has(uni.id), (uniId, pasoId, hecho) => {
        marcarPaso(uniId, pasoId, hecho);
        pintar();
      });
      nodo.addEventListener('toggle', () => (nodo.open ? abiertas.add(uni.id) : abiertas.delete(uni.id)));
      return nodo;
    }));
  }

  contenedor.append(
    el('h1', { text: 'Checklist' }),
    el('p', { class: 'nota',
      text: 'Pasos sacados de los datos de cada universidad. Confirma fechas y documentos en el enlace oficial: cambian cada año.' }),
    el('label', { class: 'filtro filtro--casilla' },
      el('input', { type: 'checkbox', onChange: (e) => { conNeutrales = e.target.checked; pintar(); } }),
      el('span', { text: 'Incluir las neutrales' })),
    cuerpo);
  pintar();
  return null;
}
