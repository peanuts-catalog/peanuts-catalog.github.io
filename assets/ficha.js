(function () {
  'use strict';
  var h = Comun.h, raiz = document.getElementById('ficha');
  var id = (new URLSearchParams(location.search).get('id') || '').toUpperCase();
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
  function numero(n) { return Number(n).toLocaleString('en'); }
  function tamano(b) { return b >= 1e9 ? (b / 1e9).toLocaleString('en', { maximumFractionDigits: 1 }) + ' GB' : Math.max(1, Math.round(b / 1e6)) + ' MB'; }
  function fecha(f) {
    var d = new Date(f + 'T12:00:00');
    return isNaN(d) ? f : d.toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  function jugadores(j) { return !j ? '' : j[0] === j[1] ? (j[1] === 1 ? '1 player' : j[1] + ' players') : j[0] + ' to ' + j[1] + ' players'; }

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
    caja.append(mc && mc.usuarios ? nota(mc.usuarios.toLocaleString('en', { minimumFractionDigits: 1 }), '', 'Metacritic, players', 'Out of 10', mc.url)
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

  function compat(f) {
    var e = Comun.ESTADOS[f.estado], gpus = new Map();
    (f.gpus || []).forEach(function (g) {
      var m = g.match(/^(.*?)(?: \((.*)\))?$/);
      gpus.set(m[1], (gpus.get(m[1]) || []).concat(m[2] || []));
    });
    var hechas = (f.funciones || []).map(function (x) { return FUNCIONES[x]; }).filter(Boolean);
    return seccion('Compatibility', 'b-compat', h('div.veredicto.e-' + f.estado, {}, h('strong', {}, h('span.icono', { 'aria-hidden': 'true' }, e.icono), e.nombre), h('p', {}, e.texto),
        f.reportes && (f.reportes.kits.length || f.reportes.web.length) ? h('a', { href: '#reportes' }, 'Read ' + cuentaDe(f.reportes.kits.length + f.reportes.web.length)) : null),
      filas([
        [f.versiones.length > 1 ? 'Game versions' : 'Game version', h('ul.lista', {}, f.versiones.map(function (v) {
          return h('li', {}, v.v === '?' ? 'Not specified' : v.v, f.versiones.length > 1 ? h('span.tenue', {}, ', ' + (Comun.ESTADOS[v.e] || e).nombre.toLowerCase()) : null);
        }))],
        ['GPUs tested', gpus.size ? h('ul.lista', {}, Array.from(gpus, function (g) {
          return h('li', {}, g[0], g[1].length ? h('span.tenue', {}, ' with driver ' + g[1].join(' and ')) : null);
        })) : f.estado === 'Next' ? '' : 'None recorded'],
        ['Kit version', f.kit], ['App required', f.minApp ? 'Peanuts Native ' + f.minApp + ' or later' : ''],
        ['Second screen', f.companion ? 'Has a companion app' : ''],
        ['The kit includes', hechas.length ? h('ul.lista', {}, hechas.map(function (x) { return h('li', {}, x); })) : ''],
        ['Title ID', h('code', {}, f.id)]
      ]),
      f.estado === 'Next' ? null : h('p.fuente', {}, 'Status worked out by peanuts-kits from its own reports: it is the best result among all the GPUs tested. ', 'See ', fuera(DOC, 'how it is decided'), ' or ', fuera(KIT + f.id, 'this game’s kit'), '.'));
  }

  var RESULTADO = {
    perfect: ['Perfect', 'bien'], playable: ['Playable', 'bien'], played: ['Played, no fault described', 'neutro'], ingame: ['Serious problems', 'medio'], menus: ['Only the start tested', 'neutro'], boots: ['Only the start tested', 'neutro'], badstart: ['Problems at the start', 'medio'], broken: ['Broken', 'mal'],
    Perfect: ['Perfect', 'bien'], Playable: ['Playable', 'medio'], "Won't start": ['Won’t start', 'mal']
  };
  var DOC = 'https://github.com/davdxpx/peanuts-kits/blob/main/peanuts-docs/creators/how-far-tested.md';

  function reporte(r, original, deWeb) {
    var res = RESULTADO[r.r] || [r.r, 'medio'];
    var detalles = [r.gpu || r.chip, r.driver, r.juego && r.juego !== '?' && 'game ' + r.juego, r.kit && 'kit ' + r.kit, r.app && 'app ' + r.app, r.min && r.min + ' min played', r.fps && r.fps + ' fps'].filter(Boolean);
    var dia = !r.fecha ? 'No date' : deWeb ? new Date(r.fecha + 'T12:00:00').toLocaleDateString('en', { month: 'long', year: 'numeric' }) : fecha(r.fecha);
    return h('li.reporte', {},
      h('span.resultado.r-' + res[1], {}, res[0]),
      h('div.r-cuerpo', {}, h('div.r-cabeza', {}, h('strong', {}, r.disp || 'Device not specified'), h('span.tenue', {}, dia)),
      h('p.tenue', {}, detalles.join(', ')),
      r.problema ? h('p', {}, 'Problem: ' + r.problema) : null,
      r.nota ? h('p.r-nota', {}, '“' + r.nota + '”') : null,
      r.log || original ? h('p.r-enlaces', {}, r.log ? fuera(r.log, 'Log') : null, original ? fuera(original, 'Original report') : null) : null));
  }

  function fuente(titulo, lista, url, texto, deWeb) {
    var orden = lista.slice().sort(function (a, b) { return (b.fecha || '').localeCompare(a.fecha || ''); });
    var li = orden.map(function (r) { return reporte(r, deWeb ? 'https://peanuts-native.dev/reports/' + r.num : '', deWeb); });
    return h('div.fuente-reportes', {}, h('h3', {}, titulo), h('p.tenue', {}, texto, ' ', fuera(url, 'See the source')),
      li.length ? h('ul', {}, li.slice(0, 3)) : null,
      li.length > 3 ? h('details', {}, h('summary', {}, 'Show ' + (li.length - 3) + ' more'), h('ul', {}, li.slice(3))) : null);
  }

  function cuentaDe(n) { return n === 1 ? '1 report' : n + ' reports'; }

  function reportes(f) {
    var R = f.reportes || { kits: [], web: [] }, s, buenos;
    if (!R.kits.length && !R.web.length) return seccion('Test reports', '', h('p.tenue', {}, 'Nobody has sent a report for this game to either source yet.'));
    buenos = R.web.filter(function (r) { return r.r === 'Perfect'; }).length;
    s = seccion('Test reports', 'b-reportes',
      f.estado === 'Experimental' && buenos * 2 > R.web.length ? h('p.discrepa', {}, 'The sources disagree: the kit is listed as “Experimental”, but ' + buenos + ' of ' + cuentaDe(R.web.length) + ' on the website rate it “Perfect”.') : null,
      R.web.length ? fuente('Players on peanuts-native.dev', R.web, 'https://peanuts-native.dev/games/' + f.id, cuentaDe(R.web.length) + ', rated by the players themselves. Dates are approximate.', true) : null,
      R.kits.length ? fuente('Kit tests in peanuts-kits', R.kits, 'https://github.com/davdxpx/peanuts-kits/blob/main/kits/' + f.id + '/tests.toml', cuentaDe(R.kits.length) + '. The compatibility status comes from here.', false) : null,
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
        h('img', { src: c, alt: '', loading: n < 2 ? 'eager' : 'lazy', decoding: 'async', width: 1280, height: 720 }));
    })));
  }

  function descripcion(f) {
    if (!f.desc) return seccion('Description', '', h('p.tenue', {}, 'No description available.'));
    return seccion('Description', '', h('div.prosa', {}, f.desc.split(/\n+/).map(function (p) { return h('p', {}, p); })),
      h('p.fuente', {}, 'Promotional text from the publisher.'));
  }

  function pintar(f, porId) {
    document.title = f.nombre + ' · Peanuts Catalog';
    var parecidos = (f.parecidos || []).map(function (x) { return porId.get(x); }).filter(Boolean);
    var busca = 'https://www.youtube.com/results?search_query=' + encodeURIComponent(f.nombre.replace(/\s*\(.*\)$/, '') + ' Nintendo Switch trailer');
    var nota = f.mc && f.mc.nota;
    raiz.replaceChildren(
      h('header.cabecera', {}, h('div.caratula', {}, Comun.portada(f.portada, f.nombre, true), Comun.tira(nota, f.estado)), h('div.titular', {},
        h('h1' + (f.nombre.length > 32 ? '.largo' : ''), {}, f.nombre),
        f.subgenero ? h('p.genero', {}, f.subgenero) : null,
        f.frase ? h('p.frase', {}, f.frase) : null,
        pares('claves', [['Year', f.lanzado.slice(0, 4)], ['Players', f.jugadores ? jugadores(f.jugadores).replace(/ players?$/, '') : ''], ['Age rating', f.pegi ? 'PEGI ' + f.pegi : ''],
          ['Size', f.tamano ? tamano(f.tamano) : ''], ['In English', !f.idiomas.length ? '' : f.idiomas.indexOf('English') >= 0 ? 'Yes' : 'No']]),
        h('p.enlaces', {}, fuera(busca, 'Find the trailer on YouTube'), f.nintendo ? fuera(f.nintendo, 'Nintendo page') : null,
          f.generos.map(function (g) { return h('a', { href: 'index.html?g=' + g }, 'More in ' + CATALOGO.generos[g]); })))),
      h('div.pareja', {}, tipo(f), notas(f)),
      galeria(f),
      h('div.pareja.inversa', {}, compat(f), reportes(f)),
      h('div.pareja', {}, descripcion(f), seccion('Game details', '', filas([
        ['Developer', f.desarrolla], ['Publisher', f.edita], ['Released', f.lanzado ? fecha(f.lanzado) : 'No data'], ['Players', jugadores(f.jugadores) || 'No data'],
        ['Age rating', f.pegi ? 'PEGI ' + f.pegi : 'No data'], ['Languages', f.idiomas.join(', ') || 'No data'], ['Size', f.tamano ? tamano(f.tamano) : 'No data']]))),
      parecidos.length ? seccion('Similar games', 'suelto', h('ul.rejilla', {}, parecidos.map(function (p) { return h('li', {}, Comun.tarjeta(p)); }))) : ''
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
