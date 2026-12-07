import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, inject, input, signal,
} from '@angular/core';

type Simbolo =
  // Del repertorio de Torres García
  | 'sol' | 'pez' | 'barco' | 'reloj' | 'hombre' | 'casa' | 'ancla' | 'estrella'
  | 'luna' | 'escalera' | 'triangulo' | 'llave'
  // Uruguayos
  | 'bandera' | 'pelota' | 'mate' | 'termo' | 'tambor' | 'copa'
  // Palabras
  | 'texto';

type Color = 'amarillo' | 'rojo' | 'azul' | 'naranja' | 'negro';

interface Celda {
  ancho: number;
  simbolo?: Simbolo;
  texto?: string;    // para simbolo 'texto'
  bloque?: Color;    // compartimento que se rellena de color plano
}

interface Fila {
  alto: number;
  celdas: Celda[];
}

interface CeldaColocada extends Celda {
  x: number; y: number; w: number; h: number;
  orden: number;
}

/**
 * Fondo animado inspirado en el universalismo constructivo de Joaquín Torres García:
 * una retícula irregular de compartimentos, cada uno con un símbolo dibujado a trazo
 * (los de Torres García y otros muy uruguayos: la bandera, la pelota, el mate, el termo,
 * el tambor de candombe, la Copa de 1930). Los símbolos se dibujan y se desvanecen por
 * turnos, como la ronda del mate, y algunos compartimentos se rellenan de color plano.
 *
 * - Decorativo: aria-hidden y sin interacción (pointer-events: none).
 * - Solo anima stroke-dashoffset y opacity en elementos pequeños: coste mínimo.
 * - Se pausa cuando no está en pantalla, y con prefers-reduced-motion queda quieto
 *   mostrando la composición completa.
 * - La retícula mide 1200 × 600 y recorta por los lados en pantallas estrechas:
 *   los símbolos más reconocibles están en el centro.
 *
 * Se coloca dentro de un contenedor con position: relative:
 *   <app-fondo-constructivo tono="tinta" />
 */
