# Identidad visual: «La ronda»

El mate no se toma solo: pasa de mano en mano. La web funciona como una revista de la
comunidad donde cada sección es un turno y las fotos de la gente son las protagonistas.

## Principios

1. **Compartimentos, no tarjetas.** Filetes de tinta de 1,5 px dividen la página, como la
   retícula de Joaquín Torres García. Sin sombras, sin degradados, esquinas de 2 px.
2. **La referencia uruguaya viene de la cultura**, no de la bandera como decoración:
   Torres García («Nuestro norte es el Sur»), Barradas, el candombe, el mate.
3. **Fotos reales, siempre.** Nada de imágenes de stock ni generadas. Cada foto lleva un pie
   con el lugar.

## Colores (`@theme` en `src/styles.scss`)

| Token | Valor | Uso |
|---|---|---|
| `papel` | `#FFFFFF` | Fondo |
| `tostado` | `#F4F2EE` | Bandas (La ronda) |
| `tinta` | `#1D1B18` | Texto, filetes, franjas oscuras |
| `tinta-suave` | `#4A453E` | Texto secundario (9,7:1 sobre blanco) |
| `bordo` | `#9E2F22` | Acción principal (7,4:1 sobre blanco) |
| `sol` | `#C99A3A` | Sellos y foco. Nunca como color de texto sobre fondo claro |
| `celeste` | `#8EC3DD` | Solo en el logo |

## Tipografía

- **Bricolage Grotesque** (`font-display`): titulares, interfaz, antetítulos.
- **Newsreader** (`font-lectura`): entradillas, citas y textos para leer.

Las dos se sirven desde `src/fonts` (OFL, licencias en `src/assets/fonts`).

## Piezas reutilizables

- `.boton` + `.boton-bordo` / `.boton-tinta` / `.boton-sol` / `.boton-borde`, `.enlace-flecha`,
  `.antetitulo` (en `src/styles.scss`).
- `<app-icono nombre="mate" />`: iconos y pictogramas propios en SVG (sustituyen a Font Awesome).
- `<app-fondo-constructivo />`: retícula animada inspirada en Torres García, con símbolos
  uruguayos. Su intensidad se ajusta con `--opacidad-simbolo`, `--opacidad-reticula` y
  `--opacidad-bloque`. Respeta `prefers-reduced-motion` y se pausa fuera de pantalla.

## Imágenes

Los originales de `src/assets/img` no se tocan. Las variantes AVIF/WebP para `srcset` se
generan en `src/assets/img/r/` con `scripts/optimizar-imagenes.cjs` (ver instrucciones en el
propio script).
