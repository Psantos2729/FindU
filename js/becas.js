// Vista #becas: becas de las universidades que te gustaron (o de todas), agrupadas por programa.
import { el } from './ui.js';
import { cargarDatos } from './loader.js';
import { leerPerfil, leerDecisiones } from './store.js';
import { agruparBecas } from './becas.items.js';

const MAX_NOMBRES = 6;

function listaUnis(todas, marcadas) {
  // Las tuyas primero, para que no queden escondidas en "y N más".
  const unis = [...todas].sort((a, b) => marcadas.has(b.id) - marcadas.has(a.id));
  const nombres = unis.slice(0, MAX_NOMBRES).map((u) =>
    el('li', { class: marcadas.has(u.id) ? 'beca__uni beca__uni--tuya' : 'beca__uni', text: u.nombre }));
  if (unis.length > MAX_NOMBRES) nombres.push(el('li', { class: 'beca__uni', text: `y ${unis.length - MAX_NOMBRES} más` }));
  return el('ul', { class: 'beca__unis', 'aria-label': 'Universidades' }, nombres);
}

function tarjeta(g, marcadas) {
  return el('li', { class: 'beca' },
    el('div', { class: 'beca__cabeza' },
      el('h2', { class: 'beca__nombre', text: g.nombre }),
      el('span', { class: 'beca__marcas' },
        g.indesgua && el('span', { class: 'beca__indesgua', text: 'Vía INDESGUA' }),
        el('span', { class: 'marca', text: g.gobierno ? 'Gobierno' : 'Universidad' }))),
    g.cobertura && el('p', {}, el('strong', { text: 'Cubre: ' }), g.cobertura),
    g.convocatoria && el('details', { class: 'beca__convocatoria' },
      el('summary', { text: 'Cómo se postula' }), el('p', { text: g.convocatoria })),
    el('p', { class: 'nota', text: `${g.unis.length === 1 ? 'Sirve en 1 universidad' : `Sirve en ${g.unis.length} universidades`}:` }),
    listaUnis(g.unis, marcadas),
    g.url && el('p', {}, el('a', { href: g.url, target: '_blank', rel: 'noopener', text: 'Convocatoria oficial' })));
}

export async function montarBecas(contenedor) {
  const { universidades } = await cargarDatos();
  const perfil = leerPerfil();
  const decisiones = leerDecisiones();
  const estado = { todas: false, neutrales: false, soloIndesgua: false };
  const cuerpo = el('div', { class: 'becas__cuerpo' });

  function pintar() {
    const votos = estado.neutrales ? ['gusta', 'neutral'] : ['gusta'];
    const marcadas = new Set(universidades.filter((u) => votos.includes(decisiones[u.id]?.voto)).map((u) => u.id));
    const fuente = estado.todas ? universidades : universidades.filter((u) => marcadas.has(u.id));
    if (!fuente.length) {
      cuerpo.replaceChildren(el('p', { class: 'nota' }, 'Aún no hay universidades que te gustaran. Vota en el ',
        el('a', { href: '#mazo', text: 'mazo' }), ' o elige "Todas las universidades".'));
      return;
    }
    let grupos = agruparBecas(fuente);
    const total = grupos.length;
    const conIndesgua = grupos.filter((g) => g.indesgua).length;
    if (estado.soloIndesgua) grupos = grupos.filter((g) => g.indesgua);
    const sinBeca = fuente.filter((u) => !u.becas?.length);
    cuerpo.replaceChildren(
      el('p', { class: 'becas__resumen' },
        el('strong', { text: `${total} ${total === 1 ? 'beca' : 'becas'}` }),
        ` en ${fuente.length} ${fuente.length === 1 ? 'universidad' : 'universidades'}; ${conIndesgua} vía INDESGUA.`),
      grupos.length ? el('ul', { class: 'becas' }, grupos.map((g) => tarjeta(g, marcadas)))
        : el('p', { class: 'nota', text: 'Ninguna beca de estas universidades pasa por INDESGUA.' }),
      sinBeca.length ? el('details', { class: 'plazos__extra' },
        el('summary', { text: `Sin becas registradas (${sinBeca.length})` }),
        el('ul', { class: 'plazos__sin' }, sinBeca.map((u) =>
          el('li', {}, el('strong', { text: u.nombre }), u.sin_dato?.becas ? `: ${u.sin_dato.becas}` : '')))) : null);
  }

  const casilla = (texto, clave) => el('label', { class: 'filtro filtro--casilla' },
    el('input', { type: 'checkbox', onChange: (e) => { estado[clave] = e.target.checked; pintar(); } }),
    el('span', { text: texto }));

  contenedor.append(
    el('h1', { text: 'Becas' }),
    el('p', { class: 'nota', text: 'Becas de gobierno y de cada universidad, agrupadas por programa. INDESGUA es la oficina de Guatemala que coordina las becas de gobierno: postula por ahí cuando aplique.' }),
    perfil?.necesita_beca === false
      ? el('p', { class: 'nota', text: 'En tu perfil dijiste que no necesitas beca; igual te pueden servir.' }) : '',
    el('div', { class: 'filtros' },
      casilla('Todas las universidades', 'todas'),
      casilla('Incluir las neutrales', 'neutrales'),
      casilla('Solo vía INDESGUA', 'soloIndesgua')),
    cuerpo);
  pintar();
  return null;
}
