# Universidades

App personal para descubrir universidades una carta a la vez y quedarte con una lista final.

## Cómo abrirla

1. Doble clic en `iniciar.bat`.
2. Con internet, guarda en disco las fotos de campus que falten y luego abre el navegador.
3. Llena "Lo básico" de tu perfil y guarda, o toca "Ver sin perfil" para mirar sin estimación de admisión.

Para apagarla, cierra la ventana negra. Necesita Python instalado; nada más.

## Inicio

Al abrir la app (o al tocar "Universidades" arriba) ves la portada: cuántas votaste y te
gustaron, tu próximo plazo, cuántas caben en tu presupuesto, qué mejorar primero, cuánto
llevas del checklist y tus becas. Cada tarjeta lleva a su herramienta.

## Cómo votar

| Voto | Arrastrar | Teclado |
|---|---|---|
| Me gusta | derecha | → |
| Neutral | abajo | ↓ |
| No me gustó | izquierda | ← |
| Deshacer | botón | Z |

Arriba del mazo eliges qué grupo de universidades ver y puedes filtrar por país y costo al año.
En "Todos" salen primero las fichas más completas. Las cartas pueden traer avisos de
"Riesgo" o "Tomar en cuenta", y las cifras con "≈" vienen de fuentes no oficiales.

## Planear

Comparar, Checklist, Calendario, Presupuesto, Becas y Brechas están en el menú "Planear"
de la barra de arriba.

## Comparar

En "Lista final" toca "Comparar" en 2 o 3 universidades y abre la pestaña "Comparar". Las
verás lado a lado: admisión, costo en dólares, rankings, inglés, SAT, becas y riesgos. La
cifra más favorable de cada fila lleva la etiqueta "Mejor".

## Checklist

La pestaña "Checklist" arma, para cada universidad que te gustó, los pasos para aplicar:
examen de inglés o idioma local, SAT, documentos, solicitud, becas y visa. Marca lo que
ya hiciste; la barra muestra cuánto te falta. Los plazos y documentos cambian cada año:
confírmalos siempre en el enlace oficial.

## Calendario

La pestaña "Calendario" junta, mes por mes, los cierres de solicitud y de becas de las
universidades que te gustaron, y marca en rojo lo que vence en dos semanas. "Agregar a mi
calendario" descarga un archivo `.ics` con recordatorio una semana antes de cada fecha.
Las fechas del año pasado o sin año en la fuente se muestran aparte, como "por confirmar".

## Presupuesto

La pestaña "Presupuesto" pasa a dólares el costo anual (matrícula más vida) de cada
universidad que te gustó y lo compara con tu presupuesto anual, que puedes cambiar ahí mismo.
Muestra cuáles alcanzan, cuánto falta al año en las demás, el total de la carrera y cuántas
becas tiene cada una. No incluye pasaje, seguro ni visa.

## Becas

La pestaña "Becas" junta las becas de las universidades que te gustaron (o de todas) y une
las que son el mismo programa de gobierno aunque cada ficha lo llame distinto (CSC, MEXT,
GKS, ICCR…). Cada tarjeta dice qué cubre, cómo se postula, si pasa por INDESGUA y en qué
universidades sirve; las tuyas van resaltadas.

## Brechas

La pestaña "Brechas" compara tu perfil con lo que piden las universidades que te gustaron:
inglés, SAT, promedio, idioma local y presupuesto. Arriba resume por dónde empezar, de lo
que más universidades te abre a lo que menos (por ejemplo, "Sube tu TOEFL a 100: cumplirías
en 3 más"). Solo compara donde hay dato publicado.

## Tus datos

El perfil y los votos se guardan en el navegador. En "Lista final" puedes exportar la
lista a CSV o JSON, y guardar o importar un respaldo para llevarlo a otro dispositivo.

## Agregar universidades

Un tema nuevo es un archivo en `data/packs/` registrado en `data/packs/index.json`.
El esquema está en `data/schema.md` y el procedimiento completo en `CLAUDE.md`.

## Ajustar la estimación de admisión

Los pesos y umbrales están en `config/admission.config.js`. La estimación es orientativa:
compara tu perfil con datos públicos y muestra un rango, nunca un número exacto. Si la universidad no
publica su tasa de aceptación, no muestra porcentaje.

## Revisiones

```
python scripts/check_lines.py
python scripts/validate_pack.py
```

## Créditos

Tipografías Bricolage Grotesque y Atkinson Hyperlegible (licencia SIL OFL, en `assets/fonts/`).
Fotos de Wikimedia Commons con su autor y licencia en cada carta.
