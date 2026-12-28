#!/usr/bin/env node
// Genera data/catalogo.js y data/juegos/<ID>.js.
//   node scripts/actualizar.mjs            descarga todo y refresca notas de más de 30 días
//   node scripts/actualizar.mjs --rapido   reutiliza lo descargado en .cache/ (para probar cambios)
//   --notas=60                             máximo de juegos que se consultan en Metacritic y en la búsqueda de Steam
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import * as fuentes from './lib/fuentes.mjs';
import { clasificar, GENEROS, GENERO_MC } from './lib/clasificar.mjs';
import { reportes } from './lib/reportes.mjs';
import { llegadas } from './lib/llegadas.mjs';
import { versiones } from './lib/versiones.mjs';
import { medidos, origen } from './lib/fps.mjs';
import { clave, leerJSON, sinRegion } from './lib/util.mjs';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));
const rapido = process.argv.includes('--rapido');
const tope = Number(process.argv.find(a => a.startsWith('--notas='))?.split('=')[1] ?? Infinity);
await mkdir('.cache', { recursive: true });
await mkdir('data/cache', { recursive: true });
await mkdir('data/juegos', { recursive: true });

const juegos = await fuentes.lista();
console.log(`${juegos.length} juegos en la lista`);
const manual = await leerJSON('config/correcciones.json', {});
const fijo = (grupo, j) => manual[grupo]?.[j.nombre] !== undefined ? manual[grupo][j.nombre] : manual[grupo]?.[sinRegion(j.nombre)];
// Los kit tests dan la GPU y los jugadores el procesador. La GPU va dentro del procesador, así que sirve para unirlos.
// "otros": dispositivos cuyos jugadores solo pueden elegir "Other Snapdragon" en la web, con la GPU confirmada por kit tests.
const PROCESADORES = await leerJSON('config/procesadores.json', {});
// Reportes "ingame" (según peanuts-kits, con un fallo serio) cuya nota no cuenta ninguno: revisados a mano. Si la nota cambia, dejan de valer.
const SIN_FALLO = await leerJSON('config/sin-fallo.json', []);
const sinFallo = (id, r) => r.r === 'ingame' && SIN_FALLO.some(s => s.id === id && s.gpu === r.gpu && s.nota === r.nota);
// Pruebas que solo cubrieron el arranque ("boots", "menus"): no quiere decir que el juego no pase de ahí. Aquí, las que ya fallaron en ese rato.
const FALLO_INICIO = await leerJSON('config/fallo-inicio.json', []);
const revisado = (id, r) => sinFallo(id, r) ? 'played' : /^(boots|menus)$/.test(r.r) && FALLO_INICIO.some(s => s.id === id && s.gpu === r.gpu && s.nota === limpiaNota(r.nota)) ? 'badstart' : r.r;
// Se quita lo que no aporta al jugador: de dónde se copió la nota ("Carried over from README.md") y de quién
// ("From usuario/repo#1:", "(see usuario/repo#1)"). La página no nombra a las personas que prueban o hacen los kits.
const limpiaNota = n => {
  const s = (n ?? '').replace(/^Carried over from README\.md(?::\s*| \(([^)]*)\)(?=:))/, '$1').replace(/^From [\w-]+\/[\w.-]+#\d+:\s*/, '').replace(/\s*\(see [\w-]+\/[\w.-]+#\d+\)/g, '');
  return s === n ? s : s.charAt(0).toUpperCase() + s.slice(1);
};
const gpuDeChip = new Map(Object.entries(PROCESADORES).flatMap(([g, p]) => p.chips.map(c => [c, g])));
const gpuDeOtro = new Map(Object.entries(PROCESADORES).flatMap(([g, p]) => (p.otros ?? []).map(d => [clave(d), g])));
const gpuDe = r => gpuDeChip.get(r.chip) ?? (/^Other|^$/.test(r.chip) ? gpuDeOtro.get(clave(r.disp)) : undefined) ?? '';
const potencia = Object.fromEntries(Object.entries(PROCESADORES).map(([g, p]) => [g, p.p]));
const porId = grupo => Object.fromEntries(juegos.filter(j => fijo(grupo, j) !== undefined).map(j => [j.id, fijo(grupo, j)]));

