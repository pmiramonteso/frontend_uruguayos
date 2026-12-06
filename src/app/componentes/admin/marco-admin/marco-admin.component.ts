import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { IsActiveMatchOptions, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../service/auth.service';
import { IconoComponent, NombreIcono } from '../../icono/icono.component';
import { environment } from '../../../environments/environment';

/**
 * Marco común de las pantallas del panel de administración: barra lateral negra con las
 * secciones, los datos de quien está dentro, «Ver la web» y «Salir»; y la cabecera de la
 * pantalla con su título y, opcionalmente, botones de acción:
 *
 *   <app-marco-admin titulo="Eventos" descripcion="...">
 *     <button acciones class="boton boton-primario">Nuevo evento</button>
 *     ...contenido...
 *   </app-marco-admin>
 */
@Component({
  selector: 'app-marco-admin',
  imports: [RouterModule, IconoComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './marco-admin.component.scss',
  template: `
    <div class="marco">
      <aside class="lateral" aria-label="Panel de administración">
        <a routerLink="/home" class="logo" aria-label="Ir a la web">
          <picture>
            <source type="image/avif" srcset="assets/img/r/logo-blanco-320.avif">
            <img src="assets/img/r/logo-blanco-320.webp" alt="" width="320" height="142">
          </picture>
          <span class="antetitulo !text-[0.6875rem] text-accent">Panel</span>
        </a>

        <nav aria-label="Secciones del panel" class="secciones">
          @for (s of secciones; track s.ruta) {
            <a [routerLink]="s.ruta" routerLinkActive="activa" [routerLinkActiveOptions]="activaSiMismaRuta"
               ariaCurrentWhenActive="page" class="seccion">
              <app-icono [nombre]="s.icono" [tamano]="22" [trazo]="1.75" />
              <span>{{ s.texto }}</span>
            </a>
          }
        </nav>

        <div class="persona">
          <img [src]="foto" alt="" width="44" height="44">
          <span class="min-w-0">
            <strong class="block truncate">{{ usuario?.nombre || 'Administración' }}</strong>
            <span class="block truncate text-background/70 text-sm">{{ usuario?.email }}</span>
          </span>
        </div>
        <div class="salidas">
          <a routerLink="/home" class="seccion">
            <app-icono nombre="mundo" [tamano]="22" [trazo]="1.75" /><span>Ver la web</span>
          </a>
          <button type="button" class="seccion" (click)="salir()">
            <app-icono nombre="salir" [tamano]="22" [trazo]="1.75" /><span>Salir</span>
          </button>
        </div>
      </aside>

      <div class="contenido">
        <header class="cabecera">
          <div class="flex flex-col gap-2 min-w-0">
            <h1 class="m-0 font-display font-extrabold text-[2.5rem] lg:text-[3.5rem] leading-[0.95] tracking-[-0.04em]">{{ titulo() }}</h1>
            @if (descripcion()) {
              <p class="m-0 font-lectura text-lg text-muted-foreground">{{ descripcion() }}</p>
            }
          </div>
          <div class="flex flex-wrap gap-3"><ng-content select="[acciones]" /></div>
        </header>
        <div class="cuerpo"><ng-content /></div>
      </div>
    </div>
  `,
})
export class MarcoAdminComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  titulo = input.required<string>();
  descripcion = input<string>('');

  /** Activa si coincide la ruta, aunque lleve parámetros (p. ej. ?nuevo=1 desde el resumen) */
  readonly activaSiMismaRuta: IsActiveMatchOptions = { paths: 'exact', queryParams: 'ignored', matrixParams: 'ignored', fragment: 'ignored' };

  readonly secciones: { ruta: string; texto: string; icono: NombreIcono }[] = [
    { ruta: '/admin', texto: 'Resumen', icono: 'casa' },
    { ruta: '/admin-eventos', texto: 'Eventos', icono: 'agenda' },
    { ruta: '/admin-blog', texto: 'Revista', icono: 'nota' },
    { ruta: '/admin-negocios', texto: 'Negocios', icono: 'tienda' },
    { ruta: '/admin-usuarios', texto: 'Usuarios', icono: 'usuarios' },
  ];

  readonly usuario = this.auth.obtenerUsuario();
  readonly foto = this.usuario?.photo ? `${environment.endpoint}assets/img/${this.usuario.photo}` : 'assets/img/avatar-IG.webp';

  salir(): void {
    // authService.logout() borra también la cookie de sesión
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/home']),
      error: () => this.router.navigate(['/home']),
    });
  }
}
