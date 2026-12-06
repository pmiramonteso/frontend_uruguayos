import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';

import { HomeComponent } from './componentes/home/home.component';
import paginas from './seo-paginas.json';

// La portada va en el paquete inicial; el resto de páginas se descarga al visitarlas.
// Los títulos y descripciones de las páginas públicas están en seo-paginas.json, que comparten
// esta app y scripts/paginas-seo.mjs (genera el HTML con las etiquetas para compartir y el sitemap).
// title y data.description los usa SeoTitleStrategy para el <title>, la descripción y Open Graph.
// noindex: páginas privadas o de trámite que no deben aparecer en Google.

const SOLO_ADMIN = { roles: ['admin'], noindex: true };

export const routes: Routes = [
    { path: 'admin', title: 'Panel de administración', canActivate: [authGuard], data: SOLO_ADMIN,
      loadComponent: () => import('./componentes/admin/panel-admin/panel-admin.component').then(m => m.PanelAdminComponent) },
    { path: 'admin-negocios', title: 'Admin · Negocios', canActivate: [authGuard], data: SOLO_ADMIN,
      loadComponent: () => import('./componentes/admin/negocios-admin/negocios-admin.component').then(m => m.NegociosAdminComponent) },
    { path: 'admin-eventos', title: 'Admin · Eventos', canActivate: [authGuard], data: SOLO_ADMIN,
      loadComponent: () => import('./componentes/admin/eventos-admin/eventos-admin.component').then(m => m.EventosAdminComponent) },
    { path: 'admin-usuarios', title: 'Admin · Usuarios', canActivate: [authGuard], data: SOLO_ADMIN,
      loadComponent: () => import('./componentes/admin/usuarios-admin/usuarios-admin.component').then(m => m.UsuariosAdminComponent) },
    { path: 'admin-blog', title: 'Admin · Noticias', canActivate: [authGuard], data: SOLO_ADMIN,
      loadComponent: () => import('./componentes/admin/blog-admin/blog-admin.component').then(m => m.BlogAdminComponent) },

    { path: 'login', title: 'Iniciar sesión', data: { noindex: true },
      loadComponent: () => import('./componentes/user/login/login.component').then(m => m.LoginComponent) },
    { path: 'registro', title: 'Crear cuenta', data: { noindex: true },
      loadComponent: () => import('./componentes/user/registro/registro.component').then(m => m.RegistroComponent) },
    { path: 'perfil', title: 'Mi perfil', canActivate: [authGuard], data: { roles: ['user', 'admin'], noindex: true },
      loadComponent: () => import('./componentes/user/perfil/perfil.component').then(m => m.PerfilComponent) },
    { path: 'recuperar-password', title: 'Recuperar contraseña', data: { noindex: true },
      loadComponent: () => import('./componentes/user/recuperar-password/recuperar-password.component').then(m => m.RecuperarPasswordComponent) },
    // El enlace del email de recuperación (lo genera el backend con este nombre)
    { path: 'change-password', title: 'Nueva contraseña', data: { noindex: true },
      loadComponent: () => import('./componentes/user/recuperar-password/recuperar-password.component').then(m => m.RecuperarPasswordComponent) },

    { path: 'home', component: HomeComponent, title: paginas.home.titulo,
      data: { description: paginas.home.descripcion } },
    { path: 'calendario', title: paginas.calendario.titulo,
      data: { description: paginas.calendario.descripcion },
      loadComponent: () => import('./componentes/calendario/calendario.component').then(m => m.CalendarioComponent) },
    { path: 'blog', title: paginas.blog.titulo,
      data: { description: paginas.blog.descripcion },
      loadComponent: () => import('./componentes/blog/blog.component').then(m => m.BlogComponent) },
    // El título y la descripción de cada noticia los pone BlogDetalleComponent al cargarla
    { path: 'blog/:id', title: 'Revista',
      loadComponent: () => import('./componentes/blog-detalle/blog-detalle.component').then(m => m.BlogDetalleComponent) },
    { path: 'graficos', title: paginas.graficos.titulo,
      data: { description: paginas.graficos.descripcion },
      loadComponent: () => import('./componentes/graficos/graficos.component').then(m => m.GraficosComponent) },
    { path: 'mapa', title: paginas.mapa.titulo,
      data: { description: paginas.mapa.descripcion },
      loadComponent: () => import('./componentes/mapa/mapa.component').then(m => m.MapaComponent) },
    { path: 'presentacion', title: paginas.presentacion.titulo,
      data: { description: paginas.presentacion.descripcion },
      loadComponent: () => import('./componentes/presentacion/presentacion.component').then(m => m.PresentacionComponent) },
    { path: 'cookies', title: paginas.cookies.titulo,
      data: { description: paginas.cookies.descripcion },
      loadComponent: () => import('./componentes/cookies/politica-cookies.component').then(m => m.PoliticaCookiesComponent) },
    { path: '', redirectTo: '/home', pathMatch: 'full' },
    // Cualquier otra dirección: página «No encontrada» (noindex), en vez de llevar a la portada,
    // que Google trataba como contenido duplicado
    { path: '**', title: 'Página no encontrada', data: { noindex: true },
      loadComponent: () => import('./componentes/no-encontrada/no-encontrada.component').then(m => m.NoEncontradaComponent) }
];
