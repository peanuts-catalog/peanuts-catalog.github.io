#!/usr/bin/env node
// Prepara en _site/ solo lo que se publica: el diseño elegido en config/sitio.json y los datos.
//   node scripts/sitio.mjs
import { cp, mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const { diseno } = JSON.parse(await readFile('config/sitio.json', 'utf8'));
const DISENOS = (await readdir('propuestas', { withFileTypes: true })).filter(d => d.isDirectory()).map(d => d.name);
if (!DISENOS.includes(diseno)) throw new Error(`config/sitio.json: "${diseno}" no es un diseño. Los que hay: ${DISENOS.join(', ')}`);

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

// Las propuestas viven dos carpetas más abajo y llevan la barra para compararlas: aquí pasan a la raíz y sin barra.
for (const pagina of ['index.html', 'game.html']) {
  const html = (await readFile(`propuestas/${diseno}/${pagina}`, 'utf8'))
    .replace(/<base href="\.\.\/\.\.\/">\r?\n/, '').replace(/<script src="propuestas\/selector\.js"[^>]*><\/script>\r?\n/, '');
  const locales = [...html.matchAll(/(?:src|href)="((?:assets|data|propuestas)\/[^"]+)"/g)].map(m => m[1]);
  for (const r of locales.filter(r => r.startsWith('propuestas/'))) await cp(r, `_site/${r.replace('propuestas/', 'diseno/')}`);
  const final = html.replaceAll('"propuestas/', '"diseno/');
  if (/<base |selector\.js|propuestas\//.test(final)) throw new Error(`${pagina}: quedan restos de la carpeta de propuestas`);
  for (const r of locales) await readFile(`_site/${r.replace('propuestas/', 'diseno/')}`); // falla si falta un archivo
  await writeFile(`_site/${pagina}`, final);
}
console.log(`Sitio listo en _site/ con el diseño "${diseno}"`);
