// Genera, a partir de la web compilada, un HTML por cada ruta pública y por cada nota de la revista
// con sus etiquetas ya escritas (título, descripción, canonical, Open Graph, X y datos estructurados
// de Schema.org), y el sitemap.xml con las notas.
//
// Por qué: WhatsApp, Facebook, X o Telegram no ejecutan JavaScript. Sin esto, al compartir cualquier
// enlace se ve la ficha genérica de index.html. El servidor entrega estas copias (reglas del .htaccess
// en .github/deploy/deploy.sh) y, una vez cargada, la app funciona igual que siempre.
//
// Uso (después de ng build):
//   node scripts/paginas-seo.mjs [carpeta-compilada]
//   API_URL=https://staging.uruguayosenespanya.com node scripts/paginas-seo.mjs   (de dónde leer los datos)
//
// Si la API no responde, genera igualmente las páginas de las secciones y avisa (no rompe el despliegue).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = process.argv[2] ?? join(raiz, 'dist', 'proj_uruguayos', 'browser');
const API = (process.env.API_URL ?? 'https://uruguayosenespanya.com').replace(/\/$/, '');
// Las URL canónicas son siempre las de producción (staging no se indexa: su robots.txt lo bloquea)
const SITIO = 'https://uruguayosenespanya.com';
const NOMBRE = 'Uruguayos en España';
const IMAGEN = { url: `${SITIO}/assets/img/og-uruguayos-en-espana.jpg`, ancho: 1200, alto: 630, alt: 'Uruguayos en España: Compartir. La comunidad de uruguayos en España' };
const ANCHO_MINIMO_IMAGEN = 600;

const paginas = JSON.parse(readFileSync(join(raiz, 'src', 'app', 'seo-paginas.json'), 'utf8'));
const plantilla = readFileSync(join(DIST, 'index.html'), 'utf8');

// ---------- Utilidades de texto ----------

const ENTIDADES = {
  nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", laquo: '«', raquo: '»', ldquo: '“', rdquo: '”',
  lsquo: '‘', rsquo: '’', hellip: '…', ndash: '–', mdash: '—', iquest: '¿', iexcl: '¡', deg: '°', euro: '€',
  aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', Aacute: 'Á', Eacute: 'É', Iacute: 'Í',
  Oacute: 'Ó', Uacute: 'Ú', ntilde: 'ñ', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', ccedil: 'ç', Ccedil: 'Ç',
  agrave: 'à', egrave: 'è', ograve: 'ò', middot: '·',
};
const decodificar = t => t
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n))
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
  .replace(/&([a-z]+);/gi, (m, e) => ENTIDADES[e] ?? m);
