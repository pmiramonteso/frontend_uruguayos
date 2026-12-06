# Identidad visual: «La ronda»

El mate no se toma solo: pasa de mano en mano. La web funciona como una revista de la
comunidad donde cada sección es un turno y las fotos de la gente son las protagonistas.

## Principios

1. **Compartimentos, no tarjetas.** Filetes negros de 1,5 px dividen la página, como la
   retícula de Joaquín Torres García. Sin sombras, sin degradados, esquinas de 2 px.
2. **La referencia uruguaya viene de la cultura**, no de la bandera como decoración:
   Torres García («Nuestro norte es el Sur»), Barradas, el candombe, el mate.
3. **Fotos reales, siempre.** Nada de imágenes de stock ni generadas. Cada foto lleva un pie
   con el lugar.

## Colores (`@theme` en `src/styles.scss`)

Paleta inspirada en el universalismo constructivo de Torres García: primarios intensos sobre
fondo blanco, crema en superficies secundarias y negro para la estructura. Sin degradados.

**Paleta base** (para ilustraciones y la retícula animada):
rojo `#D52B20` · amarillo `#F2C500` · azul `#164E91` · crema `#F5E9CE` ·
negro `#171717` · naranja `#E87532` · blanco `#FFFFFF`.

Reparto orientativo: 50 % blanco y crema · 20 % negro · 15 % amarillo · 10 % rojo · 5 % azul;
naranja, puntual.

**Tokens semánticos** (los que usan los componentes: `bg-background`, `text-primary`...):

| Token | Color | Uso |
|---|---|---|
| `background` | blanco | Fondo |
| `foreground` | negro | Texto y franjas oscuras |
| `border` | negro | Filetes y bordes |
| `primary` / `primary-foreground` | rojo / blanco | Botones y llamadas a la acción (5:1) |
| `secondary` | azul | Enlaces, antetítulos, detalles (8,3:1 sobre blanco) |
| `accent` / `accent-foreground` | amarillo / negro | Fondos destacados, sellos (10,9:1) |
| `complementary` | naranja | Toques puntuales, hovers |
| `surface` | blanco | Menús, campos y modales |
| `muted` / `muted-foreground` | crema / gris cálido | Paneles y bandas secundarias; texto secundario (9,5:1) |

**Reglas de contraste**: el rojo sobre blanco da 5:1 (vale para texto), pero sobre crema
(4,15:1) solo para texto grande (≥ 24 px) o elementos gráficos. Naranja y amarillo nunca como
color de texto sobre fondos claros.

Los colores `pastel*` de `styles.scss` no son de la paleta: son los colores de evento que se
guardan en la base de datos.

## Tipografía

- **Bricolage Grotesque** (`font-display`): titulares, interfaz, antetítulos.
- **Newsreader** (`font-lectura`): entradillas, citas y textos para leer.

Las dos se sirven desde `src/fonts` (OFL, licencias en `src/assets/fonts`).

## Piezas reutilizables

- `.boton` + `.boton-primario` / `.boton-oscuro` / `.boton-acento` / `.boton-borde`,
  `.enlace-flecha`, `.antetitulo` (en `src/styles.scss`).
- `<app-icono nombre="mate" />`: iconos y pictogramas propios en SVG (sustituyen a Font Awesome).
- `<app-fondo-constructivo />`: retícula animada inspirada en Torres García, con símbolos
  uruguayos y bloques de color plano. Su intensidad se ajusta con `--opacidad-simbolo`,
  `--opacidad-reticula` y `--opacidad-bloque`. Respeta `prefers-reduced-motion` y se pausa
  fuera de pantalla.

## Panel de administración

Todas las pantallas del panel van dentro de `<app-marco-admin titulo="…">` (barra lateral, cabecera
y botones de acción con el atributo `acciones`). Piezas en `src/styles.scss`: `.lista-admin` /
`.fila-admin` (listas), `.formulario-admin` (altas y ediciones), `.etiqueta`, `.boton-pequeno`,
`.boton-peligro`.

## Imagen para compartir y SEO

- Imagen al compartir (og:image): `src/assets/img/og-uruguayos-en-espana.jpg` (1200×630). Su plantilla es
  `scripts/imagen-compartir.html`: se abre en Chrome a 1200×630, se captura y se guarda como JPG.
  Si se cambia, mejor con un nombre de archivo nuevo (Facebook y WhatsApp guardan la anterior en caché).
- Títulos y descripciones de las páginas públicas: `src/app/seo-paginas.json`.
- `npm run seo` (tras `ng build`; en el despliegue va solo) genera `/paginas/<ruta>.html` con las
  etiquetas para compartir y los datos de Schema.org de cada página y nota, y el `sitemap.xml`.

## Imágenes

Los originales de `src/assets/img` no se tocan. Las variantes AVIF/WebP para `srcset` se
generan en `src/assets/img/r/` con `scripts/optimizar-imagenes.cjs` (ver instrucciones en el
propio script).