@Component({
  selector: 'app-fondo-constructivo',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'aria-hidden': 'true',
    '[class.tono-papel]': "tono() === 'papel'",
    '[class.pausado]': '!visible()',
  },
  styleUrl: './fondo-constructivo.component.scss',
  template: `
    <svg viewBox="0 0 1200 600" preserveAspectRatio="xMidYMid slice" focusable="false">
      <!-- Bloques de color plano -->
      @for (c of bloques; track $index) {
        <rect [attr.class]="'bloque bloque-' + c.bloque"
              [attr.x]="c.x" [attr.y]="c.y" [attr.width]="c.w" [attr.height]="c.h"
              [style.animation-delay.s]="$index * 1.5 + 0.5" />
      }
      <!-- Retícula -->
      <g class="reticula">
        @for (l of lineas; track $index) {
          <path [attr.d]="l" pathLength="1" [style.animation-delay.s]="$index * 0.05" />
        }
      </g>
      <!-- Símbolos -->
      @for (c of conSimbolo; track $index) {
        <g class="simbolo" [attr.transform]="transformar(c)" [style.animation-delay.s]="c.orden * 0.22 + 0.3">
          @switch (c.simbolo) {
            @case ('sol') { <circle cx="50" cy="50" r="18" pathLength="1"/><path d="M50 8v14M50 78v14M8 50h14M78 50h14M20 20l10 10M70 70l10 10M20 80l10-10M70 30l10-10" pathLength="1"/> }
            @case ('pez') { <path d="M8 50c18-26 46-26 64 0-18 26-46 26-64 0z" pathLength="1"/><path d="M72 50l20-16v32z" pathLength="1"/><circle cx="26" cy="46" r="3" pathLength="1"/> }
            @case ('barco') { <path d="M10 68h80l-12 20H22z" pathLength="1"/><path d="M50 68V10" pathLength="1"/><path d="M50 14l30 44H50" pathLength="1"/><path d="M45 22L22 58h23" pathLength="1"/> }
            @case ('reloj') { <circle cx="50" cy="50" r="38" pathLength="1"/><path d="M50 24v26l18 12" pathLength="1"/> }
            @case ('hombre') { <circle cx="50" cy="18" r="10" pathLength="1"/><path d="M50 28v36M26 42h48M50 64L34 92M50 64l16 28" pathLength="1"/> }
            @case ('casa') { <path d="M14 90V44l36-30 36 30v46z" pathLength="1"/><path d="M40 90V62h20v28" pathLength="1"/> }
            @case ('ancla') { <circle cx="50" cy="16" r="7" pathLength="1"/><path d="M50 23v66M32 38h36" pathLength="1"/><path d="M16 62c4 18 18 27 34 27s30-9 34-27" pathLength="1"/> }
            @case ('estrella') { <path d="M50 8l11 30h32L67 57l10 32-27-19-27 19 10-32L7 38h32z" pathLength="1"/> }
            @case ('luna') { <path d="M64 12a38 38 0 1 0 0 76 30 30 0 1 1 0-76z" pathLength="1"/> }
            @case ('escalera') { <path d="M30 6v88M70 6v88M30 22h40M30 42h40M30 62h40M30 82h40" pathLength="1"/> }
            @case ('triangulo') { <path d="M50 10l40 76H10z" pathLength="1"/><path d="M50 40v46" pathLength="1"/> }
            @case ('llave') { <circle cx="28" cy="50" r="16" pathLength="1"/><path d="M44 50h46M78 50v14M66 50v10" pathLength="1"/> }
            @case ('bandera') {
              <!-- Nueve franjas y el Sol de Mayo en el cantón -->
              <path d="M6 20h88v60H6z" pathLength="1"/>
              <path d="M43 20v33.3H6" pathLength="1"/>
              <path d="M43 26.7h51M43 33.3h51M43 40h51M43 46.7h51M6 60h88M6 66.7h88M6 73.3h88" pathLength="1"/>
              <circle cx="24.5" cy="36.7" r="5.5" pathLength="1"/>
              <path d="M24.5 25.5v3.5M24.5 44.4v3.5M13.3 36.7h3.5M32.2 36.7h3.5M16.6 28.8l2.4 2.4M30 42.2l2.4 2.4M16.6 44.6l2.4-2.4M30 31.2l2.4-2.4" pathLength="1"/>
            }
            @case ('pelota') {
              <circle cx="50" cy="50" r="40" pathLength="1"/>
              <path d="M50 37l12.4 9-4.7 14.6H42.3L37.6 46z" pathLength="1"/>
              <path d="M50 37V10M62.4 46l25.7-8.4M57.7 60.6l15.9 21.8M42.3 60.6L26.4 82.4M37.6 46l-25.7-8.4" pathLength="1"/>
            }
            @case ('mate') { <path d="M28 40c0-6 5-9 22-9s22 3 22 9c0 24-7 48-22 48S28 64 28 40z" pathLength="1"/><path d="M56 31L74 4" pathLength="1"/><path d="M30 48h40" pathLength="1"/> }
            @case ('termo') { <path d="M36 28h28v64H36z" pathLength="1"/><path d="M40 12h20v16H40z" pathLength="1"/><path d="M45 12V6h10v6" pathLength="1"/><path d="M64 40h9v32h-9" pathLength="1"/><path d="M36 82h28" pathLength="1"/> }
            @case ('tambor') {
              <!-- Tambor de candombe con su palo -->
              <ellipse cx="50" cy="16" rx="20" ry="6" pathLength="1"/>
              <path d="M30 16l7 76h26l7-76" pathLength="1"/>
              <path d="M31.5 32l37 14M33 52l34-14M34.5 68l31 12M36 86l28-12" pathLength="1"/>
              <path d="M72 4L90 26" pathLength="1"/>
            }
            @case ('copa') {
              <path d="M30 10h40v20c0 15-9 26-20 26S30 45 30 30z" pathLength="1"/>
              <path d="M30 16H17c0 14 6 20 15 21M70 16h13c0 14-6 20-15 21" pathLength="1"/>
              <path d="M50 56v18M38 74h24v16H38z" pathLength="1"/>
            }
            @case ('texto') { <text x="50" y="64" text-anchor="middle" class="palabra">{{ c.texto }}</text> }
          }
        </g>
      }
    </svg>
  `,
})
export class FondoConstructivoComponent {
  /** 'tinta': trazos oscuros sobre papel. 'papel': trazos claros sobre fondo tinta. */
  tono = input<'tinta' | 'papel'>('tinta');

