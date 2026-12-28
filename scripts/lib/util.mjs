import { readFile, writeFile } from 'node:fs/promises';

const UA = 'Mozilla/5.0 (compatible; catalog-builder/1.0)';
export const espera = ms => new Promise(r => setTimeout(r, ms));

/** GET con límite de tiempo y reintentos. Si la página no existe devuelve null. */
export async function pedir(url, { tipo = 'json', intentos = 3, limite = 30000, cabeceras = {} } = {}) {
  for (let i = 1; ; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': UA, ...cabeceras }, signal: AbortSignal.timeout(limite) });
      if (r.status === 404 || r.status === 410 || (r.status === 301 && !r.headers.get('location'))) return null; // Metacritic usa un 301 sin destino
      if (!r.ok) throw Object.assign(new Error(`HTTP ${r.status}`), { estado: r.status });
      return await r[tipo]();
    } catch (e) {
      // 403 es una negativa del sitio: no se insiste.
      if (i >= intentos || e.estado === 403) throw new Error(`${e.message} en ${url.slice(0, 120)}`);
      await espera(e.estado === 429 ? 20000 * i : 1500 * i);
    }
  }
}

/** Recorre `lista` con `n` tareas a la vez y una pausa entre peticiones de cada una. */
export async function porTandas(lista, n, pausa, tarea) {
  let i = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < lista.length) { await tarea(lista[i++]); await espera(pausa); }
  }));
}

export async function leerJSON(ruta, defecto) {
  try { return JSON.parse(await readFile(ruta, 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return defecto; throw e; }
}
export const guardarJSON = (ruta, dato) => writeFile(ruta, JSON.stringify(dato, null, 1) + '\n');

export const limpiar = s => s.normalize('NFKD').replace(/[\u0300-\u036f™®©�]/g, '').replace(/[’‘`]/g, "'");
/** Clave para comparar títulos sin fijarse en signos ni mayúsculas. */
export const clave = s => limpiar(s).toLowerCase().replace(/&/g, 'and').replace(/[^\p{L}\p{N}]/gu, '');

const REGION = /\s*\((?:asian?|japan(?:ese)?|korean?|kr|jp)(?: (?:version|release))?\)$/i;
export const sinRegion = s => s.replace(REGION, '').trim();

const EDICION = [
  /[\s:\-–]*(?:the )?(?:complete|definitive|ultimate|special|deluxe|legacy|platinum|enhanced|digital|standard|anniversary|switch|nintendo switch|game of the year|goty)(?: (?:edition|collection))$/i,
  /[\s:\-–]*the final cut$/i, /\s+with power up kit$/i, /\s+remastered$/i, /\s+complete\+?$/i, /\s+DX$/, /\s+HD$/
];
/** Del título exacto al más genérico: "X DX (Asia)" -> ["X DX", "X"]. */
export function variantes(nombre) {
  const v = [sinRegion(nombre)];
  for (const re of EDICION) { const s = v[0].replace(re, '').trim(); if (s && !v.includes(s)) v.push(s); }
  return v;
}
