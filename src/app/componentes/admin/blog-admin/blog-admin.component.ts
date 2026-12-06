import { Component, OnInit, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { EditorModule, TINYMCE_SCRIPT_SRC } from '@tinymce/tinymce-angular';
import { BlogService } from '../../../service/blog.service';
import { NotificacionesService } from '../../../service/notificaciones.service';
import { Blog } from '../../../interface/blog';
import { environment } from '../../../environments/environment';
import { MarcoAdminComponent } from '../marco-admin/marco-admin.component';
import { IconoComponent } from '../../icono/icono.component';
import { nombreCategoria, notasRecientes } from '../../home/home.datos';

@Component({
  selector: 'app-blog-admin',
  imports: [ReactiveFormsModule, EditorModule, RouterModule, DatePipe, MarcoAdminComponent, IconoComponent],
  templateUrl: './blog-admin.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './blog-admin.component.scss',
  // El editor se carga desde la propia web, no desde la nube de TinyMCE (ver editorConfig)
  providers: [{ provide: TINYMCE_SCRIPT_SRC, useValue: '/tinymce/tinymce.min.js' }]
})
export class BlogAdminComponent implements OnInit {
  private fb = inject(FormBuilder);
  private blogService = inject(BlogService);
  private notificaciones = inject(NotificacionesService);
  private route = inject(ActivatedRoute);

  blogs = signal<Blog[]>([]);
  cargando = signal(true);
  /** null: formulario cerrado; 'nueva'; o la nota que se está editando */
  editando = signal<Blog | 'nueva' | null>(null);
  guardando = signal(false);
  /** Categorías ya usadas, para sugerirlas al escribir */
  categorias = computed(() => [...new Set(this.blogs().map(b => nombreCategoria(b.categoria)))]);
  selectedFile: File | null = null;

  blogForm = this.fb.group({
    titulo: ['', [Validators.required, Validators.minLength(5)]],
    contenido: ['', [Validators.required, Validators.minLength(20)]],
    categoria: [''],
    status: ['true'],
  });

  // TinyMCE se sirve desde la propia web (/tinymce, copiado en angular.json) con licencia GPL:
  // no depende de la nube de TinyMCE ni de registrar el dominio con una API key.
  readonly editorConfig = {
    base_url: '/tinymce',
    suffix: '.min',
    promotion: false,
    branding: false,
    // Formatos con nombre en castellano (el título de la nota ya es el h1 de la página)
    block_formats: 'Párrafo=p; Título=h2; Subtítulo=h3; Cita=blockquote',
    height: 480,
    menubar: false,
    plugins: ['advlist', 'autolink', 'lists', 'link', 'image', 'charmap', 'preview', 'anchor', 'searchreplace', 'wordcount'],
    toolbar: 'undo redo | blocks | bold italic | link blockquote | bullist numlist | removeformat',
    content_style: 'body { font-family: Georgia, serif; font-size: 18px; line-height: 1.6; color: #171717 }',
  };

  ngOnInit(): void {
    this.cargarBlogs();
    if (this.route.snapshot.queryParamMap.get('nuevo')) this.nueva();
  }

  cargarBlogs(): void {
    this.blogService.cargarBlogs().subscribe({
      next: blogs => {
        // Primero las publicadas, de la más reciente a la más antigua; al final, las sin publicar
        this.blogs.set(notasRecientes(blogs, blogs.length).concat(blogs.filter(b => b.status === false)));
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al obtener las notas', err);
        this.cargando.set(false);
      },
    });
  }

  imagen(b: Blog): string | null {
    return b.photo ? `${environment.endpoint}assets/img/${b.photo}` : null;
  }

  categoria(b: Blog): string {
    return nombreCategoria(b.categoria);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.length ? input.files[0] : null;
  }

  nueva(): void {
    this.blogForm.reset({ titulo: '', contenido: '', categoria: '', status: 'true' });
    this.selectedFile = null;
    this.editando.set('nueva');
  }

  editarBlog(blog: Blog): void {
    this.blogForm.reset({
      titulo: blog.titulo,
      contenido: blog.contenido,
      categoria: blog.categoria,
      status: String(blog.status !== false),
    });
    this.selectedFile = null;
    this.editando.set(blog);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  cancelar(): void {
    this.editando.set(null);
    this.blogForm.reset();
    this.selectedFile = null;
  }

  guardar(): void {
    if (this.blogForm.invalid) {
      this.blogForm.markAllAsTouched();
      this.notificaciones.mostrarError('Revisa los campos marcados');
      return;
    }
    const v = this.blogForm.getRawValue();
    const datos = new FormData();
    datos.append('titulo', v.titulo ?? '');
    datos.append('contenido', v.contenido ?? '');
    datos.append('categoria', v.categoria ?? '');
    datos.append('autor', 'Paola Miramontes');
    datos.append('status', v.status ?? 'true');
    if (this.selectedFile) datos.append('photo', this.selectedFile);

    const editando = this.editando();
    const peticion = editando && editando !== 'nueva'
      ? this.blogService.updateBlog(editando.id_blog, datos)
      : this.blogService.createBlog(datos);

    this.guardando.set(true);
    peticion.subscribe({
      next: () => {
        this.notificaciones.mostrarExito(editando === 'nueva' ? 'Nota creada' : 'Nota actualizada');
        this.guardando.set(false);
        this.cancelar();
        this.cargarBlogs();
      },
      error: err => {
        // El formulario se queda abierto con los datos para poder corregirlos
        console.error('Error al guardar la nota', err);
        this.guardando.set(false);
        this.notificaciones.mostrarError(err?.error?.message || 'No se ha podido guardar la nota');
      },
    });
  }

  eliminarBlog(blog: Blog): void {
    if (!confirm(`¿Eliminar la nota «${blog.titulo}»? No se puede deshacer.`)) return;
    this.blogService.deleteBlog(blog.id_blog).subscribe({
      next: () => {
        this.notificaciones.mostrarExito('Nota eliminada');
        this.cargarBlogs();
      },
      error: err => {
        console.error('Error al eliminar la nota', err);
        this.notificaciones.mostrarError('No se ha podido eliminar la nota');
      },
    });
  }
}
