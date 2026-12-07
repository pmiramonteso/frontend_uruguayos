import { pegarFechas } from './pegar-fechas';

describe('pegarFechas', () => {
  it('entiende varios formatos de fecha, hora y separador', () => {
    const { fechas, errores } = pegarFechas([
      '12/03/2027; 21:00; Sala Apolo; Barcelona; https://entradas.example/bcn',
      '2027-03-14 | La Riviera | Madrid',
      '15/3/27\t20.30\tLoco Club\tValencia',
      '',
    ].join('\n'), 2027);
    expect(errores).toEqual([]);
    expect(fechas).toEqual([
      { fecha: '2027-03-12', hora: '21:00', lugar: 'Sala Apolo', ciudad: 'Barcelona', url_entradas: 'https://entradas.example/bcn' },
      { fecha: '2027-03-14', hora: null, lugar: 'La Riviera', ciudad: 'Madrid', url_entradas: null },
      { fecha: '2027-03-15', hora: '20:30', lugar: 'Loco Club', ciudad: 'Valencia', url_entradas: null },
    ]);
  });

  it('sin año usa el indicado y ordena por fecha', () => {
    const { fechas } = pegarFechas('20/5; Sala B\n18/5; Sala A', 2028);
    expect(fechas.map(f => f.fecha)).toEqual(['2028-05-18', '2028-05-20']);
  });

  it('señala las líneas sin fecha válida o sin lugar', () => {
    const { fechas, errores } = pegarFechas('31/02/2027; Sala\nsin fecha; Sala\n10/03/2027; 21:00', 2027);
    expect(fechas).toEqual([]);
    expect(errores.length).toBe(3);
    expect(errores[0]).toContain('Línea 1');
    expect(errores[2]).toContain('falta el lugar');
  });
});
