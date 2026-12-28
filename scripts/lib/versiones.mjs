// Cuánto pesa la versión del juego que pide cada kit.
// El kit guarda la huella ("main") del ejecutable de cada versión que admite. titledb tiene la misma huella junto a los
// archivos de esa versión y su tamaño, así que se unen sin adivinar por el número de versión, que no siempre coincide.
import { guardarJSON, leerJSON, pedir, porTandas } from './util.mjs';

const REPO = 'davdxpx/peanuts-kits', TITLEDB = 'https://raw.githubusercontent.com/blawar/titledb/master', SEMANA = 7 * 86400000;

/** [builds."1.4.3"] main = "277178b7…" -> { "1.4.3": "277178b7…" } */
export function leerBuilds(toml) {
  const b = {};
  for (const [, v, cuerpo] of toml.matchAll(/^\[builds\."([^"]+)"\][^\n]*\n([\s\S]*?)(?=^\[|(?![\s\S]))/gm)) {
    const main = cuerpo.match(/^main\s*=\s*"([0-9a-f]{32,})"/im)?.[1];
    if (main) b[v] = main.slice(0, 32).toLowerCase();
  }
  return b;
}

/** Tamaños de cada huella: [juego base, actualización]. null = no consta; 0 = esa versión no lleva actualización. */
export function medir(pares, cnmts, ncas) {
  const suma = c => {
    let t = 0;
    for (const e of c?.contentEntries ?? []) {
      if (e.type === 6) continue; // diferencias entre actualizaciones: no se instalan
      const n = ncas[e.ncaId]?.size;
      if (!n) return null;
      t += n;
    }
    return t || null;
  };
  const res = {};
  for (const [id, main] of pares) {
    const raiz = id.slice(0, 13).toLowerCase(); // los recopilatorios acaban en 001, 002…, pero comparten archivos
    const base = Object.values(cnmts[raiz + '000'] ?? {}).sort((a, b) => a.version - b.version);
    const upd = Object.values(cnmts[raiz + '800'] ?? {});
    const es = c => c.contentEntries?.some(e => e.buildId?.slice(0, 32).toLowerCase() === main);
    const deBase = base.find(es), deUpd = upd.find(es);
    if (deBase) res[main] = [suma(deBase), 0];
    else if (deUpd) res[main] = [suma(base[0]), suma(deUpd)];
  }
  return res;
}

export async function versiones(ids, ruta, reutilizar) {
  const cache = await leerJSON(ruta, { kits: {}, peso: {}, visto: 0 });
  if (!reutilizar) try {
    const cabeceras = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
    const arbol = await pedir(`https://api.github.com/repos/${REPO}/git/trees/HEAD?recursive=1`, { cabeceras });
    const sha = new Map(arbol.tree.map(x => [x.path.match(/^kits\/([0-9A-F]{16})\/kit\.toml$/)?.[1], x.sha]));
    if (!arbol.truncated) for (const id of Object.keys(cache.kits)) if (!sha.has(id)) delete cache.kits[id];
    await porTandas(ids.filter(id => sha.has(id) && cache.kits[id]?.sha !== sha.get(id)), 8, 0, async id => {
      try { cache.kits[id] = { sha: sha.get(id), b: leerBuilds(await pedir(`https://raw.githubusercontent.com/${REPO}/HEAD/kits/${id}/kit.toml`, { tipo: 'text' })) }; }
      catch (e) { console.warn(`  Versiones de ${id}:`, e.message); }
    });
    // Son 140 MB: se bajan si hay una versión nueva y, si no, una vez por semana para completar las que faltan.
    const pares = Object.entries(cache.kits).flatMap(([id, k]) => Object.values(k.b).map(m => [id, m]));
    const nuevas = pares.some(([, m]) => !(m in cache.peso)), faltan = pares.some(([, m]) => !cache.peso[m]?.every(x => x !== null));
    if (nuevas || (faltan && Date.now() - cache.visto > SEMANA)) {
      const [cnmts, ncas] = await Promise.all(['cnmts', 'ncas'].map(a => pedir(`${TITLEDB}/${a}.json`, { limite: 180000 })));
      const hallado = medir(pares, cnmts, ncas);
      // Lo que ya se sabía no se pierde si hoy la fuente trae menos.
      for (const [, m] of pares) cache.peso[m] = [0, 1].map(i => hallado[m]?.[i] ?? cache.peso[m]?.[i] ?? null);
      cache.visto = Date.now();
    }
  } catch (e) { console.warn(`  Versiones: ${e.message}. Se usa lo último guardado`); }
  await guardarJSON(ruta, cache);
  return Object.fromEntries(Object.entries(cache.kits).map(([id, k]) => [id, Object.fromEntries(Object.entries(k.b)
    .map(([v, m]) => [v, cache.peso[m]]).filter(([, p]) => p?.some(x => x !== null)))]).filter(([, v]) => Object.keys(v).length));
}
