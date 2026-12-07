import { Blog } from '../../interface/blog';
import { Evento } from '../../interface/evento';
import { Negocio } from '../../interface/negocio';
import { agendaPortada, entradilla, hoyISO, negociosPorCategoria, nombreCategoria, notasRecientes } from './home.datos';

const nota = (id: number, createdAt?: string, status = true): Blog =>
  ({ id_blog: id, titulo: `Nota ${id}`, contenido: '', categoria: 'General', status, createdAt });

const evento = (titulo: string, fecha: string, fecha_fin?: string): Evento =>
  ({ titulo, fecha, fecha_fin, descripcion: '', hora_inicio: '20:00', entrada: '', ubicacion: '' });

describe('notasRecientes', () => {
  it('ordena de la más reciente a la más antigua y se queda con las 3 primeras', () => {
    const notas = [nota(1, '2025-01-02T10:00:00Z'), nota(2, '2025-03-01T10:00:00Z'), nota(3, '2025-02-01T10:00:00Z'), nota(4, '2024-12-01T10:00:00Z')];
    expect(notasRecientes(notas).map(n => n.id_blog)).toEqual([2, 3, 1]);
  });

  it('deja fuera las notas despublicadas', () => {
    expect(notasRecientes([nota(1, '2025-01-01T00:00:00Z', false), nota(2, '2024-01-01T00:00:00Z')]).map(n => n.id_blog)).toEqual([2]);
  });

  it('sin fecha, la de id más alto va primero', () => {
    expect(notasRecientes([nota(1), nota(5), nota(3)]).map(n => n.id_blog)).toEqual([5, 3, 1]);
  });
});

describe('entradilla', () => {
  it('quita el HTML y decodifica las entidades', () => {
    expect(entradilla('<p>Rafael Barradas (Montevideo, 1890&ndash;1929) fue pintor</p>'))
      .toBe('Rafael Barradas (Montevideo, 1890–1929) fue pintor');
  });

  it('corta en una palabra entera y añade puntos suspensivos', () => {
    const texto = entradilla('<p>uno dos tres cuatro cinco seis</p>', 16);
    expect(texto).toBe('uno dos tres…');
  });
});

describe('hoyISO', () => {
  it('devuelve la fecha local en formato AAAA-MM-DD', () => {
    expect(hoyISO(new Date(2026, 11, 6, 23, 30))).toBe('2026-12-06');
  });
});

describe('agendaPortada', () => {
  const eventos = [
    evento('Pasado', '2025-03-08'),
    evento('Gira en curso', '2026-11-28', '2026-12-10'),
    evento('Lejano', '2027-02-01'),
    evento('Cercano', '2026-12-20'),
  ];

  it('muestra los que no han terminado, del más cercano al más lejano', () => {
    const a = agendaPortada(eventos, '2026-12-06');
    expect(a.proximos).toBe(true);
    expect(a.eventos.map(e => e.titulo)).toEqual(['Gira en curso', 'Cercano', 'Lejano']);
  });

  it('si no hay próximos, muestra los últimos que pasaron', () => {
    const a = agendaPortada(eventos, '2027-06-01');
    expect(a.proximos).toBe(false);
    expect(a.eventos.map(e => e.titulo)).toEqual(['Lejano', 'Cercano', 'Gira en curso', 'Pasado']);
  });

  it('pone primero las temporadas abiertas y ordena las giras por su próxima fecha', () => {
    const expo: Evento = { ...evento('Expo', '2026-10-01', '2027-03-01'), tipo: 'temporada' };
    const gira: Evento = { ...evento('Gira', '2026-11-01', '2027-01-20'), tipo: 'gira', fechas: [
      { fecha: '2026-11-01', lugar: 'A' }, { fecha: '2027-01-20', lugar: 'B' },
    ] };
    const a = agendaPortada([...eventos, expo, gira], '2026-12-06');
    expect(a.eventos.map(e => e.titulo)).toEqual(['Expo', 'Gira en curso', 'Cercano', 'Gira']);
  });
});

describe('negociosPorCategoria', () => {
  it('cuenta por categoría con el plural correcto, de más a menos', () => {
    const n = (categoria: string) => ({ categoria } as Negocio);
    const cuentas = negociosPorCategoria([n('restaurante'), n('panaderia'), n('restaurante'), n('Pizzería')]);
    expect(cuentas).toEqual([
      { numero: 2, texto: 'restaurantes' },
      { numero: 1, texto: 'panadería' },
      { numero: 1, texto: 'pizzería' },
    ]);
  });
});

describe('nombreCategoria', () => {
  it('pone la primera letra en mayúscula y usa «General» si no hay categoría', () => {
    expect(nombreCategoria('biografias')).toBe('Biografias');
    expect(nombreCategoria('Uruguayos por el mundo')).toBe('Uruguayos por el mundo');
    expect(nombreCategoria('')).toBe('General');
    expect(nombreCategoria(undefined)).toBe('General');
  });
});
