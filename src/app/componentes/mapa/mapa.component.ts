/// <reference types="leaflet.markercluster" />
import {
  Component, OnInit, AfterViewInit, OnDestroy, ChangeDetectionStrategy, computed, inject, signal,
} from '@angular/core';
import { Negocio } from '../../interface/negocio';
import { NegociosService } from '../../service/negocios.service';
import { FooterComponent } from '../footer/footer.component';
import { IconoComponent } from '../icono/icono.component';
import { negociosPorCategoria } from '../home/home.datos';
import { ciudadDe, distanciaKm, filtrarNegocios, textoRedSocial } from './mapa.datos';
import type * as Leaflet from 'leaflet';

// Leaflet y leaflet.markercluster solo se descargan al entrar en /mapa (no en el resto de la web).
// El plugin se registra sobre la variable global L, que Leaflet crea al cargarse: hay que usar
// esa misma copia, porque el espacio de nombres ESM es otra instancia y no admite el plugin.
declare const L: typeof Leaflet;

async function cargarLeaflet(): Promise<void> {
  const global = globalThis as any;
  if (global.L?.markerClusterGroup) return;
  const leaflet: any = await import('leaflet');
  global.L = leaflet.default ?? { ...leaflet };
  await import('leaflet.markercluster');
}

/** Categorías con nombre y color de marcador propios; el resto se muestran como restaurante. */
const CATEGORIAS: Record<string, { texto: string; plural: string; color: string }> = {
  restaurante: { texto: 'Restaurante', plural: 'Restaurantes', color: 'rojo' },
  panaderia: { texto: 'Panadería', plural: 'Panaderías', color: 'azul' },
  pizzeria: { texto: 'Pizzería', plural: 'Pizzerías', color: 'amarillo' },
  tienda: { texto: 'Tienda', plural: 'Tiendas', color: 'naranja' },
};
const categoria = (c: string | undefined) => CATEGORIAS[c ?? ''] ?? CATEGORIAS['restaurante'];

export interface NegocioMapa extends Negocio {
  ciudad: string;
}

@Component({
  selector: 'app-mapa',
  imports: [FooterComponent, IconoComponent],
  templateUrl: './mapa.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './mapa.component.scss',
  host: { '(document:keydown.escape)': 'cerrarFicha()' },
})
export class MapaComponent implements OnInit, AfterViewInit, OnDestroy {
  private negociosService = inject(NegociosService);

  private map: Leaflet.Map | null = null;
  private grupo: Leaflet.MarkerClusterGroup | null = null;
  private marcadores = new Map<number, Leaflet.Marker>();
  private marcadorUsuario: Leaflet.Marker | null = null;
  private destruido = false;

  negocios = signal<NegocioMapa[]>([]);
  categoriaActiva = signal<string | null>(null);
  busqueda = signal('');
  seleccionado = signal<NegocioMapa | null>(null);
  centro = signal<{ lat: number; lng: number } | null>(null);
  errorMapa = signal(false);

  cuentas = computed(() => negociosPorCategoria(this.negocios()));

  /** Filtros: «Todos» y una opción por cada categoría que tenga algún negocio. */
  filtros = computed(() => {
    const total = this.negocios().length;
    const presentes = [...new Set(this.negocios().map(n => n.categoria))];
    return [
      { clave: null as string | null, texto: `Todos · ${total}` },
      ...presentes.map(c => ({
        clave: c as string | null,
        texto: `${categoria(c).plural} · ${this.negocios().filter(n => n.categoria === c).length}`,
      })),
    ];
  });

  /** Negocios visibles, ordenados por distancia al centro del mapa. */
  visibles = computed(() => {
    const lista = filtrarNegocios(this.negocios(), this.categoriaActiva(), this.busqueda()) as NegocioMapa[];
    const c = this.centro();
    if (!c) return lista;
    return [...lista].sort((a, b) => this.distancia(a, c) - this.distancia(b, c));
  });

