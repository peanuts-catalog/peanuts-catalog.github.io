// Piezas compartidas por el catálogo y la ficha.
(function (raiz) {
  'use strict';
  var ESTADOS = {
    Verified: { nombre: 'Verified', icono: '✓', texto: 'Someone played it on Android for at least 10 minutes with this exact kit and published the log. It is the best guarantee there is.' },
    Supported: { nombre: 'Supported', icono: '●', texto: 'It has been played past the first scene, but for less time, with another kit version or without publishing the log.' },
    Experimental: { nombre: 'Experimental', icono: '◐', texto: 'It starts on Android, but the kit reports only show it reaching the title, a menu or the opening.' },
    Untested: { nombre: 'Untested', icono: '?', texto: 'Nobody has said yet how it runs on Android. It may not even start.' },
    Broken: { nombre: 'Broken', icono: '✕', texto: 'It does not run on any of the GPUs it has been tested on.' },
    Next: { nombre: 'Coming soon', icono: '…', texto: 'You can’t play it yet: its kit is still being worked on, and the app does not offer it. Any results shown come from testers trying it before release.' }
  };

  // h('a.clase', {href: ...}, hijos...) crea un elemento. El texto entra siempre como texto, nunca como HTML.
  function h(sel, attrs) {
    var p = sel.split('.'), el = document.createElement(p[0]);
    if (p.length > 1) el.className = p.slice(1).join(' ');
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === null || v === undefined || v === false) return;
      if (k.slice(0, 2) === 'on') { el.addEventListener(k.slice(2), v); return; }
      if ((k === 'href' || k === 'src') && /^\s*(javascript|data|vbscript):/i.test(v)) return;
      el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) {
      if (c !== null && c !== undefined && c !== false && c !== '') el.append(c);
    });
    return el;
  }

  function norm(s) { return s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[™®©'’]/g, ''); }

  // Fechas en inglés sin toLocaleDateString: la primera vez que se usa, un móvil lento tarda casi una décima de segundo.
  var MESES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function fecha(d, corta) { d = new Date(d); return (corta ? MESES[d.getMonth()].slice(0, 3) : MESES[d.getMonth()]) + ' ' + d.getDate() + ', ' + d.getFullYear(); }

  function estado(e) {
    var x = ESTADOS[e] || ESTADOS.Untested;
    return h('span.estado.e-' + e, {}, h('span.icono', { 'aria-hidden': 'true' }, x.icono), x.nombre);
  }

  // grande: la misma portada en más resolución, para donde se enseña a más de 168 px (medida). El navegador baja la que le hace falta.
  // original: la de su web, por si falta la nuestra.
  function portada(url, nombre, ansiosa, grande, medida, original) {
    var caja = h('div.portada');
    function sinImagen() { caja.replaceChildren(h('span.sin-portada', { 'aria-hidden': 'true' }, nombre)); }
    if (!url) { sinImagen(); return caja; }
    // "loading" va antes que "src": si no, algunos navegadores empiezan a bajar la imagen sin esperar.
    var img = h('img', { loading: ansiosa ? 'eager' : 'lazy', decoding: ansiosa ? 'sync' : 'async', fetchpriority: ansiosa ? 'high' : null, width: 168, height: 168, alt: '', sizes: grande ? medida : null, srcset: grande ? url + ' 168w, ' + grande + ' 360w' : null, src: url });
    img.addEventListener('error', function () {
      if (!original || original === url) { sinImagen(); return; }
      img.removeAttribute('srcset'); img.src = original; original = '';
    });
    caja.append(img);
    return caja;
  }

  // La portada de 168 px. En lo publicado ya viene en j.p; al abrir la página desde la carpeta se pone aquí, porque
  // descomprimir las originales, de 500 px, para enseñarlas a 80 hacía que el desplazamiento fuera a tirones.
  function mini(j) { return CATALOGO.paginas || !j.p ? j.p : 'data/mini/' + j.id + '.webp'; }

  // Bajo la carátula: la nota de la prensa, siempre en tinta, y el estado, lo único con color.
  function tira(nota, e) {
    return h('div.tira', {}, nota ? h('span.nota', { title: 'Metascore' }, h('span.oculto', {}, 'Metascore '), String(nota)) : null, estado(e));
  }

  // En lo publicado cada juego tiene su página, con vista previa al compartirla (scripts/sitio.mjs). Sin publicar,
  // o si acaba de llegar por la lista en vivo, lo enseña game.html.
  function enlace(j) { return CATALOGO.paginas && !j.nueva ? 'games/' + j.id + '/' : 'game.html?id=' + j.id; }

  function tarjeta(j) {
    return h('a.tarjeta', { href: enlace(j) },
      portada(j.p, j.n), tira(j.m, j.e), h('h3', {}, j.n), h('p.tipo', {}, j.s || 'Type unknown'));
  }

  // Lo que no hace falta para ver la página espera a que haya cargado.
  function cargada() { return new Promise(function (r) { if (document.readyState === 'complete') r(); else addEventListener('load', function () { setTimeout(r); }); }); }

  // Lista en vivo del README; se guarda 10 minutos para no pedirla en cada página.
  function enVivo() {
    try {
      var g = JSON.parse(sessionStorage.getItem('lista'));
      if (g && Date.now() - g.t < 600000) return Promise.resolve(g.j);
    } catch (e) { /* sin almacenamiento: se pide otra vez */ }
    return cargada().then(function () { return fetch(ListaPeanuts.URL, { signal: AbortSignal.timeout(15000) }); }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      var j = ListaPeanuts.leer(t);
      if (j.length < 100) throw new Error('formato inesperado');
      try { sessionStorage.setItem('lista', JSON.stringify({ t: Date.now(), j: j })); } catch (e) { /* lleno o bloqueado */ }
      return j;
    });
  }

  // Al abrir un juego o volver a la lista se nota al momento: gira una rueda en su portada y avanza una barra arriba.
  // La página que se abre sigue con la barra hasta que se pinta (estilos.css).
  if (typeof document !== 'undefined') {
    var fin, quitar = function () {
      clearTimeout(fin); document.documentElement.classList.remove('cargando');
      document.querySelectorAll('.abriendo').forEach(function (a) { a.classList.remove('abriendo'); });
    };
    addEventListener('click', function (e) { // el último en enterarse, por si alguien anuló el clic
      var a = e.target.closest && e.target.closest('a.fila, a.carta, a.breve, #volver, .marca');
      if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      quitar();
      a.classList.add('abriendo'); document.documentElement.classList.add('cargando');
      fin = setTimeout(quitar, 10000); // si se cancela la carga, no se queda girando
    });
    addEventListener('pageshow', quitar); // al volver atrás, la página puede venir tal como se dejó
  }

  raiz.Comun = { enlace: enlace, fecha: fecha, ESTADOS: ESTADOS, h: h, norm: norm, tira: tira, estado: estado, portada: portada, mini: mini, tarjeta: tarjeta, enVivo: enVivo };
})(window);
