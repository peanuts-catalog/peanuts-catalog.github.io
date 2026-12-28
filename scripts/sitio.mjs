#!/usr/bin/env node
// Prepara en _site/ solo lo que se publica: las páginas y los datos.
//   node scripts/sitio.mjs
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
await rm('_site', { recursive: true, force: true });
await mkdir('_site/data', { recursive: true });
await cp('assets', '_site/assets', { recursive: true });

// En lo publicado, cada portada es su miniatura; si no la hay, la imagen original.
await cp('data/mini', '_site/data/mini', { recursive: true });
const mini = new Set((await readdir('data/mini')).map(a => a.slice(0, 16)));
const js = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
async function pasar(ruta, nombre, cambiar) {
  const w = {};
  new Function('window', await readFile(ruta, 'utf8'))(w);
  cambiar(w[nombre]);
  await writeFile(`_site/${ruta}`, `window.${nombre}=${js(w[nombre])};\n`);
}
const pequena = (id, original) => mini.has(id) ? `data/mini/${id}.webp` : original;
await pasar('data/catalogo.js', 'CATALOGO', c => c.juegos.forEach(j => { j.p = pequena(j.id, j.p); }));
await mkdir('_site/data/juegos');
await Promise.all((await readdir('data/juegos')).map(a => pasar(`data/juegos/${a}`, 'FICHA', f => { f.portada = pequena(f.id, f.portada); })));

for (const pagina of ['index.html', 'game.html']) {
  const html = await readFile(pagina, 'utf8');
  for (const [, r] of html.matchAll(/(?:src|href)="((?:assets|data)\/[^"]+)"/g)) await readFile(`_site/${r}`); // falla si falta un archivo
  await writeFile(`_site/${pagina}`, html);
}
console.log('Sitio listo en _site/');
