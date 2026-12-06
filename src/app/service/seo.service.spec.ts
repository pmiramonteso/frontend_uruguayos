import { TestBed } from '@angular/core/testing';
import { Meta, Title } from '@angular/platform-browser';

import { IMAGEN_COMPARTIR, SeoService } from './seo.service';

describe('SeoService', () => {
  let service: SeoService;
  let meta: Meta;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(SeoService);
    meta = TestBed.inject(Meta);
  });

  it('pone título, descripción, Open Graph y canonical de la página', () => {
    service.setPagina('Noticias', 'Las últimas noticias');

    expect(TestBed.inject(Title).getTitle()).toBe('Noticias | Uruguayos en España');
    expect(meta.getTag('name="description"')?.content).toBe('Las últimas noticias');
    expect(meta.getTag('property="og:title"')?.content).toBe('Noticias | Uruguayos en España');
    expect(meta.getTag('name="robots"')?.content).toBe('index, follow');
    const canonical = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    expect(canonical?.href).toMatch(/^https:\/\/uruguayosenespanya\.com\//);
  });

  it('sin título usa el nombre del sitio y la descripción por defecto', () => {
    service.setPagina(undefined);
    expect(TestBed.inject(Title).getTitle()).toBe('Uruguayos en España');
    expect(meta.getTag('name="description"')?.content).toContain('la comunidad uruguaya en España');
  });

  it('usa la imagen para compartir por defecto y el tipo website', () => {
    service.setPagina('Agenda');
    expect(meta.getTag('property="og:image"')?.content).toBe(IMAGEN_COMPARTIR);
    expect(meta.getTag('name="twitter:image"')?.content).toBe(IMAGEN_COMPARTIR);
    expect(meta.getTag('property="og:type"')?.content).toBe('website');
    expect(meta.getTag('name="twitter:title"')?.content).toBe('Agenda | Uruguayos en España');
  });

  it('en una nota pone su imagen y el tipo article', () => {
    service.setPagina('Una nota', 'Resumen', false, { tipo: 'article', imagen: 'https://uruguayosenespanya.com/assets/img/foto.jpg' });
    expect(meta.getTag('property="og:image"')?.content).toBe('https://uruguayosenespanya.com/assets/img/foto.jpg');
    expect(meta.getTag('property="og:type"')?.content).toBe('article');
  });

  it('marca como noindex las páginas privadas', () => {
    service.setPagina('Panel de administración', undefined, true);
    expect(meta.getTag('name="robots"')?.content).toBe('noindex, nofollow');
  });
});