const textoPlano = html => decodificar(String(html ?? '').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const resumir = (t, max = 155) => {
  if (t.length <= max) return t;
  const corte = t.slice(0, max - 1);
  return corte.slice(0, corte.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '') + '…';
};
const escapar = t => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const capitalizar = t => (t ? t.charAt(0).toLocaleUpperCase('es') + t.slice(1) : 'General');

// ---------- Etiquetas ----------

/** Sustituye (o añade antes de </head>) una etiqueta <meta> identificada por name/property. */
function meta(html, atributo, clave, valor) {
  const re = new RegExp(`<meta ${atributo}="${clave.replace(/[:.]/g, '\\$&')}"[^>]*>\\s*`, 'g');
  const sin = html.replace(re, '');
  if (valor == null) return sin;
  return sin.replace('</head>', `  <meta ${atributo}="${clave}" content="${escapar(valor)}">\n</head>`);
}

function construir({ ruta, titulo, descripcion, imagen = IMAGEN, tipo = 'website', extra = [], datos = [] }) {
  const url = `${SITIO}/${ruta}`;
  const tituloCompleto = `${titulo} | ${NOMBRE}`;
  let h = plantilla
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapar(tituloCompleto)}</title>`)
    .replace(/<link rel="canonical"[^>]*>/, `<link rel="canonical" href="${url}">`);
  if (!h.includes('rel="canonical"')) h = h.replace('</head>', `  <link rel="canonical" href="${url}">\n</head>`);
  const etiquetas = [
    ['name', 'description', descripcion],
    ['name', 'robots', 'index, follow'],
    ['property', 'og:type', tipo],
    ['property', 'og:title', tituloCompleto],
    ['property', 'og:description', descripcion],
    ['property', 'og:url', url],
    ['property', 'og:image', imagen.url],
    ['property', 'og:image:width', imagen.ancho ? String(imagen.ancho) : null],
    ['property', 'og:image:height', imagen.alto ? String(imagen.alto) : null],
    ['property', 'og:image:alt', imagen.alt ?? tituloCompleto],
    ['name', 'twitter:title', tituloCompleto],
    ['name', 'twitter:description', descripcion],
    ['name', 'twitter:image', imagen.url],
    ...extra,
  ];
  for (const [atributo, clave, valor] of etiquetas) h = meta(h, atributo, clave, valor);
  for (const d of datos) {
    // «<» escapado para que el JSON no pueda cerrar la etiqueta <script>
    const json = JSON.stringify(d).replace(/</g, '\\u003c');
    h = h.replace('</head>', `  <script type="application/ld+json">${json}</script>\n</head>`);
  }
  return h;
}

function guardar(ruta, html) {
  const archivo = join(DIST, 'paginas', `${ruta}.html`);
  mkdirSync(dirname(archivo), { recursive: true });
  writeFileSync(archivo, html);
}

// ---------- Datos de la API ----------

async function leer(ruta) {
  const r = await fetch(`${API}${ruta}`, { headers: { Accept: 'application/json' } });
  if (!r.ok) throw new Error(`${ruta}: ${r.status}`);
  return (await r.json()).data ?? [];
}

/** Ancho y alto de una imagen PNG, JPEG o WebP leyendo solo su cabecera; null si no se puede. */
async function medidas(url) {
  try {
    const r = await fetch(url);
    if (!r.ok) return null;
    const b = Buffer.from(await r.arrayBuffer());
    if (b.subarray(0, 4).toString('hex') === '89504e47') return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b.subarray(0, 4).toString() === 'RIFF') {
      const t = b.subarray(12, 16).toString();
      if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (t === 'VP8L') { const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; }
      if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        const m = b[i + 1];
        const l = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xc3) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + l;
      }
    }
  } catch { /* sin medidas: se usa la imagen general */ }
  return null;
}

const hoy = new Date().toISOString().slice(0, 10);
const organizacion = {
  '@type': 'Organization',
  '@id': `${SITIO}/#organizacion`,
  name: NOMBRE,
  url: `${SITIO}/home`,
  logo: `${SITIO}/assets/img/r/logo-uru-320.webp`,
  sameAs: ['https://www.instagram.com/uruguayosenespanya', 'https://www.youtube.com/@uruguayosenespana8508'],
};

// ---------- Generación ----------

const sitemap = [];
const avisos = [];

// Secciones
for (const [ruta, p] of Object.entries(paginas)) {
  const datos = [];
  if (ruta === 'home') {
    datos.push({ '@context': 'https://schema.org', ...organizacion, foundingDate: '2021' });
    datos.push({ '@context': 'https://schema.org', '@type': 'WebSite', name: NOMBRE, url: `${SITIO}/home`, inLanguage: 'es-ES', publisher: { '@id': organizacion['@id'] } });
  }
  if (ruta === 'calendario') {
    try {
      // Un Event de Schema.org por cada actuación futura: las giras, una por fecha (con su lugar y
      // entradas); las temporadas (exposiciones), una con su inicio y su fin
      const eventos = await leer('/api/eventos');
      const comun = e => ({
        description: textoPlano(e.descripcion),
        eventStatus: 'https://schema.org/EventScheduled',
        eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        ...(e.photo ? { image: `${SITIO}/assets/img/${e.photo}` } : {}),
        isAccessibleForFree: e.entrada !== 'Pago',
        organizer: { '@id': organizacion['@id'] },
      });
      const oferta = (e, url) => (e.precio || url)
        ? { offers: { '@type': 'Offer', ...(e.precio ? { price: String(e.precio), priceCurrency: 'EUR' } : {}), url: url || `${SITIO}/calendario` } }
        : {};
      for (const e of eventos) {
        const tipo = e.tipo || 'unico';
        if (tipo === 'gira') {
          for (const f of (e.fechas ?? []).filter(f => f.fecha >= hoy)) {
            datos.push({
              '@context': 'https://schema.org', '@type': 'Event', ...comun(e),
              name: f.ciudad ? `${e.titulo} — ${f.ciudad}` : e.titulo,
              startDate: f.hora ? `${f.fecha}T${f.hora}` : f.fecha,
              location: { '@type': 'Place', name: f.lugar, address: [f.lugar, f.ciudad].filter(Boolean).join(', ') },
              ...oferta(e, f.url_entradas),
            });
          }
          continue;
        }
        if ((e.fecha_fin || e.fecha).slice(0, 10) < hoy) continue;
        const inicio = e.fecha.slice(0, 10);
        datos.push({
          '@context': 'https://schema.org', '@type': 'Event', ...comun(e),
          name: e.titulo,
          startDate: tipo === 'unico' && e.hora_inicio ? `${inicio}T${e.hora_inicio.slice(0, 5)}` : inicio,
          ...(e.fecha_fin ? { endDate: e.fecha_fin.slice(0, 10) } : {}),
          location: { '@type': 'Place', name: e.ubicacion, address: e.ubicacion },
          ...oferta(e),
        });
      }
    } catch (err) {
      avisos.push(`No se han podido leer los eventos (${err.message}): /calendario sin datos de eventos.`);
    }
  }
  guardar(ruta, construir({ ruta, titulo: p.titulo, descripcion: p.descripcion, datos }));
  sitemap.push({ loc: `${SITIO}/${ruta}`, prioridad: ruta === 'home' ? '1.0' : ruta === 'cookies' ? '0.2' : '0.8' });
}

