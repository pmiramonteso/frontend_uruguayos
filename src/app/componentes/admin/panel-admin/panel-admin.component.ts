import { Component, OnInit, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../service/auth.service';
import { BlogService } from '../../../service/blog.service';
import { EventosService } from '../../../service/eventos.service';
import { NegociosService } from '../../../service/negocios.service';
import { UsuariosService } from '../../../service/usuarios.service';
import { IconoComponent } from '../../icono/icono.component';
import { MarcoAdminComponent } from '../marco-admin/marco-admin.component';
import { hoyISO } from '../../home/home.datos';

/** Resumen del panel: cuánto hay publicado y accesos directos para crear contenido. */
@Component({
  selector: 'app-panel-admin',
  imports: [RouterModule, IconoComponent, MarcoAdminComponent],
  templateUrl: './panel-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./panel-admin.component.scss']
})
export class PanelAdminComponent implements OnInit {
  private auth = inject(AuthService);
  private blogService = inject(BlogService);
  private eventosService = inject(EventosService);
  private negociosService = inject(NegociosService);
  private usuariosService = inject(UsuariosService);

  readonly nombre = this.auth.obtenerUsuario()?.nombre ?? '';

  notas = signal<number | null>(null);
  borradores = signal(0);
  eventosProximos = signal<number | null>(null);
  eventosTotal = signal(0);
  negocios = signal<number | null>(null);
  usuarios = signal<number | null>(null);

  ngOnInit(): void {
    this.blogService.cargarBlogs().subscribe({
      next: b => {
        this.notas.set(b.filter(n => n.status !== false).length);
        this.borradores.set(b.filter(n => n.status === false).length);
      },
      error: () => this.notas.set(null),
    });
    this.eventosService.getEventos().subscribe({
      next: e => {
        const hoy = hoyISO();
        this.eventosTotal.set(e.length);
        this.eventosProximos.set(e.filter(x => (x.fecha_fin || x.fecha).slice(0, 10) >= hoy).length);
      },
      error: () => this.eventosProximos.set(null),
    });
    this.negociosService.obtenerNegocios().subscribe({
      next: n => this.negocios.set(n.length),
      error: () => this.negocios.set(null),
    });
    this.usuariosService.obtenerTodos().subscribe({
      next: u => this.usuarios.set(u.length),
      error: () => this.usuarios.set(null),
    });
  }
}
