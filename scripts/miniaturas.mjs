#!/usr/bin/env node
// Portadas en dos tamaños, porque las originales pesan unos 90 KB cada una:
//   data/mini/<ID>.webp      168 px, unos 8 KB: la lista
//   data/portadas/<ID>.webp  360 px, unos 23 KB: la cuadrícula
// Solo se rehacen las que cambian de dirección. Si una falla, la página publicada usa la original.
//   node scripts/miniaturas.mjs
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { guardarJSON, leerJSON, pedir, porTandas } from './lib/util.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const TAMANOS = [['data/mini', 168], ['data/portadas', 360]], CACHE = 'data/cache/miniaturas.json';
let sharp;
try { sharp = (await import('sharp')).default; }
catch { console.warn('  Miniaturas: falta sharp (npm install). Se dejan las que hay'); process.exit(0); }

const w = {};
new Function('window', await readFile('data/catalogo.js', 'utf8'))(w);
const portadas = new Map(w.CATALOGO.juegos.filter(j => j.p).map(j => [j.id, j.p]));
const hechas = await leerJSON(CACHE, {}), hay = new Map();
for (const [carpeta] of TAMANOS) {
  await mkdir(carpeta, { recursive: true });
  hay.set(carpeta, new Set(await readdir(carpeta)));
  for (const a of hay.get(carpeta)) if (/^[0-9A-F]{16}\.webp$/.test(a) && !portadas.has(a.slice(0, 16))) await rm(`${carpeta}/${a}`);
}
for (const id of Object.keys(hechas)) if (!portadas.has(id)) delete hechas[id];

const toca = [...portadas].filter(([id, u]) => hechas[id] !== u || TAMANOS.some(([c]) => !hay.get(c).has(`${id}.webp`)));
let fallos = 0;
await porTandas(toca, 6, 50, async ([id, url]) => {
  try {
    const datos = await pedir(url, { tipo: 'arrayBuffer' });
    if (!datos) throw new Error(`no existe ${url}`);
    for (const [carpeta, lado] of TAMANOS) await writeFile(`${carpeta}/${id}.webp`, await sharp(Buffer.from(datos)).resize(lado, lado, { fit: 'cover' }).webp({ quality: 72 }).toBuffer());
    hechas[id] = url;
  } catch (e) { fallos++; console.warn('  Miniatura:', e.message); }
});
await guardarJSON(CACHE, hechas);
console.log(`Miniaturas: ${toca.length - fallos} nuevas, ${Object.keys(hechas).length}/${portadas.size} en total`);
