#!/usr/bin/env node
// Prepara en _site/ solo lo que se publica: las páginas y los datos.
//   node scripts/sitio.mjs
// Además crea una página por juego (games/<id>/), con su imagen y su estado para la vista previa al compartir el enlace.
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import '../assets/lista.js';
import { probados } from './probados.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const DOMINIO = 'https://peanuts-catalog.github.io/';
await rm('_site', { recursive: true, force: true });
await mkdir('_site/data', { recursive: true });
await cp('assets', '_site/assets', { recursive: true });
// Lo publicado va sin comentarios ni sangrías: pesa menos y hace lo mismo. Solo se quitan líneas enteras de comentario.
for (const a of (await readdir('_site/assets')).filter(x => /\.(js|css)$/.test(x))) {
  const antes = await readFile(`_site/assets/${a}`, 'utf8');
  if (a.endsWith('.js') && antes.split('\n').some(l => l.split('`').length % 2 === 0)) throw new Error(`${a} tiene un texto de varias líneas: quitar sangrías lo cambiaría`);
  const despues = (a.endsWith('.css') ? antes.replace(/\/\*[\s\S]*?\*\//g, '') : antes.replace(/^\s*\/\/.*$/gm, '').replace(/^\s*\/\*\*.*\*\/\s*$/gm, '')).replace(/^\s+/gm, '');
  if (a.endsWith('.js')) new Function(despues); // falla si dejara de ser código válido
  await writeFile(`_site/assets/${a}`, despues);
}

// En lo publicado, cada portada es su miniatura; si no la hay, la imagen original.
await cp('data/mini', '_site/data/mini', { recursive: true });
// Se calcula en cada publicación, con los reportes del día.
const lista = {};
new Function('window', await readFile('assets/dispositivos.js', 'utf8'))(lista);
await writeFile('_site/data/probados.js', `window.PROBADOS=${JSON.stringify((await probados('data/juegos', lista.DISPOSITIVOS)).salida).replace(/</g, '\\u003c')};\n`);
await cp('data/portadas', '_site/data/portadas', { recursive: true });
const nombres = async d => new Set((await readdir(d)).map(a => a.slice(0, 16)));
const mini = await nombres('data/mini'), grandes = await nombres('data/portadas');
const js = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
async function pasar(ruta, nombre, cambiar) {
  const w = {};
  new Function('window', await readFile(ruta, 'utf8'))(w);
  cambiar(w[nombre]);
  await writeFile(`_site/${ruta}`, `window.${nombre}=${js(w[nombre])};\n`);
  return w[nombre];
}
const pequena = (id, original) => mini.has(id) ? `data/mini/${id}.webp` : original;
const catalogo = await pasar('data/catalogo.js', 'CATALOGO', c => {
  c.paginas = true;
  // La cuadrícula usa data/portadas/<ID>.webp; pg solo hace falta para el juego que no la tiene: su portada original.
  c.juegos.forEach(j => { if (j.p && !grandes.has(j.id)) j.pg = j.p; j.p = pequena(j.id, j.p); });
});
// La página de un juego no necesita el catálogo: le basta esto, y los parecidos van con sus datos.
const base = { paginas: true, procesadores: catalogo.procesadores, generos: catalogo.generos, juegos: [] }, porId = new Map(catalogo.juegos.map(j => [j.id, j]));
await writeFile('_site/data/base.js', `window.CATALOGO=${js(base)};\n`);
await mkdir('_site/data/juegos');
await Promise.all((await readdir('data/juegos')).map(a => pasar(`data/juegos/${a}`, 'FICHA', f => { f.portada = pequena(f.id, f.portada); f.cerca = (f.parecidos ?? []).map(x => porId.get(x)).filter(Boolean); })));

for (const pagina of ['index.html', 'game.html']) {
  const html = await readFile(pagina, 'utf8');
  for (const [, r] of html.matchAll(/(?:src|href)="((?:assets|data)\/[^"]+)"/g)) await readFile(`_site/${r}`); // falla si falta un archivo
  await writeFile(`_site/${pagina}`, html);
}

// Una página por juego: la misma que game.html, con el juego ya puesto. <base> deja las rutas como si estuviera en la raíz.
const w = {};
for (const a of ['assets/comun.js', 'assets/pruebas.js']) new Function('window', 'CATALOGO', 'Comun', await readFile(a, 'utf8'))(w, catalogo, w.Comun);
const { Comun, Pruebas } = w;
const texto = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
/** Lo que se lee bajo el enlace: el estado, la mejor velocidad vista y la versión que hace falta. */
function resumen(j) {
  const estado = Pruebas.funciona(j) ? 'Works for players, though officially Experimental' : Comun.ESTADOS[j.e].nombre, versiones = Pruebas.versiones(j.v);
  return [
    j.e === 'Next' ? 'Coming soon to Peanuts Native' : j.e === 'Untested' ? 'Untested on Android with Peanuts Native' : `${estado} on Android with Peanuts Native`,
    j.r?.f ? `Up to ${j.r.f} fps` : '',
    j.r?.w ? Pruebas.jugadores(j.r.w, j.r.p, j.r.q) : '',
    versiones.length ? `Needs version ${versiones.slice(0, 2).join(' or ')}` : ''
  ].filter(Boolean).join('. ') + '.';
}
const plantilla = await readFile('_site/game.html', 'utf8');
function poner(html, antes, despues) {
  if (html.split(antes).length !== 2) throw new Error(`game.html ya no tiene, o repite: ${antes}`);
  return html.replace(antes, () => despues);
}
const ficha = plantilla.replace(/<script>\s*\/\/ Pide ya[\s\S]*?<\/script>/, '<!--precarga-->');
const deJuego = poner(ficha, '<script src="data/catalogo.js"></script>', '<script src="data/base.js"></script>');
await Promise.all(catalogo.juegos.map(async j => {
  if (!/^[0-9A-F]{16}$/.test(j.id)) throw new Error(`ID raro: ${j.id}`);
  const v = {};
  new Function('window', await readFile(`_site/data/juegos/${j.id}.js`, 'utf8'))(v);
  const url = `${DOMINIO}games/${j.id}/`, titulo = `${j.n} · ${Pruebas.funciona(j) ? Pruebas.FUNCIONA.nombre : Comun.ESTADOS[j.e].nombre}`, dice = resumen(j);
  const imagen = [v.FICHA.banner, v.FICHA.portada].find(u => /^https:\/\//.test(u ?? '')) ?? `${DOMINIO}assets/compartir.png`;
  let html = poner(deJuego, '<html lang="en">', `<html lang="en" data-juego="${j.id}">`);
  html = poner(html, '<meta charset="utf-8">', '<meta charset="utf-8">\n<base href="../../">');
  html = poner(html, '<title>Game · Peanuts Catalog</title>', `<title>${texto(j.n)} · Peanuts Catalog</title>
<meta name="description" content="${texto(dice)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Peanuts Catalog">
<meta property="og:title" content="${texto(titulo)}">
<meta property="og:description" content="${texto(dice)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${texto(imagen)}">
<meta property="og:image:alt" content="${texto(j.n)}">
<meta name="twitter:card" content="summary_large_image">`);
  html = poner(html, '<!--precarga-->', `<link rel="preload" as="script" href="data/juegos/${j.id}.js">${mini.has(j.id) ? `\n<link rel="preload" as="image" href="data/mini/${j.id}.webp" fetchpriority="high">` : ''}`);
  html = poner(html, '<p>This page needs JavaScript to show the game.</p>', `<h1>${texto(j.n)}</h1><p>${texto(dice)}</p><p>This page needs JavaScript to show the rest.</p>`);
  await mkdir(`_site/games/${j.id}`, { recursive: true });
  await writeFile(`_site/games/${j.id}/index.html`, html);
}));

// Para los buscadores: todas las direcciones.
const dia = catalogo.generado.slice(0, 10);
await writeFile('_site/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['', ...catalogo.juegos.map(j => `games/${j.id}/`)].map(r => `<url><loc>${DOMINIO}${r}</loc><lastmod>${dia}</lastmod></url>`).join('\n')}\n</urlset>\n`);
await writeFile('_site/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${DOMINIO}sitemap.xml\n`);
console.log(`Sitio listo en _site/, con ${catalogo.juegos.length} páginas de juegos`);
