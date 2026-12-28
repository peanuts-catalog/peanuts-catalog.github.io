// Reportes de pruebas en Android, de dos fuentes que no se mezclan:
//  - kits: kits/<ID>/tests.toml de peanuts-kits. De ellos sale el estado oficial.
//  - web:  valoraciones de jugadores en peanuts-native.dev/games.
import { pedir, porTandas, leerJSON, guardarJSON } from './util.mjs';

const REPO = 'davdxpx/peanuts-kits', WEB = 'https://peanuts-native.dev', DIA = 86400000;

/** Lee el subconjunto de TOML de tests.toml: tablas [[device_reports]] con textos y números. */
export function leerTests(toml) {
  const lista = []; let r = null;
  const re = /^\[\[device_reports\]\][^\n]*$|^([\w-]+)[ \t]*=[ \t]*(?:"""\r?\n?([\s\S]*?)"""|("(?:[^"\\\n]|\\.)*")|'([^'\n]*)'|([^\s#]+))/gm;
  for (const [todo, k, largo, texto, literal, simple] of toml.matchAll(re)) {
    if (!k) { lista.push(r = {}); continue; }
    if (!r) continue;
    r[k] = largo ?? literal ?? (texto !== undefined ? JSON.parse(texto) : /^-?[\d.]+$/.test(simple) ? Number(simple) : simple);
  }
  return lista;
}

// Las notas pueden traer HTML o Markdown de un formulario de GitHub: se deja solo el texto.
const nota = s => (s ?? '').replace(/^From README\.md:\s*/, '').replace(/\s*\((?:GPU|gpu) by the device\.\)/, '').replace(/<[^>]*>|<\w[^>]*$/g, ' ')
  .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/https?:\/\/\S+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
const enlace = u => /^https:\/\/[^\s"'<>]+$/.test(u ?? '') ? u : ''; // hay registros en gist y en otros sitios, no solo en github.com

export async function deKits(ids, cache) {
  const cabeceras = process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {};
  const arbol = await pedir(`https://api.github.com/repos/${REPO}/git/trees/HEAD?recursive=1`, { cabeceras });
  if (arbol.truncated) console.warn('  Reportes: GitHub devolvió el árbol incompleto');
  const sha = new Map(arbol.tree.map(x => [x.path.match(/^kits\/([0-9A-F]{16})\/tests\.toml$/)?.[1], x.sha]));
  if (!arbol.truncated) for (const id of Object.keys(cache)) if (!sha.has(id)) delete cache[id];
  await porTandas(ids.filter(id => sha.has(id) && cache[id]?.sha !== sha.get(id)), 8, 0, async id => {
    try {
      const t = await pedir(`https://raw.githubusercontent.com/${REPO}/HEAD/kits/${id}/tests.toml`, { tipo: 'text' });
      cache[id] = { sha: sha.get(id), lista: leerTests(t).map(r => ({
        r: r.status, disp: r.device ?? '', gpu: r.gpu ?? '', driver: r.driver ?? '', juego: String(r.game_version ?? ''), kit: r.kit_version ?? '', app: r.app_version ?? '',
        min: Number(r.minutes) || 0, fecha: r.tested_on ?? '', log: enlace(r.log), nota: nota(r.notes)
      })) };
    } catch (e) { console.warn(`  Reportes de ${id}:`, e.message); }
  });
}

const ENT = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#x27;': "'", '&#39;': "'" };
const plano = h => h.replace(/<!--[\s\S]*?-->/g, '').replace(/<[^>]*>/g, ' ').replace(/&(?:amp|lt|gt|quot|#x27|#39);/g, m => ENT[m]).replace(/\s+/g, ' ').trim();
/** "4 days ago" -> fecha aproximada: la web no publica el día exacto. */
function haceCuanto(t, ahora) {
  const m = t.match(/(\d+)\s*(min|h|day|week|month|year)/);
  const dias = m ? m[1] * { min: 0, h: 1 / 24, day: 1, week: 7, month: 30, year: 365 }[m[2]] : 0;
  return new Date(ahora - dias * DIA).toISOString().slice(0, 10);
}

export function leerPaginaWeb(html, ahora) {
  const tabla = html.match(/<table class="report-table">[\s\S]*?<\/table>/)?.[0] ?? '';
  return [...tabla.matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, fila]) => {
    const c = [...fila.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map(m => m[1]);
    const num = fila.match(/href="\/reports\/(\d+)"/)?.[1];
    if (c.length < 7 || !num) return null;
    const [disp, detalle = ''] = c[1].split(/<div[^>]*>/).map(plano);
    const [chip, ...driver] = detalle.split(' · ');
    const conChip = /snapdragon|dimensity|exynos|tensor|helio|kirin|mediatek/i.test(chip);
    const ver = n => c[2].match(new RegExp(`<b>${n}</b>([^<]*)`))?.[1] ?? '';
    const problema = plano(c[4]).replace(/\s*\blog$/, ''); // el final es el enlace al registro
    return { num: Number(num), r: plano(c[0]).match(/Perfect|Playable|Won't start/)?.[0] ?? '', disp, chip: conChip ? chip : '', driver: (conChip ? driver : [chip, ...driver]).join(' · '),
      app: ver('App'), juego: ver('Game'), kit: ver('Kit'), fps: Number(plano(c[3])) || 0, problema: problema === 'none' ? '' : problema, fecha: haceCuanto(plano(c[5].split(/<div[^>]*>/)[1] ?? ''), ahora) };
  }).filter(x => x?.r);
}

export async function deWeb(ids, cache) {
  const ahora = Date.now(), validos = new Set(ids);
  const html = await pedir(`${WEB}/games`, { tipo: 'text' });
  const filas = [...(html ?? '').matchAll(/<tr>([\s\S]*?)<\/tr>/g)].map(([, f]) => ({
    id: f.match(/href="\/games\/([0-9A-F]{16})"/)?.[1], n: Number(f.match(/<td class="num">(\d+)<\/td>/)?.[1] ?? 0)
  })).filter(f => validos.has(f.id));
  if (filas.length < 50) throw new Error(`peanuts-native.dev solo da ${filas.length} juegos: ¿cambió la página?`);
  const con = new Map(filas.map(f => [f.id, f.n]));
  for (const id of Object.keys(cache)) if (con.get(id) === 0) delete cache[id];
  const toca = filas.filter(f => f.n && (cache[f.id]?.n !== f.n || ahora - cache[f.id].visto > 14 * DIA));
  await porTandas(toca, 3, 250, async ({ id, n }) => {
    try {
      const lista = leerPaginaWeb(await pedir(`${WEB}/games/${id}`, { tipo: 'text' }) ?? '', ahora);
      if (!lista.length) throw new Error('sin filas reconocibles');
      const antes = new Map((cache[id]?.lista ?? []).map(r => [r.num, r.fecha]));
      for (const r of lista) r.fecha = antes.get(r.num) ?? r.fecha;
      cache[id] = { n, visto: ahora, lista };
    } catch (e) { console.warn(`  Reportes web de ${id}:`, e.message); }
  });
}

/** Si una fuente falla se conserva lo guardado de ella. */
export async function reportes(ids, ruta, reutilizar) {
  const cache = { kits: {}, web: {}, ...await leerJSON(ruta, {}) };
  if (!reutilizar || !Object.keys(cache.kits).length) {
    const res = await Promise.allSettled([deKits(ids, cache.kits), deWeb(ids, cache.web)]);
    for (const r of res) if (r.status === 'rejected') console.warn('  Reportes:', r.reason.message);
    await guardarJSON(ruta, cache);
  }
  return cache;
}
