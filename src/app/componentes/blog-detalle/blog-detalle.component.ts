import { Component, OnInit, ChangeDetectionStrategy, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { BlogService } from '../../service/blog.service';
import { Blog } from '../../interface/blog';
import { environment } from '../../environments/environment';
import { FooterComponent } from '../footer/footer.component';
import { SeoService } from '../../service/seo.service';
import { entradilla, nombreCategoria, notasRecientes } from '../home/home.datos';

interface NotaRelacionada extends Blog {
  imagen: string;
}

@Component({
  selector: 'app-blog-detalle',
  imports: [RouterModule, FooterComponent, DatePipe],
  templateUrl: './blog-detalle.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './blog-detalle.component.scss'
})
export class BlogDetalleComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private blogService = inject(BlogService);
  private seo = inject(SeoService);
  private destroyRef = inject(DestroyRef);

  blog = signal<Blog | null>(null);
  noEncontrada = signal(false);
  relacionadas = signal<NotaRelacionada[]>([]);
  copiado = signal(false);

  ngOnInit(): void {
    // Al pasar de una nota a otra desde «Sigue leyendo» el componente se reutiliza:
    // hay que escuchar los cambios del parámetro, no leerlo una sola vez
    const sub = this.route.paramMap.subscribe(params => {
      const id = Number(params.get('id'));
      if (id) this.cargar(id);
    });
    this.destroyRef.onDestroy(() => sub.unsubscribe());
  }

  private cargar(id: number): void {
    this.blog.set(null);
    this.noEncontrada.set(false);
    this.copiado.set(false);

    this.blogService.cargarBlogPorId(id).subscribe({
      next: blog => {
        if (!blog) {
          this.noEncontrada.set(true);
          this.seo.setPagina('Nota no encontrada', undefined, true);
          return;
        }
        this.blog.set({ ...blog, categoria: nombreCategoria(blog.categoria), photo: blog.photo ? `${environment.endpoint}assets/img/${blog.photo}` : undefined });
        this.seo.setPagina(blog.titulo, entradilla(blog.contenido, 155), false, {
          tipo: 'article',
          imagen: blog.photo ? `${environment.endpoint}assets/img/${blog.photo}` : undefined,
        });
        if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
      },
      error: err => {
        console.error('Error al obtener la nota', err);
        this.noEncontrada.set(true);
        this.seo.setPagina('Nota no encontrada', undefined, true);
      },
    });

    this.blogService.cargarBlogs().subscribe({
      next: blogs => this.relacionadas.set(
        notasRecientes(blogs.filter(b => b.id_blog !== id), 2).map(b => ({
          ...b,
          categoria: nombreCategoria(b.categoria),
          imagen: b.photo ? `${environment.endpoint}assets/img/${b.photo}` : 'assets/img/default-blog.webp',
        }))
      ),
      error: err => console.error('Error al obtener las notas relacionadas', err),
    });
  }

  minutos(nota: Blog): number {
    const palabras = entradilla(nota.contenido ?? '', 100000).split(/\s+/).length;
    return Math.max(1, Math.round(palabras / 200));
  }

  private get url(): string {
    return typeof location !== 'undefined' ? location.href : '';
  }

  enlaceWhatsapp(nota: Blog): string {
    return `https://wa.me/?text=${encodeURIComponent(`${nota.titulo} ${this.url}`)}`;
  }

  enlaceFacebook(): string {
    return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(this.url)}`;
  }

  copiarEnlace(): void {
    navigator.clipboard?.writeText(this.url).then(() => {
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2500);
    });
  }
}
