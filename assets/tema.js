// Modo claro u oscuro. Se carga en <head>, antes de pintar, para que la página no parpadee.
// Empieza en el modo del dispositivo; si alguien elige el otro, se recuerda en su navegador.
(function () {
  'use strict';
  var raiz = document.documentElement, sistema = matchMedia('(prefers-color-scheme: dark)'), elegido = '';
  function delSistema() { return sistema.matches ? 'dark' : 'light'; }
  function pintar() { raiz.dataset.modo = elegido || delSistema(); }
  function leer() {
    try { var t = localStorage.getItem('modo'); elegido = t === 'dark' || t === 'light' ? t : ''; } catch (e) { /* sin almacenamiento */ }
    pintar();
  }
  leer();
  sistema.addEventListener('change', pintar);
  addEventListener('storage', leer); // cambiado en otra pestaña
  addEventListener('pageshow', function (e) { if (e.persisted) leer(); }); // al volver atrás, la página guardada puede tener el modo anterior

  document.addEventListener('click', function (e) {
    if (!e.target.closest('.modo')) return;
    var nuevo = raiz.dataset.modo === 'dark' ? 'light' : 'dark';
    elegido = nuevo === delSistema() ? '' : nuevo; // si coincide con el dispositivo, vuelve a seguirlo
    try { if (elegido) localStorage.setItem('modo', elegido); else localStorage.removeItem('modo'); } catch (x) { /* sin almacenamiento */ }
    pintar(); rotular();
  });
  // El botón es solo un icono: al pasar el ratón dice a qué modo cambia.
  function rotular() { document.querySelectorAll('.modo').forEach(function (b) { b.title = raiz.dataset.modo === 'dark' ? 'Light mode' : 'Dark mode'; }); }
  document.addEventListener('DOMContentLoaded', rotular);
  sistema.addEventListener('change', rotular);
  addEventListener('storage', rotular);
  addEventListener('pageshow', rotular);
})();
