// Fps medidos por procesador y qué se puede deducir de ellos.
// Los jugadores escriben la cifra; en los kit tests está dentro de la nota, en texto libre: ante la duda, no se cuenta.
const CIFRA = /(\d+(?:\.\d+)?)(?:\s*(to|-|–|and|or)\s*(\d+(?:\.\d+)?))?\s*fps\b/gi;
// No son la velocidad del juego: límites, modos, caídas sueltas, mínimos y cosas sin probar.
const ANTES = /(\bcaps?|limit|up to|above|below|before the|instead of|forcing|use|keep|keeps the|hand-set|optional|some|drops?(?: only)? to|dips?(?: to| to about)?|fell to|low)\s*(?:of |a |an |the |about )*$/i;
const DESPUES = /^\s*(caps?\b|limit|default|fix|mode|lock\b|setting|option|patch|step|target|stretches|cutscenes|unchecked|untested|not possible|only\b|at the (?:30|60) limit, )/i;

export function leerFps(nota) {
  const t = (nota ?? '').replace(/\s+/g, ' ');
  if (/frame ?gen|\bfg\b|title[- ]screen(?! into)|only the opening/i.test(t)) return null;
  for (const m of t.matchAll(CIFRA)) {
    const antes = t.slice(Math.max(0, m.index - 40), m.index), despues = t.slice(m.index + m[0].length);
    if (ANTES.test(antes)) continue;
    if (DESPUES.test(despues)) continue;
    const a = Number(m[1]), b = Number(m[3] ?? m[1]);
    const v = /and|or/i.test(m[2] ?? '') ? Math.max(a, b) : (a + b) / 2; // "30 and 60 fps work": llega a 60
    if (v >= 3 && v <= 130) return Math.round(v);
  }
  return null;
}

const mediana = l => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const BIEN = new Set(['perfect', 'playable', 'played', 'Perfect', 'Playable']);
const JUGADO = new Set([...BIEN, 'ingame']);

/** { GPU: { min, max, n, bien } }: "bien" es la mediana de los reportes sin problemas serios. */
export function medidos({ kits, web }) {
  const por = new Map();
  const anota = (g, v, r) => { if (!g || !v || !JUGADO.has(r)) return; if (!por.has(g)) por.set(g, []); por.get(g).push([v, BIEN.has(r)]); };
  for (const r of kits) anota(r.gpu, leerFps(r.nota), r.r);
  for (const r of web) anota(r.proc, Math.round(r.fps), r.r);
  return Object.fromEntries([...por].map(([g, l]) => {
    const v = l.map(x => x[0]), b = l.filter(x => x[1]).map(x => x[0]);
    return [g, { min: Math.min(...v), max: Math.max(...v), n: v.length, bien: b.length ? mediana(b) : null }];
  }));
}

// Un procesador cuenta como más rápido si su puntuación gráfica es al menos un 10 % mayor.
export const MARGEN = 1.1;
/** El procesador más lento que ya llega a 60 (o a 30) sin problemas: los más rápidos también deberían, si el juego les funciona. Solo Adreno: otras marcas usan otros drivers. */
export function origen(m, potencia, nivel, sin) {
  const minimo = nivel === 60 ? 57 : 28;
  return Object.keys(m).filter(g => g !== sin && /^Adreno/.test(g) && potencia[g] && m[g].bien >= minimo).sort((a, b) => potencia[a] - potencia[b])[0] ?? '';
}
