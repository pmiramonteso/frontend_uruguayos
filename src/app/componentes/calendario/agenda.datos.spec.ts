import { Evento } from '../../interface/evento';
import { clasificar, fechaReferencia, fechasPendientes, ocurrencias, proximaFecha } from './agenda.datos';

const ev = (titulo: string, datos: Partial<Evento>): Evento =>
  ({ titulo, descripcion: '', entrada: 'Gratuito', ubicacion: 'Barcelona', fecha: '2026-12-01', ...datos });

const HOY = '2026-12-07';

const concierto = ev('Concierto', { fecha: '2026-12-20', hora_inicio: '21:00' });
const pasado = ev('Peña pasada', { fecha: '2026-11-15' });
const expoAbierta = ev('Expo abierta', { tipo: 'temporada', fecha: '2026-10-01', fecha_fin: '2027-02-28', horario: 'Mar–Dom' });
const expoCierraAntes = ev('Expo que cierra antes', { tipo: 'temporada', fecha: '2026-11-01', fecha_fin: '2026-12-31' });
const expoFutura = ev('Expo futura', { tipo: 'temporada', fecha: '2027-01-15', fecha_fin: '2027-03-01' });
const gira = ev('Gira', {
  tipo: 'gira', fecha: '2026-12-03', fecha_fin: '2026-12-12',
  fechas: [
    { fecha: '2026-12-12', lugar: 'Sala Apolo', ciudad: 'Barcelona' },
    { fecha: '2026-12-03', lugar: 'La Riviera', ciudad: 'Madrid' },
    { fecha: '2026-12-09', hora: '21:00', lugar: 'Loco Club', ciudad: 'Valencia' },
  ],
});

describe('agenda.datos', () => {
  it('clasifica: temporadas abiertas en curso, lo que viene por su próxima fecha y lo pasado', () => {
    const { enCurso, proximas, pasadas } = clasificar([concierto, pasado, expoAbierta, expoCierraAntes, expoFutura, gira], HOY);
    expect(enCurso.map(e => e.titulo)).toEqual(['Expo que cierra antes', 'Expo abierta']);
    expect(proximas.map(e => e.titulo)).toEqual(['Gira', 'Concierto', 'Expo futura']);
    expect(pasadas.map(e => e.titulo)).toEqual(['Peña pasada']);
  });

  it('una gira que empezó antes de hoy sigue en «próximas» mientras le queden fechas', () => {
    expect(proximaFecha(gira, HOY)?.ciudad).toBe('Valencia');
    expect(fechasPendientes(gira, HOY)).toBe(2);
    expect(fechaReferencia(gira, HOY)).toBe('2026-12-09');
    expect(proximaFecha(gira, '2027-01-01')?.ciudad).toBe('Barcelona');
  });

  it('el calendario lleva cada fecha de la gira en su día y no lleva las temporadas', () => {
    const o = ocurrencias([concierto, expoAbierta, gira]);
    expect(o.map(x => `${x.fecha} ${x.titulo}`)).toEqual([
      '2026-12-20 Concierto',
      '2026-12-03 Gira · Madrid',
      '2026-12-09 Gira · Valencia',
      '2026-12-12 Gira · Barcelona',
    ]);
    expect(o[2].hora).toBe('21:00');
    expect(o[2].lugar).toBe('Loco Club, Valencia');
  });

  it('los eventos antiguos (sin tipo) son de fecha única y conservan su intervalo', () => {
    const antiguo = ev('Antiguo', { fecha: '2026-12-10', fecha_fin: '2026-12-12' });
    expect(ocurrencias([antiguo])[0]).toEqual(expect.objectContaining({ fecha: '2026-12-10', fin: '2026-12-12' }));
  });
});
