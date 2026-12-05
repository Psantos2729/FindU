// Carga el índice de packs, las universidades y el tipo de cambio. Guarda en memoria.
// Todo se pide en paralelo y cada archivo una sola vez: en serie eran ~250 pedidos y tardaba 20 s en la web.

let cache = null;

async function leerJSON(ruta) {
  const respuesta = await fetch(ruta, { cache: 'no-cache' });
  if (!respuesta.ok) throw new Error(`No se pudo leer ${ruta} (${respuesta.status}).`);
  return respuesta.json();
}

async function cargarTodo() {
  const [indice, cambio] = await Promise.all([
    leerJSON('data/packs/index.json'),
    leerJSON('data/tipos_cambio.json').catch(() => null),
  ]);
  const listas = await Promise.all(indice.packs.map((entrada) => leerJSON(`data/packs/${entrada.archivo}`)));

  // Un pack lista sus universidades como objetos o como rutas dentro de data/; cada ruta se pide una vez.
  const pedidos = new Map();
  for (const pack of listas) {
    for (const item of pack.universidades) {
      if (typeof item === 'string' && !pedidos.has(item)) pedidos.set(item, leerJSON(`data/${item}`));
    }
  }
  const leidas = new Map(await Promise.all([...pedidos].map(async ([ruta, promesa]) => [ruta, await promesa])));

  const universidades = [];
  const porId = new Map();
  const packs = listas.map((pack) => {
    const ids = [];
    for (const item of pack.universidades) {
      const uni = typeof item === 'string' ? leidas.get(item) : item;
      ids.push(uni.id);
      if (porId.has(uni.id)) porId.get(uni.id).packs.push(pack.id); // la misma universidad en varios packs
      else {
        const copia = { ...uni, packs: [pack.id] };
        porId.set(uni.id, copia);
        universidades.push(copia);
      }
    }
    return { id: pack.id, nombre: pack.nombre, descripcion: pack.descripcion ?? '', foco: pack.area_foco ?? null, ids };
  });
  return { packs, universidades, cambio };
}

/**
 * @returns {Promise<{packs:object[], universidades:object[], cambio:object|null}>}
 * Si dos vistas lo piden a la vez, comparten la misma carga. Si falla, la próxima llamada reintenta.
 */
export function cargarDatos() {
  if (!cache) cache = cargarTodo().catch((error) => { cache = null; throw error; });
  return cache;
}
