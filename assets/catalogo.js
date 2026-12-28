// Catálogo con la compatibilidad por delante.
(function () {
  'use strict';
  var h = Comun.h, $ = function (id) { return document.getElementById(id); };
  var GEN = CATALOGO.generos, juegos = CATALOGO.juegos;
  var RANGO = { Verified: 0, Supported: 1, Works: 1.5, Experimental: 2, Untested: 3, Broken: 4, Next: 5 };
  var form = $('filtros'), rejilla = $('rejilla'), gpu = ''; // gpu: el procesador elegido, leído una vez en cada pintada
  var alfabeto = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  var CAMPOS = ['gpu', 'players', 'score', 'difficulty', 'sort'];

  function preparar(j) {
    j.b = Comun.norm([j.n, j.s, j.t, j.r ? Object.keys(j.r.g).map(function (g) { return g + ' ' + Pruebas.procesador(g); }).join(' ') : '', (j.g || []).map(function (g) { return GEN[g]; }).join(' ')].join(' '));
    return j;
  }
  juegos.forEach(preparar);

  function opcion(tipo, valor, texto) {
    return h('label.opcion', {}, h('input', { type: 'checkbox', name: tipo, value: valor }), typeof texto === 'string' ? h('span', {}, texto) : texto, h('output', {}));
  }
  var nGpu = {};
  juegos.forEach(function (j) { if (j.r) Object.keys(j.r.g).forEach(function (g) { nGpu[g] = (nGpu[g] || 0) + 1; }); });
  Object.keys(nGpu).sort(function (a, b) { return nGpu[b] - nGpu[a] || a.localeCompare(b, 'en', { numeric: true }); }).forEach(function (g) {
    var d = (CATALOGO.procesadores[g] || { d: [] }).d;
    $('gpu').append(h('option', { value: g }, Pruebas.procesador(g) + (d.length ? ': ' + d.join(', ') : '') + ' (' + cuantos(nGpu[g]) + ')'));
  });
  Object.keys(GEN).sort(function (a, b) { return GEN[a].localeCompare(GEN[b], 'en'); }).forEach(function (g) { $('generos').append(opcion('g', g, GEN[g])); });

  function leerURL() {
    var q = new URLSearchParams(location.search);
    $('q').value = q.get('q') || '';
    form.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = q.getAll(c.name).indexOf(c.value) >= 0; });
    CAMPOS.forEach(function (c) { var s = form.elements[c] || $('orden'); s.value = q.get(c) || ''; if (s.selectedIndex < 0) s.selectedIndex = 0; });
  }
  function filtros() {
    var marcados = function (n) { return Array.from(form.querySelectorAll('input[name=' + n + ']:checked'), function (c) { return c.value; }); };
    return { q: $('q').value.trim(), e: marcados('e'), g: marcados('g'), english: marcados('english'), web: marcados('web'), gpu: $('gpu').value, players: form.elements.players.value, score: form.elements.score.value, difficulty: form.elements.difficulty.value, sort: $('orden').value };
  }
  function escribirURL(f) {
    var q = new URLSearchParams();
    if (f.q) q.set('q', f.q);
    ['e', 'g', 'english', 'web'].forEach(function (k) { f[k].forEach(function (v) { q.append(k, v); }); });
    CAMPOS.forEach(function (k) { if (f[k]) q.set(k, f[k]); });
    var s = q.toString() ? '?' + q : '';
    try { if (location.search !== s) history.replaceState(null, '', location.pathname + s); sessionStorage.setItem('volver', s); } catch (e) { /* file:// en algunos navegadores */ }
  }

  // Con un procesador elegido: los probados en él y, en un grupo aparte, los que se deducen de uno más lento.
  function enEl(j, g) { return Boolean(j.r && j.r.g[g]); }
  function deduce(j, g) { return Pruebas.estimado(j, g); }
  function estadoDe(j, f) { return deduce(j, f.gpu) ? 'Estimated' : Pruebas.problemas(j, f.gpu) ? 'Problems' : base(j); }
  // El estado oficial, salvo los Experimental que funcionan a los jugadores.
  function base(j) { return Pruebas.funciona(j, gpu) ? 'Works' : j.e; }
  function nombreEstado(e) { return e === 'Works' ? Pruebas.FUNCIONA.nombre : Comun.ESTADOS[e].nombre; }
  function pasa(j, f, palabras, sinEstado) {
    return palabras.every(function (p) { return j.b.indexOf(p) >= 0; }) &&
      (sinEstado || !f.e.length || f.e.indexOf(estadoDe(j, f)) >= 0) &&
      f.g.every(function (g) { return j.g.indexOf(g) >= 0; }) &&
      (!f.players || j.j >= +f.players) && (!f.score || (j.m || 0) >= +f.score) &&
      (!f.difficulty || j.d === f.difficulty) && (!f.english.length || j.en) && (!f.web.length || j.w) && (!f.gpu || enEl(j, f.gpu) || deduce(j, f.gpu));
  }
  // Dentro de cada estado, primero los más populares. Con un procesador elegido, antes los que mejor fueron en él.
  function enGpu(j) { return gpu && j.r && j.r.g[gpu] ? Pruebas.rango(Pruebas.junto(j.r.g[gpu])) : 0; }
  // Lo que acaba de salir en la lista en vivo va lo primero; lo que aún no ha salido, lo último.
  function llego(j) { return j.i || (j.e === 'Next' ? '' : '9999'); }
  function fechaDe(i) { return new Date(i).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' }); }
  function probado(j) { return j.r ? j.r.k + j.r.w : 0; }
  var porNombre = function (a, b) { return alfabeto.compare(a.n, b.n); };
  var ORDEN = {
    '': function (a, b) { return RANGO[base(a)] - RANGO[base(b)] || enGpu(a) - enGpu(b) || (b.o || 0) - (a.o || 0) || probado(b) - probado(a) || (b.m || 0) - (a.m || 0) || porNombre(a, b); },
    tests: function (a, b) { return probado(b) - probado(a) || porNombre(a, b); },
    critics: function (a, b) { return (b.m || 0) - (a.m || 0) || (b.st || 0) - (a.st || 0) || porNombre(a, b); },
    players: function (a, b) { return (b.u || 0) - (a.u || 0) || porNombre(a, b); },
    added: function (a, b) { return llego(b).localeCompare(llego(a)) || RANGO[base(a)] - RANGO[base(b)] || porNombre(a, b); },
    date: function (a, b) { return (b.l || '').localeCompare(a.l || '') || porNombre(a, b); },
    name: porNombre
  };

  // Cada orden divide la lista en tramos con título, para saber dónde estás al bajar.
  function escala(cortes, resto, nada) {
    return function (n) {
      if (!n) return nada;
      for (var i = 0; i < cortes.length; i++) if (n >= cortes[i][0]) return cortes[i][1];
      return resto;
    };
  }
  var prensa = escala([[90, '90 or more'], [80, '80 to 89'], [70, '70 to 79']], 'Below 70', 'No critic score');
  var gente = escala([[9, '9 or more'], [8, '8 to 8.9'], [7, '7 to 7.9']], 'Below 7', 'No player score');
  var GRUPO = {
    '': function (j) { return nombreEstado(base(j)); },
    tests: function (j) { var n = probado(j); return !n ? 'No reports' : n >= 10 ? '10 reports or more' : n >= 5 ? '5 to 9 reports' : n > 1 ? '2 to 4 reports' : '1 report'; },
    critics: function (j) { return prensa(j.m); },
    players: function (j) { return gente(j.u); },
    added: function (j) { return j.i ? fechaDe(j.i) : j.e === 'Next' ? 'Not in the app yet' : 'Just added'; },
    date: function (j) { return !j.l ? 'No date' : j.l === '9999' ? 'Just added' : j.l.slice(0, 4); },
    name: function (j) { var c = Comun.norm(j.n).replace(/^[^a-z0-9]+/, '').charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '0–9'; }
  };
  function cuantos(n) { return n === 1 ? '1 game' : n + ' games'; }

  function recientes(n, lista) {
    var r = lista.filter(function (j) { return j.e === 'Untested' && Pruebas.esNuevo(j.i); }).length;
    return !r ? '' : r === n ? ' All of these were added in the last 7 days.' : ' ' + r + ' of these ' + n + ' were added in the last 7 days.';
  }

  // Se pintan ya las filas que se ven; el resto se rellena en ratos libres, por tandas, para no bloquear la página.
  var PRIMERAS = 24, TANDA = 40, pendientes = [], turno = 0;
  var enRato = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 300 }); } : function (f) { setTimeout(f, 16); };
  function llenar(x) { if (!x.li.firstChild) x.li.append(Pruebas.fila(x.j, x.g)); }
  function rellenar(mio) {
    if (mio !== turno) return;
    pendientes.splice(0, TANDA).forEach(llenar);
    if (pendientes.length) enRato(function () { rellenar(mio); });
  }

  var tarjetas = new Map(), tocada = false;
  function pintar() {
    gpu = $('gpu').value;
    // Las placas de problemas y estimados solo existen con un procesador que tenga juegos en ellas.
    var g0 = $('gpu').value, extras = [['problemas', Pruebas.problemas], ['estimados', deduce]].filter(function (x) {
      var hay = Boolean(g0) && juegos.some(function (j) { return x[1](j, g0); });
      $(x[0]).hidden = !hay;
      if (!hay) $(x[0]).querySelector('input').checked = false;
      return hay;
    }).length;
    $('estados').className = extras ? 'extra-' + extras : '';
    var f = filtros(), palabras = Comun.norm(f.q).split(/\s+/).filter(Boolean);
    var lista = juegos.filter(function (j) { return pasa(j, f, palabras); }).sort(ORDEN[f.sort] || ORDEN['']);
    // Los que van mal en el procesador elegido y los estimados van al final, cada uno en su grupo.
    var SIN = 'Estimated, not tested', MAL = 'Problems on yours';
    function parte(e) { return lista.filter(function (j) { return (f.gpu ? estadoDe(j, f) : '') === e; }); }
    var deducidos = parte('Estimated'), malos = parte('Problems');
    if (!f.sort) malos.sort(function (a, b) { return enGpu(a) - enGpu(b); });
    var enOrden = lista.filter(function (j) { return malos.indexOf(j) < 0 && deducidos.indexOf(j) < 0; }).concat(malos, deducidos);
    var grupos = new Map(), nombreDe = GRUPO[f.sort] || GRUPO[''];
    pendientes = []; turno++;
    enOrden.forEach(function (j, i) {
      var g = i >= lista.length - deducidos.length ? SIN : i >= lista.length - deducidos.length - malos.length ? MAL : nombreDe(j);
      var k = j.id + (f.gpu || '');
      if (!tarjetas.has(k)) tarjetas.set(k, h('li'));
      var x = { li: tarjetas.get(k), j: j, g: f.gpu };
      if (i < PRIMERAS) llenar(x); else if (!x.li.firstChild) pendientes.push(x);
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g).push(tarjetas.get(k));
    });
    rejilla.replaceChildren.apply(rejilla, Array.from(grupos, function (g) {
      return h('section.grupo', {}, h('h2', {}, g[0], ' ', h('span', {}, cuantos(g[1].length))),
        g[0] === SIN ? [h('p.explica', {}, 'Nobody has tested these games on ' + Pruebas.procesador(f.gpu) + '. The speed comes from a slower processor.'), Pruebas.aviso(Pruebas.procesador(f.gpu))] : g[0] === MAL ? h('p.explica', {}, 'These games are Verified or Supported in general, but on ' + Pruebas.procesador(f.gpu) + ' they have serious problems or do not start.') : !f.sort ? h('p.explica', {}, Pruebas.COMO[Object.keys(RANGO).find(function (e) { return nombreEstado(e) === g[0]; })], g[0] === 'Untested' ? recientes(g[1].length, lista) : '') : null, h('ul', {}, g[1]));
    }));
    $('cuenta').textContent = malos.length && malos.length === lista.length ? cuantos(lista.length) + ' with problems on ' + Pruebas.procesador(f.gpu) : deducidos.length && deducidos.length === lista.length ? cuantos(lista.length) + ' not tested on ' + Pruebas.procesador(f.gpu) + ', with estimated fps' : cuantos(lista.length - deducidos.length) + (deducidos.length ? ' tested on ' + Pruebas.procesador(f.gpu) + ', and ' + deducidos.length + ' more not tested, with estimated fps' : f.sort || lista.length < 2 ? '' : f.gpu ? ', best results on ' + Pruebas.procesador(f.gpu) + ' first in each status' : ', most popular first in each status');
    $('vacio').hidden = lista.length > 0;
    if (pendientes.length) { var mio = turno; enRato(function () { rellenar(mio); }); }

    var nE = {}, nG = {};
    juegos.forEach(function (j) { if (pasa(j, f, palabras, true)) { var e = estadoDe(j, f); nE[e] = (nE[e] || 0) + 1; } });
    lista.forEach(function (j) { j.g.forEach(function (g) { nG[g] = (nG[g] || 0) + 1; }); });
    form.querySelectorAll('.opcion').forEach(function (o) {
      var c = o.querySelector('input'), n = c.name === 'e' ? nE[c.value] || 0 : c.name === 'g' ? nG[c.value] || 0 : null;
      if (n === null) return;
      o.querySelector('output').textContent = n;
      o.classList.toggle('nada', !n && !c.checked);
    });
    var activos = f.g.length + f.english.length + f.web.length + (f.players ? 1 : 0) + (f.score ? 1 : 0) + (f.difficulty ? 1 : 0);
    $('abrir').textContent = activos ? 'Game filters (' + activos + ')' : 'Game filters';
    document.querySelectorAll('.limpiar').forEach(function (b) { b.hidden = !activos && !f.q && !f.e.length && !f.gpu; });
    escribirURL(f);
    try { if (f.gpu) localStorage.setItem('gpu', f.gpu); else if (tocada) localStorage.removeItem('gpu'); } catch (e) { /* sin almacenamiento */ }
  }

  // Si la lista cambia entre que se aprieta y se suelta sobre un juego, el navegador descarta el clic.
  // Lo que llega solo (la búsqueda y la lista en vivo) espera a que se suelte.
  var pulsando = false, falta = false;
  function repintar() { if (pulsando) falta = true; else pintar(); }
  function soltar() {
    if (!pulsando) return;
    setTimeout(function () { pulsando = false; if (falta) { falta = false; pintar(); } }, 50); // después del clic
  }
  rejilla.addEventListener('pointerdown', function () { pulsando = true; });
  document.addEventListener('pointerup', soltar);
  document.addEventListener('pointercancel', soltar);
  rejilla.addEventListener('click', function () { if (falta) escribirURL(filtros()); }); // para volver a la misma búsqueda

  function limpiar() {
    var orden = $('orden').value;
    form.reset(); $('orden').value = orden; pintar();
  }
  $('gpu').addEventListener('change', function () { tocada = true; });
  // El buscador ya avisa con cada letra: su "change" llega al pulsar un juego y repintaría en mitad del clic.
  form.addEventListener('change', function (e) { if (e.target !== $('q')) pintar(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); panel(false); });
  var espera;
  $('q').addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(repintar, 120); });
  document.querySelectorAll('.limpiar').forEach(function (b) { b.addEventListener('click', limpiar); });

  function panel(abierto) {
    document.body.classList.toggle('con-panel', abierto);
    $('abrir').setAttribute('aria-expanded', abierto);
    if (abierto) $('cerrar').focus(); else if ($('panel').contains(document.activeElement)) $('abrir').focus();
  }
  $('abrir').addEventListener('click', function () { panel(!document.body.classList.contains('con-panel')); });
  $('cerrar').addEventListener('click', function () { panel(false); });
  $('velo').addEventListener('click', function () { panel(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') panel(false); });
  window.addEventListener('popstate', function () { leerURL(); pintar(); });

  var dia = new Date(CATALOGO.generado).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
  $('frescura').textContent = 'Game details from ' + dia + '.';

  leerURL(); pintar();

  Comun.enVivo().then(function (lista) {
    var antes = new Map(juegos.map(function (j) { return [j.id, j]; })), nuevos = 0, cambios = 0;
    juegos = lista.map(function (v) {
      var j = antes.get(v.id);
      if (!j) { nuevos++; return preparar({ id: v.id, n: v.nombre, p: '', e: v.estado, v: v.versiones, g: [], s: 'Just added, details pending', j: 0, m: null, u: null, st: null, l: '9999', d: '', en: false, t: '' }); }
      if (j.e !== v.estado) { j.e = v.estado; tarjetas.clear(); cambios++; }
      if (JSON.stringify(j.v) !== JSON.stringify(v.versiones)) { j.v = v.versiones; if (Array.isArray(j.z)) j.z = null; tarjetas.clear(); cambios++; } // el peso era de las versiones de antes
      return j;
    });
    if (nuevos || cambios || juegos.length !== antes.size) repintar();
    $('frescura').textContent = 'List and compatibility checked just now. Game details from ' + dia + '.';
  }).catch(function () {
    $('frescura').textContent = 'The live list could not be checked. Data from ' + dia + '.';
  });
})();
