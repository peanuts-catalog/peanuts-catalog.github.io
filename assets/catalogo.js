// Catálogo con la compatibilidad por delante.
(function () {
  'use strict';
  var h = Comun.h, $ = function (id) { return document.getElementById(id); };
  var GEN = CATALOGO.generos, juegos = CATALOGO.juegos;
  var RANGO = { Verified: 0, Supported: 1, Works: 1.5, Experimental: 2, Untested: 3, Broken: 4, Next: 5 };
  var form = $('filtros'), rejilla = $('rejilla'), gpu = ''; // gpu: el procesador elegido, leído una vez en cada pintada
  var alfabeto = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  var CAMPOS = ['gpu', 'players', 'score', 'difficulty', 'companion', 'sort'];

  function preparar(j) {
    j.b = Comun.norm([j.n, j.id, j.s, j.t, j.r ? Object.keys(j.r.g).map(function (g) { return g + ' ' + Pruebas.procesador(g); }).join(' ') : '', (j.g || []).map(function (g) { return GEN[g]; }).join(' ')].join(' '));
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

  Dispositivo.iniciar();

  // «Only tested on my device»: los juegos vistos solo con lo que se probó en ese dispositivo (data/probados.js), no en otros con su procesador.
  var vistas = new Map();
  function soloEn(disp, g) {
    var suyos = window.PROBADOS && PROBADOS[disp] || {};
    return juegos.filter(function (j) { return suyos[j.id]; }).map(function (j) {
      var k = disp + '|' + j.id, v = vistas.get(k), a = suyos[j.id][0], f = suyos[j.id][1], r = { g: {} }, h = { m: {}, d: ['', ''] };
      if (v && Object.getPrototypeOf(v) === j) return v;
      r.b = a[0]; r.k = a[1]; r.w = a[2]; r.p = a[3]; r.q = a[4]; r.f = f ? f[1] : 0; r.g[g] = a;
      if (f) h.m[g] = f;
      v = Object.create(j, { r: { value: r }, h: { value: h } }); // lo demás, incluido el estado, es del juego
      vistas.set(k, v);
      return v;
    });
  }
  var quiereSolo = false; // lo pulsó sin haber dicho su dispositivo: se enciende al elegirlo

  // Un grupo por estado, o la lista entera en una sola tabla.
  var enCartas = false; // lista o cuadrícula
  var porEstados = false, puesto = new Map(), MALOS = 6;
  // Columna que ordena ('' = la de siempre: estado y popularidad) y si va al revés.
  var col = '', alReves = false;

  // "Sort by" y los títulos de la tabla son el mismo mando: estas opciones ordenan por una columna.
  var DE_COLUMNA = { name: ['game', false], critics: ['meta', false], fastest: ['speed', false], largest: ['size', false], smallest: ['size', true] };
  function elegirOrden() {
    var x = DE_COLUMNA[$('orden').value];
    col = x ? x[0] : ''; alReves = Boolean(x) && x[1];
  }
  // El desplegable dice siempre el orden que hay, también el que se eligió en un título.
  function mostrarOrden() {
    if (!col) return;
    var k = Object.keys(DE_COLUMNA).find(function (k) { return DE_COLUMNA[k][0] === col && DE_COLUMNA[k][1] === alReves; }), t = Pruebas.COLUMNAS[col][alReves ? 2 : 1];
    if (!k) $('orden-columna').textContent = t.charAt(0).toUpperCase() + t.slice(1);
    $('orden').value = k || 'columna';
  }

  function leerURL() {
    var q = new URLSearchParams(location.search);
    col = Object.prototype.hasOwnProperty.call(Pruebas.COLUMNAS, q.get('col') || '') ? q.get('col') : '';
    alReves = Boolean(col) && q.get('dir') === 'asc';
    if (col === 'status' && !alReves) col = '';
    porEstados = $('agrupar').checked = q.get('view') === 'status';
    enCartas = q.get('layout') === 'grid';
    $('q').value = q.get('q') || '';
    // Quien ya dijo qué tiene lo encuentra puesto al volver; un enlace con filtros se respeta tal cual.
    if (!location.search) { try { var suyo = localStorage.getItem('gpu'); if (suyo) q.set('gpu', suyo); } catch (e) { /* sin almacenamiento */ } }
    var g = q.get('device') ? Dispositivo.nombrar(q.get('device')) : '';
    if (g) q.set('gpu', g);
    $('solo').checked = Boolean(g);
    form.querySelectorAll('input[type=checkbox]').forEach(function (c) { c.checked = q.getAll(c.name).indexOf(c.value) >= 0; });
    CAMPOS.forEach(function (c) { var s = form.elements[c] || $('orden'); s.value = q.get(c) || ''; if (s.selectedIndex < 0) s.selectedIndex = 0; });
    if (!col) elegirOrden();
  }
  function filtros() {
    var marcados = function (n) { return Array.from(form.querySelectorAll('input[name=' + n + ']:checked'), function (c) { return c.value; }); };
    return { q: $('q').value.trim(), e: marcados('e'), g: marcados('g'), english: marcados('english'), web: marcados('web'), gpu: $('gpu').value, players: form.elements.players.value, score: form.elements.score.value, difficulty: form.elements.difficulty.value, companion: form.elements.companion.value, sort: col ? '' : $('orden').value };
  }
  function escribirURL(f) {
    var q = new URLSearchParams();
    if (f.q) q.set('q', f.q);
    ['e', 'g', 'english', 'web'].forEach(function (k) { f[k].forEach(function (v) { q.append(k, v); }); });
    CAMPOS.forEach(function (k) { if (f[k]) q.set(k, f[k]); });
    if (col) { q.set('col', col); if (alReves) q.set('dir', 'asc'); }
    if (porEstados) q.set('view', 'status'); // de entrada, la lista va de corrido
    if (enCartas) q.set('layout', 'grid');
    if ($('solo').checked) q.set('device', Dispositivo.elegido());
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
      (!f.difficulty || j.d === f.difficulty) && (!f.companion || Pruebas.companion(j) === f.companion) && (!f.english.length || j.en) && (!f.web.length || j.w) && (!f.gpu || enEl(j, f.gpu) || deduce(j, f.gpu));
  }
  // Dentro de cada estado, primero los más populares. Con un procesador elegido, antes los que mejor fueron en él.
  function enGpu(j) { return gpu && j.r && j.r.g[gpu] ? Pruebas.rango(Pruebas.junto(j.r.g[gpu])) : 0; }
  // Lo que acaba de salir en la lista en vivo va lo primero; lo que aún no ha salido, lo último.
  function llego(j) { return j.i || (j.e === 'Next' ? '' : '9999'); }
  var fechaDe = Comun.fecha;
  function probado(j) { return j.r ? j.r.k + j.r.w : 0; }
  var porNombre = function (a, b) { return alfabeto.compare(a.n, b.n); };
  var ORDEN = {
    '': function (a, b) { return puesto.get(a) - puesto.get(b) || enGpu(a) - enGpu(b) || (b.o || 0) - (a.o || 0) || probado(b) - probado(a) || (b.m || 0) - (a.m || 0) || porNombre(a, b); },
    tests: function (a, b) { return probado(b) - probado(a) || porNombre(a, b); },
    critics: function (a, b) { return (b.m || 0) - (a.m || 0) || (b.st || 0) - (a.st || 0) || porNombre(a, b); },
    players: function (a, b) { return (b.u || 0) - (a.u || 0) || porNombre(a, b); },
    added: function (a, b) { return llego(b).localeCompare(llego(a)) || puesto.get(a) - puesto.get(b) || porNombre(a, b); },
    date: function (a, b) { return (b.l || '').localeCompare(a.l || '') || porNombre(a, b); },
    name: porNombre
  };

  // Lo que falta va al final en los dos sentidos; a igualdad, el orden de siempre.
  function porColumna(a, b) {
    if (col === 'game') return alReves ? porNombre(b, a) : porNombre(a, b);
    var x = Pruebas.valor(col, a, gpu), y = Pruebas.valor(col, b, gpu), d = 0;
    if (!x || !y) return (x ? 0 : 1) - (y ? 0 : 1) || ORDEN[''](a, b);
    for (var i = 0; i < x.length && !d; i++) d = y[i] - x[i];
    return (alReves ? -d : d) || ORDEN[''](a, b);
  }
  // Todos los órdenes parten de aquí: juntos por estado o la lista entera de corrido.
  function comparador(f) {
    var dentro = col && col !== 'status' ? porColumna : ORDEN[f.sort] || ORDEN[''], revuelto = col === 'status' && alReves;
    function deEstado(a, b) {
      var x = puesto.get(a), y = puesto.get(b);
      return revuelto && x < MALOS && y < MALOS ? y - x : x - y; // problemas y estimados, siempre al final
    }
    return porEstados || revuelto ? function (a, b) { return deEstado(a, b) || dentro(a, b); } : dentro;
  }

  // Los órdenes sin columna propia enseñan en la fila el dato que los decide.
  var DATO = {
    tests: function (j) { return Pruebas.cuenta(probado(j), 'report', 'reports'); },
    players: function (j) { return j.u ? 'Player score ' + j.u : 'No player score'; },
    added: function (j) { return j.i ? 'Added ' + fechaDe(j.i) : j.e === 'Next' ? 'Not in the app yet' : 'Just added'; },
    date: function (j) { return !j.l ? 'No release date' : j.l === '9999' ? 'Just added' : 'Released in ' + j.l.slice(0, 4); }
  };
  function cuantos(n) { return n === 1 ? '1 game' : n + ' games'; }

  // Solo se montan los juegos que están cerca de la pantalla. Los demás son un enlace con su nombre, que pesa muy poco
  // y deja buscar en la página (Ctrl+F), ir con el teclado y saber cuántos hay.
  var PRIMERAS = innerWidth < 620 ? 8 : 24, pendientes = new Map();
  function llenar(x) {
    var antes = x.li.firstChild, foco = antes && antes === document.activeElement, todo;
    if (antes && !antes.classList.contains('breve')) return;
    todo = Pruebas[x.carta ? 'carta' : 'fila'](x.j, x.g, x.d, x.en);
    x.li.replaceChildren(todo);
    if (foco) todo.focus({ preventScroll: true });
  }
  function completar(li) { var x = pendientes.get(li); if (x) { pendientes.delete(li); x.li.className = ''; llenar(x); } }
  // El navegador vigila uno de cada CADA juegos y, cuando se acerca, se montan sus vecinos: vigilar los 520 cansa el desplazamiento.
  var CADA = 4, enOrden = [];
  function vecinos(li) { var i = enOrden.indexOf(li); return enOrden.slice(Math.max(0, i - CADA), i + CADA + 1); }
  function vigilar(margen, hacer) {
    var o = new IntersectionObserver(function (l) {
      l.forEach(function (x) { if (x.isIntersecting) { o.unobserve(x.target); hacer(vecinos(x.target)); } });
    }, { rootMargin: margen + 'px 0px' });
    return o;
  }
  // Los que vienen de camino se montan en ratos libres, de uno en uno, para que el desplazamiento no se pare a esperarlos.
  var cola = [], enMarcha = false, enRato = window.requestIdleCallback || function (f) { return setTimeout(function () { f({ timeRemaining: function () { return 5; } }); }, 30); };
  function adelantar(rato) {
    do { if (cola.length) completar(cola.shift()); } while (cola.length && rato.timeRemaining() > 6);
    enMarcha = cola.length > 0;
    if (enMarcha) enRato(adelantar);
  }
  function encolar(lista) {
    cola = cola.concat(lista);
    if (enMarcha) return;
    enMarcha = true;
    if (document.readyState === 'complete') enRato(adelantar); else addEventListener('load', function () { enRato(adelantar); }); // lo primero, que cargue la página
  }
  // Dos distancias: de lejos, sin prisa; si aun así llegan sin montar, al momento.
  var vigias = window.IntersectionObserver ? [vigilar(3500, encolar), vigilar(700, function (l) { l.forEach(completar); })] : [];
  function completarTodo() { Array.from(pendientes.keys()).forEach(completar); }
  addEventListener('beforeprint', completarTodo);

  // Los juegos ya montados se guardan por cómo se están viendo, para volver sin rehacerlos. Solo las últimas vistas: cada una ocupa memoria.
  var tarjetas = new Map(), VISTAS = 3, tocada = false;
  function guardadas(vista) {
    var m = tarjetas.get(vista) || new Map();
    tarjetas.delete(vista); tarjetas.set(vista, m); // la última usada, al final
    if (tarjetas.size > VISTAS) tarjetas.delete(tarjetas.keys().next().value);
    return m;
  }
  function pintar() {
    gpu = $('gpu').value;
    mostrarOrden();
    Dispositivo.poner();
    var mio = Dispositivo.elegido(), corto = mio.replace(/ \((?!\da?\)).*\)$/, '');
    if (!mio) $('solo').checked = false; else if (quiereSolo) { $('solo').checked = true; quiereSolo = false; }
    var suyos = mio ? soloEn(mio, gpu) : [], solo = $('solo').checked, todos = solo ? suyos : juegos;
    $('solo-cuantos').textContent = mio ? '(' + suyos.length + ')' : '';
    // Las placas de problemas y estimados solo existen con un procesador que tenga juegos en ellas.
    var g0 = $('gpu').value;
    [['problemas', Pruebas.problemas], ['estimados', deduce]].forEach(function (x) {
      var hay = Boolean(g0) && todos.some(function (j) { return x[1](j, g0); });
      $(x[0]).hidden = !hay;
      if (!hay) $(x[0]).querySelector('input').checked = false;
    });
    var f = filtros(), activos = f.g.length + f.english.length + f.web.length + (f.players ? 1 : 0) + (f.score ? 1 : 0) + (f.difficulty ? 1 : 0) + (f.companion ? 1 : 0), palabras = Comun.norm(f.q).split(/\s+/).filter(Boolean);
    puesto = new Map(todos.map(function (j) { var e = estadoDe(j, f); return [j, e === 'Estimated' ? MALOS + 1 : e === 'Problems' ? MALOS : RANGO[e]]; }));
    var lista = todos.filter(function (j) { return pasa(j, f, palabras); }).sort(comparador(f));
    var estimados = lista.filter(function (j) { return puesto.get(j) > MALOS; }).length, dato = DATO[f.sort] || function () { return ''; };
    var grupos = new Map(), hechas = guardadas([f.gpu, f.sort, solo ? mio : '', enCartas].join());
    pendientes.clear(); cola = []; vigias.forEach(function (o) { o.disconnect(); });
    lista.forEach(function (j, i) {
      var e = porEstados ? estadoDe(j, f) : '', g = !porEstados ? 'All games' : e === 'Estimated' ? 'Estimated, not tested' : e === 'Problems' ? 'Problems on yours' : nombreEstado(e);
      if (!hechas.has(j.id)) hechas.set(j.id, h('li', {}, h('a.breve', { href: Comun.enlace(j) }, j.n)));
      var x = { li: hechas.get(j.id), j: j, g: f.gpu, d: dato(j), en: solo ? corto : '', carta: enCartas };
      // Los que ya se montaron antes también esperan a estar cerca: colocarlos todos de golpe es lo que más tarda.
      if (i < PRIMERAS) { x.li.className = ''; llenar(x); }
      else { x.li.className = x.li.firstChild.classList.contains('breve') ? 'lejos' : 'guardado'; pendientes.set(x.li, x); }
      if (!grupos.has(g)) grupos.set(g, { l: [], estimados: false });
      grupos.get(g).l.push(x.li);
      if (puesto.get(j) > MALOS) grupos.get(g).estimados = true;
    });
    rejilla.replaceChildren.apply(rejilla, Array.from(grupos, function (x) {
      // Qué significa cada estado lo cuenta la ayuda; aquí solo queda el aviso de que los estimados no son pruebas.
      var g = x[0], l = x[1].l;
      return h('section.grupo', {}, h(porEstados ? 'h2' : 'h2.oculto', {}, g, porEstados ? [' ', h('span', {}, String(l.length)), Pruebas.duda('status', g)] : null),
        x[1].estimados ? h('p.aviso', {}, h('strong', {}, porEstados ? 'Estimates, not tests. ' : '“Estimated” games are not tested. '), 'A game may run slower, or not at all. ', Pruebas.termino('fps', 'How they are estimated')) : null,
        enCartas ? null : h('div.columnas', {}, Pruebas.cabecera(f.gpu, col || (f.sort ? '' : 'status'), alReves, solo ? corto : '', f.companion)), h(enCartas ? 'ul.cartas' : 'ul', {}, l));
    }));
    $('cuenta').textContent = cuantos(lista.length);
    var donde = solo ? 'Tested on ' + corto : f.gpu && lista.length ? 'On ' + Pruebas.procesador(f.gpu) + (estimados ? ', ' + estimados + ' of them estimated' : '') : '';
    $('detalle').textContent = [donde, f.companion === 'yes' ? 'Only games with a companion app' : f.companion ? 'Only games without a companion app' : ''].filter(Boolean).join(' · ');
    rejilla.classList.toggle('por-estado', porEstados);
    $('ver-lista').setAttribute('aria-pressed', !enCartas); $('ver-cartas').setAttribute('aria-pressed', enCartas);
    $('vacio').hidden = lista.length > 0;
    $('agrupa').hidden = !lista.length;
    // Sin pruebas en el dispositivo, la salida es ver las de su procesador.
    $('ver-todos').hidden = !solo;
    $('ver-todos').textContent = 'Show games on ' + Pruebas.procesador(f.gpu);
    if (!lista.length) $('vacio-texto').textContent = solo && !suyos.length ? 'Nobody has reported a game on ' + corto + ' yet' : 'No games match ' + (f.q ? '“' + f.q + '”' : 'these filters') + (solo ? ' among those tested on ' + corto : f.gpu ? ' on ' + Pruebas.procesador(f.gpu) : '') + (f.q && (activos || f.e.length) ? ' with these filters' : '');
    enOrden = Array.from(pendientes.keys());
    vigias.forEach(function (o) { enOrden.forEach(function (li, i) { if (i % CADA === 0 || i === enOrden.length - 1) o.observe(li); }); });
    if (!vigias.length) completarTodo();

    var nE = {}, nG = {};
    todos.forEach(function (j) { if (pasa(j, f, palabras, true)) { var e = estadoDe(j, f); nE[e] = (nE[e] || 0) + 1; } });
    lista.forEach(function (j) { j.g.forEach(function (g) { nG[g] = (nG[g] || 0) + 1; }); });
    form.querySelectorAll('.opcion').forEach(function (o) {
      var c = o.querySelector('input'), n = c.name === 'e' ? nE[c.value] || 0 : c.name === 'g' ? nG[c.value] || 0 : null;
      if (n === null) return;
      o.querySelector('output').textContent = n;
      o.classList.toggle('nada', !n && !c.checked);
    });
    $('abrir').textContent = activos ? 'Game filters (' + activos + ')' : 'Game filters';
    document.querySelectorAll('.limpiar').forEach(function (b) { b.hidden = !activos && !f.q && !f.e.length && !f.gpu || !lista.length && !b.closest('#vacio'); });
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
    tocada = true; $('solo').checked = false;
    form.reset(); $('orden').value = orden; pintar();
    $('cuenta').focus({ preventScroll: true }); // el botón pulsado desaparece
  }
  $('gpu').addEventListener('change', function () { tocada = true; });
  [['ver-lista', false], ['ver-cartas', true]].forEach(function (x) { $(x[0]).addEventListener('click', function () { if (enCartas !== x[1]) { enCartas = x[1]; pintar(); } }); });
  $('agrupar').addEventListener('change', function () { porEstados = this.checked; pintar(); });
  $('solo').addEventListener('change', function () {
    if (this.checked && !Dispositivo.elegido()) { this.checked = false; quiereSolo = true; Dispositivo.pedir(); return; }
    quiereSolo = false; pintar();
  });
  $('ver-todos').addEventListener('click', function () { $('solo').checked = false; pintar(); $('cuenta').focus({ preventScroll: true }); });
  $('orden').addEventListener('change', function () { elegirOrden(); pintar(); }); // está fuera del formulario
  // El título «Companion» filtra: los que tienen, los que no y, a la tercera, todos.
  rejilla.addEventListener('click', function (e) {
    var b = e.target.closest('.filtra');
    if (!b) return;
    var s = form.elements.companion;
    s.value = { '': 'yes', yes: 'no', no: '' }[s.value];
    pintar();
    var g = rejilla.querySelector('.grupo');
    if (!g) { $('cuenta').focus({ preventScroll: true }); return; }
    var y = g.getBoundingClientRect().top;
    if (y < 0) scrollTo(0, scrollY + y - 16);
    g.querySelector('.filtra').focus({ preventScroll: true });
  });
  // Pulsar un título ordena por esa columna; pulsarlo otra vez le da la vuelta.
  rejilla.addEventListener('click', function (e) {
    var b = e.target.closest('.ordena');
    if (!b) return;
    var c = b.dataset.col, titulo = b.closest('.grupo').querySelector('h2').firstChild.data;
    alReves = b.classList.contains('al-derecho');
    col = c === 'status' && !alReves ? '' : c;
    if (!col) $('orden').value = '';
    pintar();
    var grupos = Array.from(rejilla.querySelectorAll('.grupo'));
    var g = c !== 'status' && grupos.find(function (x) { return x.querySelector('h2').firstChild.data === titulo; }) || grupos[0];
    // Si se pulsó a mitad de un estado, se vuelve a su principio: ahí están ahora los primeros.
    var y = g.getBoundingClientRect().top;
    if (y < 0 || c === 'status') scrollTo(0, scrollY + y - 16);
    g.querySelector('.ordena[data-col=' + c + ']').focus({ preventScroll: true });
  });
  // El buscador ya avisa con cada letra: su "change" llega al pulsar un juego y repintaría en mitad del clic.
  form.addEventListener('change', function (e) { if (e.target !== $('q') && e.target !== $('dispositivo')) pintar(); });
  form.addEventListener('submit', function (e) { e.preventDefault(); panel(false); });
  var espera;
  $('q').addEventListener('input', function () { clearTimeout(espera); espera = setTimeout(repintar, 120); });
  document.querySelectorAll('.limpiar').forEach(function (b) { b.addEventListener('click', limpiar); });

  // Con los filtros abiertos, el resto de la página no recibe el foco ni los clics.
  var fondo = Array.from(document.querySelectorAll('.saltar, #filtros > :not(#panel, #velo), main, footer, #subir'));
  function panel(abierto) {
    document.body.classList.toggle('con-panel', abierto);
    fondo.forEach(function (x) { x.inert = abierto; });
    $('abrir').setAttribute('aria-expanded', abierto);
    if (abierto) $('cerrar').focus(); else if ($('panel').contains(document.activeElement)) $('abrir').focus();
  }
  $('abrir').addEventListener('click', function () { panel(!document.body.classList.contains('con-panel')); });
  $('cerrar').addEventListener('click', function () { panel(false); });
  $('velo').addEventListener('click', function () { panel(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') panel(false); });
  // La lista es muy larga: cuando los mandos quedan arriba, un botón lleva a ellos.
  if (window.IntersectionObserver) new IntersectionObserver(function (x) { $('subir').hidden = x[0].isIntersecting || x[0].boundingClientRect.top > 0; }).observe($('mandos'));
  $('subir').addEventListener('click', function () { scrollTo(0, scrollY + $('mandos').getBoundingClientRect().top - 8); $('mandos').focus({ preventScroll: true }); });
  window.addEventListener('popstate', function () { leerURL(); pintar(); });

  var dia = Comun.fecha(CATALOGO.generado);
  $('frescura').textContent = 'Game details from ' + dia + '.';

  leerURL(); pintar();

  // Al volver atrás desde un juego, la lista queda donde estaba: el alto de lo que falta por montar es aproximado,
  // así que se busca el juego que se pulsó en vez de fiarse de los píxeles.
  rejilla.addEventListener('click', function (e) {
    var a = e.target.closest('li > a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    try { history.replaceState({ juego: a.getAttribute('href'), y: a.getBoundingClientRect().top }, ''); } catch (x) { /* sin historial */ }
  });
  addEventListener('pageshow', function (e) { if (e.persisted) history.replaceState(null, ''); }); // el navegador guardó la página entera: ya está en su sitio
  (function () {
    var v = history.state;
    if (!v || !v.juego) return;
    // Se busca cada vez: la lista en vivo puede haber rehecho las filas entre medias.
    function ir() {
      var a = Array.from(rejilla.querySelectorAll('li > a')).find(function (x) { return x.getAttribute('href') === v.juego; });
      if (!a) return;
      var li = a.parentNode, i = enOrden.indexOf(li);
      if (i >= 0) enOrden.slice(Math.max(0, i - 12), i + 13).forEach(completar);
      scrollTo(0, scrollY + li.getBoundingClientRect().top - v.y);
    }
    history.scrollRestoration = 'manual';
    ir();
    addEventListener('load', function () { ir(); setTimeout(function () { ir(); history.scrollRestoration = 'auto'; history.replaceState(null, ''); }, 100); });
  })();

  Comun.enVivo().then(function (lista) {
    var antes = new Map(juegos.map(function (j) { return [j.id, j]; })), nuevos = 0, cambios = 0;
    juegos = lista.map(function (v) {
      var j = antes.get(v.id);
      if (!j) { nuevos++; return preparar({ id: v.id, nueva: true, n: v.nombre, p: '', e: v.estado, v: v.versiones, g: [], s: 'Just added, details pending', j: 0, m: null, u: null, st: null, l: '9999', d: '', en: false, t: '' }); }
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
