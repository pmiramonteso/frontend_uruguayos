import { Component, OnInit, ChangeDetectorRef, ChangeDetectionStrategy, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { EventosService } from '../../../service/eventos.service';
import { Evento } from '../../../interface/evento';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { NotificacionesService } from '../../../service/notificaciones.service';
import { MarcoAdminComponent } from '../marco-admin/marco-admin.component';
import { IconoComponent } from '../../icono/icono.component';
import { OPCIONES_COLOR_EVENTO, colorEvento } from '../../calendario/colores-evento';
import { hoyISO } from '../../home/home.datos';
import { environment } from '../../../environments/environment';

type ColorKey = 'pastelVioleta' | 'pastelIndigo' | 'pastelBlue' | 'pastelGreen' | 'pastelYellow' | 'pastelOrange' | 'pastelRed';

@Component({
    selector: 'app-eventos-admin',
    imports: [ReactiveFormsModule, DatePipe, MarcoAdminComponent, IconoComponent],
    templateUrl: './eventos-admin.component.html',
    changeDetection: ChangeDetectionStrategy.Eager,
    styleUrl: './eventos-admin.component.scss'
})
export class EventosAdminComponent implements OnInit {
  eventoForm!: FormGroup;
  eventos: Evento[] = [];
  mostrarFormularioEvento: boolean = false;
  eventoEditando: any = null;
  editando = false;
  agregando = false;
  evento: Partial<Evento> = {};
  selectedColor: ColorKey = 'pastelBlue';
  // Colores que se pueden elegir: uno por cada color de la paleta. Se guardan con su nombre de
  // siempre (pastelRed...) para no tocar la base de datos; ver calendario/colores-evento.ts
  colores = OPCIONES_COLOR_EVENTO.map(clave => ({ clave, ...colorEvento(clave) }));
  private route = inject(ActivatedRoute);
  selectedFile: File | null = null;

  constructor(private fb: FormBuilder, private eventosService: EventosService, private notificationService: NotificacionesService, private cdr: ChangeDetectorRef) {}
  ngOnInit(): void {
    this.eventoForm = this.fb.group({
      titulo: ['', Validators.required],
      descripcion: ['', Validators.required],
      fecha: ['', Validators.required],
      fecha_fin: [''],
      hora_inicio: ['', Validators.required],
      hora_fin: [''],
      color: ['pastelBlue', Validators.required],
      entrada: ['', Validators.required],
      precio: [null, Validators.min(0)],
      ubicacion: ['', Validators.required]
    });
    this.eventoForm.get('entrada')?.valueChanges.subscribe(value => {
      this.togglePrecio(value);
    });
    this.obtenerEventos();
    if (this.route.snapshot.queryParamMap.get('nuevo')) this.nuevoEvento();
  }

  togglePrecio(entrada: string): void {
  const precioControl = this.eventoForm.get('precio');
  if (entrada === 'Pago') {
    precioControl?.setValidators([Validators.required, Validators.min(0)]);
  } else {
    precioControl?.clearValidators();
    precioControl?.reset();
  }
  precioControl?.updateValueAndValidity();
  }
  
  obtenerEventos() {
    this.eventosService.getEventos().subscribe((eventos) => {
      // Primero los próximos (del más cercano al más lejano) y después los pasados (del más reciente)
      const hoy = hoyISO();
      const fin = (e: Evento) => (e.fecha_fin || e.fecha).slice(0, 10);
      const proximos = eventos.filter(e => fin(e) >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
      const pasados = eventos.filter(e => fin(e) < hoy).sort((a, b) => b.fecha.localeCompare(a.fecha));
      this.eventos = [...proximos, ...pasados];
      this.cdr.detectChanges();
    }, error => {
      console.error('Error al obtener eventos', error);
    });
  }

  esPasado(e: Evento): boolean {
    return (e.fecha_fin || e.fecha).slice(0, 10) < hoyISO();
  }

  /** Mismo color con el que se pinta el evento en la agenda (los antiguos se traducen a la paleta). */
  mismoColor(a: string | null | undefined, b: string): boolean {
    return colorEvento(a).fondo === colorEvento(b).fondo;
  }

  fondoColor(c: string | null | undefined): string {
    return colorEvento(c).fondo;
  }

  imagen(e: Evento): string | null {
    return e.photo ? `${environment.endpoint}assets/img/${e.photo}` : null;
  }

  /** Fecha AAAA-MM-DD al mediodía, para que la zona horaria no cambie el día. */
  fecha(valor: string | null | undefined): Date | null {
    return valor ? new Date(valor.slice(0, 10) + 'T12:00:00') : null;
  }

  limpiarFormulario(): void {
    this.editando = false;
    this.agregando = false;
    this.eventoForm.reset({ color: 'pastelBlue', entrada: '' });
    this.eventoEditando = null;
    this.selectedFile = null;
    this.mostrarFormularioEvento = false;
  }

  nuevoEvento(): void {
    this.limpiarFormulario();
    this.agregando = true;
    this.mostrarFormularioEvento = true;
  }

  private mensajeError(error: any, porDefecto: string): string {
    return error?.error?.errors?.[0]?.msg || error?.error?.message || porDefecto;
  }

  setColor(color: string): void {
    const colorHex = this.mapearColor(color || '#26c6da');
    this.eventoForm.get('color')?.setValue(colorHex);
    this.eventoForm.get('color')?.markAsDirty();
  }

  private mapearColor(color: string): string {
    const colores: { [key: string]: string } = {
    '#ffca28': 'pastelYellow',
    '#ab47bc': 'pastelIndigo',
    '#26c6da': 'pastelBlue',
    '#26a69a': 'pastelGreen',
    '#ff7043': 'pastelOrange',
    '#ef5350': 'pastelRed',
    '#7d54c4': 'pastelVioleta',
    };
    if (Object.values(colores).includes(color)) {
      return color
    }
    return colores[color] || '#26c6da';
  }

  
  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files?.length) {
      this.selectedFile = input.files[0];
    }
  }

  guardarEvento() {
    if (this.eventoForm.invalid) {
      this.eventoForm.markAllAsTouched();
      this.notificationService.mostrarError('Rellena todos los campos obligatorios');
      return;
    }

    const formValue = this.eventoForm.value;

    if (!['pastelVioleta', 'pastelIndigo', 'pastelBlue', 'pastelGreen', 'pastelYellow', 'pastelOrange', 'pastelRed'].includes(formValue.color)) {
      this.notificationService.mostrarError('Elige un color para el evento');
      return;
    }

    formValue.fecha = formValue.fecha ? new Date(formValue.fecha).toISOString().split('T')[0] : null;
    formValue.fecha_fin = formValue.fecha_fin ? new Date(formValue.fecha_fin).toISOString().split('T')[0] : null;

    if (formValue.entrada === 'Gratuito') {
      delete formValue.precio;
    }

    const formData = new FormData();
    Object.keys(formValue).forEach(key => {
      if (formValue[key] !== null) {
        formData.append(key, formValue[key]);
      }
    });

    // Añadir el archivo si está presente
    if (this.selectedFile) {
      formData.append('photo', this.selectedFile);
    }

    // Si falla, el formulario queda abierto con los datos para poder corregirlos
    if (this.eventoEditando) {
      const eventoActualizado = { ...formValue, id_evento: this.eventoEditando.id_evento };
      this.eventosService.actualizarEvento(eventoActualizado).subscribe({
        next: () => {
          this.notificationService.mostrarExito('Evento actualizado con éxito');
          this.limpiarFormulario();
          this.obtenerEventos();
        },
        error: (error) => {
          this.notificationService.mostrarError(this.mensajeError(error, 'Error al actualizar el evento'));
          console.error(error);
        }
      });
    } else {
      this.eventosService.crearEvento(formData).subscribe({
        next: () => {
          this.notificationService.mostrarExito('Evento creado con éxito');
          this.limpiarFormulario();
          this.obtenerEventos();
        },
        error: (error) => {
          this.notificationService.mostrarError(this.mensajeError(error, 'Error al crear el evento'));
          console.error('Error al crear evento:', error);
        }
      });
    }
  }

  editarEvento(evento: Evento): void {
    this.editando = true;
    this.agregando = false;
  
    this.eventoEditando = evento;
    const colorName = this.mapearColor(evento.color || '#26c6da');

    this.eventoForm.setValue({
      titulo: evento.titulo || '',
      descripcion: evento.descripcion || '',
      fecha: evento.fecha ? new Date(evento.fecha).toISOString().split('T')[0] : '',
      fecha_fin: evento.fecha_fin ? new Date(evento.fecha_fin).toISOString().split('T')[0] : '',
      hora_inicio: evento.hora_inicio ? evento.hora_inicio.slice(0, 5) : '',
      hora_fin: evento.hora_fin ? evento.hora_fin.slice(0, 5) : '',
      color: evento.color || 'pastelBlue',
      entrada: evento.entrada || 'Gratuito',
      precio: evento.precio ?? null,
      ubicacion: evento.ubicacion || '',
    });
    this.mostrarFormularioEvento = true;
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  
  eliminarEvento(evento: Evento) {
    if (confirm('¿Estás seguro de que deseas eliminar este evento?')) {
    if (evento.id_evento) {
      this.eventosService.eliminarEvento(evento.id_evento).subscribe(() => {
        this.notificationService.mostrarExito('Evento eliminado con éxito');
        this.obtenerEventos();
      });
    } else {
      this.notificationService.mostrarError('No se pudo eliminar el evento');
      console.error('No se puede eliminar un evento sin ID');
    }
  }
}
}
