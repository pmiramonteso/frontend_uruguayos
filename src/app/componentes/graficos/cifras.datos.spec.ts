import { Grafico } from '../../interface/grafico';
import {
  aniosConPaises, espanaPorAnio, nacionalidadUltima, paisesDelAnio, puestoEspana, sexoUltimo, totalMundoUltimo,
} from './cifras.datos';

// Muestra con la misma forma que /api/graficos
const datos: Grafico[] = [
  { año: 2000, total_emigrantes_españa: 17700, nacionalidad_extranjera: 5454, nacionalidad_española: 12246 },
  { año: 2009, total_emigrantes_españa: 89540, nacionalidad_extranjera: 62238, nacionalidad_española: 27302 },
  { año: 2022, total_emigrantes_españa: 83601, nacionalidad_extranjera: 38047, nacionalidad_española: 45554 },
  { año: 1990, pais_destino: 'Argentina', total_emigrantes_pais: 136906 },
  { año: 1990, pais_destino: 'España', total_emigrantes_pais: 10922 },
  { año: 2020, pais_destino: 'Argentina', total_emigrantes_pais: 134043, total_emigrantes_mundo: 367060, emigrantes_hombres: 174801, emigrantes_mujeres: 192259 },
  { año: 2020, pais_destino: 'España', total_emigrantes_pais: 81427, emigrantes_hombres: 174801, emigrantes_mujeres: 192259 },
  { año: 2022, pais_destino: 'Argentina', total_emigrantes_pais: 212800, total_emigrantes_mundo: 527462 },
  { año: 2022, pais_destino: 'España', total_emigrantes_pais: 83601 },
  { año: 2022, pais_destino: 'Estados Unidos', total_emigrantes_pais: 69380 },
];

describe('cifras.datos', () => {
  it('une los datos de España de las dos tablas, ordenados por año', () => {
    expect(espanaPorAnio(datos)).toEqual([
      { anio: 1990, valor: 10922 }, { anio: 2000, valor: 17700 }, { anio: 2009, valor: 89540 },
      { anio: 2020, valor: 81427 }, { anio: 2022, valor: 83601 },
    ]);
  });

  it('toma el reparto por nacionalidad más reciente', () => {
    expect(nacionalidadUltima(datos)).toEqual({ anio: 2022, espanola: 45554, extranjera: 38047 });
  });

  it('lista los años con datos por país y ordena los países de más a menos', () => {
    expect(aniosConPaises(datos)).toEqual([1990, 2020, 2022]);
    expect(paisesDelAnio(datos, 2022).map(p => p.nombre)).toEqual(['Argentina', 'España', 'Estados Unidos']);
  });

  it('calcula los totales más recientes y la posición de España', () => {
    expect(totalMundoUltimo(datos)).toEqual({ anio: 2022, valor: 527462 });
    expect(sexoUltimo(datos)).toEqual({ anio: 2020, mujeres: 192259, hombres: 174801 });
    expect(puestoEspana(datos, 2022)).toBe('segundo');
    expect(puestoEspana(datos, 1999)).toBeNull();
  });
});
