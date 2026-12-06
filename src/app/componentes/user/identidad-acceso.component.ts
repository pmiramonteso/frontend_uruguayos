import { ChangeDetectionStrategy, Component } from '@angular/core';
import { IconoComponent } from '../icono/icono.component';

/** Panel amarillo de la izquierda de los modales de acceso: logo, retícula y lema. */
@Component({
  selector: 'app-identidad-acceso',
  imports: [IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'acceso-identidad' },
  template: `
    <picture>
      <source type="image/avif" srcset="assets/img/r/logo-uru-320.avif">
      <img src="assets/img/r/logo-uru-320.webp" alt="Uruguayos en España" width="320" height="142" class="w-40 h-auto">
    </picture>
    <div class="acceso-reticula" aria-hidden="true">
      <span class="bg-rojo border-r-[1.5px] border-b-[1.5px]"></span>
      <span class="bg-blanco border-b-[1.5px] flex items-center justify-center"><app-icono nombre="sol" [tamano]="40" /></span>
      <span class="bg-crema border-r-[1.5px] flex items-center pl-3.5 font-display font-extrabold text-2xl tracking-[0.08em]">SUR</span>
      <span class="bg-azul"></span>
    </div>
    <p class="m-0 font-display font-extrabold text-[2.375rem] leading-[0.95] tracking-[-0.03em]">Súmate<br>a la ronda.</p>
  `,
})
export class IdentidadAccesoComponent {}
