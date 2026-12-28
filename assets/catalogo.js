(function () {
  'use strict';
  var h = Comun.h, $ = function (id) { return document.getElementById(id); };
  var GEN = CATALOGO.generos, juegos = CATALOGO.juegos;
  var RANGO = { Verified: 0, Supported: 1, Experimental: 2, Untested: 3, Broken: 4, Next: 5 };
  var form = $('filtros'), rejilla = $('rejilla');
  var CAMPOS = ['players', 'score', 'difficulty', 'sort'];

  function preparar(j) {
    j.b = Comun.norm([j.n, j.s, j.t, (j.g || []).map(function (g) { return GEN[g]; }).join(' ')].join(' '));
    return j;
  }
  juegos.forEach(preparar);

  function opcion(tipo, valor, texto) {
    return h('label.opcion', {}, h('input', { type: 'checkbox', name: tipo, value: valor }), typeof texto === 'string' ? h('span', {}, texto) : texto, h('output', {}));
  }
  Object.keys(Comun.ESTADOS).forEach(function (e) { $('estados').append(opcion('e', e, Comun.estado(e))); });
  Object.keys(GEN).sort(function (a, b) { return GEN[a].localeCompare(GEN[b], 'en'); }).forEach(function (g) { $('generos').append(opcion('g', g, GEN[g])); });

  function leerURL() {
    var q = new URLSearchParams(location.search);
    $('q').value = q.get('q') || '';
    form.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = q.getAll(c.name).indexOf(c.value) >= 0; });
    CAMPOS.forEach(function (c) { var s = form.elements[c] || $('orden'); s.value = q.get(c) || ''; if (s.selectedIndex < 0) s.selectedIndex = 0; });
  }
  function filtros() {
    var marcados = function (n) { return Array.from(form.querySelectorAll('input[name=' + n + ']:checked'), function (c) { return c.value; }); };
    return { q: $('q').value.trim(), e: marcados('e'), g: marcados('g'), english: marcados('english'), web: marcados('web'), players: form.elements.players.value, score: form.elements.score.value, difficulty: form.elements.difficulty.value, sort: $('orden').value };
  }
  function escribirURL(f) {
    var q = new URLSearchParams();
    if (f.q) q.set('q', f.q);
    ['e', 'g', 'english', 'web'].forEach(function (k) { f[k].forEach(function (v) { q.append(k, v); }); });
    CAMPOS.forEach(function (k) { if (f[k]) q.set(k, f[k]); });
    var s = q.toString() ? '?' + q : '';
    try { history.replaceState(null, '', location.pathname + s); sessionStorage.setItem('volver', s); } catch (e) { /* file:// en algunos navegadores */ }
  }

  function pasa(j, f, palabras, sinEstado) {
    return palabras.every(function (p) { return j.b.indexOf(p) >= 0; }) &&
      (sinEstado || !f.e.length || f.e.indexOf(j.e) >= 0) &&
      f.g.every(function (g) { return j.g.indexOf(g) >= 0; }) &&
      (!f.players || j.j >= +f.players) && (!f.score || (j.m || 0) >= +f.score) &&
      (!f.difficulty || j.d === f.difficulty) && (!f.english.length || j.en) && (!f.web.length || j.w);
  }
  var porNombre = function (a, b) { return a.n.localeCompare(b.n, 'en', { numeric: true, sensitivity: 'base' }); };
  var ORDEN = {
    '': function (a, b) { return (b.m || 0) - (a.m || 0) || (b.st || 0) - (a.st || 0) || porNombre(a, b); },
    players: function (a, b) { return (b.u || 0) - (a.u || 0) || porNombre(a, b); },
    compatibility: function (a, b) { return RANGO[a.e] - RANGO[b.e] || (b.m || 0) - (a.m || 0) || porNombre(a, b); },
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
    '': function (j) { return prensa(j.m); },
    players: function (j) { return gente(j.u); },
    compatibility: function (j) { return Comun.ESTADOS[j.e].nombre; },
    date: function (j) { return !j.l ? 'No date' : j.l === '9999' ? 'Just added' : j.l.slice(0, 4); },
    name: function (j) { var c = Comun.norm(j.n).replace(/^[^a-z0-9]+/, '').charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '0–9'; }
  };
  function cuantos(n) { return n === 1 ? '1 game' : n + ' games'; }

  var tarjetas = new Map();
  function pintar() {
    var f = filtros(), palabras = Comun.norm(f.q).split(/\s+/).filter(Boolean);
    var lista = juegos.filter(function (j) { return pasa(j, f, palabras); }).sort(ORDEN[f.sort] || ORDEN['']);
    var grupos = new Map(), nombreDe = GRUPO[f.sort] || GRUPO[''];
    lista.forEach(function (j) {
      var g = nombreDe(j);
      if (!tarjetas.has(j.id)) tarjetas.set(j.id, h('li', {}, Comun.tarjeta(j)));
      if (!grupos.has(g)) grupos.set(g, []);
      grupos.get(g).push(tarjetas.get(j.id));
    });
    rejilla.replaceChildren.apply(rejilla, Array.from(grupos, function (g) {
      return h('section.grupo', {}, h('h2', {}, g[0], ' ', h('span', {}, cuantos(g[1].length))), h('ul.rejilla', {}, g[1]));
    }));
    $('cuenta').textContent = cuantos(lista.length);
    $('vacio').hidden = lista.length > 0;

    var nE = {}, nG = {};
    juegos.forEach(function (j) { if (pasa(j, f, palabras, true)) nE[j.e] = (nE[j.e] || 0) + 1; });
    lista.forEach(function (j) { j.g.forEach(function (g) { nG[g] = (nG[g] || 0) + 1; }); });
    form.querySelectorAll('.opcion').forEach(function (o) {
      var c = o.querySelector('input'), n = c.name === 'e' ? nE[c.value] || 0 : c.name === 'g' ? nG[c.value] || 0 : null;
      if (n === null) return;
      o.querySelector('output').textContent = n;
      o.classList.toggle('nada', !n && !c.checked);
    });
    var activos = f.e.length + f.g.length + f.english.length + f.web.length + (f.players ? 1 : 0) + (f.score ? 1 : 0) + (f.difficulty ? 1 : 0);
    $('abrir').textContent = activos ? 'Filters (' + activos + ')' : 'Filters';
    document.querySelectorAll('.limpiar').forEach(function (b) { b.hidden = !activos && !f.q; });
    escribirURL(f);
  }

  function limpiar() { form.reset(); $('q').value = ''; pintar(); }
  form.addEventListener('change', pintar);
  form.addEventListener('submit', function (e) { e.preventDefault(); panel(false); });
  $('orden').addEventListener('change', pintar);
  var espera;
  $('q').addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(pintar, 120); });
  document.querySelectorAll('.limpiar').forEach(function (b) { b.addEventListener('click', limpiar); });

  function panel(abierto) {
    document.body.classList.toggle('con-panel', abierto);
    $('abrir').setAttribute('aria-expanded', abierto);
    if (abierto) $('cerrar').focus(); else if (form.contains(document.activeElement)) $('abrir').focus();
  }
  $('abrir').addEventListener('click', function () { panel(!document.body.classList.contains('con-panel')); });
  $('cerrar').addEventListener('click', function () { panel(false); });
  $('velo').addEventListener('click', function () { panel(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') panel(false); });
  window.addEventListener('popstate', function () { leerURL(); pintar(); });

  function resumen() {
    var n = juegos.filter(function (j) { return j.e !== 'Next'; }).length;
    var ok = juegos.filter(function (j) { return j.e === 'Verified' || j.e === 'Supported'; }).length;
    $('resumen').textContent = 'There are ' + n + ' on the list, and ' + ok + ' have already been played past the first scene.';
  }
  var dia = new Date(CATALOGO.generado).toLocaleDateString('en', { day: 'numeric', month: 'long', year: 'numeric' });
  $('frescura').textContent = 'Game details from ' + dia + '.';

  leerURL(); resumen(); pintar();

  Comun.enVivo().then(function (lista) {
    var antes = new Map(juegos.map(function (j) { return [j.id, j]; })), nuevos = 0, cambios = 0;
    juegos = lista.map(function (v) {
      var j = antes.get(v.id);
      if (!j) { nuevos++; return preparar({ id: v.id, n: v.nombre, p: '', e: v.estado, g: [], s: 'Just added, details pending', j: 0, m: null, u: null, st: null, l: '9999', d: '', en: false, t: '' }); }
      if (j.e !== v.estado) { j.e = v.estado; tarjetas.delete(j.id); cambios++; }
      return j;
    });
    if (nuevos || cambios || juegos.length !== antes.size) { resumen(); pintar(); }
    $('frescura').textContent = 'List and compatibility checked just now. Game details from ' + dia + '.';
  }).catch(function () {
    $('frescura').textContent = 'The live list could not be checked. Data from ' + dia + '.';
  });
})();
