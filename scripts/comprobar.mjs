#!/usr/bin/env node
// Antes de publicar: compara los datos nuevos con los ya publicados y se detiene si se ha perdido información.
//   node scripts/comprobar.mjs <catalogo.js anterior>
import { readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const anterior = process.argv[2] && resolve(process.argv[2]);
process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const leer = async (ruta, v) => { const w = {}; new Function('window', await readFile(ruta, 'utf8'))(w); return w[v]; };
const nuevo = await leer('data/catalogo.js', 'CATALOGO');
const viejo = anterior ? await leer(anterior, 'CATALOGO').catch(() => null) : null;

const suma = (c, f) => c.juegos.reduce((s, j) => s + (f(j) || 0), 0);
const MEDIDAS = {
  'juegos': c => c.juegos.length,
  'con portada': c => suma(c, j => j.p ? 1 : 0),
  'con alguna nota': c => suma(c, j => j.m || j.u || j.st ? 1 : 0),
  'con tipo de juego': c => suma(c, j => j.g.length ? 1 : 0),
  'con fecha de llegada': c => suma(c, j => j.i ? 1 : 0),
  'kit tests': c => suma(c, j => j.r?.k),
  'reportes de jugadores': c => suma(c, j => j.r?.w)
};
const fallos = [];
for (const [n, f] of Object.entries(MEDIDAS)) {
  const a = viejo && f(viejo), b = f(nuevo);
  console.log(`  ${n}: ${viejo ? `${a} -> ` : ''}${b}`);
  if (!b) fallos.push(`${n}: no hay ninguno`);
  else if (viejo && b < a * 0.9) fallos.push(`${n}: baja de ${a} a ${b}`);
}
const archivos = new Set(await readdir('data/juegos'));
const sinFicha = nuevo.juegos.filter(j => !archivos.has(`${j.id}.js`));
if (sinFicha.length) fallos.push(`${sinFicha.length} juegos sin su archivo en data/juegos`);
if (fallos.length) {
  console.error(`No se publica, porque se ha perdido información:\n  ${fallos.join('\n  ')}\nSi la bajada es correcta, lanza el flujo a mano con "aceptar_bajada".`);
  process.exit(1);
}
console.log('Datos correctos');
