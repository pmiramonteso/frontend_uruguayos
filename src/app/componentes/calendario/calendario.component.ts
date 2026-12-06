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

export interface EventoAgenda extends Evento {
  indice: number;
  imagen: string;
}

/**
 * Los colores que se eligen al crear un evento se guardan con su nombre (pastelBlue...).
 * Aquí solo se traducen a la paleta de la web para pintarlos; en la base de datos no cambia nada.
 */
const COLORES_EVENTO: Record<string, { fondo: string; texto: string }> = {
  pastelYellow: { fondo: 'var(--color-amarillo)', texto: 'var(--color-negro)' },
  pastelOrange: { fondo: 'var(--color-naranja)', texto: 'var(--color-negro)' },
  pastelRed: { fondo: 'var(--color-rojo)', texto: 'var(--color-blanco)' },
  pastelBlue: { fondo: 'var(--color-azul)', texto: 'var(--color-blanco)' },
  pastelIndigo: { fondo: 'var(--color-azul)', texto: 'var(--color-blanco)' },
  pastelGreen: { fondo: 'var(--color-negro)', texto: 'var(--color-blanco)' },
  pastelVioleta: { fondo: 'var(--color-negro)', texto: 'var(--color-blanco)' },
};
const COLOR_POR_DEFECTO = { fondo: 'var(--color-azul)', texto: 'var(--color-blanco)' };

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

  private hoy = hoyISO();
  private fin = (e: Evento) => (e.fecha_fin || e.fecha).slice(0, 10);

  /** Eventos que aún no han terminado, del más cercano al más lejano. */
  proximos = computed(() =>
    this.eventos().filter(e => this.fin(e) >= this.hoy).sort((a, b) => a.fecha.localeCompare(b.fecha))
  );

  /** Eventos ya terminados, del más reciente al más antiguo. */
  pasados = computed(() =>
    this.eventos().filter(e => this.fin(e) < this.hoy).sort((a, b) => b.fecha.localeCompare(a.fecha))
  );

  calendarOptions = computed<CalendarOptions>(() => ({
    locale: esLocale,
    initialView: 'dayGridMonth',
    headerToolbar: false,
    plugins: [dayGridPlugin, interactionPlugin],
    showNonCurrentDates: false,
    fixedWeekCount: false,
    height: 'auto',
    events: this.eventos().map(e => {
      const color = COLORES_EVENTO[e.color ?? ''] ?? COLOR_POR_DEFECTO;
      return {
        id: String(e.indice),
        title: e.titulo,
        start: e.fecha,
        // FullCalendar toma el final como exclusivo: se suma un día para incluir el último
        end: e.fecha_fin ? this.sumarDia(e.fecha_fin) : undefined,
        allDay: true,
        backgroundColor: color.fondo,
        borderColor: 'var(--color-negro)',
        textColor: color.texto,
      };
    }),
    eventClick: (info: EventClickArg) => {
      info.jsEvent.preventDefault();
      this.seleccionado.set(this.eventos()[Number(info.event.id)] ?? null);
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

  verMasPasados(): void {
    this.pasadosVisibles.update(n => n + 6);
  }

  abrir(e: EventoAgenda): void {
    this.seleccionado.set(e);
  }

  cerrarModal(): void {
    this.seleccionado.set(null);
  }
}
