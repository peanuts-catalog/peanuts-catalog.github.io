// Cuándo llegó cada juego a los jugadores: la primera publicación que lo incluye.
//  - Hasta diciembre de 2026 los juegos venían con la app: tabla "Supported games" del README de cada versión.
//  - Desde entonces llegan con cada publicación de peanuts-kits: catalog/games.tsv.
// Lo ya leído queda en la caché; cada día solo se miran las publicaciones nuevas.
import { pedir, leerJSON, guardarJSON } from './util.mjs';

const APP = 'igawa6/peanuts-native', KITS = 'davdxpx/peanuts-kits';
const ids = t => new Set([...t.matchAll(/\b01[0-9A-F]{14}\b/gi)].map(m => m[0].toUpperCase()));

export async function llegadas(ruta, reutilizar) {
  const cache = await leerJSON(ruta, { leidas: [], juegos: {} });
  if (reutilizar && cache.leidas.length) return cache.juegos;
  const cabeceras = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  try {
    const [app, kits] = await Promise.all([APP, KITS].map(r => pedir(`https://api.github.com/repos/${r}/releases?per_page=100`, { cabeceras })));
    const nuevas = [
      ...app.filter(p => /^v\d/.test(p.tag_name)).map(p => ({ p, archivo: `${APP}/${p.tag_name}/README.md`, nombre: `Peanuts Native ${p.tag_name.replace(/^v|-\d+$/g, '')}` })),
      ...kits.filter(p => /^kits-/.test(p.tag_name)).map(p => ({ p, archivo: `${KITS}/${p.tag_name}/catalog/games.tsv`, nombre: `kit update ${p.tag_name.replace(/^kits-/, '')}` }))
    ].filter(x => !cache.leidas.includes(x.p.tag_name)).sort((a, b) => a.p.published_at.localeCompare(b.p.published_at));
    const textos = await Promise.all(nuevas.map(x => pedir(`https://raw.githubusercontent.com/${x.archivo}`, { tipo: 'text' })));
    nuevas.forEach(({ p, nombre }, i) => {
      if (textos[i] === null) { console.warn(`  Llegadas: ${p.tag_name} no tiene lista de juegos`); return; }
      const lista = p.tag_name.startsWith('v') ? textos[i].match(/^## (?:Supported )?games[\s\S]*?(?=^## )/im)?.[0] ?? '' : textos[i];
      for (const id of ids(lista)) if (!cache.juegos[id] || cache.juegos[id].f > p.published_at) cache.juegos[id] = { f: p.published_at, n: nombre, u: p.html_url };
      cache.leidas.push(p.tag_name);
    });
    await guardarJSON(ruta, cache);
  } catch (e) { console.warn('  Llegadas:', e.message); }
  return cache.juegos;
}
