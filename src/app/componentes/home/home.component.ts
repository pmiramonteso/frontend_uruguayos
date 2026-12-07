import { Component, ChangeDetectionStrategy, OnInit, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BlogService } from '../../service/blog.service';
import { EventosService } from '../../service/eventos.service';
import { NegociosService } from '../../service/negocios.service';
import { ModalService } from '../../service/modal.service';
import { Blog } from '../../interface/blog';
import { FooterComponent } from '../footer/footer.component';
import { RegistroComponent } from '../user/registro/registro.component';
import { IconoComponent } from '../icono/icono.component';
import { FondoConstructivoComponent } from '../fondo-constructivo/fondo-constructivo.component';
import { environment } from '../../environments/environment';
import { Evento } from '../../interface/evento';
import { proximaFecha, tipoDe } from '../calendario/agenda.datos';
import { AgendaPortada, CuentaCategoria, agendaPortada, hoyISO, entradilla, negociosPorCategoria, nombreCategoria, notasRecientes } from './home.datos';

interface NotaPortada extends Blog {
  imagen: string;
  resumen: string;
}

@Component({
  selector: 'app-home',
  imports: [FooterComponent, RegistroComponent, RouterModule, DatePipe, IconoComponent, FondoConstructivoComponent],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrls: ['./home.component.scss']
})
export class HomeComponent implements OnInit {
  private blogService = inject(BlogService);
  private eventosService = inject(EventosService);
  private negociosService = inject(NegociosService);
  private modalService = inject(ModalService);

  private readonly imagenPorDefecto = 'assets/img/default-blog.webp';

  notas = signal<NotaPortada[]>([]);
  agenda = signal<AgendaPortada | null>(null);
  negocios = signal<CuentaCategoria[]>([]);
  showModal = signal<'registro' | 'none'>('none');

  // La ronda: fotos de la comunidad con el mate en distintos lugares de España
  readonly ronda = [
    { nombre: 'mate-pato', anchos: [640, 960], ancho: 960, alto: 642, lugar: 'Port de la Bonaigua', detalle: 'con nieve y termo',
      alt: 'Dos personas de espaldas, una con un termo en la mano, frente a un valle nevado en el Port de la Bonaigua' },
    { nombre: 'mate-bunkers', anchos: [480, 960], ancho: 960, alto: 720, lugar: 'Barcelona', detalle: 'los Búnkers del Carmel',
      alt: 'Un termo rojo y un mate apoyados en una roca, con Barcelona de fondo al atardecer' },
    { nombre: 'mate-sevilla', anchos: [400, 768], ancho: 768, alto: 1020, lugar: 'Sevilla', detalle: 'la Giralda',
      alt: 'Mate, termo y botella frente a la Giralda' },
    { nombre: 'mate-vivi', anchos: [434], ancho: 434, alto: 578, lugar: 'Madrid', detalle: 'el Retiro',
      alt: 'Termo con pegatinas y mate pintado junto al estanque del Retiro' },
    { nombre: 'mate-primo', anchos: [400, 800], ancho: 800, alto: 602, lugar: 'Mirador', detalle: 'al atardecer',
      alt: 'Mate sobre una valla de madera, con una ciudad al atardecer de fondo' },
  ].map(f => ({
    ...f,
    avif: f.anchos.map(a => `assets/img/r/${f.nombre}-${a}.avif ${a}w`).join(', '),
    webp: f.anchos.map(a => `assets/img/r/${f.nombre}-${a}.webp ${a}w`).join(', '),
    src: `assets/img/r/${f.nombre}-${f.anchos[f.anchos.length - 1]}.webp`,
  }));

  ngOnInit(): void {
    this.blogService.cargarBlogs().subscribe({
      next: blogs => this.notas.set(notasRecientes(blogs).map(b => ({
        ...b,
        categoria: nombreCategoria(b.categoria),
        imagen: b.photo ? `${environment.endpoint}assets/img/${b.photo}` : this.imagenPorDefecto,
        resumen: entradilla(b.contenido ?? ''),
      }))),
      error: err => console.error('Error al obtener las notas', err),
    });

    this.eventosService.getEventos().subscribe({
      next: eventos => this.agenda.set(agendaPortada(eventos.map(e => ({
        ...e,
        photo: e.photo ? `${environment.endpoint}assets/img/${e.photo}` : this.imagenPorDefecto,
      })))),
      error: err => console.error('Error al obtener los eventos', err),
    });

    this.negociosService.obtenerNegocios().subscribe({
      next: negocios => this.negocios.set(negociosPorCategoria(negocios)),
      error: err => console.error('Error al obtener los negocios', err),
    });
  }

  // ---------- Agenda según el tipo de evento ----------
  private readonly hoy = hoyISO();
  /** Temporada (exposición…) abierta hoy */
  enCurso(e: Evento): boolean { return tipoDe(e) === 'temporada' && e.fecha.slice(0, 10) <= this.hoy; }
  /** La fecha que se muestra: la próxima en una gira; la suya en los demás */
  fechaPortada(e: Evento): string { return tipoDe(e) === 'gira' ? (proximaFecha(e, this.hoy)?.fecha ?? e.fecha) : e.fecha; }
  /** Fecha AAAA-MM-DD al mediodía, para que la zona horaria no cambie el día */
  dia(valor: string | null | undefined): Date | null { return valor ? new Date(valor.slice(0, 10) + 'T12:00:00') : null; }

  openModal(): void {
    this.showModal.set('registro');
    this.modalService.openModal();
  }
}