const [tienda, europa, { fichas: steam, nombres }, meta, pruebas, alta, pesos] = await Promise.all([
  fuentes.eshop(juegos.map(j => j.id), '.cache/eshop.json', rapido),
  fuentes.nintendoEuropa('.cache/eu.json', rapido),
  fuentes.steam(juegos, 'data/cache/steam.json', porId('steam'), rapido ? 0 : tope),
  fuentes.metacritic(juegos, 'data/cache/metacritic.json', porId('metacritic'), rapido ? 0 : tope),
  reportes(juegos.map(j => j.id), 'data/cache/reportes.json', rapido),
  llegadas('data/cache/llegadas.json', rapido),
  versiones(juegos.map(j => j.id), 'data/cache/versiones.json', rapido)
]);

const euPorNsu = new Map(europa.flatMap(d => (d.nsuid_txt ?? []).map(n => [n, d])));
const euPorTitulo = new Map(europa.map(d => [clave(d.title), d]));
const LOCALES = ['US.en', 'GB.en', 'ES.es', 'JP.ja', 'HK.zh', 'KR.ko'];
const grupos = Map.groupBy(juegos, j => clave(sinRegion(j.nombre)));

const enIngles = t => (t.match(/\b(the|and|of|to|with|your|is)\b/gi)?.length ?? 0) >= 3;
const IDIOMAS = { es: 'Spanish', en: 'English', fr: 'French', de: 'German', it: 'Italian', pt: 'Portuguese', ja: 'Japanese', ko: 'Korean', zh: 'Chinese', ru: 'Russian', nl: 'Dutch', pl: 'Polish', th: 'Thai' };
const entidades = { '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" };
const texto = s => (s ?? '').replace(/&(?:amp|lt|gt|quot|#39);/g, m => entidades[m]).replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
const fecha = n => n ? String(n).replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : '';

// El kit y la lista casi siempre llaman igual a cada versión. Si solo hay una y el nombre no coincide ("?" y "851968"), es la misma.
function pesosDe(j, p) {
  const v = Object.keys(p ?? {});
  return v.length === 1 && j.versiones.length === 1 ? { [j.versiones[0].v]: p[v[0]] } : p;
}

function reunir(j) {
  const hermanos = (grupos.get(clave(sinRegion(j.nombre))) ?? []).filter(h => h.id !== j.id);
  // Las fichas propias van primero; si una región no aparece en la eShop, se usa la de otra región del mismo juego.
  const fichas = [j, ...hermanos].flatMap(x => LOCALES.map(l => tienda[l]?.[x.id] && { ...tienda[l][x.id], loc: l, propia: x.id === j.id })).filter(Boolean);
  const campo = (c, filtro = () => true) => fichas.find(f => filtro(f) && (Array.isArray(f[c]) ? f[c].length : f[c]))?.[c];
  const eu = fichas.map(f => euPorNsu.get(String(f.nsuId))).find(Boolean) ?? euPorTitulo.get(clave(sinRegion(j.nombre)));
  const st = steam[j.id]?.appid ? steam[j.id] : hermanos.map(h => steam[h.id]).find(s => s?.appid);
  const mc = meta[j.id]?.slug ? meta[j.id] : hermanos.map(h => meta[h.id]).find(m => m?.slug);

  const editorial = !st?.etiquetas?.length && fijo('etiquetas', j);
  const etiquetas = editorial || (st?.etiquetas ?? []).map(t => nombres[t]).filter(Boolean);
  const nintendo = [...new Set([...(eu?.pretty_game_categories_txt ?? []), ...(campo('category', f => /en$/.test(f.loc)) ?? [])])];
  const perfil = clasificar({ etiquetas, nintendo, generoMC: mc?.genero });

  const desc = fichas.map(f => texto(f.description)).find(enIngles) ?? texto(st?.resumen);
  const frase = [eu?.excerpt, ...fichas.filter(f => /en$/.test(f.loc)).map(f => f.intro), st?.resumen].map(texto).find(t => t && t.length < 400) ?? '';

  const max = eu?.players_to ?? campo('numberOfPlayers') ?? null;
  const lanzado = [eu?.dates_released_dts?.[0]?.slice(0, 10), fecha(campo('releaseDate')), mc?.fecha].find(f => /^\d{4}-/.test(f ?? '') && f < '2100') ?? '';
  const idiomas = [...new Set((campo('languages', f => f.propia) ?? campo('languages') ?? []).map(l => IDIOMAS[l.slice(0, 2)] ?? l))];
  return {
    ...j, ...perfil, editorial: Boolean(editorial),
    portada: eu?.image_url_sq_s || campo('iconUrl') || st?.imagen || '',
    banner: campo('bannerUrl') || st?.imagen || '',
    capturas: (campo('screenshots') ?? []).slice(0, 10),
    frase, desc,
    subgenero: GENERO_MC[mc?.genero] ?? '',
    jugadores: max ? [eu?.players_from ?? 1, max] : null,
    pegi: Number(eu?.pretty_agerating_s?.match(/PEGI (\d+)/)?.[1]) || null,
    lanzado, idiomas, tamano: campo('size', f => f.propia) ?? null, pesos: pesosDe(j, pesos[j.id]),
    desarrolla: [...new Set((st?.desarrolla ?? []).map(texto))].slice(0, 3).join(', ') || texto(eu?.developer ?? campo('developer')),
    edita: texto(eu?.publisher ?? campo('publisher')),
    mc: mc ? { nota: mc.nota, criticas: mc.criticas, usuarios: mc.usuarios, votos: mc.votos ?? 0, nombre: mc.nombre, url: mc.url, otra: clave(mc.nombre) !== clave(sinRegion(j.nombre)), switch: mc.plataformas.some(p => /switch/i.test(p)) } : null,
    steam: st ? { url: `https://store.steampowered.com/app/${st.appid}/`, nombre: st.nombre, positivas: st.positivas ?? null, resenas: st.resenas ?? 0, veredicto: st.veredicto ?? '', otra: clave(st.nombre ?? '') !== clave(sinRegion(j.nombre)) } : null,
    llegada: alta[j.id] ?? null,
    nintendo: eu?.url ? `https://www.nintendo.com${eu.url}` : '',
    reportes: { kits: (pruebas.kits[j.id]?.lista ?? []).map(r => ({ ...r, r: revisado(j.id, r), nota: limpiaNota(r.nota) })), web: (pruebas.web[j.id]?.lista ?? []).map(r => ({ ...r, proc: gpuDe(r) })) },
    etiquetas
  };
}

const fichas = juegos.map(reunir);

// Popularidad: cuánta gente ha valorado el juego, no si le gustó. Metacritic tiene muchos menos votos que Steam: se
// multiplica por la proporción mediana medida en los juegos que están en los dos. Manda la fuente en la que sale más alto.
const POR_VOTO = 27;
for (const f of fichas) f.popular = Math.max(f.steam?.resenas ?? 0, (f.mc?.votos ?? 0) * POR_VOTO);

// Parecidos: comparten etiquetas poco comunes. Una etiqueta que tienen todos ("Un jugador") apenas cuenta.
const frecuencia = new Map();
for (const f of fichas) for (const t of f.etiquetas) frecuencia.set(t, (frecuencia.get(t) ?? 0) + 1);
const vector = new Map(fichas.map(f => [f.id, new Map(f.etiquetas.slice(0, 15).map((t, i) => [t, Math.log(fichas.length / frecuencia.get(t)) * (1 - i / 30)]))]));
const norma = v => Math.sqrt([...v.values()].reduce((s, x) => s + x * x, 0)) || 1;
for (const f of fichas) {
  const v = vector.get(f.id), mismos = new Set([clave(sinRegion(f.nombre))]);
  f.parecidos = fichas.filter(o => o.id !== f.id && o.estado !== 'Next').map(o => {
    const w = vector.get(o.id); let s = 0;
    for (const [t, x] of v) s += x * (w.get(t) ?? 0);
    return [s / (norma(v) * norma(w)), o];
  }).sort((a, b) => b[0] - a[0]).filter(([s, o]) => {
    const k = clave(sinRegion(o.nombre));
    return s > 0.25 && !mismos.has(k) && mismos.add(k);
  }).slice(0, 6).map(x => x[1].id);
}

// Resumen de pruebas para el catálogo: k/w = cuántas, b = mejor resultado del kit, p = "Perfect" de jugadores, q = "Playable" de jugadores, f = fps máximos, g = por procesador (su GPU): [mejor kit test, cuántos, jugadores, "Perfect", "Playable"].
const ESCALA = ['perfect', 'playable', 'played', 'ingame', 'menus', 'boots', 'badstart', 'broken'];
const mejor = l => ESCALA.find(e => l.some(r => r.r === e)) ?? '';
function resumenPruebas({ kits, web }) {
  if (!kits.length && !web.length) return undefined;
  const gpus = Map.groupBy([...kits, ...web].filter(r => r.gpu || r.proc), r => r.gpu || r.proc);
  return { k: kits.length, b: mejor(kits), w: web.length, p: web.filter(r => r.r === 'Perfect').length, q: web.filter(r => r.r === 'Playable').length, f: Math.max(0, ...web.map(r => r.fps || 0)),
    g: Object.fromEntries([...gpus].map(([n, l]) => {
      const k = l.filter(r => r.gpu), w = l.filter(r => !r.gpu), son = v => w.filter(r => r.r === v).length;
      return [n, [mejor(k), k.length, w.length, son('Perfect'), son('Playable')]];
    })) };
}

// Fps medidos en cada procesador y, para deducir, el más lento que ya llega a 60 o a 30.
for (const f of fichas) {
  const m = medidos(f.reportes);
  if (Object.keys(m).length) f.fps = { m: Object.fromEntries(Object.entries(m).map(([g, x]) => [g, [x.min, x.max, x.n]])), d: [origen(m, potencia, 60), origen(m, potencia, 30)] };
}

const indice = {
  generado: new Date().toISOString(), generos: Object.fromEntries(Object.entries(GENEROS).map(([k, g]) => [k, g.nombre])),
  procesadores: Object.fromEntries(Object.entries(PROCESADORES).map(([g, { n, d, p }]) => [g, { n, d, p }])),
  juegos: fichas.map(f => ({
    id: f.id, n: f.nombre, p: f.portada, e: f.estado, v: f.versiones, z: globalThis.ListaPeanuts.peso(f), k: f.kit, c: f.companion, g: f.generos,
    s: f.subgenero || f.como[0]?.[0] || f.generos.slice(0, 2).map(g => GENEROS[g].nombre).join(', '), j: f.jugadores?.[1] ?? 0, m: f.mc?.nota ?? null, u: f.mc?.usuarios ?? null, st: f.steam?.positivas ?? null,
    w: f.reportes.web.filter(r => r.r === 'Perfect').length * 2 > f.reportes.web.length, o: f.popular, l: f.lanzado, i: f.llegada?.f, r: resumenPruebas(f.reportes), h: f.fps, d: f.dificultad, en: f.idiomas.includes('English'), t: [...new Set(Object.values(f.perfil).flat())].join(' ')
  }))
};
// JSON dentro de <script>: "<" escapado para que ningún texto pueda cerrar la etiqueta.
const js = o => JSON.stringify(o).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' ');
await writeFile('data/catalogo.js', `window.CATALOGO=${js(indice)};\n`);
await Promise.all(fichas.map(({ etiquetas, ...f }) => writeFile(`data/juegos/${f.id}.js`, `window.FICHA=${js(f)};\n`)));
const vivos = new Set(fichas.map(f => `${f.id}.js`));
for (const a of await readdir('data/juegos')) if (/^[0-9A-F]{16}\.js$/.test(a) && !vivos.has(a)) await rm(`data/juegos/${a}`);

const cuenta = (n, fn) => console.log(`  ${n}: ${fichas.filter(fn).length}/${fichas.length}`);
cuenta('portada', f => f.portada); cuenta('capturas', f => f.capturas.length); cuenta('descripción', f => f.desc); cuenta('frase', f => f.frase);
 cuenta('géneros', f => f.generos.length); cuenta('perfil', f => Object.keys(f.perfil).length >= 2);
cuenta('cómo se juega', f => f.como.length); cuenta('Metascore', f => f.mc?.nota); cuenta('nota de usuarios', f => f.mc?.usuarios); cuenta('Steam', f => f.steam?.positivas);
cuenta('reportes en peanuts-kits', f => f.reportes.kits.length); cuenta('reportes en peanuts-native.dev', f => f.reportes.web.length);
cuenta('fecha de llegada', f => f.llegada); cuenta('peso exacto de alguna versión', f => Object.values(f.pesos ?? {}).some(p => p[0] && p[1] !== null)); cuenta('fps medidos', f => f.fps); cuenta('popularidad', f => f.popular); cuenta('alguna nota', f => f.mc?.nota || f.mc?.usuarios || f.steam?.positivas);
const sinUso = [...SIN_FALLO.map(s => ['played', s]), ...FALLO_INICIO.map(s => ['badstart', s])]
  .filter(([v, s]) => !fichas.some(f => f.id === s.id && f.reportes.kits.some(r => r.r === v && r.nota === limpiaNota(s.nota)))).map(([, s]) => s.juego);
if (sinUso.length) console.log('  Revisiones a mano que ya no coinciden con su reporte (config/sin-fallo.json, config/fallo-inicio.json):', sinUso.join(' | '));
const sinTraducir = [...new Set(Object.values(meta).map(m => m.genero).filter(g => g && !(g in GENERO_MC)))];
if (sinTraducir.length) console.log('  Géneros de Metacritic nuevos, sin nombre asignado:', sinTraducir.join(' | '));
