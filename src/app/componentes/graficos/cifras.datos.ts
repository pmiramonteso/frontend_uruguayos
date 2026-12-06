import { Grafico } from '../../interface/grafico';

// Funciones puras que preparan los datos de /api/graficos para la página «En cifras»
// (probadas en cifras.datos.spec.ts). La tabla mezcla filas de tres tipos:
//  - uruguayos en España por año (total_emigrantes_españa y su reparto por nacionalidad),
//  - uruguayos por país de destino y año (pais_destino + total_emigrantes_pais),
//  - totales mundiales por año (total_emigrantes_mundo, emigrantes_hombres/mujeres).

export interface Punto { anio: number; valor: number; }
export interface Pais { nombre: string; valor: number; }

/** Uruguayos residentes en España por año. Si hay dato propio de España, manda sobre el de la tabla por países. */
export function espanaPorAnio(datos: Grafico[]): Punto[] {
  const porAnio = new Map<number, number>();
  for (const d of datos) {
    if (d.pais_destino === 'España' && d.total_emigrantes_pais && !porAnio.has(d.año)) {
      porAnio.set(d.año, d.total_emigrantes_pais);
    }
  }
  for (const d of datos) {
    if (d.total_emigrantes_españa) porAnio.set(d.año, d.total_emigrantes_españa);
  }
  return [...porAnio.entries()].map(([anio, valor]) => ({ anio, valor })).sort((a, b) => a.anio - b.anio);
}

/** El último año con el reparto por nacionalidad (española / extranjera). */
export function nacionalidadUltima(datos: Grafico[]): { anio: number; espanola: number; extranjera: number } | null {
  const filas = datos
    .filter(d => d.nacionalidad_española != null && d.nacionalidad_extranjera != null)
    .sort((a, b) => b.año - a.año);
  const f = filas[0];
  return f ? { anio: f.año, espanola: f.nacionalidad_española!, extranjera: f.nacionalidad_extranjera! } : null;
}

/** Años que tienen datos por país de destino, del más antiguo al más reciente. */
export function aniosConPaises(datos: Grafico[]): number[] {
  return [...new Set(datos.filter(d => d.pais_destino && d.total_emigrantes_pais).map(d => d.año))].sort((a, b) => a - b);
}

/** Los países con más uruguayos en un año, de más a menos. */
export function paisesDelAnio(datos: Grafico[], anio: number, cuantos = 10): Pais[] {
  return datos
    .filter(d => d.año === anio && d.pais_destino && d.total_emigrantes_pais)
    .map(d => ({ nombre: d.pais_destino!, valor: d.total_emigrantes_pais! }))
    .sort((a, b) => b.valor - a.valor)
    .slice(0, cuantos);
}

/** El total de uruguayos en el exterior más reciente. */
export function totalMundoUltimo(datos: Grafico[]): Punto | null {
  const f = datos.filter(d => d.total_emigrantes_mundo).sort((a, b) => b.año - a.año)[0];
  return f ? { anio: f.año, valor: f.total_emigrantes_mundo! } : null;
}

/** El reparto por sexo más reciente. */
export function sexoUltimo(datos: Grafico[]): { anio: number; mujeres: number; hombres: number } | null {
  const f = datos.filter(d => d.emigrantes_mujeres && d.emigrantes_hombres).sort((a, b) => b.año - a.año)[0];
  return f ? { anio: f.año, mujeres: f.emigrantes_mujeres!, hombres: f.emigrantes_hombres! } : null;
}

const ORDINALES = ['', 'primer', 'segundo', 'tercer', 'cuarto', 'quinto', 'sexto', 'séptimo', 'octavo', 'noveno', 'décimo'];

/** «segundo», «tercer»... para la posición de España en el año; null si no aparece. */
export function puestoEspana(datos: Grafico[], anio: number): string | null {
  const i = paisesDelAnio(datos, anio, 50).findIndex(p => p.nombre === 'España');
  return i >= 0 ? (ORDINALES[i + 1] ?? `${i + 1}.º`) : null;
}
