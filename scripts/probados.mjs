// Qué juegos se han probado en cada dispositivo de assets/dispositivos.js, para «Only tested on my device».
//   node scripts/probados.mjs [data/juegos] [data/probados.js]
// Cada persona escribe su dispositivo a su manera: se compara sin marcas ni signos, y los códigos de modelo se traducen.
// Si el nombre y el procesador del reporte no cuadran (un «Poco F7» con Snapdragon 8 Gen 3), no se sabe cuál está mal y no cuenta.
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { medidos } from './lib/fps.mjs';

// Código de modelo → nombre. Fuente: https://storage.googleapis.com/play_public/supported_devices.csv
const MODELOS = {
  '25053PC47I': 'POCO F7', '25053PC47G': 'POCO F7', '25053RT47C': 'Redmi Turbo 4 Pro', 'CPH2691': 'OnePlus 13R', 'OPD2409': 'OPPO Pad 4 Pro',
  'SM-S938N': 'Galaxy S25 Ultra', 'SM-S938U1': 'Galaxy S25 Ultra', 'SM-S938B': 'Galaxy S25 Ultra', 'SM-S918B': 'Galaxy S23 Ultra', 'SM-F971Q': 'Galaxy Z Fold 8', 'SM-A566B': 'Galaxy A56', 'SM-S901U': 'Galaxy S22',
  '22081212UG': 'Xiaomi 12T Pro', 'XT2611-1': 'Lenovo Legion Y70 (2026)', 'M2012K11AG': 'POCO F3', 'V2404': 'vivo T3 Pro', 'A059': 'Nothing Phone (3a)', 'iPA2693': 'iQOO Pad Pro 8.8', 'REA-NX9': 'Honor 90',
  'CPH2771': 'OnePlus 15R', '23049PCD8G': 'POCO F5', '2312DRA50G': 'Redmi Note 13 Pro', 'PLE110': 'OPPO K13 Turbo Pro', 'CPH2709': 'OnePlus Nord 5', '23117RK66C': 'Redmi K70 Pro', 'LE2111': 'OnePlus 9',
  '2510EPC8BG': 'POCO M8 Pro', 'HEY2-W09': 'Honor Pad 9', 'NX809J': 'RedMagic 11 Pro', '2410CRP4CG': 'Xiaomi Pad 7', 'M098FE': 'Redmi K100 Pro Max', '25097RP43G': 'Xiaomi Pad 8', 'CPH2747': 'OnePlus 15'
};
// Versiones del mismo aparato con el mismo procesador, y nombres a medias que el procesador aclara.
const OTROS = {
  'thor|Adreno 740': 'AYN Thor (Base, Pro, Max)', 'thormax|': 'AYN Thor (Base, Pro, Max)', 'thorpro|': 'AYN Thor (Base, Pro, Max)', 'thor|Adreno 650': 'AYN Thor Lite', 'odin3max|': 'AYN Odin 3', 'odin3pro|': 'AYN Odin 3',
  'y700|Adreno 840': 'Lenovo Legion Y700 Gen 5', 'y700|Adreno 830': 'Lenovo Legion Y700 Gen 4 / Legion Tab Gen 4', 'y700gen2|Adreno 730': 'Lenovo Legion Y700 (2023)', 'pocof78sgen4|': 'POCO F7 / Redmi Turbo 4 Pro', 'motorolaedge70fusionplus|': 'Motorola Edge 70 Fusion+'
};
const ESCALA = ['perfect', 'playable', 'played', 'ingame', 'menus', 'boots', 'badstart', 'broken']; // como en actualizar.mjs

/** Un nombre reducido a lo que lo distingue: «Samsung Galaxy S20 FE 5G» y «galaxy s20 fe» dan lo mismo. */
export function clave(s) {
  return s.normalize('NFKD').toLowerCase().replace(/['’]/g, '').replace(/ \([^)]*\)$/, x => /\(\da\)|\(\d\)/.test(x) ? x : '').replace(/\+/g, ' plus ')
    .split(/[^a-z0-9]+/).filter(p => p && !['samsung', 'galaxy', 'moorechip', 'ayn', 'asus', 'lenovo', 'legion', '5g'].includes(p)).join('').replace(/^xiaomi(?=poco|redmi)/, '');
}

export async function probados(carpeta, dispositivos) {
  const indice = new Map(), donde = new Map();
  for (const [g, l] of Object.entries(dispositivos)) for (const n of l) {
    donde.set(n, g);
    for (const parte of n.split(' / ')) { const k = clave(parte); if (!indice.has(k)) indice.set(k, new Set()); indice.get(k).add(n); }
  }
  function cual(disp, g) {
    const codigo = Object.keys(MODELOS).find(m => disp.split(/[\s()]+/).includes(m)), k = clave(codigo ? MODELOS[codigo] : disp);
    const n = OTROS[`${k}|${g}`] ?? OTROS[`${k}|`], l = (n ? [n] : [...(indice.get(k) ?? [])]).filter(x => donde.has(x) && (!g || donde.get(x) === g));
    if (!g && (k === 'thor' || / 5G$/.test(l[0]) && !/5g/i.test(disp))) return ''; // sin procesador, puede ser el Thor Lite o la versión 4G, que llevan otro
    return l.length === 1 ? l[0] : '';
  }
  const salida = {}, sueltos = new Map(); let total = 0, puestos = 0;
  for (const a of (await readdir(carpeta)).filter(a => /^[0-9A-F]{16}\.js$/.test(a)).sort()) {
    const w = {};
    new Function('window', await readFile(`${carpeta}/${a}`, 'utf8'))(w);
    const { id, reportes } = w.FICHA, por = new Map();
    for (const tipo of ['kits', 'web']) for (const r of reportes?.[tipo] ?? []) {
      const g = (tipo === 'kits' ? r.gpu : r.proc) || '', n = cual(r.disp || '', g);
      total++;
      if (!n) { const s = `${r.disp} | ${g}`; sueltos.set(s, (sueltos.get(s) ?? 0) + 1); continue; }
      puestos++;
      if (!por.has(n)) por.set(n, { kits: [], web: [] });
      por.get(n)[tipo].push(r);
    }
    for (const [n, { kits, web }] of por) {
      const f = medidos({ kits, web })[donde.get(n)], son = v => web.filter(r => r.r === v).length;
      // Igual que en el catálogo: [mejor kit test, cuántos, jugadores, "Perfect", "Playable"] y los fps [mínimo, máximo, cuántos].
      (salida[n] ??= {})[id] = [[ESCALA.find(e => kits.some(r => r.r === e)) ?? '', kits.length, web.length, son('Perfect'), son('Playable')], f ? [f.min, f.max, f.n] : 0];
    }
  }
  return { salida, sueltos, total, puestos };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const w = {};
  new Function('window', await readFile(new URL('../assets/dispositivos.js', import.meta.url), 'utf8'))(w);
  const { salida, sueltos, total, puestos } = await probados(process.argv[2] ?? 'data/juegos', w.DISPOSITIVOS);
  await writeFile(process.argv[3] ?? 'data/probados.js', `window.PROBADOS=${JSON.stringify(salida).replace(/</g, '\\u003c')};\n`);
  console.log(`${puestos} de ${total} reportes con dispositivo reconocido, ${Object.keys(salida).length} dispositivos. Sin reconocer: ${[...sueltos].sort((a, b) => b[1] - a[1]).map(([n, c]) => `${n} ×${c}`).join('; ')}`);
}
