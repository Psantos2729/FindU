// Filas del comparador. Declarativo: agregar una fila = agregar un objeto.
// Cada fila da, por universidad, { texto, pie?, numero? }. Si la fila tiene `mejor`
// ('min' o 'max'), se resalta la universidad con el mejor `numero`.
import { fmtNumero } from './ui.js';
import { valor, costoAnual, aUSD, esAproximado, carrerasDeInteres, razonSinDato } from './datos.js';

const SIN = (razon) => ({ texto: null, pie: razon ?? null });
const aprox = (dato) => (esAproximado(dato) ? '≈ ' : '');

/** "201–250" → 201; 13 → 13; sin dato → null. Sirve para ordenar rankings. */
function posicionNumero(posicion) {
  const n = parseInt(String(posicion ?? '').replace(/[^\d].*$/, ''), 10);
  return Number.isFinite(n) ? n : null;
}

function montoLocal(uni, dato, cambio) {
  const monto = valor(dato);
  if (monto === null) return null;
  const moneda = uni.costo_anual?.moneda ?? '';
  const usd = aUSD(monto, moneda, cambio);
  return {
    texto: `${aprox(dato)}${moneda} ${fmtNumero(monto)}`,
    pie: usd !== null && moneda !== 'USD' ? `≈ USD ${fmtNumero(usd)}` : null,
    usd,
  };
}

function ranking(r, razon) {
  if (!r || r.posicion === null || r.posicion === undefined) return SIN(razon);
  return { texto: `#${r.posicion}`, pie: `${r.sistema} ${r.anio}`, numero: posicionNumero(r.posicion) };
}

function textoIngles(uni) {
  const ing = uni.requisitos?.ingles ?? {};
  const partes = [];
  if (ing.minimo !== null && ing.minimo !== undefined) {
    partes.push(`TOEFL ${ing.minimo}${ing.escala === '1-6' ? ' (escala nueva)' : ''}`);
  } else if (ing.minimo_escala_anterior) partes.push(`TOEFL ${ing.minimo_escala_anterior}`);
  if (ing.ielts) partes.push(`IELTS ${ing.ielts}`);
  if (partes.length) return { texto: partes.join(' · '), pie: ing.aceptados ?? null };
  if (ing.aceptados || ing.examen) return { texto: ing.aceptados ?? ing.examen };
  return SIN(uni.requisitos?.nota ?? 'Sin requisito de inglés publicado');
}

export const FILAS = [
  {
    titulo: 'Tu admisión',
    mejor: 'max',
    celda: (uni, { est }) => (est.sinEstimacion ? { texto: est.etiqueta, numero: null,
        pie: est.sinEstimacion === 'tasa' ? 'No publica tasa de aceptación' : 'Falta tu promedio' }
      : { texto: `${est.etiqueta}, ${est.rango[0]}–${est.rango[1]} %`,
        pie: `Confianza ${est.confianza}`, numero: est.centro }),
  },
  {
    titulo: 'Costo anual total',
    mejor: 'min',
    celda: (uni, { cambio }) => {
      const c = costoAnual(uni);
      const base = c.total ?? c.matricula;
      if (base === null) return SIN(razonSinDato(uni, 'costo_anual'));
      const usd = aUSD(base, c.moneda, cambio);
      return {
        texto: usd !== null ? `USD ${fmtNumero(usd)}` : `${c.moneda} ${fmtNumero(base)}`,
        pie: c.total === null ? 'Solo matrícula; sin costo de vida' : 'Matrícula + vida',
        // Sin costo de vida la cifra no es comparable con las demás: no compite por "mejor".
        numero: c.total !== null ? usd : null,
      };
    },
  },
  {
    titulo: 'Matrícula',
    mejor: 'min',
    celda: (uni, { cambio }) => {
      const m = montoLocal(uni, uni.costo_anual?.matricula, cambio);
      if (!m) return SIN(razonSinDato(uni, 'costo_anual'));
      return { ...m, pie: [m.pie, uni.costo_anual.anio_academico].filter(Boolean).join(', '), numero: m.usd };
    },
  },
  {
    titulo: 'Costo de vida',
    mejor: 'min',
    celda: (uni, { cambio }) => {
      const vida = uni.costo_anual?.vida;
      const m = montoLocal(uni, vida, cambio);
      if (!m) return SIN(razonSinDato(uni, 'costo_anual.vida'));
      const origen = vida.origen === 'pais' ? 'referencia del país' : 'de la universidad';
      return { ...m, pie: [m.pie, origen].filter(Boolean).join(', '), numero: m.usd };
    },
  },
  {
    titulo: 'Aceptación',
    mejor: 'max',
    celda: (uni) => {
      const tasa = valor(uni.aceptacion?.tasa_pct);
      if (tasa === null) return SIN(razonSinDato(uni, 'aceptacion.tasa_pct'));
      return { texto: `${aprox(uni.aceptacion.tasa_pct)}${tasa} %`, pie: uni.aceptacion.ambito, numero: tasa };
    },
  },
  {
    titulo: 'Ranking mundial',
    mejor: 'min',
    celda: (uni) => ranking(uni.rankings?.mundial, razonSinDato(uni, 'rankings.mundial')),
  },
  {
    titulo: 'Ranking en computación',
    mejor: 'min',
    celda: (uni) => ranking(uni.rankings?.especialidad, razonSinDato(uni, 'rankings.especialidad')),
  },
  {
    titulo: 'Carreras para ti',
    celda: (uni, { perfil }) => {
      const carreras = carrerasDeInteres(uni, perfil);
      if (!carreras.length) return SIN('Ninguna coincide con tus intereses');
      return { texto: carreras.map((c) => c.nombre).join(' · '),
        pie: [...new Set(carreras.map((c) => c.idioma).filter(Boolean))].join(', ') || null };
    },
  },
  { titulo: 'Inglés', celda: textoIngles },
  {
    titulo: 'SAT',
    celda: (uni) => {
      const sat = uni.requisitos?.sat ?? {};
      if (sat.minimo) return { texto: `Mínimo ${sat.minimo}` };
      if (sat.p25 && sat.p75) return { texto: `${sat.p25}–${sat.p75}`, pie: 'Rango medio de admitidos' };
      if (sat.requerido === false) return { texto: 'No lo piden' };
      if (sat.requerido === true) return { texto: 'Lo piden', pie: 'Sin puntaje publicado' };
      return SIN('Sin dato');
    },
  },
  {
    titulo: 'Becas',
    mejor: 'max',
    celda: (uni) => {
      const becas = uni.becas ?? [];
      if (!becas.length) return { ...SIN(razonSinDato(uni, 'becas')), numero: 0 };
      const indesgua = becas.filter((b) => b.via_indesgua).length;
      return { texto: becas.map((b) => b.nombre).join(' · '),
        pie: indesgua ? `${indesgua} vía INDESGUA` : null, numero: becas.length };
    },
  },
  {
    titulo: 'Riesgos',
    mejor: 'min',
    celda: (uni) => {
      const riesgos = (uni.alertas ?? []).filter((a) => a.nivel === 'riesgo');
      return riesgos.length
        ? { texto: riesgos.map((a) => a.texto).join(' '), numero: riesgos.length }
        : { texto: 'Ninguno marcado', numero: 0 };
    },
  },
];
