import '../../assets/lista.js';
import { pedir, porTandas, leerJSON, guardarJSON, limpiar, clave, variantes, espera } from './util.mjs';

const DIA = 86400000;
const KITS = 'https://raw.githubusercontent.com/davdxpx/peanuts-kits/HEAD';

export async function lista() {
  const [readme, tsv] = await Promise.all([
    pedir(globalThis.ListaPeanuts.URL, { tipo: 'text' }), pedir(`${KITS}/catalog/game-features.tsv`, { tipo: 'text' })
  ]);
  const juegos = globalThis.ListaPeanuts.leer(readme ?? '');
  if (juegos.length < 100) throw new Error(`La lista solo trae ${juegos.length} juegos: ¿cambió el formato del README?`);
  const [cab, ...filas] = (tsv ?? '').trim().split(/\r?\n/).map(l => l.split('\t'));
  const col = Object.fromEntries(cab.map((c, i) => [c, i]));
  const extra = new Map(filas.map(f => [f[0], f]));
  for (const j of juegos) {
    const f = extra.get(j.id);
    const partes = c => (f?.[col[c]] ?? '').split(',').map(s => s.trim()).filter(Boolean);
    Object.assign(j, { motor: f?.[col.engine] ?? '', minApp: f?.[col.min_app] ?? '', funciones: partes('features'), gpus: partes('tested_gpus') });
  }
  return juegos;
}

/** Si una fuente grande falla hoy, vale lo último descargado; sin nada guardado, el error sigue. */
async function oLoGuardado(nombre, previo, bajar) {
  try { return await bajar(); }
  catch (e) {
    if (!previo) throw e;
    console.warn(`  ${nombre}: ${e.message}. Se usa lo último descargado`);
    return previo;
  }
}

/** Datos de la eShop por Title ID. Cada idioma pesa ~98 MB, así que solo se guarda lo que coincide. */
export async function eshop(ids, ruta, reutilizar) {
  const previo = await leerJSON(ruta, null);
  if (reutilizar && previo) return previo;
  const pedidos = new Set(ids), res = {};
  const bajar = async loc => {
    const datos = await pedir(`https://raw.githubusercontent.com/blawar/titledb/master/${loc}.json`, { limite: 180000 });
    const sub = {};
    for (const v of Object.values(datos)) {
      const id = v.id?.toUpperCase();
      if (!pedidos.has(id) || (sub[id] && !(v.screenshots?.length && !sub[id].screenshots?.length))) continue;
      const { nsuId, name, description, intro, iconUrl, bannerUrl, screenshots, category, publisher, developer, releaseDate, numberOfPlayers, languages, size } = v;
      sub[id] = { nsuId, name, description, intro, iconUrl, bannerUrl, screenshots, category, publisher, developer, releaseDate, numberOfPlayers, languages, size };
    }
    res[loc] = sub;
  };
  return oLoGuardado('eShop', previo, async () => {
    await Promise.all(['US.en', 'GB.en'].map(bajar));
    const faltan = () => ids.some(id => !Object.values(res).some(r => r[id]));
    for (const loc of ['ES.es', 'JP.ja', 'HK.zh', 'KR.ko']) if (faltan()) await bajar(loc);
    await guardarJSON(ruta, res);
    return res;
  });
}

export async function nintendoEuropa(ruta, reutilizar) {
  const previo = await leerJSON(ruta, null);
  if (reutilizar && previo) return previo;
  const q = new URLSearchParams({
    q: '*', fq: 'type:GAME AND system_type:nintendoswitch*', rows: '40000', wt: 'json',
    fl: 'title,nsuid_txt,url,image_url_sq_s,excerpt,pretty_game_categories_txt,game_categories_txt,players_from,players_to,pretty_agerating_s,developer,publisher,dates_released_dts'
  });
  return oLoGuardado('Nintendo Europa', previo, async () => {
    const docs = (await pedir(`https://searching.nintendo-europe.com/en/select?${q}`, { limite: 90000 })).response.docs;
    await guardarJSON(ruta, docs);
    return docs;
  });
}

