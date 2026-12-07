import { Component, ChangeDetectionStrategy, computed, inject, signal, viewChild } from '@angular/core';
import { CurrencyPipe, DatePipe, NgTemplateOutlet } from '@angular/common';
import { FullCalendarModule, FullCalendarComponent } from '@fullcalendar/angular';
import { CalendarOptions, DatesSetArg, EventClickArg } from '@fullcalendar/core';
import dayGridPlugin from '@fullcalendar/daygrid';
import interactionPlugin from '@fullcalendar/interaction';
import esLocale from '@fullcalendar/core/locales/es';
import { EventosService } from '../../service/eventos.service';
import { Evento } from '../../interface/evento';
import { FooterComponent } from '../footer/footer.component';
import { IconoComponent } from '../icono/icono.component';
import { environment } from '../../environments/environment';
import { hoyISO } from '../home/home.datos';
import { colorEvento } from './colores-evento';
import { clasificar, fechasDe, fechasPendientes, ocurrencias, proximaFecha, tipoDe } from './agenda.datos';

export interface EventoAgenda extends Evento {
  indice: number;
  imagen: string;
}

@Component({
  selector: 'app-calendario',
  imports: [FullCalendarModule, FooterComponent, IconoComponent, DatePipe, CurrencyPipe, NgTemplateOutlet],
  templateUrl: './calendario.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './calendario.component.scss',
  host: { '(document:keydown.escape)': 'cerrarModal()' },
})
export class CalendarioComponent {
  private eventosService = inject(EventosService);
  private readonly imagenPorDefecto = 'assets/img/default-blog.webp';

  private calendario = viewChild<FullCalendarComponent>('calendar');

  vista = signal<'lista' | 'calendario'>('lista');
  eventos = signal<EventoAgenda[]>([]);
  cargando = signal(true);
  seleccionado = signal<EventoAgenda | null>(null);
  tituloMes = signal('');
  vistaCalendario = signal<'dayGridMonth' | 'dayGridWeek'>('dayGridMonth');
  pasadosVisibles = signal(6);

  readonly hoy = hoyISO();

  /** Temporadas abiertas (exposiciones…), lo que viene (fechas únicas y giras) y lo que ya pasó */
  private agenda = computed(() => clasificar(this.eventos(), this.hoy));
  enCurso = computed(() => this.agenda().enCurso);
  proximos = computed(() => this.agenda().proximas);
  pasados = computed(() => this.agenda().pasadas);

  calendarOptions = computed<CalendarOptions>(() => ({
    locale: esLocale,
    initialView: 'dayGridMonth',
    headerToolbar: false,
    plugins: [dayGridPlugin, interactionPlugin],
    showNonCurrentDates: false,
    fixedWeekCount: false,
    height: 'auto',
    // Cada fecha de una gira en su día; las temporadas no (van aparte, «En curso»)
    events: ocurrencias(this.eventos()).map((o, n) => {
      const color = colorEvento(o.evento.color);
      return {
        id: `${o.evento.indice}-${n}`,
        title: o.titulo,
        start: o.fecha,
        // FullCalendar toma el final como exclusivo: se suma un día para incluir el último
        end: o.fin ? this.sumarDia(o.fin) : undefined,
        allDay: true,
        backgroundColor: color.fondo,
        borderColor: 'var(--color-negro)',
        textColor: color.texto,
      };
    }),
    eventClick: (info: EventClickArg) => {
      info.jsEvent.preventDefault();
      this.seleccionado.set(this.eventos()[Number(info.event.id.split('-')[0])] ?? null);
    },
    datesSet: (info: DatesSetArg) => {
      const t = info.view.title;
      this.tituloMes.set(t.charAt(0).toUpperCase() + t.slice(1));
    },
  }));

  constructor() {
    this.obtenerEventos();
    this.eventosService.getEventosActualizados().subscribe(() => this.obtenerEventos());
  }

  private obtenerEventos(): void {
    this.eventosService.getEventos().subscribe({
      next: data => {
        this.eventos.set(data.map((e, indice) => ({
          ...e,
          indice,
          imagen: e.photo ? `${environment.endpoint}assets/img/${e.photo}` : this.imagenPorDefecto,
        })));
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al obtener los eventos', err);
        this.cargando.set(false);
      },
    });
  }

  private sumarDia(fecha: string): string {
    const d = new Date(fecha.slice(0, 10) + 'T12:00:00');
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  }

  /** Fecha 'AAAA-MM-DD' como Date al mediodía, para que la zona horaria no cambie el día. */
  fecha(valor: string | null | undefined): Date | null {
    return valor ? new Date(valor.slice(0, 10) + 'T12:00:00') : null;
  }

  private api() {
    return this.calendario()?.getApi();
  }
  anterior(): void { this.api()?.prev(); }
  siguiente(): void { this.api()?.next(); }
  irAHoy(): void { this.api()?.today(); }
  cambiarVista(v: 'dayGridMonth' | 'dayGridWeek'): void {
    this.vistaCalendario.set(v);
    this.api()?.changeView(v);
  }

  // ---------- Presentación según el tipo ----------
  esTipo(e: Evento, tipo: 'unico' | 'temporada' | 'gira'): boolean { return tipoDe(e) === tipo; }
  fechasGira(e: Evento) { return fechasDe(e); }
  proxima(e: Evento) { return proximaFecha(e, this.hoy); }
  pendientes(e: Evento): number { return fechasPendientes(e, this.hoy); }
  /** Fecha que se muestra en el bloque de la fila: la próxima de una gira; la suya en los demás. */
  fechaFila(e: Evento): string { return tipoDe(e) === 'gira' ? (proximaFecha(e, this.hoy)?.fecha ?? e.fecha) : e.fecha; }

  verMasPasados(): void {
    this.pasadosVisibles.update(n => n + 6);
  }

  /** Forma del cartel abierto: decide si va al lado (vertical) o arriba a todo lo ancho (horizontal) */
  formaCartel = signal<'vertical' | 'horizontal'>('vertical');

  abrir(e: EventoAgenda): void {
    this.formaCartel.set('vertical');
    this.seleccionado.set(e);
  }

  cartelCargado(img: HTMLImageElement): void {
    // Cuadradas o más anchas que altas: arriba, para que no queden pequeñas en una columna estrecha
    this.formaCartel.set(img.naturalWidth >= img.naturalHeight * 0.9 ? 'horizontal' : 'vertical');
  }

  cerrarModal(): void {
    this.seleccionado.set(null);
  }
}
