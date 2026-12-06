/**
 * Los colores que se eligen al crear un evento se guardan con su nombre (pastelBlue...).
 * Aquí se traducen a la paleta de la web para pintarlos; en la base de datos no cambia nada.
 * Lo usan la agenda (calendario) y el panel de eventos.
 */
export interface ColorEvento { fondo: string; texto: string; nombre: string; }

export const COLORES_EVENTO: Record<string, ColorEvento> = {
  pastelYellow: { fondo: 'var(--color-amarillo)', texto: 'var(--color-negro)', nombre: 'Amarillo' },
  pastelOrange: { fondo: 'var(--color-naranja)', texto: 'var(--color-negro)', nombre: 'Naranja' },
  pastelRed: { fondo: 'var(--color-rojo)', texto: 'var(--color-blanco)', nombre: 'Rojo' },
  pastelBlue: { fondo: 'var(--color-azul)', texto: 'var(--color-blanco)', nombre: 'Azul' },
  pastelIndigo: { fondo: 'var(--color-azul)', texto: 'var(--color-blanco)', nombre: 'Azul' },
  pastelGreen: { fondo: 'var(--color-negro)', texto: 'var(--color-blanco)', nombre: 'Negro' },
  pastelVioleta: { fondo: 'var(--color-negro)', texto: 'var(--color-blanco)', nombre: 'Negro' },
};

export const COLOR_POR_DEFECTO = COLORES_EVENTO['pastelBlue'];

export const colorEvento = (clave: string | null | undefined): ColorEvento =>
  COLORES_EVENTO[clave ?? ''] ?? COLOR_POR_DEFECTO;

/** Opciones que ofrece el panel al crear o editar un evento: una por cada color de la paleta. */
export const OPCIONES_COLOR_EVENTO = ['pastelRed', 'pastelYellow', 'pastelBlue', 'pastelOrange', 'pastelGreen'] as const;
