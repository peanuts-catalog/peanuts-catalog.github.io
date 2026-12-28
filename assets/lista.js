// Lee las tablas del README de peanuts-kits. Lo usan el navegador (lista en vivo) y scripts/actualizar.mjs.
(function (raiz) {
  'use strict';

  var ORDEN = ['Verified', 'Supported', 'Experimental', 'Untested', 'Broken'];

  function bloque(texto, nombre) {
    var ini = texto.indexOf('<!-- ' + nombre + ':start -->');
    var fin = texto.indexOf('<!-- ' + nombre + ':end -->');
    return ini < 0 || fin < 0 ? '' : texto.slice(ini, fin);
  }

  function celdas(linea) {
    return linea.trim().replace(/^\|/, '').replace(/\|$/, '').split(/(?<!\\)\|/).map(function (c) {
      return c.trim().replace(/\\\|/g, '|');
    });
  }

  function mejorEstado(texto) {
    return ORDEN.find(function (e) { return texto.indexOf(e) >= 0; }) || 'Untested';
  }

  // "1.2.0: Untested, 1.0.0: Experimental" o "Supported" para todas las versiones.
  function porVersion(versiones, probado) {
    var lista = versiones.split(',').map(function (v) { return v.trim(); }).filter(Boolean);
    var mapa = {};
    probado.split(',').forEach(function (p) {
      var m = p.trim().match(/^(.*):\s*(\w+)$/);
      if (m) mapa[m[1].trim()] = m[2];
    });
    return lista.map(function (v) { return { v: v, e: mapa[v] || mejorEstado(probado) }; });
  }

  function leer(texto) {
    var juegos = [];
    function filas(nombre) {
      return bloque(texto, nombre).split(/\r?\n/).map(celdas).filter(function (c) {
        return c.length >= 3 && /^`[0-9A-F]{16}`$/i.test(c[1]);
      });
    }
    filas('games').forEach(function (c) {
      if (c.length < 6) return;
      var kit = c[4].match(/\[([^\]]+)\]/);
      juegos.push({
        id: c[1].slice(1, -1).toUpperCase(), nombre: c[0], versiones: porVersion(c[2], c[3]), estado: mejorEstado(c[3]),
        kit: kit ? kit[1] : '', companion: /^yes/i.test(c[5])
      });
    });
    filas('next').forEach(function (c) {
      juegos.push({
        id: c[1].slice(1, -1).toUpperCase(), nombre: c[0], versiones: [{ v: c[2], e: 'Next' }], estado: 'Next',
        kit: '', companion: false
      });
    });
    return juegos;
  }

  // Lo que pesa un juego: [menor, mayor] si se sabe el de todas sus versiones; si no, el número de la eShop, aproximado.
  function peso(f) {
    var t = f.versiones.map(function (v) { var p = f.pesos && f.pesos[v.v]; return p && p[0] && p[1] !== null ? p[0] + p[1] : 0; });
    return t.length && t.indexOf(0) < 0 ? [Math.min.apply(null, t), Math.max.apply(null, t)] : f.tamano || null;
  }

  raiz.ListaPeanuts = { ORDEN: ORDEN, peso: peso, leer: leer, URL: 'https://raw.githubusercontent.com/davdxpx/peanuts-kits/HEAD/README.md' };
})(globalThis);
