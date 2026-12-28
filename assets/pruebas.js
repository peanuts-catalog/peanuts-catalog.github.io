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
  /** Lo más rápido que se ha visto con cualquier procesador, lo digan los jugadores o los kit tests. */
  function tope(web, x) { return Math.max.apply(null, [web || 0].concat(x ? Object.keys(x.m).map(function (g) { return x.m[g][1]; }) : [])); }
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



  function tamano(b) { return b >= 1e9 ? (b / 1e9).toFixed(1).replace('.0', '') + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB'; }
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
  // Una celda: su título (a la vista en las fichas del móvil; en la tabla lo dice la cabecera), el dato y un detalle.
  function celda(clase, titulo, dato, detalle) {
    return h('div.celda.' + clase, {}, h('span.rotulo', {}, titulo), dato, detalle ? h('span.detalle', {}, detalle) : null);
  }
  // Sin dato: una raya a la vista y la razón para quien usa lector de pantalla.
  function nada(texto) { return h('span.nada-aqui', {}, h('span', { 'aria-hidden': 'true' }, '–'), h('span.oculto', {}, texto)); }
  function breve(texto) { return texto.replace('About ', '~').replace(/( [GM]B)?( to )([\d.]+)( [GM]B)?/, function (x, u, a, n, v) { return (u && u !== v ? u : '') + '–' + n + (v || ''); }); }
  function etiqueta(r) { var x = RESULTADO[r]; return h('span.resultado.r-' + x[1], {}, r === 'played' ? 'Played' : soloInicio(r) ? 'Start only' : x[0]); }
  function cifra(texto) { return h('strong.cifra-celda', {}, texto); }

  function deJugadores(a) { // [_, _, jugadores, "Perfect", "Playable"]
    var m = mayoria(a), n = m === 'Perfect' ? a[3] : m === 'Playable' ? a[3] + a[4] : a[2] - a[3] - a[4];
    return [etiqueta(m), n + ' of ' + a[2]];
  }
  function deKits(a, uno) { return [etiqueta(a[0]), cuenta(a[1], uno, uno + 's')]; }

  // En la cuadrícula, cada juego es una tarjeta: portada, estado y lo justo para decidir.
  function carta(j, gpu, dato, en) {
    var est = estimado(j, gpu), mal = problemas(j, gpu), r = j.r, a = !r ? null : gpu ? r.g[gpu] : [r.b, r.k, r.w, r.p, r.q];
    var ded = est && deducidos(j.h, gpu), t = gpu ? medidos(j.h, gpu) : tope(r && r.f, j.h) ? tope(r && r.f, j.h) + ' fps' : '';
    function par(clase, titulo, valor, detalle) { return h('div.' + clase, {}, h('span.etiqueta', {}, titulo), valor, detalle ? h('span.detalle', {}, detalle) : null); }
    var w = a && a[2] ? deJugadores(a) : null, k = a && a[1] ? deKits(a, 'test') : null;
    return h('a.carta', { href: Comun.enlace(j) },
      Comun.portada(Comun.mini(j), j.n, false, j.pg || (j.nueva ? '' : 'data/portadas/' + j.id + '.webp'), '(max-width: 619px) 46vw, 230px', j.p), esNuevo(j.i) ? h('span.nuevo', {}, 'New') : null,
      est ? placaEstimado() : mal ? placaProblemas() : funciona(j, gpu) ? placaFunciona() : Comun.estado(j.e),
      h('div.nombre', {}, h('h3', {}, j.n), h('p.id-juego', {}, h('span.codigo', {}, j.id), j.c ? h('span.con-companion', { title: 'Has a companion app' }, h('span.dos-pantallas', { 'aria-hidden': 'true' }), h('span.oculto', {}, 'Has a companion app')) : null), dato ? h('p.dato', {}, dato) : null),
      h('div.datos-carta', {},
        par('de-prueba', 'Player reports', w ? w[0] : nada('No reports'), w && w[1]), par('de-prueba', j.e === 'Next' ? 'Early tests' : 'Kit tests', k ? k[0] : nada('No tests'), k && k[1]),
        par('de-cifra', gpu ? 'Speed' : 'Top speed', ded ? cifra(ded.fps === 60 ? '60 fps' : '30+ fps') : t ? cifra(breve(t)) : nada('Not measured'), ded ? 'Estimated' : ''),
        par('de-cifra', 'Metascore', j.m ? cifra(String(j.m)) : nada('None'))));
  }
  function celdaVelocidad(j, gpu, est) {
    var d = est && deducidos(j.h, gpu);
    if (d) return celda('c-fps.supuesta', 'Speed', cifra(d.fps === 60 ? '60 fps' : '30+ fps'), 'Estimated');
    var v = gpu ? medidos(j.h, gpu) : tope(j.r && j.r.f, j.h) ? tope(j.r && j.r.f, j.h) + ' fps' : '';
    return celda('c-fps', gpu ? 'Speed' : 'Top speed', v ? cifra(breve(v)) : nada('Not measured'));
  }

  function celdaVersion(j) {
    var l = versiones(j.v);
    return celda('c-version', 'Version required', l.length ? cifra(l.length > 2 ? l[0] + ' +' + (l.length - 1) : l.join(' or ')) : nada('Not specified'));
  }

  /** Si tiene companion app: 'yes', 'no' o '' si su kit aún no ha salido y no se sabe. */
  function companion(j) { return j.c ? 'yes' : j.e === 'Next' || !j.k ? '' : 'no'; }
  function celdaCompanion(j) {
    var c = companion(j);
    return celda('c-companion', 'Companion app', c === 'yes' ? h('strong.tiene', {}, h('span', { 'aria-hidden': 'true' }, '✓ '), 'Yes') : c ? h('span.nada-aqui', {}, 'No') : nada('Not known yet'));
  }

  /** Un juego en la lista. dato: lo que decide el orden elegido, si no tiene columna (una fecha, por ejemplo). en: el dispositivo, si los datos son solo de él. */
  function fila(j, gpu, dato, en) {
    var est = estimado(j, gpu), mal = problemas(j, gpu), r = j.r, nuevo = esNuevo(j.i), uno = 'test';
    var a = !r ? null : gpu ? r.g[gpu] : [r.b, r.k, r.w, r.p, r.q], w = a && a[2] ? deJugadores(a) : null, k = a && a[1] ? deKits(a, uno) : null;
    return h('a.fila', { href: Comun.enlace(j) },
      est ? placaEstimado() : mal ? placaProblemas() : funciona(j, gpu) ? placaFunciona() : Comun.estado(j.e), Comun.portada(Comun.mini(j), j.n, false, '', '', j.p),
      h('div.quien-es', {}, h('h3', {}, j.n), h('p.id-juego', {}, h('span.codigo', {}, j.id), nuevo ? h('span.nuevo', {}, 'New') : null), dato ? h('p.dato', {}, dato) : null),
      h('div.celdas' + (w || k || est || (gpu ? medidos(j.h, gpu) : tope(r && r.f, j.h)) ? '' : '.sin-pruebas'), {}, gpu ? h('p.sobre', {}, 'On ' + (en || procesador(gpu))) : null,
        celda('c-jugadores', 'Player reports', w ? w[0] : nada(est ? 'Not tested' : 'No reports'), w && w[1]),
        celda('c-kits', j.e === 'Next' ? 'Early tests' : 'Kit tests', k ? k[0] : nada(est ? 'Not tested' : j.e === 'Next' ? 'In preparation' : !r && j.e !== 'Untested' ? 'Not published' : 'No tests'), k && k[1]),
        celdaVelocidad(j, gpu, est), celdaVersion(j), celdaCompanion(j), celda('c-peso', 'Size', j.z ? cifra(breve(pesa(j.z))) : nada('Not known')),
        celda('c-critica', 'Metascore', j.m ? h('strong.metascore', {}, String(j.m)) : nada('None'))));
  }

  // Lo que cuenta cada columna al ordenar: una lista de números, más es más. null = sin dato, que va siempre al final.
  function valor(col, j, gpu) {
    var r = j.r, a = !r ? null : gpu ? r.g[gpu] : [r.b, r.k, r.w, r.p, r.q], m;
    if (col === 'players') { if (!a || !a[2]) return null; m = mayoria(a); return [-rango(m), m === 'Perfect' ? a[3] : m === 'Playable' ? a[3] + a[4] : a[4] + a[3] - a[2]]; }
    if (col === 'kits') return a && a[1] ? [-ESCALA.indexOf(a[0]), a[1]] : null;
    if (col === 'speed') {
      if (!gpu) return tope(r && r.f, j.h) ? [tope(r && r.f, j.h)] : null;
      if (j.h && j.h.m[gpu]) return [j.h.m[gpu][1], j.h.m[gpu][0]];
      var d = estimado(j, gpu) && deducidos(j.h, gpu);
      return d ? [d.fps] : null;
    }
    if (col === 'size') return j.z ? [Array.isArray(j.z) ? j.z[1] : j.z] : null;
    return j.m ? [j.m] : null; // meta
  }

  // Columnas que ordenan: título y cómo se llama cada sentido (el primero, al pulsar por primera vez).
  var COLUMNAS = {
    status: ['Status', 'best status first', 'worst status first'], game: ['Game', 'from A to Z', 'from Z to A'],
    players: ['Player reports', 'best player reports first', 'worst player reports first'], kits: ['Kit tests', 'best kit tests first', 'worst kit tests first'],
    speed: ['Speed', 'fastest first', 'slowest first'],
    size: ['Size', 'largest first', 'smallest first'], meta: ['Metascore', 'highest Metascore first', 'lowest Metascore first']
  };
  // Títulos de las columnas. Los tres primeros datos son del procesador elegido; se dice encima.
  function cabecera(gpu, col, alReves, en, conCompanion) {
    var sigue = conCompanion === 'yes' ? 'Show only games without one' : conCompanion ? 'Show all games' : 'Show only games with one';
    var filtro = h('button.filtra' + (conCompanion ? '.puesto' : ''), { type: 'button', title: sigue, 'aria-label': 'Companion app' + (conCompanion === 'yes' ? ', now only games with one' : conCompanion ? ', now only games without one' : '') + '. ' + sigue },
      'Companion', conCompanion ? h('span.cual', { 'aria-hidden': 'true' }, conCompanion === 'yes' ? '✓' : '✕') : h('span.embudo', { 'aria-hidden': 'true' }));
    function titulo(c) {
      var x = COLUMNAS[c], activa = c === col;
      return h('button.ordena' + (activa ? alReves ? '.al-reves' : '.al-derecho' : ''), { type: 'button', 'data-col': c, title: 'Sort: ' + x[activa && !alReves ? 2 : 1],
        'aria-label': x[0] + (activa ? ', now ' + x[alReves ? 2 : 1] : '') + '. Sort: ' + x[activa && !alReves ? 2 : 1] }, c === 'speed' && !gpu ? 'Top speed' : x[0], h('span.flecha', { 'aria-hidden': 'true' }));
    }
    return [h('span.t-estado', {}, titulo('status'), Pruebas.duda('status', 'each status')), h('span.t-juego', {}, titulo('game')),
      gpu ? h('span.t-grupo', {}, 'On ' + (en || procesador(gpu))) : null,
      h('span.t-prueba.t-1', {}, titulo('players'), Pruebas.duda('player-report', 'player reports')), h('span.t-prueba.t-2', {}, titulo('kits'), Pruebas.duda('kit-test', 'kit tests')), h('span.t-prueba.t-3', {}, titulo('speed'), Pruebas.duda('fps', 'speed')),
      h('span.t-version', {}, 'Version required', Pruebas.duda('version', 'version required')), h('span.t-companion', {}, filtro, Pruebas.duda('companion', 'companion app')), h('span.t-peso', {}, titulo('size'), Pruebas.duda('size', 'game size')), h('span.t-critica', {}, titulo('meta'))].filter(Boolean);
  }
  raiz.Pruebas = { nada: nada, companion: companion, tope: tope, COLUMNAS: COLUMNAS, ESCALA: ESCALA, RESULTADO: RESULTADO, procesador: procesador, junto: junto, rango: rango, falla: falla, mayoria: mayoria, COMO: COMO, FUNCIONA: FUNCIONA, funciona: funciona, placaFunciona: placaFunciona, detalle: detalle, medidos: medidos, deducidos: deducidos, aviso: aviso, PROBLEMAS: PROBLEMAS, problemas: problemas, placaProblemas: placaProblemas, ESTIMADO: ESTIMADO, estimado: estimado, placaEstimado: placaEstimado, cuenta: cuenta, tiempo: tiempo, esNuevo: esNuevo, jugadores: jugadores, placa: placa, tamano: tamano, version: version, versiones: versiones, pesa: pesa, fila: fila, carta: carta, cabecera: cabecera, valor: valor, COLUMNAS: COLUMNAS };
})(window);
