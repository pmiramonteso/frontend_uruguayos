import { Component, ChangeDetectionStrategy, OnInit, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { GraficosService } from '../../service/graficos.service';
import { Grafico } from '../../interface/grafico';
import { FooterComponent } from '../footer/footer.component';
import {
  aniosConPaises, espanaPorAnio, nacionalidadUltima, paisesDelAnio, puestoEspana, sexoUltimo, totalMundoUltimo,
} from './cifras.datos';

/**
 * «En cifras»: los datos de la emigración uruguaya, con gráficos hechos en HTML y CSS
 * (barras de un solo color, el dato que importa en rojo, tooltip al pasar el ratón o con
 * el teclado y una tabla alternativa). Sin librerías de gráficos.
 */
@Component({
  selector: 'app-graficos',
  imports: [FooterComponent, DecimalPipe],
  templateUrl: './graficos.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './graficos.component.scss'
})
export class GraficosComponent implements OnInit {
  private graficosService = inject(GraficosService);

  private datos = signal<Grafico[]>([]);
  cargando = signal(true);
  error = signal(false);

  verTabla = signal(false);
  activo = signal<number | null>(null);
  anioPaises = signal<number | null>(null);

  espana = computed(() => espanaPorAnio(this.datos()));
  ultimoEspana = computed(() => this.espana().at(-1) ?? null);
  maximoEspana = computed(() => this.espana().reduce<{ anio: number; valor: number } | null>((m, p) => (!m || p.valor > m.valor ? p : m), null));
  nacionalidad = computed(() => nacionalidadUltima(this.datos()));
  mundo = computed(() => totalMundoUltimo(this.datos()));
  sexo = computed(() => sexoUltimo(this.datos()));
  anios = computed(() => aniosConPaises(this.datos()));
  anioElegido = computed(() => this.anioPaises() ?? this.anios().at(-1) ?? null);
  paises = computed(() => {
    const a = this.anioElegido();
    return a ? paisesDelAnio(this.datos(), a) : [];
  });
  puesto = computed(() => {
    const u = this.ultimoEspana();
    return u ? puestoEspana(this.datos(), u.anio) : null;
  });

  /** Escala de las barras de España: el máximo, redondeado hacia arriba a la decena de mil. */
  private techo = computed(() => Math.ceil((this.maximoEspana()?.valor ?? 1) / 10000) * 10000);

  ngOnInit(): void {
    this.graficosService.getDatos().subscribe({
      next: d => {
        this.datos.set(d);
        this.cargando.set(false);
      },
      error: err => {
        console.error('Error al obtener los datos', err);
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }

  alto(valor: number): number {
    return (valor / this.techo()) * 100;
  }

  ancho(valor: number): number {
    const max = this.paises()[0]?.valor ?? 1;
    return (valor / max) * 100;
  }

  porcentaje(parte: number, total: number): number {
    return Math.round((parte / total) * 100);
  }

  /** Años que llevan su valor escrito sobre la barra: el primero, el máximo y el último. */
  etiquetada(anio: number): boolean {
    const s = this.espana();
    return anio === s[0]?.anio || anio === this.maximoEspana()?.anio || anio === s.at(-1)?.anio;
  }
}