  protected visible = signal(true);

  // Retícula de 1200 × 600 en cuatro filas de compartimentos de distinto ancho
  private readonly filas: Fila[] = [
    { alto: 140, celdas: [
      { ancho: 170, simbolo: 'sol' }, { ancho: 160, simbolo: 'pez' }, { ancho: 230, simbolo: 'barco', bloque: 'amarillo' },
      { ancho: 140, simbolo: 'estrella' }, { ancho: 200, simbolo: 'texto', texto: 'URUGUAY' }, { ancho: 160, simbolo: 'reloj', bloque: 'azul' },
      { ancho: 140, simbolo: 'luna' },
    ] },
    { alto: 120, celdas: [
      { ancho: 120, simbolo: 'llave' }, { ancho: 210, simbolo: 'texto', texto: 'SUR' }, { ancho: 120, bloque: 'azul' },
      { ancho: 250, simbolo: 'bandera' }, { ancho: 120, simbolo: 'triangulo' }, { ancho: 240, simbolo: 'texto', texto: '1930' },
      { ancho: 140, simbolo: 'copa', bloque: 'rojo' },
    ] },
    { alto: 170, celdas: [
      { ancho: 210, simbolo: 'hombre', bloque: 'rojo' }, { ancho: 120, simbolo: 'escalera' }, { ancho: 230, simbolo: 'mate' },
      { ancho: 140, simbolo: 'pelota' }, { ancho: 200, simbolo: 'tambor' }, { ancho: 300, simbolo: 'sol', bloque: 'amarillo' },
    ] },
    { alto: 170, celdas: [
      { ancho: 120, simbolo: 'ancla' }, { ancho: 180, simbolo: 'casa' }, { ancho: 150, simbolo: 'termo' },
      { ancho: 190, simbolo: 'texto', texto: 'UY' }, { ancho: 180, simbolo: 'pez', bloque: 'naranja' }, { ancho: 160, simbolo: 'estrella' },
      { ancho: 220, simbolo: 'barco' },
    ] },
  ];

  protected celdas: CeldaColocada[] = this.colocar();
  protected conSimbolo = this.celdas.filter(c => c.simbolo);
  protected bloques = this.celdas.filter(c => c.bloque);
  protected lineas = this.trazarLineas();

  private colocar(): CeldaColocada[] {
    const celdas: CeldaColocada[] = [];
    let y = 0;
    for (const fila of this.filas) {
      let x = 0;
      for (const celda of fila.celdas) {
        celdas.push({ ...celda, x, y, w: celda.ancho, h: fila.alto, orden: 0 });
        x += celda.ancho;
      }
      y += fila.alto;
    }
    // Orden de aparición salteado (no de izquierda a derecha), para que la ronda «salte»
    const conSimbolo = celdas.filter(c => c.simbolo);
    conSimbolo.forEach((c, i) => (c.orden = (i * 7) % conSimbolo.length));
    return celdas;
  }

  // Filetes: uno horizontal entre filas y los verticales que separan cada compartimento
  private trazarLineas(): string[] {
    const lineas: string[] = [];
    let y = 0;
    this.filas.forEach((fila, i) => {
      if (i > 0) lineas.push(`M0 ${y}H1200`);
      let x = 0;
      fila.celdas.slice(0, -1).forEach(c => {
        x += c.ancho;
        lineas.push(`M${x} ${y}V${y + fila.alto}`);
      });
      y += fila.alto;
    });
    return lineas;
  }

  protected transformar(c: CeldaColocada): string {
    const lado = Math.min(c.w, c.h) * 0.62;
    const escala = lado / 100;
    const x = c.x + (c.w - lado) / 2;
    const y = c.y + (c.h - lado) / 2;
    return `translate(${x} ${y}) scale(${escala})`;
  }

  constructor() {
    const el = inject(ElementRef<HTMLElement>).nativeElement;
    const destroyRef = inject(DestroyRef);
    // Pausar la animación cuando el fondo no se ve
    afterNextRender(() => {
      if (typeof IntersectionObserver === 'undefined') return;
      const io = new IntersectionObserver(([e]) => this.visible.set(e.isIntersecting));
      io.observe(el);
      destroyRef.onDestroy(() => io.disconnect());
    });
  }
}