/** Steam: busca cada juego por título exacto y pide etiquetas y reseñas por lotes. */
export async function steam(juegos, ruta, fijos, maximo = Infinity) {
  const cache = await leerJSON(ruta, {});
  const ahora = Date.now();
  const buscar = juegos.filter(j => {
    const c = cache[j.id];
    if (j.id in fijos) { if (c?.appid !== fijos[j.id]) cache[j.id] = { appid: fijos[j.id], visto: ahora }; return false; }
    return !c || (!c.appid && ahora - c.visto > 30 * DIA);
  }).slice(0, maximo);
  await porTandas(buscar, 4, 250, async j => {
    try {
      let hallado = null;
      for (const v of variantes(j.nombre)) {
        const r = await pedir(`https://store.steampowered.com/api/storesearch/?${new URLSearchParams({ term: limpiar(v), l: 'english', cc: 'us' })}`);
        hallado = r?.items?.find(i => i.type === 'app' && clave(i.name) === clave(v)) ?? null;
        if (hallado) break;
        await espera(150);
      }
      cache[j.id] = { appid: hallado?.id ?? null, visto: ahora };
    } catch (e) { console.warn('  Steam:', e.message); }
  });
  const conApp = juegos.filter(j => cache[j.id]?.appid);
  for (let i = 0; i < conApp.length; i += 50) {
    const lote = conApp.slice(i, i + 50);
    const entrada = {
      ids: [...new Set(lote.map(j => cache[j.id].appid))].map(appid => ({ appid })), context: { language: 'english', country_code: 'US' },
      data_request: { include_tag_count: 20, include_reviews: true, include_basic_info: true, include_assets: true }
    };
    try {
      const r = await pedir(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?${new URLSearchParams({ input_json: JSON.stringify(entrada) })}`);
      const por = new Map(r.response.store_items.filter(x => x.success === 1).map(x => [x.appid, x]));
      for (const j of lote) {
        const x = por.get(cache[j.id].appid);
        if (!x) continue;
        const res = x.reviews?.summary_filtered;
        Object.assign(cache[j.id], {
          nombre: x.name, resumen: x.basic_info?.short_description ?? '', etiquetas: (x.tags ?? []).map(t => t.tagid),
          creadores: [...(x.basic_info?.developers ?? []), ...(x.basic_info?.publishers ?? [])].map(d => d.name),
          desarrolla: (x.basic_info?.developers ?? []).map(d => d.name),
          positivas: res?.review_count ? res.percent_positive : null, resenas: res?.review_count ?? 0, veredicto: res?.review_score_label ?? '',
          imagen: x.assets?.header ? `https://shared.akamai.steamstatic.com/store_item_assets/${x.assets.asset_url_format.replace('${FILENAME}', x.assets.header)}` : ''
        });
      }
    } catch (e) { console.warn('  Steam (lote):', e.message); }
  }
  const nombres = await leerJSON(ruta.replace('steam', 'etiquetas'), {});
  try {
    for (const t of await pedir('https://store.steampowered.com/tagdata/populartags/english')) nombres[t.tagid] = t.name.trim();
    await guardarJSON(ruta.replace('steam', 'etiquetas'), nombres);
  } catch (e) { console.warn('  Steam (etiquetas):', e.message); }
  await guardarJSON(ruta, cache);
  return { fichas: cache, nombres };
}

const direccion = s => limpiar(s).toLowerCase().replace(/['.!,:;?()"“”/\[\]~*]/g, m => (m === '/' ? '-' : ''))
  .replace(/\+/g, ' plus ').replace(/&/g, ' and ').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');

export function leerMetacritic(html) {
  for (const [, t] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    let d; try { d = JSON.parse(t); } catch { continue; }
    if (d['@type'] !== 'VideoGame') continue;
    const u = html.match(/global-score-header">User score<\/div>[\s\S]{0,2500}?title="User score ([\d.]+|null) out of 10"/);
    const a = d.aggregateRating;
    return {
      nombre: d.name, nota: a?.ratingValue ? Number(a.ratingValue) : null, criticas: Number(a?.reviewCount ?? 0),
      usuarios: u && u[1] !== 'null' ? Number(u[1]) : null, votos: Number(html.match(/Based on ([\d,]+) User Ratings?/i)?.[1].replace(/,/g, '') ?? 0), genero: [].concat(d.genre ?? [])[0] ?? '',
      plataformas: [].concat(d.gamePlatform ?? []), fecha: d.datePublished ?? '', url: d.url
    };
  }
  return null;
}

/** Metacritic: una página por juego, sin prisa y con caché de 30 días. `fijos` puede fijar la dirección o anularla (null). */
export async function metacritic(juegos, ruta, fijos, maximo = Infinity) {
  const cache = await leerJSON(ruta, {});
  const ahora = Date.now();
  const toca = juegos.filter(j => {
    const c = cache[j.id];
    if (j.id in fijos) { if (fijos[j.id] === null) { cache[j.id] = { slug: null, visto: ahora }; return false; } if (c?.slug !== fijos[j.id] && c?.fijo !== fijos[j.id]) return true; }
    return !c || ahora - c.visto > 30 * DIA || (c.slug && c.votos === undefined);
  }).sort((a, b) => (cache[a.id]?.visto ?? 0) - (cache[b.id]?.visto ?? 0)).slice(0, maximo);
  let hechos = 0, rechazos = 0;
  await porTandas(toca, 3, 400, async j => {
    if (rechazos >= 5) return;
    const slugs = fijos[j.id] ? [fijos[j.id]] : [...new Set(variantes(j.nombre).map(direccion))].filter(Boolean);
    try {
      let dato = null, slug = null;
      for (slug of slugs) {
        const html = await pedir(`https://www.metacritic.com/game/${encodeURIComponent(slug)}/`, { tipo: 'text' });
        dato = html && leerMetacritic(html);
        if (dato) break;
        await espera(300);
      }
      if (dato) cache[j.id] = { slug, ...dato, visto: ahora };
      else if (cache[j.id]?.slug && !fijos[j.id]) { cache[j.id].visto = ahora; cache[j.id].votos ??= null; } // la página falta hoy: se conserva la nota
      else cache[j.id] = { slug: null, fijo: fijos[j.id], visto: ahora };
    } catch (e) { rechazos++; console.warn('  Metacritic:', e.message); }
    if (++hechos % 50 === 0) { console.log(`  Metacritic ${hechos}/${toca.length}`); await guardarJSON(ruta, cache); }
  });
  await guardarJSON(ruta, cache);
  return cache;
}
