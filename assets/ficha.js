// Ficha con la compatibilidad por delante.
(function () {
  'use strict';
  var h = Comun.h, raiz = document.getElementById('ficha');
  var id = (document.documentElement.dataset.juego || new URLSearchParams(location.search).get('id') || '').toUpperCase();
  // Los enlaces de antes (game.html?id=…) pasan a la página propia del juego, que es la que se comparte bien.
  if (CATALOGO.paginas && !document.documentElement.dataset.juego && CATALOGO.juegos.some(function (j) { return j.id === id; })) { location.replace('games/' + id + '/'); return; }
  var volver = '';
  try { volver = sessionStorage.getItem('volver') || ''; } catch (e) { /* sin almacenamiento */ }
  document.getElementById('volver').href = 'index.html' + volver;

  var KIT = 'https://github.com/davdxpx/peanuts-kits/tree/main/kits/';
  var FUNCIONES = {
    fps: 'Frame rate control', aspect: 'Fits your screen’s aspect ratio', recommend: 'Comes with recommended settings',
    options: 'Options made for this game', prewarm: 'Graphics prepared in advance', 'local-play': 'Local play', 'online-play': 'Online play', cheats: 'Cheats'
  };
  var PERFIL = { vista: 'Viewpoint', ritmo: 'Pace', estructura: 'Structure', tono: 'Tone', mundo: 'Setting', aspecto: 'Look', compania: 'With others', aviso: 'Sensitive content' };
  var DIFICULTAD = { hard: 'Demanding: expect to retry sections', easy: 'Accessible, fine for stress-free play' };

  function mensaje(titulo, texto) {
    document.title = titulo + ' · Peanuts Catalog';
    raiz.replaceChildren(h('div.aviso-pagina', {}, h('h1', {}, titulo), h('p', {}, texto), h('p', {}, h('a.boton', { href: 'index.html' }, 'See the whole catalog'))));
  }
  function seccion(titulo, clase) {
    return h.apply(null, ['section.bloque' + (clase ? '.' + clase : ''), {}, h('h2', {}, titulo)].concat([].slice.call(arguments, 2)));
  }
  function filas(pares) {
    var dl = h('dl.datos');
    pares.forEach(function (p) { if (p && p[1] && (!Array.isArray(p[1]) || p[1].length)) dl.append(h('div', {}, h('dt', {}, p[0]), h('dd', {}, p[1]))); });
    return dl;
  }
  function fuera(url, texto, clase) { return h('a' + (clase || ''), { href: url, target: '_blank', rel: 'noopener noreferrer' }, texto); }
  // Datos sueltos: etiqueta encima y valor debajo.
  function pares(clase, lista) {
    var dl = h('dl.' + clase);
    lista.forEach(function (p) { if (p[1]) dl.append(h('div', {}, h('dt', {}, p[0]), h('dd', {}, p[1]))); });
    return dl;
  }
  function numero(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ','); }
  var tamano = Pruebas.tamano;
  function fecha(f) {
    var d = new Date(f + 'T12:00:00');
    return isNaN(d) ? f : Comun.fecha(d);
  }
  function jugadores(j) { return !j ? '' : j[0] === j[1] ? (j[1] === 1 ? '1 player' : j[1] + ' players') : j[0] + ' to ' + j[1] + ' players'; }

  // Lo que pesa cada versión: [juego base, actualización], según los archivos de Nintendo.
  function desglose(f, v) {
    var p = f.pesos && f.pesos[v];
    if (!p) return '';
    if (p[1] === 0) return p[0] ? tamano(p[0]) + ', no update needed' : '';
    return p[0] && p[1] ? tamano(p[0]) + ' game + ' + tamano(p[1]) + ' update' : p[1] ? tamano(p[1]) + ' update, plus the game' : '';
  }

  function tipo(f) {
    var hay = f.como.length || Object.keys(f.perfil).length;
    if (!hay) return seccion('What kind of game it is', 'tipo-juego', h('p.tenue', {}, f.generos.length
      ? 'Only its general genre is known. The screenshots and description will give you an idea.' : 'No data: none of the sources classify it.'));
    var perfil = Object.keys(PERFIL).map(function (k) { return [PERFIL[k], f.perfil[k] ? f.perfil[k].join(', ') : '']; });
    perfil.splice(3, 0, ['Difficulty', DIFICULTAD[f.dificultad]]);
    return seccion('What kind of game it is', 'tipo-juego',
      f.como.length ? h('div.como', {}, f.como.map(function (c) { return h('div', {}, h('h3', {}, c[0]), h('p', {}, c[1])); })) : null,
      pares('perfil', perfil),
      h('p.fuente', {}, f.editorial ? 'Classified by hand for this catalog: the game is not on Steam.'
        : f.steam ? 'Based on the tags players vote for most on Steam. Multiplayer may differ on console.' : 'Based on Nintendo and Metacritic categories.'));
  }

  function notas(f) {
    var mc = f.mc, st = f.steam, caja = h('div.notas');
    function nota(valor, clase, titulo, detalle, url) {
      return h('div.fila-nota', {}, h('span.cifra' + clase, {}, valor), h('div', {}, h('h3', {}, url ? fuera(url, titulo) : titulo), h('p', {}, detalle)));
    }
    caja.append(mc && mc.nota ? nota(String(mc.nota), '', 'Metacritic, critics', 'Out of 100, average of ' + numero(mc.criticas) + ' reviews', mc.url)
      : nota('–', '.nula', 'Metacritic, critics', mc ? 'Not enough reviews yet' : 'No data', mc && mc.url));
    caja.append(mc && mc.usuarios ? nota(mc.usuarios.toFixed(1), '', 'Metacritic, players', 'Out of 10' + (mc.votos ? ', ' + numero(mc.votos) + ' ratings' : ''), mc.url)
      : nota('–', '.nula', 'Metacritic, players', 'No data'));
    if (st) caja.append(st.positivas ? nota(st.positivas + '%', '', 'Steam', st.veredicto + ', ' + numero(st.resenas) + ' reviews', st.url)
      : nota('–', '.nula', 'Steam', 'Not enough reviews yet', st.url));
    var av = [];
    if (mc && mc.otra) av.push('The Metacritic page is the one for “' + mc.nombre + '”.');
    if (mc && !mc.switch) av.push('Metacritic does not list the Switch version: its score is for other platforms.');
    if (st && st.otra) av.push('The Steam page is the one for “' + st.nombre + '”.');
    if (st) av.push('Steam reviews are for the PC version.');
    return seccion('Scores', 'b-notas', caja, av.length ? h('p.fuente', {}, av.join(' ')) : null);
  }

  var DOC = 'https://github.com/davdxpx/peanuts-kits/blob/main/peanuts-docs/creators/how-far-tested.md';
  var RESULTADO = Pruebas.RESULTADO, cuenta = Pruebas.cuenta;
  var mia = '', SIN = 'Processor not recorded';
  try { mia = localStorage.getItem('gpu') || ''; } catch (e) { /* sin almacenamiento */ }

  function mejor(lista) { return Pruebas.ESCALA.find(function (e) { return lista.some(function (r) { return r.r === e; }); }); }

  // Sin probar desde hace horas no es lo mismo que sin probar desde hace semanas.
  function desde(f) {
    if (!f.llegada || ['Untested', 'Experimental', 'Broken'].indexOf(f.estado) < 0) return '';
    var t = Pruebas.tiempo(f.llegada.f), nuevo = Pruebas.esNuevo(f.llegada.f);
    if (f.estado === 'Untested') return nuevo ? ' It was only added ' + t + ' ago.' : ' It was added ' + t + ' ago.';
    return nuevo || funciona(f) ? ' It was added ' + t + ' ago.' : ' It was added ' + t + ' ago and is still ' + Comun.ESTADOS[f.estado].nombre.toLowerCase() + '.';
  }

  // El estado grande es el del juego en general: si en el procesador elegido no se ha probado, se dice justo debajo.
  function deOtros(f, enMia) {
    if (mia && enMia && (f.estado === 'Verified' || f.estado === 'Supported') && Pruebas.falla(enMia)) {
      // Con fallos serios también cuenta como "Supported": el estado puede venir de este mismo procesador.
      return h('p.de-otros', {}, Pruebas.placaProblemas(), h('span', {}, h('strong', {}, 'on ' + Pruebas.procesador(mia) + '. '),
        'Best result there: ' + RESULTADO[Pruebas.junto(enMia)][0].toLowerCase() + '. ' + (enMia[0] === 'ingame' && f.estado === 'Verified' ? '“Verified” describes the game in general, not this processor.' : enMia[0] === 'ingame'
          ? '“' + Comun.ESTADOS[f.estado].nombre + '” only means someone got past the first scene.'
          : '“' + Comun.ESTADOS[f.estado].nombre + '” comes from other reports.')));
    }
    if (!mia || enMia || f.estado === 'Next' || !(f.reportes && f.reportes.kits.length + f.reportes.web.length)) return null;
    var est = Pruebas.deducidos(f.fps, mia), cual = Pruebas.procesador(mia), sinNombre = f.reportes.kits.some(function (r) { return !r.gpu; }) || f.reportes.web.some(function (r) { return !r.proc; });
    return h('p.de-otros', {}, est ? Pruebas.placaEstimado() : null, h('span', {}, h('strong', {}, (est ? 'on ' : 'Not tested on ') + cual + '. '),
      (est ? 'No report shows a test there: ' : '') + (f.estado === 'Untested' || funciona(f) ? (est ? 'the' : 'The') + ' reports come' : '“' + Comun.ESTADOS[f.estado].nombre + '” comes') + (sinNombre ? ' from other processors or from reports that do not name one.' : ' from other processors.')));
  }

  // Por qué este juego tiene este estado, según sus propios kit tests.
  function porque(f) {
    var K = f.reportes ? f.reportes.kits : [], n = K.length, e = f.estado;
    if (e === 'Next') return e && Pruebas.COMO.Next;
    if (!n) return e === 'Untested' ? 'Nobody has sent a kit test yet' + (f.reportes && f.reportes.web.length ? ', and player reports do not count for the official status.' : '.')
      : 'peanuts-kits lists it this way, but has not published the kit test behind it.';
    if (e === 'Broken') return n === 1 ? 'It did not run in its only kit test.' : 'It did not run in any of its ' + n + ' kit tests.';
    if (funciona(f)) { var J = deJugadores(f); return 'It works for ' + (J.p + J.q) + ' of ' + cuenta(J.w, 'player', 'players') + ' on peanuts-native.dev, but ' + (n === 1 ? 'its only kit test' : 'its ' + n + ' kit tests') + ' covered just the start of the game.'; }
    if (e === 'Experimental') return (n === 1 ? 'Its only kit test' : 'Its ' + n + ' kit tests') + ' covered just the start of the game, so there is no kit test yet of how it runs further on.';
    // Lo que le falta a cada prueba para que el juego sea Verified; manda la más completa.
    var falta = K.filter(function (r) { return ['perfect', 'playable', 'played', 'ingame'].indexOf(r.r) >= 0; }).map(function (r) {
      var calla = [!r.min ? 'how long it was played' : '', !r.kit ? 'which kit version it used' : ''].filter(Boolean);
      return { r: r, l: [r.min && r.min < 10 ? 'lasted ' + cuenta(r.min, 'minute', 'minutes') + ' instead of 10' : '', r.kit && r.kit !== f.kit ? 'used kit ' + r.kit + ' and the current one is ' + f.kit : '',
        calla.length ? 'does not say ' + calla.join(' or ') : '', !r.log ? 'has no log' : ''].filter(Boolean) };
    }).sort(function (a, b) { return a.l.length - b.l.length || b.r.min - a.r.min; })[0];
    if (e === 'Verified' && falta && !falta.l.length) return 'A kit test played it for ' + falta.r.min + ' minutes with the current kit version and published the log.';
    if (e !== 'Supported' || !falta || !falta.l.length) return Pruebas.COMO[e];
    var l = falta.l, lista = l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l[0];
    return (n === 1 ? 'Its only kit test' : 'At least one of its ' + n + ' kit tests') + ' got past the first scene. It is not Verified because ' + (n === 1 ? 'that test ' : 'even the most complete one ') + lista + '.';
  }

  function deJugadores(f) {
    var W = f.reportes ? f.reportes.web : [];
    function son(v) { return W.filter(function (r) { return r.r === v; }).length; }
    return { w: W.length, p: son('Perfect'), q: son('Playable') };
  }
  // Oficialmente Experimental, pero a la mayoría de los jugadores le funciona: mismo grupo que en la lista.
  function funciona(f) { return Pruebas.funciona({ e: f.estado, r: deJugadores(f) }); }
  function oficial(f) {
    return funciona(f) ? h('p.de-otros', {}, Comun.estado('Experimental'), h('span', {}, h('strong', {}, 'is its official status. '), 'peanuts-kits does not count player reports, only kit tests.')) : null;
  }

  // Datos de la cabecera que no se enseñan. Para recuperar uno, basta con quitarlo de aquí.
  var OCULTOS = ['mejor-kit', 'jugadores', 'version-kit'];
  // Si hay companion app para la segunda pantalla, dicho siempre: que sí, con icono y marca; que no, solo el texto.
  function companion(f) {
    if (f.estado === 'Next') return null; // su kit aún no está
    return h('button.insignia' + (f.companion ? '' : '.no'), { type: 'button', 'aria-haspopup': 'dialog', onclick: function () { Pruebas.ayuda('companion'); } },
      f.companion ? h('span.dos-pantallas', { 'aria-hidden': 'true' }) : null, h('span.que', {}, f.companion ? 'Has a companion app' : 'No companion app'), f.companion ? h('span', { 'aria-hidden': 'true' }, '✓') : null);
  }

  // El título va casi tan grande como el estado; con su largo y el de su palabra más larga, el CSS lo achica lo justo para que quepa.
  function largo(nombre) {
    function mide(t) { return t.length + (t.match(/[A-Z0-9&]/g) || []).length * .2; } // las mayúsculas ocupan más
    return '--largo:' + mide(nombre).toFixed(1) + ';--palabra:' + Math.max.apply(null, nombre.split(/\s+/).map(mide)).toFixed(1);
  }
  function fecha(f, mes) { return Comun.fecha(f, mes === 'short'); }

  // Lo primero de la ficha: el estado, a todo color.
  function banda(f) {
    var R = f.reportes || { kits: [], web: [] }, nombre = funciona(f) ? Pruebas.FUNCIONA.nombre : Comun.ESTADOS[f.estado].nombre;
    var fps = Pruebas.tope(Math.max.apply(null, [0].concat(R.web.map(function (r) { return r.fps || 0; }))), f.fps);
    var ded = mia && Pruebas.deducidos(f.fps, mia, porProcesador(R).get(mia)), velocidad = mia ? Pruebas.medidos(f.fps, mia) || (ded ? 'Estimated ' + (ded.fps === 60 ? '60 fps' : '30 fps or more') + '. It may run slower or not at all' : '') : '';
    var enMia = mia && porProcesador(R).get(mia), t = f.estado === 'Next' ? 'early test' : 'kit test';
    function dicen(l) { return Pruebas.jugadores(l.length, l.filter(function (r) { return r.r === 'Perfect'; }).length, l.some(function (r) { return r.r === 'Playable'; })); }
    return h('header.banda.e-' + (funciona(f) ? 'Works' : f.estado), {}, h('div.ancho', {},
      h('div.quien', {}, Comun.portada(Comun.mini({ id: f.id, p: f.portada }), f.nombre, true, '', '', f.portada), h('div', {}, h('div.titulo', { style: largo(f.nombre) }, h('h1', {}, f.nombre), f.lanzado ? h('span.anio', { title: 'Year of the Switch release' }, h('span.oculto', {}, 'Switch release: '), f.lanzado.slice(0, 4)) : null),
        h('p.senas', {}, h('span.id-ficha', {}, h('span.oculto', {}, 'Title ID '), h('span.codigo', {}, f.id)), companion(f)))),
      h('p.palabra', {}, nombre),
      oficial(f), deOtros(f, enMia),
      h('p.dice', {}, h('strong', {}, 'Why “' + nombre + '”? '), porque(f), desde(f), ' ', Pruebas.termino('status', 'How a game gets its status')),
      pares('hechos', [
        [mia ? 'On ' + Pruebas.procesador(mia) : '', !mia || f.estado === 'Next' ? '' : enMia ? Pruebas.detalle(enMia, t) : 'Not tested yet'],
        [Pruebas.termino('kit-test', f.estado === 'Next' ? 'Best early test' : 'Best kit test'), R.kits.length ? RESULTADO[mejor(R.kits)][0] + ', ' + cuenta(R.kits.length, 'test', 'tests') : '', 'mejor-kit'],
        [Pruebas.termino('player-report', 'Players say'), R.web.length ? dicen(R.web) : '', 'jugadores'],
        [Pruebas.termino('added', 'Added'), f.llegada ? [h('time', { datetime: f.llegada.f }, fecha(f.llegada.f, 'short')), h('span.hace', {}, ' (' + Pruebas.tiempo(f.llegada.f) + ' ago)')] : ''],
        [mia && f.estado !== 'Next' ? 'Speed on ' + Pruebas.procesador(mia) : '', velocidad],
        ['Frame rate', fps ? 'Up to ' + fps + ' fps' : ''],
        [Pruebas.termino('version', 'Game version needed'), Pruebas.versiones(f.versiones).join(', ').replace(/, ([^,]*)$/, ' or $1')],
        [Pruebas.termino('size', 'Game size'), Pruebas.pesa(ListaPeanuts.peso(f))],
        ['App required', f.minApp && f.estado !== 'Next' ? 'Peanuts Native ' + f.minApp + ' or later' : ''],
        [Pruebas.termino('versions', 'Kit version'), f.kit, 'version-kit']
      ].filter(function (p) { return p[0] && OCULTOS.indexOf(p[2]) < 0; }))));
  }

  // El estado es el mejor resultado entre todas las GPU: aquí se ve qué pasó en cada procesador, con las dos fuentes juntas.
  function porProcesador(R) {
    var m = new Map();
    function anota(clave, r, deWeb) {
      var a = m.get(clave) || m.set(clave, [[], 0, 0, 0]).get(clave);
      if (deWeb) { a[1]++; if (r.r === 'Perfect') a[2]++; if (r.r === 'Playable') a[3]++; } else a[0].push(r);
    }
    R.kits.forEach(function (r) { anota(r.gpu || SIN, r); });
    R.web.forEach(function (r) { anota(r.proc || r.chip || SIN, r, true); });
    m.forEach(function (a, k) { m.set(k, [mejor(a[0]) || '', a[0].length].concat(a.slice(1))); });
    return m;
  }
  // Aparte de lo medido: procesadores sin fps donde debería ir igual de bien, porque uno más lento ya llega.
  function deducciones(f) {
    if (!f.fps || f.estado === 'Next') return null;
    var por = porProcesador(f.reportes), PROC = CATALOGO.procesadores;
    var filas = [60, 30].map(function (n) {
      var de, l = Object.keys(PROC).filter(function (g) {
        var p = por.get(g), d = Pruebas.deducidos(f.fps, g, p && [p[0], p[1], p[2], p[3], p[4]]);
        if (d && d.fps === n) de = d.de;
        return d && d.fps === n;
      }).sort(function (a, b) { return (b === mia) - (a === mia) || PROC[b].p - PROC[a].p; });
      return l.length ? h('div', {}, h('dt', {}, n === 60 ? '60 fps' : '30 fps or more'), h('dd', {}, l.map(Pruebas.procesador).join(', '), h('span.version', {}, 'Because ' + Pruebas.procesador(de) + ', which is slower, already reaches it.'))) : null;
    }).filter(Boolean);
    return filas.length ? h('div.deduce', {}, h('h3', {}, 'Estimated fps on other processors'), Pruebas.aviso('the processors listed here'), h('dl', {}, filas)) : null;
  }
  function enCadaUno(f) {
    var filas = Array.from(porProcesador(f.reportes || { kits: [], web: [] })), t = f.estado === 'Next' ? 'early test' : 'kit test';
    if (!filas.length) return null;
    function resto(k) { return k === SIN || /^Other/.test(k) ? 1 : 0; }
    filas.sort(function (a, b) { return (b[0] === mia) - (a[0] === mia) || resto(a[0]) - resto(b[0]) || b[1][1] + b[1][2] - a[1][1] - a[1][2]; });
    return seccion(f.estado === 'Next' ? 'Early tests, before release' : 'Will it run on yours?', 'b-tuyo',
      h('p.tenue', {}, Pruebas.termino('kit-test', 'Kit tests'), ' and ', Pruebas.termino('player-report', 'player reports'), ' for each ', Pruebas.termino('gpu', 'processor'), '. The color shows the better of the two: the best kit test or what most players say.'),
      h('ul.resultados.dos', {}, filas.map(function (x) {
        var nombre = Pruebas.procesador(x[0]);
        var v = Pruebas.medidos(f.fps, x[0]);
        return h('li' + (x[0] === mia ? '.tuya' : ''), {}, Pruebas.placa(Pruebas.junto(x[1])), h('div', {}, h('strong', {}, nombre), x[0] === mia ? h('span.tuyo', {}, 'Yours') : null,
          v ? h('p.fps', {}, v) : null, h('p.tenue', {}, Pruebas.detalle(x[1], t))));
      })),
      f.estado === 'Next' || filas.some(function (x) { return x[0] === mia; }) ? null : h('p.falta', {}, h('strong', {}, 'Yours isn’t listed?'), ' Nobody has reported this game on it yet. That doesn’t mean it won’t run.'),
      deducciones(f));
  }

  function elKit(f) {
    var hechas = (f.funciones || []).map(function (x) { return FUNCIONES[x]; }).filter(Boolean), gpus = new Map();
    (f.gpus || []).forEach(function (g) { var m = g.match(/^(.*?)(?: \((.*)\))?$/); gpus.set(m[1], (gpus.get(m[1]) || []).concat(m[2] || [])); });
    return seccion('The kit', 'b-kit', filas([
      ['Added', f.llegada ? h('span', {}, fecha(f.llegada.f, 'long'), ', in ', fuera(f.llegada.u, f.llegada.n)) : ''],
      [f.versiones.length > 1 ? 'Game versions' : 'Game version', h('ul.lista', {}, f.versiones.map(function (v) {
        var d = desglose(f, v.v);
        return h('li', {}, Pruebas.version(v.v), f.versiones.length > 1 ? h('span.tenue', {}, ', ' + (Comun.ESTADOS[v.e] || Comun.ESTADOS.Untested).nombre.toLowerCase()) : null, d ? h('span.peso', {}, d) : null);
      }))],
      [Pruebas.termino('driver', 'Drivers tried'), gpus.size ? h('ul.lista', {}, Array.from(gpus, function (g) { return h('li', {}, g[0], g[1].length ? h('span.tenue', {}, ', ' + g[1].join(' and ')) : null); })) : ''],
      ['It includes', hechas.length ? h('ul.lista', {}, hechas.map(function (x) { return h('li', {}, x); })) : ''],
      ['Second screen', f.companion ? 'Has a companion app' : ''],
      ['Title ID', h('code', {}, f.id)]
    ]), f.estado === 'Next' ? h('p.fuente', {}, 'See ', fuera('https://github.com/davdxpx/peanuts-kits#coming-next', 'the games coming next'), ' or ', fuera(KIT + f.id, 'the kit in progress'), '.') : h('p.fuente', {}, 'peanuts-kits sets the status from the best result among all the GPUs tested. See ', fuera(DOC, 'how it is decided'), ' or ', fuera(KIT + f.id, 'this game’s kit'), '.'));
  }

  function reporte(r, original, deWeb, repetido) {
    function que(titulo, cual) { return [titulo, Pruebas.duda(cual, titulo.toLowerCase(), repetido)]; }
    // Todos los reportes de una fuente llevan los mismos datos en el mismo sitio; lo que nadie anotó, una raya.
    function dato(x) { return x || Pruebas.nada('Not recorded'); }
    var driver = (r.driver || '').split(' · ');
    var equipo = [[que('Processor', 'gpu'), r.gpu ? [Pruebas.procesador(r.gpu), Pruebas.procesador(r.gpu) !== r.gpu ? h('span.version', {}, r.gpu) : null] : dato(r.chip)], [que('Driver', 'driver'), r.driver ? [driver[0], driver.length > 1 ? h('span.version', {}, driver.slice(1).join(', ')) : null] : dato('')]];
    var cifras = [[que('Game version', 'versions'), dato(r.juego !== '?' && r.juego)], [que('App version', 'versions'), dato(r.app)]].concat(deWeb ? [[que('Frame rate', 'fps'), dato(r.fps && r.fps + ' fps')]] : [[que('Kit version', 'versions'), dato(r.kit)], [que('Played', 'played'), dato(r.min && r.min + ' min')]]);
    var dia = !r.fecha ? 'No date' : deWeb ? Comun.fecha(r.fecha + 'T12:00:00').replace(/ \d+,/, '') : fecha(r.fecha);
    return h('li.reporte', {},
      Pruebas.placa(r.r),
      h('div.r-cuerpo', {}, h('div.r-cabeza', {}, h('strong', {}, r.disp || 'Device not specified'), h('span.tenue', {}, dia)),
      pares('equipo', equipo), pares('cifras', cifras),
      r.problema ? h('p', {}, 'Problem: ' + r.problema) : null,
      r.nota ? h('p.r-nota', {}, '“' + r.nota + '”') : null,
        r.r === 'played' ? h('p.tenue', {}, 'peanuts-kits files this test as “ingame”, its result for games with a serious fault, but the note describes none.') : null,
      r.log || original ? h('p.r-enlaces', {}, r.log ? fuera(r.log, 'Log') : null, original ? fuera(original, 'Original report') : null) : null));
  }

  // Cada fuente dice arriba si cuenta para el estado: es la diferencia que más se confunde.
  function fuente(titulo, decide, lista, url, texto, vacio, deWeb) {
    var orden = lista.slice().sort(function (a, b) { return (b.fecha || '').localeCompare(a.fecha || ''); });
    var li = orden.map(function (r, i) { return reporte(r, deWeb ? 'https://peanuts-native.dev/reports/' + r.num : '', deWeb, i > 0); });
    return h('div.fuente-reportes', {}, h('div.f-titulo', {}, h('h3', {}, titulo), decide ? h('span.papel' + (deWeb ? '' : '.decide'), {}, decide) : null),
      h('p.tenue', {}, texto, ' ', li.length ? [(deWeb ? cuentaDe(li.length) : cuenta(li.length, 'test', 'tests')) + '. ', fuera(url, 'See the source')] : h('strong', {}, vacio)),
      li.length ? h('ul', {}, li.slice(0, 3)) : null,
      li.length > 3 ? h('details', {}, h('summary', {}, 'Show ' + (li.length - 3) + ' more'), h('ul', {}, li.slice(3))) : null);
  }

  function cuentaDe(n) { return n === 1 ? '1 report' : n + ' reports'; }

  function reportes(f) {
    var R = f.reportes || { kits: [], web: [] }, s;
    if (!R.kits.length && !R.web.length) return seccion('Kit tests and player reports', '', h('p.tenue', {}, 'Nobody has sent a kit test or a player report for this game yet.'));
    s = seccion('Kit tests and player reports', 'b-reportes',
      fuente(f.estado === 'Next' ? 'Early tests' : 'Kit tests', f.estado === 'Next' ? '' : 'Decide the official status', R.kits, 'https://github.com/davdxpx/peanuts-kits/blob/main/kits/' + f.id + '/tests.toml',
        f.estado === 'Next' ? 'Made by testers before release.' : 'Detailed tests sent to the peanuts-kits project, with how far the game got. The best one gives the game its official status.', 'None yet.', false),
      fuente('Player reports', 'Do not change the official status', R.web, 'https://peanuts-native.dev/games/' + f.id, 'Quick ratings that players leave on peanuts-native.dev, with approximate dates.', 'None yet.', true),
      h('p.fuente', {}, 'Each report only applies to its own device, GPU and driver. Notes are quoted from each report.'));
    s.id = 'reportes';
    return s;
  }

  function galeria(f) {
    if (!f.capturas.length) return seccion('Screenshots', 'suelto', h('p.tenue', {}, 'No screenshots available.'));
    var visor = document.getElementById('visor'), img = visor.querySelector('img'), pie = visor.querySelector('.pie'), i = 0;
    function ver(n) {
      i = (n + f.capturas.length) % f.capturas.length;
      img.src = f.capturas[i]; img.alt = 'Screenshot ' + (i + 1) + ' of ' + f.nombre;
      pie.textContent = (i + 1) + ' of ' + f.capturas.length;
    }
    visor.querySelector('.antes').onclick = function () { ver(i - 1); };
    visor.querySelector('.luego').onclick = function () { ver(i + 1); };
    visor.querySelector('.cerrar').onclick = function () { visor.close(); };
    visor.onclick = function (e) { if (e.target === visor) visor.close(); };
    visor.onkeydown = function (e) { if (e.key === 'ArrowLeft') ver(i - 1); if (e.key === 'ArrowRight') ver(i + 1); };
    return seccion('Screenshots', 'suelto', h('div.galeria.n' + f.capturas.length, {}, f.capturas.map(function (c, n) {
      return h('button', { type: 'button', 'aria-label': 'Enlarge screenshot ' + (n + 1), onclick: function () { ver(n); visor.showModal(); } },
        h('img', { loading: 'lazy', decoding: 'async', width: 1280, height: 720, alt: '', src: c }));
    })));
  }

  function descripcion(f) {
    if (!f.desc) return seccion('Description', '', h('p.tenue', {}, 'No description available.'));
    return seccion('Description', '', h('div.prosa', {}, f.desc.split(/\n+/).map(function (p) { return h('p', {}, p); })),
      h('p.fuente', {}, 'Promotional text from the publisher.'));
  }

  function pintar(f, porId) {
    (f.cerca || []).forEach(function (j) { porId.set(j.id, j); }); // en lo publicado, los parecidos vienen con el juego
    document.title = f.nombre + ' · Peanuts Catalog';
    var parecidos = (f.parecidos || []).map(function (x) { return porId.get(x); }).filter(Boolean);
    var busca = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(f.nombre.replace(/\s*\(.*\)$/, '') + ' Nintendo Switch trailer');
    raiz.replaceChildren(
      banda(f),
      h('div.zona', {}, enCadaUno(f) || '', h('div.pareja', {}, reportes(f), elKit(f))),
      h('div.zona.juego', {}, h('div.presenta', {}, h('h2.grande', {}, 'About the game'), f.frase ? h('p.frase', {}, f.frase) : null,
        pares('claves', [['Year', f.lanzado.slice(0, 4)], ['Players', f.jugadores ? jugadores(f.jugadores).replace(/ players?$/, '') : ''], ['Age rating', f.pegi ? 'PEGI ' + f.pegi : ''],
          ['In English', !f.idiomas.length ? '' : f.idiomas.indexOf('English') >= 0 ? 'Yes' : 'No']]),
        h('p.enlaces', {}, fuera(busca, 'Find the trailer on YouTube'), f.nintendo ? fuera(f.nintendo, 'Nintendo page') : null,
          f.generos.map(function (g) { return h('a', { href: 'index.html?g=' + g }, 'More in ' + CATALOGO.generos[g]); }))),
        galeria(f),
        h('div.pareja', {}, tipo(f), notas(f)),
        h('div.pareja', {}, descripcion(f), seccion('Game details', '', filas([
          ['Developer', f.desarrolla], ['Publisher', f.edita], ['Released', f.lanzado ? fecha(f.lanzado) : 'No data'], ['Players', jugadores(f.jugadores) || 'No data'],
          ['Age rating', f.pegi ? 'PEGI ' + f.pegi : 'No data'], ['Languages', f.idiomas.join(', ') || 'No data'], ['Size on the eShop', f.tamano ? tamano(f.tamano) : 'No data']]))),
        parecidos.length ? seccion('Similar games', 'suelto', h('ul', {}, parecidos.map(function (p) { return h('li', {}, Pruebas.fila(p, mia)); }))) : '')
    );
  }

  function alDia(f, v) {
    f.estado = v.estado; f.versiones = v.versiones; f.kit = v.kit; f.companion = v.companion;
    return f;
  }

  if (!/^[0-9A-F]{16}$/.test(id)) { mensaje('No game selected', 'This page needs a game’s ID. Pick one from the catalog.'); return; }
  var porId = new Map(CATALOGO.juegos.map(function (j) { return [j.id, j]; }));
  var s = h('script', { src: 'data/juegos/' + id + '.js' });
  s.onload = function () {
    var f = window.FICHA; pintar(f, porId);
    Comun.enVivo().then(function (l) {
      var v = l.find(function (x) { return x.id === id; });
      if (v && JSON.stringify([v.estado, v.versiones, v.kit]) !== JSON.stringify([f.estado, f.versiones, f.kit])) pintar(alDia(f, v), porId);
    }).catch(function () { /* se queda lo guardado */ });
  };
  s.onerror = function () {
    Comun.enVivo().then(function (l) {
      var v = l.find(function (x) { return x.id === id; });
      if (!v) { mensaje('Game not found', 'It is not on the Peanuts Native list.'); return; }
      pintar(alDia({ id: id, nombre: v.nombre, generos: [], como: [], perfil: {}, capturas: [], idiomas: [], lanzado: '', desc: '', frase: 'It has just been added to the list. Its full page will arrive with the next update.' }, v), porId);
    }).catch(function () { mensaje('Game not found', 'There is no saved page for it, and the live list could not be checked.'); });
  };
  document.head.append(s);
})();
