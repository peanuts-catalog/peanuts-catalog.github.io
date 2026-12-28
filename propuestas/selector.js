// Barra para comparar propuestas. Solo existe en esta carpeta de prueba.
(function () {
  'use strict';
  var yo = document.currentScript.dataset.v, dir = 'propuestas/' + yo + '/', pagina = /game\.html/.test(location.pathname) ? 'game.html' : 'index.html';
  function redirigir(e) {
    var a = e.target.closest && e.target.closest('a[href]'), r = a && a.getAttribute('href');
    if (!r || a.dataset.v) return;
    if (/^(index|game)\.html/.test(r)) a.setAttribute('href', dir + r);
    else if (r[0] === '#') a.setAttribute('href', location.href.split('#')[0] + r);
  }
  ['pointerdown', 'focusin', 'click'].forEach(function (t) { document.addEventListener(t, redirigir, true); });
  var barra = document.createElement('nav');
  barra.setAttribute('aria-label', 'Comparar propuestas');
  barra.style.cssText = 'position:fixed;z-index:60;left:50%;bottom:12px;translate:-50% 0;display:flex;background:#111;padding:4px;font:700 14px/1 system-ui,sans-serif;border-radius:6px;white-space:nowrap;max-width:calc(100vw - 16px);overflow-x:auto';
  [['actual', 'Actual'], ['consola', 'A. Gris'], ['bolsa', 'B. Azul'], ['senales', 'C. Peanuts primero']].forEach(function (v) {
    var a = document.createElement('a');
    a.textContent = v[1]; a.dataset.v = v[0]; a.href = 'propuestas/' + v[0] + '/' + pagina;
    a.style.cssText = 'display:flex;align-items:center;min-height:40px;flex:none;padding:0 10px;text-decoration:none;border-radius:4px;' + (v[0] === yo ? 'background:#fff;color:#111' : 'background:#111;color:#fff');
    if (v[0] === yo) a.setAttribute('aria-current', 'page');
    a.addEventListener('click', function () { a.href = 'propuestas/' + v[0] + '/' + pagina + location.search; });
    barra.append(a);
  });
  document.body.append(barra);
  document.body.style.paddingBottom = '64px';
})();
