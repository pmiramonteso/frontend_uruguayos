import { Evento, FechaEvento, TipoEvento } from '../../interface/evento';

// Lógica pura de la agenda según el tipo de evento (probada en agenda.datos.spec.ts).
// Las fechas son textos AAAA-MM-DD, así que se comparan como texto.

export const tipoDe = (e: Evento): TipoEvento => e.tipo ?? 'unico';
export const finDe = (e: Evento): string => (e.fecha_fin || e.fecha).slice(0, 10);

/** Fechas de una gira ordenadas (vacío en los demás tipos). */
export function fechasDe(e: Evento): FechaEvento[] {
  return tipoDe(e) === 'gira'
    ? [...(e.fechas ?? [])].sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? '').localeCompare(b.hora ?? ''))
    : [];
}

/** La próxima fecha de una gira a partir de hoy; si ya terminó, la última. */
export function proximaFecha(e: Evento, hoy: string): FechaEvento | null {
  const fechas = fechasDe(e);
  return fechas.find(f => f.fecha >= hoy) ?? fechas.at(-1) ?? null;
}

/** Cuántas fechas de la gira quedan por delante. */
export function fechasPendientes(e: Evento, hoy: string): number {
  return fechasDe(e).filter(f => f.fecha >= hoy).length;
}

/**
 * Fecha con la que se ordena un evento: la suya en los de fecha única, la próxima en las giras y,
 * en las temporadas ya abiertas, hoy (están «ahora»).
 */
export function fechaReferencia(e: Evento, hoy: string): string {
  switch (tipoDe(e)) {
    case 'gira': return proximaFecha(e, hoy)?.fecha ?? e.fecha.slice(0, 10);
    case 'temporada': return e.fecha.slice(0, 10) <= hoy ? hoy : e.fecha.slice(0, 10);
    default: return e.fecha.slice(0, 10);
  }
}

export interface AgendaClasificada<T extends Evento = Evento> {
  /** Temporadas abiertas hoy, de la que cierra antes a la que cierra después */
  enCurso: T[];
  /** Lo que aún no ha terminado (fechas únicas, giras y temporadas que todavía no han abierto), por fecha */
  proximas: T[];
  /** Lo que ya terminó, del más reciente al más antiguo */
  pasadas: T[];
}

export function clasificar<T extends Evento>(eventos: T[], hoy: string): AgendaClasificada<T> {
  const enCurso: T[] = [];
  const proximas: T[] = [];
  const pasadas: T[] = [];
  for (const e of eventos) {
    if (finDe(e) < hoy) pasadas.push(e);
    else if (tipoDe(e) === 'temporada' && e.fecha.slice(0, 10) <= hoy) enCurso.push(e);
    else proximas.push(e);
  }
  enCurso.sort((a, b) => finDe(a).localeCompare(finDe(b)));
  proximas.sort((a, b) => fechaReferencia(a, hoy).localeCompare(fechaReferencia(b, hoy)));
  pasadas.sort((a, b) => finDe(b).localeCompare(finDe(a)));
  return { enCurso, proximas, pasadas };
}

/** Una entrada del calendario: un día (o intervalo) concreto de un evento. */
export interface Ocurrencia<T extends Evento = Evento> {
  evento: T;
  fecha: string;
  /** Último día, si dura varios (solo en los de fecha única con fecha_fin) */
  fin: string | null;
  hora: string | null;
  titulo: string;
  lugar: string;
}

/**
 * Lo que se pinta en el calendario: los de fecha única en su día (o su intervalo), cada fecha de
 * una gira en su día con la ciudad en el título, y las temporadas no (van aparte, «En curso»).
 */
export function ocurrencias<T extends Evento>(eventos: T[]): Ocurrencia<T>[] {
  const lista: Ocurrencia<T>[] = [];
  for (const e of eventos) {
    const tipo = tipoDe(e);
    if (tipo === 'temporada') continue;
    if (tipo === 'gira') {
      for (const f of fechasDe(e)) {
        const sitio = f.ciudad || f.lugar;
        lista.push({ evento: e, fecha: f.fecha, fin: null, hora: f.hora ?? null, titulo: sitio ? `${e.titulo} · ${sitio}` : e.titulo, lugar: [f.lugar, f.ciudad].filter(Boolean).join(', ') });
      }
      continue;
    }
    const fin = e.fecha_fin && e.fecha_fin.slice(0, 10) !== e.fecha.slice(0, 10) ? e.fecha_fin.slice(0, 10) : null;
    lista.push({ evento: e, fecha: e.fecha.slice(0, 10), fin, hora: e.hora_inicio ?? null, titulo: e.titulo, lugar: e.ubicacion });
  }
  return lista;
}
