import { Blog } from '../../interface/blog';
import { Evento } from '../../interface/evento';
import { Negocio } from '../../interface/negocio';

// Funciones puras que preparan los datos de la API para la portada (probadas en home.datos.spec.ts)

/** Las notas publicadas, de la más reciente a la más antigua. */
export function notasRecientes(blogs: Blog[], cuantas = 3): Blog[] {
  const fecha = (b: Blog) => (b.createdAt ? Date.parse(b.createdAt) : 0);
  return blogs
    .filter(b => b.status !== false)
    .sort((a, b) => fecha(b) - fecha(a) || b.id_blog - a.id_blog)
    .slice(0, cuantas);
}

/** Texto plano del contenido HTML de una nota, cortado en una palabra entera. */
export function entradilla(html: string, maximo = 170): string {
  const texto = textoPlano(html).replace(/\s+/g, ' ').trim();
  if (texto.length <= maximo) return texto;
  const corte = texto.slice(0, maximo);
  return corte.slice(0, corte.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…';
}

function textoPlano(html: string): string {
  if (typeof DOMParser !== 'undefined') {
    return new DOMParser().parseFromString(html, 'text/html').body.textContent ?? '';
  }
  return html.replace(/<[^>]+>/g, ' ');
}

/** 'AAAA-MM-DD' de hoy en hora local (las fechas de los eventos no llevan hora). */
export function hoyISO(ahora = new Date()): string {
  const d = new Date(ahora.getTime() - ahora.getTimezoneOffset() * 60000);
  return d.toISOString().slice(0, 10);
}

export interface AgendaPortada {
  eventos: Evento[];
  /** true: son eventos que aún no han terminado; false: no hay ninguno y se muestran los últimos */
  proximos: boolean;
}

/**
 * Los próximos eventos (los que no han terminado), del más cercano al más lejano.
 * Si no hay ninguno, los últimos que pasaron, del más reciente al más antiguo.
 */
export function agendaPortada(eventos: Evento[], hoy = hoyISO(), cuantos = 4): AgendaPortada {
  const fin = (e: Evento) => (e.fecha_fin || e.fecha).slice(0, 10);
  const proximos = eventos
    .filter(e => fin(e) >= hoy)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  if (proximos.length) {
    return { eventos: proximos.slice(0, cuantos), proximos: true };
  }
  const pasados = [...eventos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  return { eventos: pasados.slice(0, cuantos), proximos: false };
}

const PLURALES: Record<string, [string, string]> = {
  restaurante: ['restaurante', 'restaurantes'],
  panaderia: ['panadería', 'panaderías'],
  pizzeria: ['pizzería', 'pizzerías'],
  tienda: ['tienda', 'tiendas'],
  carniceria: ['carnicería', 'carnicerías'],
};

export interface CuentaCategoria {
  numero: number;
  texto: string;
}

/** Cuántos negocios hay de cada categoría, de la más numerosa a la que menos. */
export function negociosPorCategoria(negocios: Negocio[]): CuentaCategoria[] {
  const cuentas = new Map<string, number>();
  for (const n of negocios) {
    const clave = (n.categoria || 'otros').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    cuentas.set(clave, (cuentas.get(clave) ?? 0) + 1);
  }
  return [...cuentas.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([clave, numero]) => {
      const [uno, varios] = PLURALES[clave] ?? [clave, clave];
      return { numero, texto: numero === 1 ? uno : varios };
    });
}

/** Nombre de categoría para mostrar: con la primera letra en mayúscula («musica» → «Musica»). */
export function nombreCategoria(categoria: string | null | undefined): string {
  const c = (categoria ?? '').trim();
  return c ? c.charAt(0).toLocaleUpperCase('es') + c.slice(1) : 'General';
}
