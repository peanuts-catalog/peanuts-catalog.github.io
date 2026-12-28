// Cómo se cuentan las pruebas: lo usan la lista y la ficha.
(function (raiz) {
  'use strict';
  var h = Comun.h;
  var ESCALA = ['perfect', 'playable', 'played', 'ingame', 'menus', 'boots', 'badstart', 'broken'];
  var RESULTADO = {
    perfect: ['Perfect', 'perfecto'], playable: ['Playable', 'bien'], played: ['Played, no fault described', 'neutro'], ingame: ['Serious problems', 'medio'], menus: ['Only the start tested', 'neutro'], boots: ['Only the start tested', 'neutro'], badstart: ['Problems at the start', 'medio'], broken: ['Broken', 'mal'],
    Perfect: ['Perfect', 'perfecto'], Playable: ['Playable', 'bien'], "Won't start": ['Won’t start', 'mal']
  };
  // Procesador de cada GPU: config/procesadores.json. La clave es la GPU, que es lo que comparten los dos tipos de reporte.
  var PROC = CATALOGO.procesadores || {};
  function procesador(g) { return PROC[g] ? PROC[g].n : g; }

  function cuenta(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function placa(r) { var x = RESULTADO[r] || [r, 'medio']; return h('span.resultado.r-' + x[1], {}, x[0]); }

  // Tiempo que lleva un juego en Peanuts Native, con la hora de quien mira.
  var DIA = 86400000;
  function dias(f) { return (Date.now() - new Date(f)) / DIA; }
  function tiempo(f) {
    var d = dias(f), horas = Math.max(1, Math.floor(d * 24));
    return d < 1 ? cuenta(horas, 'hour', 'hours') : d < 14 ? cuenta(Math.floor(d), 'day', 'days') : d < 61 ? cuenta(Math.floor(d / 7), 'week', 'weeks') : cuenta(Math.floor(d / 30.4), 'month', 'months');
  }
  function esNuevo(f) { return Boolean(f) && dias(f) <= 7; }

  // Lo que dicen los jugadores: total, cuántos "Perfect" y si alguno lo da por jugable.
  function jugadores(total, perfectos, jugable) {
    return perfectos ? 'Perfect for ' + perfectos + ' of ' + cuenta(total, 'player', 'players')
      : (jugable ? 'Playable' : 'Won’t start') + (total > 1 && jugable ? ' at best for ' : ' for ') + cuenta(total, 'player', 'players');
  }

  // Un procesador, con sus dos fuentes: [mejor kit test, cuántos, jugadores, "Perfect", "Playable"].
  // La placa es la mejor de las dos: el mejor kit test o lo que dice la mayoría de los jugadores.
  function mayoria(a) { return a[3] * 2 >= a[2] ? 'Perfect' : (a[3] + a[4]) * 2 >= a[2] ? 'Playable' : "Won't start"; }
  function rango(r) { return r === 'Perfect' ? 0 : r === 'Playable' ? 1 : r === "Won't start" ? ESCALA.length - 1 : ESCALA.indexOf(r); }
  // Una prueba que solo cubrió el arranque no dice si el juego va bien o mal más adelante.
  function soloInicio(r) { return r === 'menus' || r === 'boots'; }
  function falla(a) { return ['ingame', 'badstart', 'broken', "Won't start"].indexOf(junto(a)) >= 0; }
  function junto(a) {
    if (!a[1]) return mayoria(a);
    return a[2] && (soloInicio(a[0]) || rango(mayoria(a)) < rango(a[0])) ? mayoria(a) : a[0];
  }
  function detalle(a, t) {
    return [a[1] ? cuenta(a[1], t, t + 's') + ', ' + RESULTADO[a[0]][0].toLowerCase() + (a[1] > 1 && !soloInicio(a[0]) ? ' at best' : '') : '', a[2] ? jugadores(a[2], a[3], a[4]) : ''].filter(Boolean).join('. ');
  }

  // Fps: los medidos en un procesador, o los que debería alcanzar porque uno más lento ya los da. Solo dice la velocidad:
  // que el juego funcione no se puede deducir (9 de 72 fallan en un procesador más rápido). Solo entre GPU Adreno: otra marca lleva otros drivers.
  // Más lento: al menos un 10 % menos de puntuación gráfica. Si en ese procesador ya se probó y fue mal, no se deduce nada.
  function medidos(x, g) {
    var m = x && x.m[g];
    return !m ? '' : m[1] - m[0] > 5 ? m[0] + ' to ' + m[1] + ' fps' : (m[2] > 1 || m[1] < 55 ? 'About ' : '') + m[1] + ' fps';
  }
  function deducidos(x, g, probado) {
    if (!x || x.m[g] || !PROC[g] || !/^Adreno/.test(g) || (probado && falla(probado))) return null;
    for (var i = 0; i < 2; i++) if (x.d[i] && PROC[g].p >= PROC[x.d[i]].p * 1.1) return { fps: i ? 30 : 60, de: x.d[i] };
    return null;
  }

  // Estados que solo existen con un procesador elegido, para que el juego no herede el "Verified" de otros.
  // Problemas: en general va (Verified o Supported), pero lo mejor que se ha visto en este procesador son fallos.
  var PROBLEMAS = { nombre: 'Problems', icono: '!', texto: 'The game is Verified or Supported in general, but on the processor you chose it has serious problems, fails at the start or does not start.' };
  function problemas(j, g) { var a = g && j.r && j.r.g[g]; return Boolean(a) && (j.e === 'Verified' || j.e === 'Supported') && falla(a); }
  function placaProblemas() { return h('span.estado.e-Problems', {}, h('span.icono', { 'aria-hidden': 'true' }, PROBLEMAS.icono), PROBLEMAS.nombre); }
  // Estimado: nadie ha probado el juego en él.
  var ESTIMADO = { nombre: 'Estimated', icono: '≈', texto: 'Nobody has tested it on the processor you chose. A slower one already reaches the speed shown, but the game may run slower on yours, or not run at all.' };
  function estimado(j, g) { return Boolean(g) && j.e !== 'Next' && !(j.r && j.r.g[g]) && Boolean(deducidos(j.h, g)); }
  function placaEstimado() { return h('span.estado.e-Estimated', {}, h('span.icono', { 'aria-hidden': 'true' }, ESTIMADO.icono), ESTIMADO.nombre); }
  function enOtros(j) {
    var g = j.r ? j.r.g : {}, conKit = Object.keys(g).some(function (k) { return g[k][1]; });
    return j.e === 'Untested' ? 'Only player reports, on other processors' : funciona(j) ? 'Works for players on other processors' : Comun.ESTADOS[j.e].nombre + (conKit ? ' on other processors' : ', processor not recorded');
  }

  // Grupo propio de esta página: oficialmente Experimental (ningún kit test pasó del arranque), pero a la mayoría de los jugadores le funciona.
  // Con un procesador elegido, solo cuentan los jugadores que lo tienen.
  var FUNCIONA = { nombre: 'Works for players', icono: '◆' };
  function funciona(j, g) {
    var r = j.r, a = !r ? null : g ? r.g[g] && r.g[g].slice(2) : [r.w, r.p, r.q];
    return j.e === 'Experimental' && Boolean(a) && (a[1] + a[2]) * 2 > a[0];
  }
  function placaFunciona() { return h('span.estado.e-Works', {}, h('span.icono', { 'aria-hidden': 'true' }, FUNCIONA.icono), FUNCIONA.nombre); }

  // Cómo se gana cada estado: solo cuentan los kit tests (how-far-tested.md de peanuts-kits).
  var COMO = {
    Verified: 'At least one kit test played it for 10 minutes or more, with the current kit version, and published the log.',
    Supported: 'At least one kit test got past the first scene, but it was shorter, used another kit version or has no log. It does not mean flawless: a test with serious problems also counts.',
    Works: 'Most players on peanuts-native.dev say it works, but no kit test has gone past the start yet. This group is ours: peanuts-kits does not count players, so its official status is still Experimental.',
    Experimental: 'It starts, but its kit tests only covered the title, a menu or the opening. It may work well further on: no kit test has shown it yet.',
    Untested: 'Nobody has sent a kit test yet. There may be player reports, but they do not count for the official status.',
    Broken: 'It did not run in its kit tests.',
    Next: Comun.ESTADOS.Next.texto
  };

  // Aviso que acompaña siempre a los fps estimados, en la lista y en la ficha.
  function aviso(donde) {
    return h('p.aviso', {}, h('strong', {}, 'These fps are estimates, not tests. '), 'Keep that in mind before you play on ' + donde + ': the game may run slower than this, or not run at all. About 16.67% of games that run well on a slower processor fail on a faster one. ', Pruebas.termino('fps', 'How they are estimated'));
  }

  // Frase de prueba de un juego en la lista. Con un procesador elegido, solo cuenta lo que pasó en él.
  function resumen(j, gpu) {
    var r = j.r;
    if (!r) return j.e === 'Next' ? ['Kit in preparation', ''] : [j.e !== 'Untested' ? 'No reports published' : j.i && !esNuevo(j.i) ? 'No reports in ' + tiempo(j.i) : 'No reports yet', ''];
    var t = j.e === 'Next' ? 'early test' : 'kit test';
    if (gpu && r.g[gpu]) { var v = medidos(j.h, gpu); return ['', (v ? v + '. ' : '') + detalle(r.g[gpu], t)]; }
    var d = gpu && deducidos(j.h, gpu);
    if (d) return [(d.fps === 60 ? 'Estimated 60 fps, if it runs' : 'Estimated 30 fps or more, if it runs'), 'As on the slower ' + procesador(d.de)];
    var fps = r.f ? ', up to ' + r.f + ' fps' : '';
    if (r.w) return [jugadores(r.w, r.p, r.q), (r.k ? cuenta(r.k, t, t + 's') : 'No kit tests') + fps];
    return [r.k === 1 ? RESULTADO[r.b][0] + ' in 1 ' + t : RESULTADO[r.b][0] + (soloInicio(r.b) ? ' in ' : ' at best in ') + r.k + ' ' + t + 's', j.e === 'Next' ? 'Not in the app yet' : 'No player reports'];
  }

  // En cuántos procesadores hay pruebas, sin nombrarlos: con un nombre delante parecía que solo funcionaba en ese.
  function dondeSeProbo(j, gpu) {
    var g = j.r ? j.r.g : {}, enEste = Boolean(gpu && g[gpu]), n = Object.keys(g).length - (enEste ? 1 : 0);
    if (!n) return '';
    if (enEste) return 'Also tested on ' + n + ' more';
    return (j.e === 'Untested' ? 'Tried by players on ' : 'Tested on ') + n + (gpu ? ' other' : '') + (n === 1 ? ' processor' : ' processors');
  }

  function tamano(b) { return b >= 1e9 ? (b / 1e9).toLocaleString('en', { maximumFractionDigits: 1 }) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB'; }
  function version(v) { return v === '?' ? 'Not specified' : /^\d{5,}$/.test(v) ? 'v' + v : v; }
  /** Versiones del juego que admite el kit, la mejor probada primero. */
  function versiones(lista) {
    function puesto(v) { return ListaPeanuts.ORDEN.indexOf(v.e); }
    return (lista || []).filter(function (v) { return v.v !== '?'; }).sort(function (a, b) { return puesto(a) - puesto(b); }).map(function (v) { return version(v.v); });
  }
  function pesa(z) {
    if (!z) return '';
    if (!Array.isArray(z)) return 'About ' + tamano(z);
    var a = tamano(z[0]), b = tamano(z[1]);
    return a === b ? a : a + ' to ' + b;
  }
  function queVersion(j) {
    var l = versiones(j.v), t = l.length > 2 ? l[0] + ' or ' + (l.length - 1) + ' more' : l.join(' or ');
    return [t && (/^base/i.test(t) ? '' : 'Version ') + t, pesa(j.z).replace('About', t ? 'about' : 'About')].filter(Boolean).map(function (x) { return h('span', {}, x); });
  }

  function fila(j, gpu) {
    var p = resumen(j, gpu);
    var est = estimado(j, gpu), mal = problemas(j, gpu);
    return h('a.fila', { href: 'game.html?id=' + j.id }, est ? placaEstimado() : mal ? placaProblemas() : funciona(j, gpu) ? placaFunciona() : Comun.estado(j.e), Comun.portada(j.p, j.n), h('h3', {}, j.n),
      h('p.prueba', {}, gpu && j.r && j.r.g[gpu] ? placa(junto(j.r.g[gpu])) : h('strong', {}, p[0]), p[1] ? h('span', {}, p[1]) : null),
      h('p.gpus', {}, est ? enOtros(j) : mal ? Comun.ESTADOS[j.e].nombre + ' in general' : dondeSeProbo(j, gpu)),
      h('p.alta' + (esNuevo(j.i) ? '.nueva' : ''), {}, j.i ? (esNuevo(j.i) ? 'New, added ' : 'Added ') + tiempo(j.i) + ' ago' : ''),
      h('p.tipo', {}, j.s || 'Type unknown'),
      h('p.pesa', {}, queVersion(j)),
      h('p.critica', {}, j.m ? [h('b', {}, String(j.m)), h('span', {}, 'Metascore')] : ''));
  }
  raiz.Pruebas = { ESCALA: ESCALA, RESULTADO: RESULTADO, procesador: procesador, junto: junto, rango: rango, falla: falla, mayoria: mayoria, COMO: COMO, FUNCIONA: FUNCIONA, funciona: funciona, placaFunciona: placaFunciona, detalle: detalle, medidos: medidos, deducidos: deducidos, aviso: aviso, PROBLEMAS: PROBLEMAS, problemas: problemas, placaProblemas: placaProblemas, ESTIMADO: ESTIMADO, estimado: estimado, placaEstimado: placaEstimado, cuenta: cuenta, tiempo: tiempo, esNuevo: esNuevo, jugadores: jugadores, placa: placa, tamano: tamano, version: version, versiones: versiones, pesa: pesa, fila: fila };
})(window);
