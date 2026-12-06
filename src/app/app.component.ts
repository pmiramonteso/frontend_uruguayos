import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router, NavigationEnd, RouterOutlet } from '@angular/router';
import { NotificacionComponent } from './componentes/notificacion/notificacion.component';
import { NavegacionComponent } from './componentes/navegacion/navegacion.component';
import { BannerCookiesComponent } from './componentes/cookies/banner-cookies.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NotificacionComponent, NavegacionComponent, BannerCookiesComponent],
  templateUrl: './app.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './app.component.scss'
})
export class AppComponent {
  private router = inject(Router);
  showNavbar = true;
  title = 'proj_uruguayos';
  // Páginas con su propia cabecera (o pantalla completa), sin la navegación general
  // El panel de administración (/admin, /admin-eventos...) tiene su propio marco.
  private noNavbarRoutes: string[] = ['/login', '/registro'];

  constructor() {
    this.router.events.subscribe(event => {
      if (event instanceof NavigationEnd) {
        const currentUrl = event.urlAfterRedirects.split('?')[0];
        this.showNavbar = !this.noNavbarRoutes.includes(currentUrl) && !currentUrl.startsWith('/admin');
      }
    });
  }
}
