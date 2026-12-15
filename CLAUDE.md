# Universidades

App local y personal de Paolo para descubrir y filtrar universidades, estilo Tinder.
HTML, CSS y JavaScript vanilla con módulos ES. Sin frameworks, sin build, sin dependencias.

## Reglas del proyecto

- Ningún archivo pasa de 250 líneas; si se acerca a 200, se divide. Una responsabilidad por archivo.
- Interfaz y comentarios en español.
- Nunca inventar cifras: dato sin verificar = `null` más su razón en `sin_dato`.
- Preguntar antes de borrar archivos o agregar dependencias.
- Al terminar cualquier cambio: `python scripts/check_lines.py` y `python scripts/validate_pack.py`.

## Mapa rápido

- `js/main.js` registra vistas; `router.js` cambia entre `#inicio` (portada por defecto), `#perfil`, `#mazo`, `#resultados`, `#comparar`, `#checklist`, `#calendario`, `#presupuesto`, `#becas`, `#brechas`.
- `home.js` (vista) y `home.items.js` (resumen que reúne calendario, presupuesto, brechas, checklist y becas; función pura) hacen la portada.
- `nav.js` abre y cierra el menú "Planear" de la cabecera, que agrupa las herramientas (estilos en `css/nav.css`).
- `store.js` es lo único que toca localStorage. `loader.js` lee `data/`.
- `deck.js` (mazo) usa `card.js`, `card.detail.js`, `gallery.js`, `swipe.js` y `deck.filtros.js` (orden y filtros).
- `admission.js` es una función pura; sus pesos viven en `config/admission.config.js`.
- `results.js` y `export.js` hacen la lista final y los archivos JSON y CSV.
- `enlace.js` pasa los datos a otro aparato con un enlace `#importar=<respaldo comprimido>`; `main.js` lo revisa antes de arrancar.
- `compare.js` (vista) y `compare.rows.js` (filas declarativas) arman el comparador de 2 o 3 universidades.
- `checklist.js` (vista) y `checklist.items.js` (función pura que saca los pasos de los datos) hacen el checklist de aplicación.
- `calendar.js` (vista), `calendar.items.js` (agrupa plazos, función pura) y `calendar.ics.js` (archivo para el calendario) hacen el calendario de plazos.
- `budget.js` (vista) y `budget.items.js` (costo en USD frente a `presupuesto_usd`, función pura) hacen el presupuesto.
- `becas.js` (vista) y `becas.items.js` (agrupa becas por programa, función pura) hacen la vista de becas.
- `brechas.js` (vista) y `brechas.items.js` (compara el perfil con inglés, SAT, promedio, idioma y presupuesto; funciones puras) hacen la vista de brechas.
- `tools/aplicar_extra.py` aplica promedio de referencia y costo de vida propio investigados.
- `tools/aplicar_plazos.py` aplica plazos investigados (`--sumar` en segundas pasadas); los del país viven en `data/paises/<pais>.json`.
- `tools/aplicar_paises.py` copia `data/paises/<pais>.json` (vida de referencia y becas de gobierno) a cada universidad.
- Investigar rápido: `tools/faltantes.py` lista los huecos por ficha (o por `--pack`); luego un ayudante por universidad, en paralelo, con `tools/BRIEF_INVESTIGACION.md`; `tools/aplicar_nuevas.py` vuelca universidades nuevas (o un programa nuevo en una existente). Después, `tools/aplicar_paises.py`.
- Diseño: tokens en `css/tokens.css` (dirección "Escenario": fondo casi negro, un solo naranja `--acento`, títulos en Barlow Condensed en mayúsculas). Texto sobre naranja usa `--sobre-acento`; sobre fotos, `--sobre-foto`.

## Procedimiento: "crea un pack de universidades sobre <tema>"

1. **Definir**: lista de universidades y el programa exacto de cada una. Si Paolo no la dio, proponerla y esperar su visto bueno.
2. **Investigar** cada universidad en fuentes oficiales o de ranking: matrícula internacional y costo de vida (con año), tasa de aceptación, QS/THE/ARWU mundial y por especialidad, requisitos (SAT, inglés, promedio, tipo de admisión), becas y convocatorias (revisar si INDESGUA las coordina). Dos intentos por dato; si no aparece, `null` y razón.
3. **Escribir** un archivo por universidad en `data/universidades/<id>.json` según `data/schema.md`, con `fuente` y `verificado_en` en cada cifra. Si la universidad ya existe, reutilizar su archivo.
4. **Crear el pack** `data/packs/<tema>.json` con `id`, `nombre`, `descripcion`, `area_foco` y las rutas de sus universidades.
5. **Registrar** el pack en `data/packs/index.json`.
6. **Fotos**: elegir de 1 a 4 fotos de Wikimedia Commons con licencia abierta y anotarlas en `fotos` con autor, licencia, `url_origen` y `url_remota`; poner también `fotos_busqueda`. `python scripts/descargar_fotos.py` las guarda en disco. Si no se pudo elegir ninguna, la carta muestra un enlace para verlas.
7. **Alertas**: si una universidad tiene un problema específico, agregarlo en `alertas` como `riesgo` o `tomar-en-cuenta`. Las cifras no oficiales llevan `"aproximado": true`.
8. **Monedas**: si aparece una moneda nueva, agregarla a `data/tipos_cambio.json` con fuente y fecha.
9. **Validar**: `python scripts/validate_pack.py <tema>` y `python scripts/check_lines.py`.
10. **Reportar** a Paolo qué quedó verificado y qué quedó como "Sin dato".
