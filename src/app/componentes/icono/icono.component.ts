import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type NombreIcono =
  // Pictogramas de la identidad
  | 'sol' | 'mate' | 'casa' | 'barco' | 'mundo' | 'agenda' | 'lugar' | 'nota' | 'cifras'
  // Interfaz
  | 'menu' | 'cerrar' | 'flecha' | 'lapiz' | 'camara' | 'salir' | 'usuarios' | 'tienda' | 'maletin' | 'grafico'
  // Redes
  | 'instagram' | 'youtube' | 'facebook' | 'x';

/**
 * Iconos de la web, dibujados a trazo (1,5 por defecto) sobre una retícula de 32.
 * Sustituyen a Font Awesome. Son decorativos (aria-hidden): el texto accesible lo pone
 * quien los usa, con un texto visible o un aria-label en el enlace o el botón.
 *
 *   <app-icono nombre="mate" [tamano]="40" />
 */
@Component({
  selector: 'app-icono',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'inline-flex shrink-0', 'aria-hidden': 'true' },
  template: `
    <svg [attr.width]="tamano()" [attr.height]="tamano()" viewBox="0 0 32 32" fill="none" stroke="currentColor"
         [attr.stroke-width]="trazo()" stroke-linecap="round" stroke-linejoin="round" focusable="false">
      @switch (nombre()) {
        @case ('sol') { <circle cx="16" cy="16" r="5"/><path d="M16 3v5M16 24v5M3 16h5M24 16h5M7 7l3.5 3.5M21.5 21.5 25 25M7 25l3.5-3.5M21.5 10.5 25 7"/> }
        @case ('mate') { <path d="M10 13c0-2 1.5-3 6-3s6 1 6 3c0 7-2 13-6 13s-6-6-6-13z"/><path d="M18 10l5-8"/><path d="M10.5 15h11"/> }
        @case ('casa') { <path d="M5 27V13l11-8 11 8v14z"/><path d="M13 27v-8h6v8"/> }
        @case ('barco') { <path d="M4 21h24l-3 6H7z"/><path d="M16 21V4"/><path d="M16 5l9 13h-9"/><path d="M14 8l-7 10h7"/> }
        @case ('mundo') { <circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c4 4 4 20 0 24M16 4c-4 4-4 20 0 24"/> }
        @case ('cifras') { <circle cx="16" cy="16" r="12"/><path d="M4 16h24M16 4c4 4 4 20 0 24M16 4c-4 4-4 20 0 24"/><path d="M20 22l4 4 3-6"/> }
        @case ('agenda') { <rect x="5" y="7" width="22" height="20"/><path d="M5 13h22M11 4v6M21 4v6"/> }
        @case ('lugar') { <path d="M16 29s-9-8.5-9-15a9 9 0 0 1 18 0c0 6.5-9 15-9 15z"/><circle cx="16" cy="14" r="3"/> }
        @case ('nota') { <path d="M6 5h15l5 5v17H6z"/><path d="M11 14h10M11 19h10M11 24h6"/> }
        @case ('menu') { <path d="M5 10h22M5 16h22M5 22h15"/> }
        @case ('cerrar') { <path d="M8 8l16 16M24 8L8 24"/> }
        @case ('flecha') { <path d="M5 16h21M19 9l7 7-7 7"/> }
        @case ('lapiz') { <path d="M21 5l6 6L12 26H6v-6z"/><path d="M18 8l6 6"/> }
        @case ('camara') { <path d="M4 10h6l2-3h8l2 3h6v16H4z"/><circle cx="16" cy="17" r="5"/> }
        @case ('salir') { <path d="M13 5H5v22h8"/><path d="M12 16h15M21 10l6 6-6 6"/> }
        @case ('usuarios') { <circle cx="12" cy="11" r="5"/><path d="M3 27c0-5 4-8 9-8s9 3 9 8"/><path d="M21 6a5 5 0 0 1 0 10M24 19c3 1 5 4 5 8"/> }
        @case ('tienda') { <path d="M5 13V27h22V13"/><path d="M3 13l3-8h20l3 8z"/><path d="M13 27v-8h6v8"/> }
        @case ('maletin') { <rect x="4" y="10" width="24" height="16"/><path d="M12 10V6h8v4M4 17h24"/> }
        @case ('grafico') { <circle cx="16" cy="16" r="12"/><path d="M16 4v12h12"/> }
        @case ('instagram') { <rect x="4" y="4" width="24" height="24" rx="7"/><circle cx="16" cy="16" r="5.5"/><circle cx="23.3" cy="8.7" r="0.6" fill="currentColor"/> }
        @case ('youtube') { <rect x="3" y="7" width="26" height="18" rx="4"/><path d="M13.5 12v8l7-4z"/> }
        @case ('facebook') { <path d="M18 29V17h4l.7-4.5H18V10c0-1.4.6-2.5 2.6-2.5H23V3.6c-.5-.1-2-.3-3.6-.3-3.6 0-6 2.2-6 6.2v3H9.5V17h3.9v12"/> }
        @case ('x') { <path d="M5 5l22 22M27 5L5 27"/> }
      }
    </svg>
  `,
})
export class IconoComponent {
  nombre = input.required<NombreIcono>();
  tamano = input(24);
  trazo = input(1.5);
}
