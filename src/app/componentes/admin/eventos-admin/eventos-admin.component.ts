import { Component, OnInit, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { FormArray, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { EventosService } from '../../../service/eventos.service';
import { NotificacionesService } from '../../../service/notificaciones.service';
import { Evento, FechaEvento, TipoEvento } from '../../../interface/evento';
import { MarcoAdminComponent } from '../marco-admin/marco-admin.component';
import { IconoComponent } from '../../icono/icono.component';
import { OPCIONES_COLOR_EVENTO, colorEvento } from '../../calendario/colores-evento';
import { clasificar, fechasDe, finDe, tipoDe } from '../../calendario/agenda.datos';
import { hoyISO } from '../../home/home.datos';
import { environment } from '../../../environments/environment';
import { pegarFechas } from './pegar-fechas';

const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const URL = /^https?:\/\/\S+$/i;

@Component({
  selector: 'app-eventos-admin',
  imports: [ReactiveFormsModule, DatePipe, MarcoAdminComponent, IconoComponent],
  templateUrl: './eventos-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './eventos-admin.component.scss'
})
export class EventosAdminComponent implements OnInit {
  private fb = inject(FormBuilder);
  private eventosService = inject(EventosService);
  private notificaciones = inject(NotificacionesService);
  private route = inject(ActivatedRoute);

  readonly tipos: { valor: TipoEvento; texto: string; ayuda: string }[] = [
    { valor: 'unico', texto: 'Fecha única', ayuda: 'Un concierto, una peña, un encuentro: un día (o pocos seguidos) en un lugar.' },
    { valor: 'temporada', texto: 'Temporada', ayuda: 'Una exposición o algo abierto durante semanas o meses. En la agenda sale aparte, «En curso», sin llenar el calendario.' },
    { valor: 'gira', texto: 'Gira o varias fechas', ayuda: 'Varias fechas en distintos lugares o ciudades. Cada fecha sale en su día del calendario.' },
  ];
  // Colores que se pueden elegir: uno por cada color de la paleta. Se guardan con su nombre de
  // siempre (pastelRed...) para no tocar la base de datos; ver calendario/colores-evento.ts
  readonly colores = OPCIONES_COLOR_EVENTO.map(clave => ({ clave, ...colorEvento(clave) }));

  eventos = signal<Evento[]>([]);
  /** null: formulario cerrado; 'nuevo'; o el evento que se está editando */
  editando = signal<Evento | 'nuevo' | null>(null);
  guardando = signal(false);
  pegando = signal(false);
  erroresPegar = signal<string[]>([]);
  selectedFile: File | null = null;

  eventoForm: FormGroup = this.fb.group({
    tipo: ['unico' as TipoEvento],
    titulo: ['', Validators.required],
    descripcion: ['', Validators.required],
    fecha: [''],
    fecha_fin: [''],
    hora_inicio: [''],
    hora_fin: [''],
    horario: [''],
    ubicacion: [''],
    color: ['pastelBlue', Validators.required],
    entrada: ['', Validators.required],
    precio: [null as number | null, Validators.min(0)],
    fechas: this.fb.array<FormGroup>([]),
  });

  get fechas(): FormArray<FormGroup> {
    return this.eventoForm.get('fechas') as FormArray<FormGroup>;
  }

  get tipo(): TipoEvento {
    return this.eventoForm.get('tipo')?.value ?? 'unico';
  }

  ngOnInit(): void {
    this.eventoForm.get('tipo')!.valueChanges.subscribe(t => this.aplicarTipo(t));
    this.eventoForm.get('entrada')!.valueChanges.subscribe(v => this.togglePrecio(v));
    this.aplicarTipo('unico');
    this.obtenerEventos();
    if (this.route.snapshot.queryParamMap.get('nuevo')) this.nuevoEvento();
  }

  /** Activa las validaciones de los campos que usa cada tipo y quita las de los demás. */
  private aplicarTipo(tipo: TipoEvento): void {
    const f = this.eventoForm;
    const requerido = (campo: string, si: boolean) => {
      f.get(campo)!.setValidators(si ? [Validators.required] : []);
      f.get(campo)!.updateValueAndValidity({ emitEvent: false });
    };
    requerido('fecha', tipo !== 'gira');
    requerido('fecha_fin', tipo === 'temporada');
    requerido('hora_inicio', tipo === 'unico');
    requerido('ubicacion', tipo !== 'gira');
    this.fechas.setValidators(tipo === 'gira' ? [Validators.required, Validators.minLength(1)] : []);
    this.fechas.updateValueAndValidity({ emitEvent: false });
    if (tipo === 'gira' && !this.fechas.length) this.anadirFecha();
  }

  private togglePrecio(entrada: string): void {
    const precio = this.eventoForm.get('precio')!;
    if (entrada === 'Pago') {
      precio.setValidators([Validators.required, Validators.min(0)]);
    } else {
      precio.clearValidators();
      precio.reset();
    }
    precio.updateValueAndValidity({ emitEvent: false });
  }

  private grupoFecha(f: Partial<FechaEvento> = {}): FormGroup {
    return this.fb.group({
      fecha: [f.fecha ?? '', Validators.required],
      hora: [f.hora ?? '', Validators.pattern(HORA)],
      lugar: [f.lugar ?? '', Validators.required],
      ciudad: [f.ciudad ?? ''],
      url_entradas: [f.url_entradas ?? '', Validators.pattern(URL)],
    });
  }

  /** Añade una fecha; copia la hora de la anterior (en las giras suele repetirse). */
  anadirFecha(): void {
    const ultima = this.fechas.at(this.fechas.length - 1)?.value;
    this.fechas.push(this.grupoFecha({ hora: ultima?.hora ?? '' }));
  }

  duplicarFecha(i: number): void {
    const { fecha, ...resto } = this.fechas.at(i).value;
    this.fechas.insert(i + 1, this.grupoFecha({ ...resto, fecha: '' }));
  }

  quitarFecha(i: number): void {
    this.fechas.removeAt(i);
  }

  /** Añade las fechas pegadas (una por línea) a las que ya hay. */
  pegar(texto: string): void {
    const { fechas, errores } = pegarFechas(texto);
    this.erroresPegar.set(errores);
    if (!fechas.length) return;
    // Si solo había una fila vacía (la del principio), se sustituye
    if (this.fechas.length === 1 && !this.fechas.at(0).value.fecha && !this.fechas.at(0).value.lugar) this.fechas.clear();
    for (const f of fechas) this.fechas.push(this.grupoFecha(f));
    this.ordenarFechas();
    if (!errores.length) this.pegando.set(false);
    this.notificaciones.mostrarExito(`${fechas.length} fechas añadidas`);
  }

  ordenarFechas(): void {
    const valores = (this.fechas.getRawValue() as FechaEvento[]).sort((a, b) => (a.fecha || '9999').localeCompare(b.fecha || '9999'));
    this.fechas.clear();
    for (const v of valores) this.fechas.push(this.grupoFecha(v));
  }

  obtenerEventos(): void {
    this.eventosService.getEventos().subscribe({
      next: eventos => {
        const { enCurso, proximas, pasadas } = clasificar(eventos, hoyISO());
        this.eventos.set([...enCurso, ...proximas, ...pasadas]);
      },
      error: err => console.error('Error al obtener eventos', err),
    });
  }

  // ---------- Presentación de la lista ----------

  esPasado(e: Evento): boolean { return finDe(e) < hoyISO(); }
  tipoTexto(e: Evento): string { return this.tipos.find(t => t.valor === tipoDe(e))!.texto; }
  numeroFechas(e: Evento): number { return fechasDe(e).length; }
  esTipo(e: Evento, t: TipoEvento): boolean { return tipoDe(e) === t; }
  fondoColor(c: string | null | undefined): string { return colorEvento(c).fondo; }
  mismoColor(a: string | null | undefined, b: string): boolean { return colorEvento(a).fondo === colorEvento(b).fondo; }
  imagen(e: Evento): string | null { return e.photo ? `${environment.endpoint}assets/img/${e.photo}` : null; }
  /** Fecha AAAA-MM-DD al mediodía, para que la zona horaria no cambie el día. */
  fecha(valor: string | null | undefined): Date | null { return valor ? new Date(valor.slice(0, 10) + 'T12:00:00') : null; }

  // ---------- Formulario ----------

  setColor(color: string): void {
    this.eventoForm.get('color')!.setValue(color);
    this.eventoForm.get('color')!.markAsDirty();
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.length ? input.files[0] : null;
  }

  private reiniciar(datos: Partial<Evento> = {}): void {
    this.fechas.clear();
    this.eventoForm.reset({
      tipo: datos.tipo ?? 'unico',
      titulo: datos.titulo ?? '',
      descripcion: datos.descripcion ?? '',
      fecha: datos.fecha?.slice(0, 10) ?? '',
      fecha_fin: datos.fecha_fin?.slice(0, 10) ?? '',
      hora_inicio: datos.hora_inicio?.slice(0, 5) ?? '',
      hora_fin: datos.hora_fin?.slice(0, 5) ?? '',
      horario: datos.horario ?? '',
      ubicacion: datos.ubicacion ?? '',
      color: datos.color ?? 'pastelBlue',
      entrada: datos.entrada ?? '',
      precio: datos.precio ?? null,
    });
    for (const f of fechasDe(datos as Evento)) this.fechas.push(this.grupoFecha(f));
    this.aplicarTipo(this.tipo);
    this.selectedFile = null;
    this.erroresPegar.set([]);
    this.pegando.set(false);
  }

  nuevoEvento(): void {
    this.reiniciar();
    this.editando.set('nuevo');
  }

  editarEvento(evento: Evento): void {
    this.reiniciar({ ...evento, tipo: tipoDe(evento) });
    // En las giras la ubicación se deduce de las fechas: se deja vacía para que se recalcule
    if (tipoDe(evento) === 'gira') this.eventoForm.get('ubicacion')!.setValue('');
    this.editando.set(evento);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelar(): void {
    this.editando.set(null);
    this.reiniciar();
  }

  private mensajeError(error: any, porDefecto: string): string {
    return error?.error?.errors?.[0]?.msg || error?.error?.message || porDefecto;
  }

  guardarEvento(): void {
    if (this.eventoForm.invalid) {
      this.eventoForm.markAllAsTouched();
      this.notificaciones.mostrarError(this.tipo === 'gira' && !this.fechas.length
        ? 'Añade al menos una fecha a la gira'
        : 'Revisa los campos marcados');
      return;
    }
    const v = this.eventoForm.getRawValue();
    const datos = new FormData();
    const poner = (k: string, valor: unknown) => {
      if (valor !== null && valor !== undefined && valor !== '') datos.append(k, String(valor));
    };
    poner('tipo', v.tipo);
    poner('titulo', v.titulo);
    poner('descripcion', v.descripcion);
    poner('color', v.color);
    poner('entrada', v.entrada);
    if (v.entrada === 'Pago') poner('precio', v.precio);
    if (v.tipo === 'gira') {
      poner('ubicacion', v.ubicacion);
      datos.append('fechas', JSON.stringify(v.fechas.map((f: FechaEvento) => ({
        fecha: f.fecha,
        hora: f.hora || null,
        lugar: f.lugar.trim(),
        ciudad: f.ciudad?.trim() || null,
        url_entradas: f.url_entradas?.trim() || null,
      }))));
    } else {
      poner('fecha', v.fecha);
      poner('fecha_fin', v.fecha_fin);
      poner('hora_inicio', v.hora_inicio);
      poner('hora_fin', v.hora_fin);
      poner('ubicacion', v.ubicacion);
      if (v.tipo === 'temporada') poner('horario', v.horario);
    }
    if (this.selectedFile) datos.append('photo', this.selectedFile);

    const editando = this.editando();
    const peticion = editando && editando !== 'nuevo' && editando.id_evento
      ? this.eventosService.actualizarEvento(editando.id_evento, datos)
      : this.eventosService.crearEvento(datos);

    this.guardando.set(true);
    // Si falla, el formulario queda abierto con los datos para poder corregirlos
    peticion.subscribe({
      next: () => {
        this.notificaciones.mostrarExito(editando === 'nuevo' ? 'Evento creado' : 'Evento actualizado');
        this.guardando.set(false);
        this.cancelar();
        this.obtenerEventos();
      },
      error: err => {
        this.guardando.set(false);
        this.notificaciones.mostrarError(this.mensajeError(err, 'No se ha podido guardar el evento'), 6000);
      },
    });
  }

  eliminarEvento(evento: Evento): void {
    if (!confirm(`¿Eliminar «${evento.titulo}»${this.numeroFechas(evento) ? ` y sus ${this.numeroFechas(evento)} fechas` : ''}? No se puede deshacer.`)) return;
    if (!evento.id_evento) return;
    this.eventosService.eliminarEvento(evento.id_evento).subscribe({
      next: () => {
        this.notificaciones.mostrarExito('Evento eliminado');
        this.obtenerEventos();
      },
      error: () => this.notificaciones.mostrarError('No se ha podido eliminar el evento'),
    });
  }
}
