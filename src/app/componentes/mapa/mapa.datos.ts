import { Negocio } from '../../interface/negocio';

// Funciones puras del mapa de negocios (probadas en mapa.datos.spec.ts)

/** Ciudad a partir de la dirección: la parte con el código postal, sin el código. */
export function ciudadDe(direccion: string | undefined): string {
  const partes = (direccion ?? '').split(',').map(p => p.trim()).filter(Boolean);
  if (!partes.length) return '';
  for (let i = partes.length - 1; i >= 0; i--) {
    if (/\b\d{5}\b/.test(partes[i])) {
      const sinCodigo = partes[i].replace(/\b\d{5}\b/, '').trim();
      return sinCodigo || partes[i + 1] || partes[partes.length - 1];
    }
  }
  return partes[partes.length - 1];
}

const sinAcentos = (t: string) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Negocios de la categoría elegida (o todos) que coinciden con la búsqueda por nombre o dirección. */
export function filtrarNegocios(negocios: Negocio[], categoria: string | null, busqueda: string): Negocio[] {
  const q = sinAcentos(busqueda.trim());
  return negocios.filter(n =>
    (!categoria || n.categoria === categoria) &&
    (!q || sinAcentos(`${n.nombre} ${n.direccion ?? ''}`).includes(q))
  );
}

/** Distancia en km entre dos puntos (fórmula del haversine). */
export function distanciaKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Texto del enlace a la red social o la web del negocio. */
export function textoRedSocial(tipo: string | undefined): string {
  const t = tipo ?? '';
  if (t.includes('instagram') && !t.includes('pagina_web')) return 'Instagram';
  if (t.includes('facebook')) return 'Facebook';
  if (t.includes('youtube')) return 'YouTube';
  if (t.includes('twitter')) return 'X';
  return 'Página web';
}