// Notas de la revista
let notas = [];
try {
  notas = (await leer('/api/posts')).filter(n => n.status !== false && n.status !== 0 && n.status !== 'false');
} catch (err) {
  avisos.push(`No se han podido leer las notas (${err.message}): sin páginas de notas ni notas en el sitemap.`);
}
for (const n of notas) {
  const ruta = `blog/${n.id_blog}`;
  const descripcion = resumir(textoPlano(n.contenido));
  let imagen = IMAGEN;
  if (n.photo) {
    const m = await medidas(`${API}/assets/img/${n.photo}`);
    if (m && m[0] >= ANCHO_MINIMO_IMAGEN) {
      imagen = { url: `${SITIO}/assets/img/${n.photo}`, ancho: m[0], alto: m[1], alt: n.titulo };
    }
  }
  const categoria = capitalizar(n.categoria);
  guardar(ruta, construir({
    ruta,
    titulo: n.titulo,
    descripcion,
    imagen,
    tipo: 'article',
    extra: [
      ['property', 'article:published_time', n.createdAt ?? null],
      ['property', 'article:modified_time', n.updatedAt ?? null],
      ['property', 'article:section', categoria],
    ],
    datos: [{
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: n.titulo,
      description: descripcion,
      image: [imagen.url],
      ...(n.createdAt ? { datePublished: n.createdAt } : {}),
      ...(n.updatedAt ? { dateModified: n.updatedAt } : {}),
      author: { '@type': 'Person', name: n.autor || NOMBRE },
      publisher: { '@id': organizacion['@id'], '@type': 'Organization', name: NOMBRE, logo: { '@type': 'ImageObject', url: organizacion.logo } },
      articleSection: categoria,
      inLanguage: 'es-ES',
      mainEntityOfPage: `${SITIO}/${ruta}`,
    }, {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Revista', item: `${SITIO}/blog` },
        { '@type': 'ListItem', position: 2, name: n.titulo, item: `${SITIO}/${ruta}` },
      ],
    }],
  }));
  sitemap.push({ loc: `${SITIO}/${ruta}`, prioridad: '0.6', lastmod: (n.updatedAt || n.createdAt || '').slice(0, 10) || null });
}

// Sitemap (sustituye al que se copia de src/)
writeFileSync(join(DIST, 'sitemap.xml'), [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...sitemap.map(u => `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ''}<priority>${u.prioridad}</priority></url>`),
  '</urlset>',
  '',
].join('\n'));

console.log(`Páginas para compartir: ${Object.keys(paginas).length} secciones y ${notas.length} notas (datos de ${API}).`);
console.log(`sitemap.xml: ${sitemap.length} direcciones.`);
for (const a of avisos) console.warn(`AVISO: ${a}`);
