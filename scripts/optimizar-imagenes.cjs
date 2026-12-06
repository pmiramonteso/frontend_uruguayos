// Genera las variantes responsive (AVIF y WebP) de las fotos que usa la web.
// Los originales de src/assets/img no se tocan: las variantes van a src/assets/img/r/.
//
// Uso (sharp no es dependencia del proyecto; se instala solo para ejecutar esto):
//   npm i --no-save sharp && node scripts/optimizar-imagenes.cjs
//
// Para añadir una foto: una entrada en IMAGENES con los anchos que se van a servir
// (los que aparecen en el srcset de la plantilla) y, si hace falta, un recorte.
const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const ORIGEN = path.join(__dirname, '..', 'src', 'assets', 'img');
const DESTINO = path.join(ORIGEN, 'r');

const IMAGENES = [
  // La ronda
  { archivo: 'mate-pato.webp', nombre: 'mate-pato', anchos: [640, 960] },
  { archivo: 'mate-bunkers.webp', nombre: 'mate-bunkers', anchos: [480, 960, 1440] },
  { archivo: 'mate-sevilla.jpeg', nombre: 'mate-sevilla', anchos: [400, 768] },
  { archivo: 'mate-vivi.jpeg', nombre: 'mate-vivi', anchos: [434] },
  { archivo: 'mate-primo.jpeg', nombre: 'mate-primo', anchos: [400, 800] },
  // Resto de la portada
  { archivo: 'asado.webp', nombre: 'asado', anchos: [640] },
  { archivo: 'img-paola.webp', nombre: 'img-paola', anchos: [288] },
  { archivo: 'logo-uru.png', nombre: 'logo-uru', anchos: [320] },
  { archivo: 'logo-blanco.png', nombre: 'logo-blanco', anchos: [320] },
];

async function main() {
  fs.mkdirSync(DESTINO, { recursive: true });
  for (const img of IMAGENES) {
    for (const ancho of img.anchos) {
      let base = sharp(path.join(ORIGEN, img.archivo));
      if (img.recorte) base = base.extract(img.recorte);
      // Nunca ampliar: si el original es más pequeño se queda en su tamaño
      base = base.resize({ width: ancho, withoutEnlargement: true });
      for (const [formato, opciones] of [['avif', { quality: 55 }], ['webp', { quality: 78 }]]) {
        const salida = path.join(DESTINO, `${img.nombre}-${ancho}.${formato}`);
        const info = await base.clone().toFormat(formato, opciones).toFile(salida);
        console.log(`${path.basename(salida).padEnd(34)} ${info.width}x${info.height}  ${(info.size / 1024).toFixed(0)} KB`);
      }
    }
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
