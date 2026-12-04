// Convierte plazos en un archivo .ics que cualquier calendario (Google, Outlook, Apple) importa.
// Cada plazo es un evento de día completo con un recordatorio una semana antes.

const escapar = (texto) => String(texto ?? '').replace(/[\\,;]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
const fechaICS = (iso) => iso.replaceAll('-', '');

function diaSiguiente(iso) {
  const fecha = new Date(`${iso}T12:00:00Z`);
  fecha.setUTCDate(fecha.getUTCDate() + 1);
  return fecha.toISOString().slice(0, 10);
}

/** @param {object[]} plazos con `uni`, `nombre`, `fecha`, `fuente` */
export function aICS(plazos) {
  const sello = new Date().toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  const eventos = plazos.flatMap((p, i) => [
    'BEGIN:VEVENT',
    `UID:${p.uni.id}-${fechaICS(p.fecha)}-${i}@universidades.local`,
    `DTSTAMP:${sello}`,
    `DTSTART;VALUE=DATE:${fechaICS(p.fecha)}`,
    `DTEND;VALUE=DATE:${fechaICS(diaSiguiente(p.fecha))}`,
    `SUMMARY:${escapar(`${p.uni.nombre}: ${p.nombre}`)}`,
    `DESCRIPTION:${escapar(`Confirma la fecha en la fuente oficial: ${p.fuente}`)}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:-P7D', `DESCRIPTION:${escapar(p.nombre)}`, 'END:VALARM',
    'END:VEVENT',
  ]);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Universidades//Plazos//ES', 'CALSCALE:GREGORIAN',
    ...eventos, 'END:VCALENDAR'].join('\r\n') + '\r\n';
}