  ngOnInit(): void {
    this.negociosService.obtenerNegocios().subscribe({
      next: negocios => {
        this.negocios.set(negocios.map(n => ({ ...n, ciudad: ciudadDe(n.direccion) })));
        this.pintarMarcadores();
      },
      error: err => console.error('Error al cargar los negocios:', err),
    });
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      await cargarLeaflet();
    } catch (error) {
      console.error('No se ha podido cargar el mapa:', error);
      this.errorMapa.set(true);
      return;
    }
    // Si se ha salido de la página mientras se descargaba, ya no hay donde pintar el mapa
    if (this.destruido) return;
    this.iniciarMapa();
    // Los negocios pueden haber llegado antes que Leaflet: pintarlos ahora
    this.pintarMarcadores();
  }

  ngOnDestroy(): void {
    this.destruido = true;
    this.map?.remove();
  }

  private iniciarMapa(): void {
    this.map = L.map('map', {
      worldCopyJump: false,
      maxBounds: L.latLngBounds(L.latLng(-90, -180), L.latLng(90, 180)),
      minZoom: 3,
      zoomControl: false,
    }).setView([40.4637, -3.7492], 6);

    L.control.zoom({ position: 'topright', zoomInTitle: 'Acercar', zoomOutTitle: 'Alejar' }).addTo(this.map);
    // La web envía «Referrer-Policy: no-referrer», y OpenStreetMap responde 403 a las teselas
    // que llegan sin Referer (su política de uso lo exige). Aquí se envía solo el dominio.
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      referrerPolicy: 'strict-origin-when-cross-origin',
      maxZoom: 19,
      noWrap: true,
      bounds: [[-90, -180], [90, 180]],
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    }).addTo(this.map);

    const actualizarCentro = () => {
      const c = this.map!.getCenter();
      this.centro.set({ lat: c.lat, lng: c.lng });
    };
    this.map.on('moveend', actualizarCentro);
    actualizarCentro();
  }

  private icono(n: Negocio, seleccionado = false): Leaflet.DivIcon {
    const tamano = seleccionado ? 40 : 26;
    return L.divIcon({
      className: '',
      html: `<span class="marcador marcador-${categoria(n.categoria).color}${seleccionado ? ' marcador-activo' : ''}"></span>`,
      iconSize: [tamano, tamano],
      iconAnchor: [tamano / 2, tamano / 2],
    });
  }

  /**
   * Pinta los marcadores de los negocios del filtro actual y encuadra el mapa para que se vean
   * todos (antes el mapa abría centrado en Madrid y, en móvil, Barcelona quedaba fuera).
   */
  pintarMarcadores(encuadrar = true): void {
    if (!this.map) return;
    if (this.grupo) this.map.removeLayer(this.grupo);
    this.marcadores.clear();

    this.grupo = L.markerClusterGroup({
      disableClusteringAtZoom: 15,
      spiderfyOnMaxZoom: true,
      showCoverageOnHover: false,
      maxClusterRadius: 50,
      iconCreateFunction: cluster => L.divIcon({
        className: '',
        html: `<span class="grupo-marcadores">${cluster.getChildCount()}</span>`,
        iconSize: [48, 48],
      }),
    });

    for (const n of filtrarNegocios(this.negocios(), this.categoriaActiva(), this.busqueda()) as NegocioMapa[]) {
      const lat = Number(n.latitud);
      const lng = Number(n.longitud);
      if (!n.latitud || !n.longitud || isNaN(lat) || isNaN(lng)) continue;
      const marcador = L.marker([lat, lng], {
        icon: this.icono(n, this.seleccionado()?.id_negocio === n.id_negocio),
        title: n.nombre,
        alt: n.nombre,
      });
      marcador.on('click', () => this.seleccionar(n, false));
      this.marcadores.set(n.id_negocio, marcador);
      this.grupo.addLayer(marcador);
    }
    this.map.addLayer(this.grupo);

    if (encuadrar && this.marcadores.size) {
      // Canarias queda tan lejos que, si entra en el encuadre, la península se ve diminuta:
      // se encuadran los de la península y Baleares si los hay; si no, todos
      const puntos = [...this.marcadores.values()].map(m => m.getLatLng());
      const peninsula = puntos.filter(p => p.lat > 34);
      this.map.fitBounds(L.latLngBounds(peninsula.length ? peninsula : puntos), { padding: [48, 48], maxZoom: 13 });
    }
  }

  elegirCategoria(clave: string | null): void {
    this.categoriaActiva.set(clave);
    this.pintarMarcadores();
  }

  buscar(texto: string): void {
    this.busqueda.set(texto);
    this.pintarMarcadores();
  }

  /** Selecciona un negocio: resalta su marcador y, si viene de la lista, centra el mapa en él. */
  seleccionar(n: NegocioMapa, centrar = true): void {
    const anterior = this.seleccionado();
    if (anterior) this.marcadores.get(anterior.id_negocio)?.setIcon(this.icono(anterior));
    this.seleccionado.set(n);
    this.marcadores.get(n.id_negocio)?.setIcon(this.icono(n, true));

    if (centrar && this.map && n.latitud && n.longitud) {
      this.map.setView([Number(n.latitud), Number(n.longitud)], 15);
    }
    if (!centrar && typeof document !== 'undefined') {
      document.getElementById(`negocio-${n.id_negocio}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  cerrarFicha(): void {
    const n = this.seleccionado();
    if (n) this.marcadores.get(n.id_negocio)?.setIcon(this.icono(n));
    this.seleccionado.set(null);
  }

  cercaDeMi(): void {
    if (!this.map || !('geolocation' in navigator)) return;
    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        this.map?.setView([latitude, longitude], 11);
        this.marcadorUsuario?.remove();
        this.marcadorUsuario = L.marker([latitude, longitude], {
          icon: L.divIcon({ className: '', html: '<span class="marcador-usuario"></span>', iconSize: [22, 22] }),
          title: 'Tu ubicación',
        }).addTo(this.map!);
      },
      err => console.error('Error al obtener la ubicación:', err),
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 },
    );
  }

  private distancia(n: Negocio, c: { lat: number; lng: number }): number {
    return n.latitud && n.longitud ? distanciaKm(c.lat, c.lng, Number(n.latitud), Number(n.longitud)) : Infinity;
  }

  distanciaTexto(n: Negocio): string {
    const c = this.centro();
    if (!c) return '';
    const km = this.distancia(n, c);
    if (!isFinite(km)) return '';
    return km < 1 ? `${Math.round(km * 1000)} m` : `${km < 10 ? km.toFixed(1) : Math.round(km)} km`;
  }

  textoCategoria(c: string | undefined): string { return categoria(c).texto; }
  colorCategoria(c: string | undefined): string { return `var(--color-${categoria(c).color})`; }
  textoRed(n: Negocio): string { return textoRedSocial(n.tipoRedSocial); }

  comoLlegar(n: Negocio): string {
    const destino = n.latitud && n.longitud ? `${n.latitud},${n.longitud}` : (n.direccion ?? n.nombre);
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destino)}`;
  }
}
