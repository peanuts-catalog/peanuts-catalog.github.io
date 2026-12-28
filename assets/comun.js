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

  function estado(e) {
    var x = ESTADOS[e] || ESTADOS.Untested;
    return h('span.estado.e-' + e, {}, h('span.icono', { 'aria-hidden': 'true' }, x.icono), x.nombre);
  }

  function portada(url, nombre, ansiosa) {
    var caja = h('div.portada');
    function sinImagen() { caja.replaceChildren(h('span.sin-portada', { 'aria-hidden': 'true' }, nombre)); }
    if (!url) { sinImagen(); return caja; }
    // "loading" va antes que "src": si no, algunos navegadores empiezan a bajar la imagen sin esperar.
    var img = h('img', { loading: ansiosa ? 'eager' : 'lazy', decoding: 'async', width: 168, height: 168, alt: '', src: url });
    img.addEventListener('error', sinImagen);
    caja.append(img);
    return caja;
  }

  // Bajo la carátula: la nota de la prensa, siempre en tinta, y el estado, lo único con color.
  function tira(nota, e) {
    return h('div.tira', {}, nota ? h('span.nota', { title: 'Metascore' }, h('span.oculto', {}, 'Metascore '), String(nota)) : null, estado(e));
  }

  function tarjeta(j) {
    return h('a.tarjeta', { href: 'game.html?id=' + j.id },
      portada(j.p, j.n), tira(j.m, j.e), h('h3', {}, j.n), h('p.tipo', {}, j.s || 'Type unknown'));
  }

  // Lista en vivo del README; se guarda 10 minutos para no pedirla en cada página.
  function enVivo() {
    try {
      var g = JSON.parse(sessionStorage.getItem('lista'));
      if (g && Date.now() - g.t < 600000) return Promise.resolve(g.j);
    } catch (e) { /* sin almacenamiento: se pide otra vez */ }
    return fetch(ListaPeanuts.URL, { signal: AbortSignal.timeout(15000) }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (t) {
      var j = ListaPeanuts.leer(t);
      if (j.length < 100) throw new Error('formato inesperado');
      try { sessionStorage.setItem('lista', JSON.stringify({ t: Date.now(), j: j })); } catch (e) { /* lleno o bloqueado */ }
      return j;
    });
  }

  raiz.Comun = { ESTADOS: ESTADOS, h: h, norm: norm, tira: tira, estado: estado, portada: portada, tarjeta: tarjeta, enVivo: enVivo };
})(window);
