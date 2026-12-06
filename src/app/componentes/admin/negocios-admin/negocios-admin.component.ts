import { Component, OnInit, ChangeDetectionStrategy, inject, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NegociosService } from '../../../service/negocios.service';
import { NotificacionesService } from '../../../service/notificaciones.service';
import { Negocio } from '../../../interface/negocio';
import { IconoComponent } from '../../icono/icono.component';
import { MarcoAdminComponent } from '../marco-admin/marco-admin.component';
import { ciudadDe, textoRedSocial } from '../../mapa/mapa.datos';

/** Categorías con nombre propio (el valor es el que se guarda y usa el mapa). */
export const CATEGORIAS_NEGOCIO = [
  { valor: 'restaurante', texto: 'Restaurante' },
  { valor: 'panaderia', texto: 'Panadería' },
  { valor: 'pizzeria', texto: 'Pizzería' },
  { valor: 'tienda', texto: 'Tienda' },
];

@Component({
  selector: 'app-negocios-admin',
  imports: [ReactiveFormsModule, IconoComponent, MarcoAdminComponent],
  templateUrl: './negocios-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './negocios-admin.component.scss'
})
export class NegociosAdminComponent implements OnInit {
  private fb = inject(FormBuilder);
  private negociosService = inject(NegociosService);
  private notificaciones = inject(NotificacionesService);
  private route = inject(ActivatedRoute);

  readonly categorias = CATEGORIAS_NEGOCIO;

  negocios = signal<Negocio[]>([]);
  cargando = signal(true);
  /** null: formulario cerrado; 'nuevo'; o el negocio que se está editando */
  editando = signal<Negocio | 'nuevo' | null>(null);
  guardando = signal(false);

  negocioForm = this.fb.group({
    nombre: ['', [Validators.required]],
    descripcion: ['', [Validators.required]],
    direccion: ['', [Validators.required]],
    latitud: [''],
    longitud: [''],
    tipoRedSocial: [''],
    urlRedSocial: [''],
    categoria: ['', [Validators.required]],
  });

  ngOnInit(): void {
    this.obtenerNegocios();
    if (this.route.snapshot.queryParamMap.get('nuevo')) this.nuevo();
  }

  obtenerNegocios(): void {
    this.negociosService.obtenerNegocios().subscribe({
      next: negocios => {
        this.negocios.set([...negocios].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')));
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al obtener negocios:', err);
        this.cargando.set(false);
      },
    });
  }

  ciudad(n: Negocio): string { return ciudadDe(n.direccion); }
  textoCategoria(c: string): string { return this.categorias.find(x => x.valor === c)?.texto ?? c; }
  textoRed(n: Negocio): string { return textoRedSocial(n.tipoRedSocial); }
  sinCoordenadas(n: Negocio): boolean { return !n.latitud || !n.longitud; }

  nuevo(): void {
    this.negocioForm.reset({ nombre: '', descripcion: '', direccion: '', latitud: '', longitud: '', tipoRedSocial: '', urlRedSocial: '', categoria: '' });
    this.editando.set('nuevo');
  }

  editarNegocio(negocio: Negocio): void {
    this.negocioForm.reset({
      nombre: negocio.nombre,
      descripcion: negocio.descripcion,
      direccion: negocio.direccion ?? '',
      latitud: negocio.latitud != null ? String(negocio.latitud) : '',
      longitud: negocio.longitud != null ? String(negocio.longitud) : '',
      tipoRedSocial: negocio.tipoRedSocial || '',
      urlRedSocial: negocio.urlRedSocial || '',
      categoria: negocio.categoria,
    });
    this.editando.set(negocio);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelar(): void {
    this.editando.set(null);
    this.negocioForm.reset();
  }

  guardar(): void {
    if (this.negocioForm.invalid) {
      this.negocioForm.markAllAsTouched();
      this.notificaciones.mostrarError('Revisa los campos marcados');
      return;
    }
    const v = this.negocioForm.getRawValue();
    const datos: any = { ...v, latitud: v.latitud || null, longitud: v.longitud || null };
    const editando = this.editando();
    const peticion = editando && editando !== 'nuevo'
      ? this.negociosService.actualizarNegocio({ ...datos, id_negocio: editando.id_negocio })
      : this.negociosService.crearNegocio(datos);

    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.notificaciones.mostrarExito(editando === 'nuevo' ? 'Negocio creado' : 'Negocio actualizado');
        this.guardando.set(false);
        this.cancelar();
        this.obtenerNegocios();
      },
      error: err => {
        // El formulario se queda abierto con los datos para poder corregirlos
        console.error('Error al guardar el negocio:', err);
        this.guardando.set(false);
        this.notificaciones.mostrarError(err?.status === 401
          ? 'No tienes permisos para guardar negocios'
          : 'No se ha podido guardar el negocio');
      },
    });
  }

  eliminarNegocio(negocio: Negocio): void {
    if (!confirm(`¿Eliminar «${negocio.nombre}» del mapa? No se puede deshacer.`)) return;
    this.negociosService.eliminarNegocio(negocio.id_negocio).subscribe({
      next: () => {
        this.notificaciones.mostrarExito('Negocio eliminado');
        this.obtenerNegocios();
      },
      error: err => {
        console.error('Error al eliminar negocio:', err);
        this.notificaciones.mostrarError('No se ha podido eliminar el negocio');
      },
    });
  }
}
