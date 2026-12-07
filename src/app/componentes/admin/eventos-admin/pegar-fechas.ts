import { FechaEvento } from '../../../interface/evento';

// Convierte texto pegado (una fecha por línea) en fechas de una gira. Probado en pegar-fechas.spec.ts.
//
// Cada línea: fecha; hora; lugar; ciudad; enlace de entradas. Separadas por «;», tabulador o « | ».
// La hora y el enlace son opcionales y se reconocen donde estén; lo demás es lugar y luego ciudad.
//   12/03/2027; 21:00; Sala Apolo; Barcelona; https://entradas…
//   2027-03-14 | La Riviera | Madrid
//   15/3/27	20.30	Loco Club	Valencia

export interface ResultadoPegar {
  fechas: FechaEvento[];
  /** Líneas que no se han entendido (número de línea y texto) */
  errores: string[];
}

function leerFecha(t: string, anioPorDefecto: number): string | null {
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (m) return componer(+m[1], +m[2], +m[3]);
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})(?:[/.-](\d{2}|\d{4}))?$/);
  if (m) {
    const anio = m[3] ? (m[3].length === 2 ? 2000 + +m[3] : +m[3]) : anioPorDefecto;
    return componer(anio, +m[2], +m[1]);
  }
  return null;
}

function componer(anio: number, mes: number, dia: number): string | null {
  const d = new Date(Date.UTC(anio, mes - 1, dia));
  if (d.getUTCFullYear() !== anio || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null;
  return `${anio}-${String(mes).padStart(2, '0')}-${String(dia).padStart(2, '0')}`;
}

function leerHora(t: string): string | null {
  const m = t.match(/^(\d{1,2})[:.h](\d{2})(?:\s*h)?$/i);
  if (!m || +m[1] > 23 || +m[2] > 59) return null;
  return `${m[1].padStart(2, '0')}:${m[2]}`;
}

export function pegarFechas(texto: string, anioPorDefecto = new Date().getFullYear()): ResultadoPegar {
  const fechas: FechaEvento[] = [];
  const errores: string[] = [];
  texto.split(/\r?\n/).forEach((linea, i) => {
    if (!linea.trim()) return;
    const partes = linea.split(/\t|;|\s\|\s/).map(p => p.trim()).filter(Boolean);
    let fecha: string | null = null;
    let hora: string | null = null;
    let url: string | null = null;
    const resto: string[] = [];
    for (const p of partes) {
      if (!fecha && (fecha = leerFecha(p, anioPorDefecto))) continue;
      if (!hora && (hora = leerHora(p))) continue;
      if (!url && /^https?:\/\//i.test(p)) { url = p; continue; }
      resto.push(p);
    }
    if (!fecha) {
      errores.push(`Línea ${i + 1}: no se encuentra la fecha («${linea.trim()}»)`);
      return;
    }
    if (!resto[0]) {
      errores.push(`Línea ${i + 1}: falta el lugar («${linea.trim()}»)`);
      return;
    }
    fechas.push({ fecha, hora, lugar: resto[0], ciudad: resto[1] ?? null, url_entradas: url });
  });
  fechas.sort((a, b) => a.fecha.localeCompare(b.fecha));
  return { fechas, errores };
}
