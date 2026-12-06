import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { ActivatedRouteSnapshot, RouterStateSnapshot, TitleStrategy } from '@angular/router';

const SITIO = 'Uruguayos en España';
const URL_SITIO = 'https://uruguayosenespanya.com';
const DESCRIPCION_POR_DEFECTO =
  'Uruguayos en España: la comunidad uruguaya en España. Agenda de eventos, mapa de negocios uruguayos, revista y datos sobre la emigración uruguaya.';
/** Imagen para compartir por defecto (plantilla en scripts/imagen-compartir.html) */
export const IMAGEN_COMPARTIR = URL_SITIO + '/assets/img/og-uruguayos-en-espana.jpg';

export interface ExtrasSeo {
  /** URL absoluta de la imagen para compartir; por defecto, IMAGEN_COMPARTIR */
  imagen?: string;
  /** 'article' para las notas; por defecto 'website' */
  tipo?: 'website' | 'article';
}

// Título, descripción, URL canónica y Open Graph de cada página.
// Google ejecuta JavaScript y ve estos valores; WhatsApp o Facebook no: para ellos, cada ruta pública
// se sirve con estas mismas etiquetas ya escritas en el HTML (scripts/paginas-seo.mjs).
@Injectable({ providedIn: 'root' })
export class SeoService {
  private title = inject(Title);
  private meta = inject(Meta);
  private document = inject(DOCUMENT);

  setPagina(titulo: string | undefined, descripcion?: string, noindex = false, extras: ExtrasSeo = {}): void {
    const tituloCompleto = titulo ? `${titulo} | ${SITIO}` : SITIO;
    const desc = descripcion || DESCRIPCION_POR_DEFECTO;
    // Siempre el dominio de producción: staging no se indexa y así no compite con él
    const url = URL_SITIO + this.document.location.pathname;

    this.title.setTitle(tituloCompleto);
    this.meta.updateTag({ name: 'description', content: desc });
    this.meta.updateTag({ property: 'og:title', content: tituloCompleto });
    this.meta.updateTag({ property: 'og:description', content: desc });
    this.meta.updateTag({ property: 'og:url', content: url });
    this.meta.updateTag({ property: 'og:type', content: extras.tipo ?? 'website' });
    this.meta.updateTag({ property: 'og:image', content: extras.imagen ?? IMAGEN_COMPARTIR });
    this.meta.updateTag({ name: 'twitter:title', content: tituloCompleto });
    this.meta.updateTag({ name: 'twitter:description', content: desc });
    this.meta.updateTag({ name: 'twitter:image', content: extras.imagen ?? IMAGEN_COMPARTIR });
    this.meta.updateTag({ name: 'robots', content: noindex ? 'noindex, nofollow' : 'index, follow' });
    this.setCanonical(url);
  }

  private setCanonical(url: string): void {
    let link = this.document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = this.document.createElement('link');
      link.rel = 'canonical';
      this.document.head.appendChild(link);
    }
    link.href = url;
  }
}

// Sustituye a la estrategia de títulos de Angular: además del título, aplica el resto de etiquetas
@Injectable({ providedIn: 'root' })
export class SeoTitleStrategy extends TitleStrategy {
  private seo = inject(SeoService);

  override updateTitle(snapshot: RouterStateSnapshot): void {
    let ruta: ActivatedRouteSnapshot = snapshot.root;
    while (ruta.firstChild) {
      ruta = ruta.firstChild;
    }
    this.seo.setPagina(this.buildTitle(snapshot), ruta.data['description'], !!ruta.data['noindex']);
  }
}
