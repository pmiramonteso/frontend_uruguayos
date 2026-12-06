import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterModule } from '@angular/router';
import { FooterComponent } from '../footer/footer.component';
import { FondoConstructivoComponent } from '../fondo-constructivo/fondo-constructivo.component';

/** Página para las direcciones que no existen. La ruta la marca como noindex (app.routes.ts). */
@Component({
  selector: 'app-no-encontrada',
  imports: [RouterModule, FooterComponent, FondoConstructivoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styles: [':host { display: block; } .fondo { --opacidad-simbolo: 0.11; --opacidad-reticula: 0.08; --opacidad-bloque: 0.05; }'],
  template: `
    <section class="relative overflow-hidden border-b-[1.5px] border-border">
      <app-fondo-constructivo class="fondo" />
      <div class="relative z-10 contenedor py-20 lg:py-28 flex flex-col gap-6 items-start">
        <p class="antetitulo text-secondary m-0">Error 404</p>
        <h1 class="titulo-pagina">Por acá no es.</h1>
        <p class="m-0 max-w-[44ch] font-lectura text-xl lg:text-[1.375rem] leading-snug">
          La página que buscas no existe o ha cambiado de dirección. Vuelve a la ronda por alguna de estas:
        </p>
        <nav aria-label="Secciones" class="flex flex-wrap gap-2.5">
          <a routerLink="/home" class="boton boton-primario">Ir a la portada</a>
          <a routerLink="/blog" class="chip">Revista</a>
          <a routerLink="/calendario" class="chip">Agenda</a>
          <a routerLink="/mapa" class="chip">Mapa de negocios</a>
          <a routerLink="/graficos" class="chip">En cifras</a>
        </nav>
      </div>
    </section>
    <app-footer />
  `,
})
export class NoEncontradaComponent {}
