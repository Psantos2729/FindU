// Orden y filtros del mazo.
import { el } from './ui.js';
import { valor, costoAnual } from './datos.js';
import { costoDe } from './budget.items.js';

const TOPES_USD = [15000, 25000, 40000, 60000];
// Se conservan al cambiar de vista; se limpian al recargar.
const filtros = { pais: '', tope: '' };

/** Cuántos de los datos clave de la carta tiene la ficha. */
function completitud(uni) {
  const costo = costoAnual(uni);
  const carreras = uni.carreras ?? [];
  return [uni.fotos?.length, costo.matricula !== null, costo.vida !== null, uni.becas?.length,
    carreras.length && !carreras.some((c) => c.nombre.includes('por confirmar')),
    valor(uni.aceptacion?.tasa_pct) !== null].filter(Boolean).length;
}

/** Primero las fichas más completas; en empate se respeta el orden original. */
export const porCompletitud = (unis) => [...unis].sort((a, b) => completitud(b) - completitud(a));

/** Con tope de costo solo pasan las que tienen matrícula y vida: sin dato no se puede asegurar. */
export function filtrar(unis, cambio) {
  return unis.filter((uni) => {
    if (filtros.pais && uni.pais !== filtros.pais) return false;
    if (!filtros.tope) return true;
    const { anual, estado } = costoDe(uni, null, cambio);
    return anual !== null && estado !== 'incompleto' && anual <= Number(filtros.tope);
  });
}

function selector(id, etiqueta, clave, opciones, alCambiar) {
  return el('label', { class: 'filtro', for: id }, el('span', { text: etiqueta }),
    el('select', { id, onChange: (e) => { filtros[clave] = e.target.value; alCambiar(); } },
      opciones.map(([v, t]) => el('option', { value: v, text: t, selected: v === filtros[clave] }))));
}

export function crearFiltros(universidades, alCambiar) {
  const paises = [...new Set(universidades.map((u) => u.pais))].sort((a, b) => a.localeCompare(b, 'es'));
  return el('div', { class: 'filtros' },
    selector('mazo-pais', 'País', 'pais', [['', 'Todos'], ...paises.map((p) => [p, p])], alCambiar),
    selector('mazo-costo', 'Costo al año', 'tope', [['', 'Cualquiera'],
      ...TOPES_USD.map((t) => [String(t), `Hasta USD ${t.toLocaleString('es-GT')}`])], alCambiar));
}
