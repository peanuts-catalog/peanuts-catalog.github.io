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
await cp('data/catalogo.js', '_site/data/catalogo.js');
await cp('data/juegos', '_site/data/juegos', { recursive: true });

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
