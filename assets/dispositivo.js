// «What device do you have?»: se escribe el dispositivo y se elige su procesador, que es lo que filtra la lista.
(function () {
  'use strict';
  var h = Comun.h, $ = function (id) { return document.getElementById(id); };
  var campo = $('dispositivo'), lista = $('sugerencias'), aviso = $('dispositivo-aviso'), quitar = $('quitar-dispositivo'), gpu = $('gpu');
  var todos = [], abiertas = [], activa = -1, nombre = '', chip = ''; // chip: el procesador que se escribió aquí, sin decir el dispositivo
  // Se compara sin espacios ni signos: "odin2", "z fold5" y "S24+" valen igual.
  function claves(s) { return Comun.norm(s).replace(/\+/g, ' plus').split(/[^a-z0-9]+/).filter(Boolean); }
  function apunta(n, g, chip) { var c = claves(n); todos.push({ n: n, g: g, chip: chip, c: c, j: c.join(''), otros: n.replace(/ \(.*\)$/, '').split(' / ').map(function (x) { return claves(x).join(''); }) }); }
  // Solo los procesadores de los que hay pruebas: son los que están en el desplegable, que llena catalogo.js.
  var primeras = [], conReportes = 0;
  function iniciar() {
    var conPruebas = Array.from(gpu.options, function (o) { return o.value; }).filter(Boolean);
    conPruebas.forEach(function (g) { (DISPOSITIVOS[g] || []).forEach(function (n) { apunta(n, g); }); });
    conPruebas.forEach(function (g) { apunta(Pruebas.procesador(g), g, true); });
    // Sin escribir nada salen todos: primero los que tienen reportes propios, del que más al que menos; luego el resto, por nombre.
    function cuantos(d) { return Object.keys(PROBADOS[d.n] || {}).length; }
    primeras = todos.filter(function (d) { return !d.chip; }).sort(function (a, b) { return cuantos(b) - cuantos(a) || a.n.localeCompare(b.n, 'en', { numeric: true }); });
    conReportes = primeras.filter(cuantos).length;
  }

  function buscar(texto) {
    var p = claves(texto), junto = p.join('');
    if (!junto) return primeras;
    return todos.map(function (d, i) {
      var seguido = d.j.indexOf(junto) >= 0;
      // Cada palabra escrita empieza alguna del nombre; un número va entero o al final ("s2" vale para "s24", "6" no para "60").
      var suelto = p.every(function (x, k) { return d.c.some(function (c) { return /^\d+$/.test(x) && k < p.length - 1 ? c === x : c.indexOf(x) === 0; }); });
      if (!seguido && !suelto) return null;
      return { d: d, v: (d.j === junto || d.otros.indexOf(junto) >= 0 ? 0 : p.every(function (x) { return d.c.indexOf(x) >= 0; }) ? 1 : suelto ? 2 : 3) + (d.chip ? .5 : 0), i: i };
    }).filter(Boolean).sort(function (a, b) { return a.v - b.v || a.i - b.i; }).map(function (x) { return x.d; });
  }
  function cerrar() {
    lista.hidden = true; lista.replaceChildren(); abiertas = []; activa = -1;
    campo.setAttribute('aria-expanded', 'false'); campo.removeAttribute('aria-activedescendant');
  }
  function opciones() { return Array.from(lista.querySelectorAll('[role=option]')); }
  function marcar(i) {
    activa = i;
    opciones().forEach(function (li, k) { li.setAttribute('aria-selected', String(k === i)); if (k === i) li.scrollIntoView({ block: 'nearest' }); });
    if (i >= 0) campo.setAttribute('aria-activedescendant', 'sugerencia-' + i); else campo.removeAttribute('aria-activedescendant');
  }
  function abrir(texto) {
    abiertas = buscar(texto);
    function titulo(t) { return h('li.titulo-grupo', { role: 'presentation' }, t); }
    var li = abiertas.map(function (d, i) {
      return h('li', { role: 'option', id: 'sugerencia-' + i, 'aria-selected': 'false' }, h('strong', {}, d.n), h('span', {}, d.chip ? 'Processor' : Pruebas.procesador(d.g)));
    });
    if (abiertas === primeras) { li.splice(conReportes, 0, titulo('Same processor as a tested device')); li.unshift(titulo('With reports of their own')); }
    lista.replaceChildren.apply(lista, li);
    lista.scrollTop = 0;
    var nada = !abiertas.length;
    lista.hidden = nada; campo.setAttribute('aria-expanded', String(!nada));
    marcar(texto.trim() && !nada ? 0 : -1);
    decir(nada ? 'We don’t know that device. Choose its processor instead.' : '');
  }
  function decir(texto) { if (aviso.textContent !== texto) aviso.textContent = texto; }
  function guardar() { try { if (nombre) localStorage.setItem('dispositivo', nombre); else localStorage.removeItem('dispositivo'); } catch (e) { /* sin almacenamiento */ } }
  /** El dispositivo elegido, si es del procesador que está filtrando. Con solo el procesador, ''. */
  function elegido() { return todos.some(function (x) { return !x.chip && x.n === nombre && x.g === gpu.value; }) ? nombre : ''; }
  /** Pone un dispositivo por su nombre (llega en un enlace) y devuelve su procesador. */
  function nombrar(n) {
    var d = todos.find(function (x) { return !x.chip && x.n === n; });
    if (d) { nombre = n; guardar(); }
    return d ? d.g : '';
  }
  function pedir() { campo.focus(); decir('Choose your device first, to see only the games tested on it.'); }
  function elegir(d) {
    nombre = d.chip ? '' : d.n; chip = d.chip ? d.g : '';
    guardar(); cerrar(); decir('');
    gpu.value = d.g;
    gpu.dispatchEvent(new Event('change', { bubbles: true }));
    campo.value = d.n;
  }
  // El campo sigue a lo que está filtrando, venga de aquí, del desplegable o de un enlace.
  function poner() {
    var g = gpu.value, d = todos.find(function (x) { return !x.chip && x.n === nombre; });
    if (document.activeElement === campo && (!lista.hidden || aviso.textContent)) return; // se está escribiendo
    // Si el procesador se eligió en el desplegable, ya lo dice él: repetirlo aquí parecería un dispositivo.
    campo.value = !g ? '' : d && d.g === g ? d.n : chip === g ? Pruebas.procesador(g) : '';
    quitar.hidden = !campo.value;
  }

  campo.addEventListener('focus', function () { campo.select(); });
  campo.addEventListener('click', function () { if (lista.hidden) abrir(''); });
  campo.addEventListener('input', function () { abrir(campo.value); });
  campo.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (lista.hidden) { abrir(''); if (abiertas.length) marcar(e.key === 'ArrowDown' ? 0 : abiertas.length - 1); return; }
      var n = abiertas.length;
      marcar(e.key === 'ArrowDown' ? (activa + 1) % n : (activa <= 0 ? n : activa) - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault(); // no es el botón de los filtros
      if (activa >= 0) elegir(abiertas[activa]);
    } else if (e.key === 'Escape') { cerrar(); decir(''); poner(); }
  });
  campo.addEventListener('blur', function () { cerrar(); if (!aviso.textContent) poner(); });
  gpu.addEventListener('change', function () { cerrar(); decir(''); }); // antes de que se repinte la lista
  // Con el ratón: antes de que el campo pierda el foco.
  lista.addEventListener('mousedown', function (e) { e.preventDefault(); });
  lista.addEventListener('click', function (e) { var li = e.target.closest('[role=option]'); if (li) elegir(abiertas[opciones().indexOf(li)]); });
  quitar.addEventListener('click', function () { nombre = ''; guardar(); decir(''); gpu.value = ''; gpu.dispatchEvent(new Event('change', { bubbles: true })); campo.value = ''; campo.focus(); });

  try { nombre = localStorage.getItem('dispositivo') || ''; } catch (e) { /* sin almacenamiento */ }
  window.Dispositivo = { iniciar: iniciar, poner: poner, elegido: elegido, nombrar: nombrar, pedir: pedir };
})();
