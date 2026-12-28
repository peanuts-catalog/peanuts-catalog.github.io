#!/usr/bin/env node
// Portadas pequeñas en data/mini/<ID>.webp: la lista las enseña a 76-84 px y las originales pesan unos 95 KB cada una.
// Solo se rehacen las que cambian de dirección. Si una falla, la página publicada usa la original.
//   node scripts/miniaturas.mjs
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { guardarJSON, leerJSON, pedir, porTandas } from './lib/util.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const LADO = 168, CACHE = 'data/cache/miniaturas.json';
let sharp;
try { sharp = (await import('sharp')).default; }
catch { console.warn('  Miniaturas: falta sharp (npm install). Se dejan las que hay'); process.exit(0); }

const w = {};
new Function('window', await readFile('data/catalogo.js', 'utf8'))(w);
const portadas = new Map(w.CATALOGO.juegos.filter(j => j.p).map(j => [j.id, j.p]));
await mkdir('data/mini', { recursive: true });
const hechas = await leerJSON(CACHE, {}), hay = new Set(await readdir('data/mini'));
for (const a of hay) if (/^[0-9A-F]{16}\.webp$/.test(a) && !portadas.has(a.slice(0, 16))) await rm(`data/mini/${a}`);
for (const id of Object.keys(hechas)) if (!portadas.has(id)) delete hechas[id];

const toca = [...portadas].filter(([id, u]) => hechas[id] !== u || !hay.has(`${id}.webp`));
let fallos = 0;
await porTandas(toca, 6, 50, async ([id, url]) => {
  try {
    const datos = await pedir(url, { tipo: 'arrayBuffer' });
    if (!datos) throw new Error(`no existe ${url}`);
    await writeFile(`data/mini/${id}.webp`, await sharp(Buffer.from(datos)).resize(LADO, LADO, { fit: 'cover' }).webp({ quality: 72 }).toBuffer());
    hechas[id] = url;
  } catch (e) { fallos++; console.warn('  Miniatura:', e.message); }
});
await guardarJSON(CACHE, hechas);
console.log(`Miniaturas: ${toca.length - fallos} nuevas, ${Object.keys(hechas).length}/${portadas.size} en total`);
