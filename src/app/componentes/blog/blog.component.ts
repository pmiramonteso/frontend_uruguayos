import { Component, OnInit, ChangeDetectionStrategy, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BlogService } from '../../service/blog.service';
import { FooterComponent } from '../footer/footer.component';
import { IconoComponent } from '../icono/icono.component';
import { Blog } from '../../interface/blog';
import { environment } from '../../environments/environment';
import { entradilla, nombreCategoria, notasRecientes } from '../home/home.datos';

export interface NotaRevista extends Blog {
  imagen: string;
  resumen: string;
}

/** Color del cuadradito de cada categoría (se repite en orden si hay más categorías). */
export const MARCAS_CATEGORIA = ['var(--color-rojo)', 'var(--color-amarillo)', 'var(--color-azul)', 'var(--color-naranja)'];

@Component({
  selector: 'app-blog',
  imports: [RouterModule, FooterComponent, IconoComponent, DatePipe],
  templateUrl: './blog.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './blog.component.scss'
})
export class BlogComponent implements OnInit {
  private blogService = inject(BlogService);
  private readonly imagenPorDefecto = 'assets/img/default-blog.webp';

  notas = signal<NotaRevista[]>([]);
  cargando = signal(true);
  categoriaActiva = signal<string | null>(null);

  /** Categorías presentes en las notas, en el orden en que aparecen. */
  categorias = computed(() => [...new Set(this.notas().map(n => n.categoria || 'General'))]);

  filtradas = computed(() => {
    const activa = this.categoriaActiva();
    return activa ? this.notas().filter(n => (n.categoria || 'General') === activa) : this.notas();
  });

  ngOnInit(): void {
    this.blogService.cargarBlogs().subscribe({
      next: blogs => {
        this.notas.set(notasRecientes(blogs, blogs.length).map(b => ({
          ...b,
          categoria: nombreCategoria(b.categoria),
          imagen: b.photo ? `${environment.endpoint}assets/img/${b.photo}` : this.imagenPorDefecto,
          resumen: entradilla(b.contenido ?? '', 160),
        })));
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al obtener las notas', err);
        this.cargando.set(false);
      },
    });
  }

  marca(categoria: string): string {
    const i = this.categorias().indexOf(categoria || 'General');
    return MARCAS_CATEGORIA[Math.max(i, 0) % MARCAS_CATEGORIA.length];
  }

  /** Minutos de lectura a ~200 palabras por minuto. */
  minutos(nota: Blog): number {
    const palabras = entradilla(nota.contenido ?? '', 100000).split(/\s+/).length;
    return Math.max(1, Math.round(palabras / 200));
  }
}
