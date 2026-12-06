import { Negocio } from '../../interface/negocio';
import { ciudadDe, distanciaKm, filtrarNegocios, textoRedSocial } from './mapa.datos';

describe('ciudadDe', () => {
  it('toma la parte con el código postal, sin el código', () => {
    expect(ciudadDe("Carrer del Consell de Cent, 338, L'Eixample, 08009 Barcelona")).toBe('Barcelona');
    expect(ciudadDe('Av. de la Constitució, 30, 32, 08860 Castelldefels, Barcelona')).toBe('Castelldefels');
  });

  it('si el código postal va solo, usa la parte siguiente', () => {
    expect(ciudadDe('Av. Claudio Delgado Díaz, 87, 38632, Santa Cruz de Tenerife')).toBe('Santa Cruz de Tenerife');
  });

  it('sin código postal, la última parte; sin dirección, vacío', () => {
    expect(ciudadDe('Calle Mayor 1, Madrid')).toBe('Madrid');
    expect(ciudadDe(undefined)).toBe('');
  });
});

describe('filtrarNegocios', () => {
  const n = (nombre: string, categoria: string, direccion: string) => ({ nombre, categoria, direccion } as Negocio);
  const negocios = [
    n('Zitarrosa', 'panaderia', '08860 Castelldefels'),
    n('Charrúa', 'restaurante', '28004 Madrid'),
    n('Montevideo', 'restaurante', '08860 Castelldefels'),
  ];

  it('filtra por categoría', () => {
    expect(filtrarNegocios(negocios, 'restaurante', '').map(x => x.nombre)).toEqual(['Charrúa', 'Montevideo']);
  });

  it('busca por nombre o dirección sin tener en cuenta acentos ni mayúsculas', () => {
    expect(filtrarNegocios(negocios, null, 'charrua').map(x => x.nombre)).toEqual(['Charrúa']);
    expect(filtrarNegocios(negocios, 'restaurante', 'castelldefels').map(x => x.nombre)).toEqual(['Montevideo']);
  });
});

describe('distanciaKm', () => {
  it('Barcelona–Madrid ronda los 505 km', () => {
    expect(Math.round(distanciaKm(41.3874, 2.1686, 40.4168, -3.7038))).toBeGreaterThan(495);
    expect(Math.round(distanciaKm(41.3874, 2.1686, 40.4168, -3.7038))).toBeLessThan(515);
  });
});

describe('textoRedSocial', () => {
  it('pone nombre al enlace según el tipo', () => {
    expect(textoRedSocial('instagram')).toBe('Instagram');
    expect(textoRedSocial('pagina_web, instagram')).toBe('Página web');
    expect(textoRedSocial('facebook')).toBe('Facebook');
    expect(textoRedSocial(undefined)).toBe('Página web');
  });
});
