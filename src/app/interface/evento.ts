/**
 * Tipos de evento:
 *  - 'unico':     una fecha (o un intervalo corto con fecha_fin) en un lugar.
 *  - 'temporada': exposiciones y similares, abiertas semanas o meses (fecha y fecha_fin, horario
 *                 en texto). En la agenda van aparte: no ocupan cada día del calendario.
 *  - 'gira':      varias fechas, cada una con su lugar y ciudad (fechas). fecha, fecha_fin,
 *                 hora_inicio y ubicacion los deduce el backend de esas fechas.
 */
export type TipoEvento = 'unico' | 'temporada' | 'gira';

export interface FechaEvento {
    id_fecha?: number;
    fecha: string;          // AAAA-MM-DD
    hora?: string | null;   // HH:mm
    lugar: string;
    ciudad?: string | null;
    url_entradas?: string | null;
}

export interface Evento {
    id_evento?: number;
    tipo?: TipoEvento;      // los eventos anteriores a los tipos llegan como 'unico'
    titulo: string;
    descripcion: string;
    fecha: string;
    fecha_fin?: string | null,
    hora_inicio?: string | null,
    hora_fin?: string | null,
    horario?: string | null;
    color?: string,
    entrada: string;
    precio?: number;
    ubicacion: string;
    photo?: string;
    fechas?: FechaEvento[];
    createdAt?: string;
    updatedAt?: string;
  }
