// Ayuda: qué significan los términos de Peanuts. Fuente: README, how-far-tested.md y report-a-test.md de peanuts-kits.
(function () {
  'use strict';
  var h = Comun.h, DOCS = 'https://github.com/davdxpx/peanuts-kits/blob/main/peanuts-docs/';
  function fuera(url, texto) { return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texto); }

  var TERMINOS = [
    ['kit', 'Kit', ['The small package Peanuts Native uses for each game: how to build it on your phone, how to make it run smoothly and the fixes it needs. The app downloads it by itself. It never contains the game.']],
    ['version', 'Version required', ['The version of the Switch game the kit is made for, which usually means the game plus one update. Some games support several versions and others need the exact one. With a different update the app asks before building, and the game may not start.']],
    ['size', 'Game size', ['The game plus the update it needs, without DLC. It comes from the size of Nintendo’s own files, matched to the exact version each kit asks for. “About” means that match was not possible, so it is the size on the eShop, which can belong to another version. Compressed copies (NSZ, XCZ) take less. This is not the space used on your phone: Peanuts Native recommends free storage for the game plus a few GB.']],
    ['at-best', 'At best', ['When a game has several tests, this is the best result among them. Others may have gone worse, so check the one closest to your device.']],
    ['added', 'Added', ['When the game first reached players: the date of the first Peanuts Native release, app or kit update, that included it. A game with no reports after a few hours is normal; after several weeks it is less promising. The app itself first came out on November 12, 2026.']],
    ['popularity', 'Popularity', ['Within each status, the best-known games come first. This is an estimate for the game on any platform: it counts how many people rated it on Steam or Metacritic, not whether they liked it, and says nothing about how it runs. Metacritic gets far fewer ratings, so each one counts as 27 Steam reviews. Games sold mostly in Japan can look less popular than they are.']],
    ['gpu', 'Processor and GPU', ['The processor is the main chip of your device, such as Snapdragon 8 Gen 2. The GPU is the part of it that draws the graphics, and it decides most of whether a game works. Player reports name the processor and kit tests name the GPU, so this site joins them: Adreno 740 is the GPU inside the Snapdragon 8 Gen 2. Processors with the same GPU, such as Snapdragon 865 and 870, are shown together, but their speed can differ. Your device’s specifications say which one it has; some, like the AYN Thor, come in versions with different processors.']],
    ['fps', 'Speed (fps)', ['Frames per second: 30 is steady for many games and 60 is smoother. Measured speeds come from player reports and from the notes of kit tests; they change with the area, the settings and the driver. When nobody has measured a processor, this site gives an expected speed only if a processor that is at least 10% slower already reaches 60 fps, or 30. In the real reports, 43 of the 45 games that worked reached it, counting 50 or more as 60. But it cannot tell whether a game works: 9 of 72 had serious problems or did not start on the faster processor. Games with no measurements get no estimate. Processors are ranked by the graphics scores of 3DMark and Notebookcheck.']],
    ['companion', 'Companion app (second screen)', ['Some games have one: on handhelds with two screens, such as the AYN Thor, the second one can show things like a map, your party, items or quests while you play. It is read live from the game and you can touch it. You can also play without it.']],
    ['played', 'Played', ['How many minutes the tester played after the first scene. Title screens, menus, films and loading do not count. A game needs a kit test of 10 minutes or more to be Verified.']],
    ['driver', 'Driver', ['The software that lets games use the GPU. The same GPU can have more than one, and a game may work with one and not with another. On Adreno GPUs, reports mention Qualcomm, the maker’s own driver, and Turnip, an open-source one that some games need. The app lets you switch between System and Turnip.']]
  ];
  var RESULTADOS = [
    [['perfect', 'playable'], 'Played past the first scene, with no serious fault.'],
    [['played'], 'Played past the first scene. The source files it with the serious faults, but its note describes none, so this site keeps it apart. These cases are checked by hand.'],
    [['ingame'], 'Played past the first scene, but with a serious fault.'],
    [['menus'], 'The test stopped at the title, a menu or the opening, and its note reports no fault. It does not mean the game stops there: nobody went further in that test.'],
    [['badstart'], 'The test only covered the start, and something already went wrong, as its note explains. These cases are checked by hand.'],
    [['broken'], 'It does not run on that GPU with that driver.']
  ];

  var panel;
  function crear() {
    panel = h('dialog.ayuda', { 'aria-labelledby': 'ayuda-titulo' },
      h('div.ayuda-cabeza', {}, h('h2', { id: 'ayuda-titulo' }, 'What the words mean'), h('button.boton', { type: 'button', onclick: function () { panel.close(); } }, 'Close')),
      h('div.tema', { id: 'ayuda-kit-test', tabindex: '-1' }, h('h3', {}, 'Kit tests and player reports'),
        h('p', {}, 'People report how a game runs in two places. Only one of them decides the official status.'),
        h('table.compara', {}, h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'Kit test'), h('th', { scope: 'col' }, 'Player report'))),
          h('tbody', {}, [
            ['Sets the official status', h('strong', {}, 'Yes'), h('strong', {}, 'No')],
            ['Sent to', fuera(DOCS + 'players/report-a-test.md', 'peanuts-kits, on GitHub'), fuera('https://peanuts-native.dev/games', 'peanuts-native.dev')],
            ['What it is', 'A detailed test: device, GPU, driver, minutes played, how far it got and what failed', 'A quick rating, with the device and maybe the fps'],
            ['Results', 'From Perfect to Broken, explained below', 'Perfect, Playable or Won’t start']
          ].map(function (f) { return h('tr', {}, h('th', { scope: 'row' }, f[0]), h('td', {}, f[1]), h('td', {}, f[2])); })))),
      h('div.tema', { id: 'ayuda-status', tabindex: '-1' }, h('h3', {}, 'How a game gets its status'),
        h('p', {}, 'Nobody picks it by hand: peanuts-kits works it out from the kit tests, and the best one counts, on any processor (unless the newest one says it is broken). So a Verified game can still fail on yours. Choose your processor in the list to see that.'),
        h('dl.significados', {}, Object.keys(Comun.ESTADOS).map(function (e) { return h('div', {}, h('dt', {}, Comun.estado(e)), h('dd', {}, Pruebas.COMO[e])); }).concat(h('div', {}, h('dt', {}, Pruebas.placaFunciona()), h('dd', {}, Pruebas.COMO.Works)), h('div', {}, h('dt', {}, Pruebas.placaProblemas()), h('dd', {}, 'Only when you choose a processor. ' + Pruebas.PROBLEMAS.texto)), h('div', {}, h('dt', {}, Pruebas.placaEstimado()), h('dd', {}, 'Only when you choose a processor. ' + Pruebas.ESTIMADO.texto))))),
      h('div.tema', { id: 'ayuda-not-listed', tabindex: '-1' }, h('h3', {}, 'What if my device isn’t listed?'),
        h('p', {}, h('strong', {}, 'It does not mean that games won’t run on it.'), ' It only means that this site has no information about it yet.'),
        h('dl.terminos', {}, [
          ['Your device is missing', ['Choose its processor instead: it is in the specifications of your device, for example “Snapdragon 8 Gen 2”. The processor decides most of how a game runs, so tests from other devices with the same one are a good guide. Memory, cooling and the driver can still change the result.'],
            [h('strong', {}, 'Why?'), ' The list of devices is written by hand, so new or less common ones can be missing. ', enlace('https://github.com/peanuts-catalog/peanuts-catalog.github.io/issues', 'Ask for yours to be added'), '.']],
          ['Your processor is missing too', ['Nobody has sent a report with it yet, so this site cannot say how games run on it. Leave “Any processor” to see how each game does in general, but remember that those results come from other processors.'],
            [h('strong', {}, 'Why?'), ' The list only has processors with at least one report. Yours will appear by itself when someone sends the first one. ', enlace('https://github.com/davdxpx/peanuts-kits/blob/main/peanuts-docs/players/report-a-test.md', 'How to send a report'), '.']],
          ['Can it run Peanuts Native at all?', ['The app asks for Android 13 or later and a Snapdragon processor whose GPU supports Vulkan 1.3, and recommends 12 GB of RAM. ', enlace('https://github.com/igawa6/peanuts-native#what-you-need', 'Official requirements'), '.'],
            ['Other processors have very few tests so far.']]
        ].map(function (t) { return h('div', {}, h('dt', {}, t[0]), t.slice(1).map(function (p) { return h('dd', {}, p); })); }))),
      h('div.tema', { id: 'ayuda-versions', tabindex: '-1' }, h('h3', {}, 'Game, app and kit versions'),
        h('p', {}, 'A report can name three versions, and each one belongs to something different. In short: the game is what you play, and the app is what runs it.'),
        h('table.compara', {}, h('thead', {}, h('tr', {}, h('td', {}), h('th', { scope: 'col' }, 'What it is'), h('th', { scope: 'col' }, 'Why it matters'))),
          h('tbody', {}, [
            ['Game version', 'The version of the Switch game that was played, with its update. Every game has its own numbers, such as 1.1.33182.', 'Each kit is made for certain versions. With another one the game may not start.'],
            ['App version', 'The version of Peanuts Native, the Android app. It is the same app for every game, and a higher number is newer: 0.2.3 came after 0.2.1.', 'If a report used an older app, the game may run differently for you now.'],
            ['Kit version', 'The version of the small package that the app downloads for that game, with its settings and fixes.', 'To be Verified, a game must be tested with its current kit.']
          ].map(function (f) { return h('tr', {}, h('th', { scope: 'row' }, f[0]), h('td', {}, f[1]), h('td', {}, f[2])); })))),
      h('h3', {}, 'Kit test results'),
      h('dl.significados', {}, RESULTADOS.map(function (r) { return h('div', {}, h('dt', {}, r[0].map(Pruebas.placa)), h('dd', {}, r[1])); })),
      h('h3', {}, 'Other words'),
      h('dl.terminos', {}, TERMINOS.map(function (t) { return h('div', { id: 'ayuda-' + t[0], tabindex: '-1' }, h('dt', {}, t[1]), h('dd', {}, t[2])); })),
      h('p.fuente', {}, 'Summarized from the ', fuera(DOCS + 'creators/how-far-tested.md', 'peanuts-kits documentation'), '.'));
    panel.addEventListener('click', function (e) { if (e.target === panel) panel.close(); });
    document.body.append(panel);
  }
  function enlace(url, texto) { return h('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, texto); }
  function abrir(cual) {
    if (!panel) crear();
    panel.showModal();
    var t = document.getElementById('ayuda-' + (cual === 'player-report' ? 'kit-test' : cual));
    panel.querySelectorAll('.elegido').forEach(function (e) { e.classList.remove('elegido'); });
    if (t) t.classList.add('elegido');
    if (t) { t.focus({ preventScroll: true }); t.scrollIntoView({ block: 'start' }); } else panel.scrollTop = 0;
  }
  // Término pulsable: se ve que tiene explicación y abre el panel en su definición.
  function termino(cual, texto) {
    return h('button.termino', { type: 'button', 'aria-haspopup': 'dialog', onclick: function () { abrir(cual); } }, texto, h('span.pregunta', { 'aria-hidden': 'true' }, '?'));
  }
  Pruebas.termino = termino;
  Pruebas.ayuda = abrir;
  // Solo el "?", para poner junto a algo que ya se pulsa.
  // repetida: ya hay otra igual antes, así que con el teclado se pasa de largo.
  Pruebas.duda = function (cual, que, repetida) {
    return h('button.duda', { type: 'button', 'aria-haspopup': 'dialog', tabindex: repetida ? '-1' : null, 'aria-label': 'What ' + que + ' means', onclick: function () { abrir(cual); } }, h('span.pregunta', { 'aria-hidden': 'true' }, '?'));
  };
  document.querySelectorAll('[data-ayuda]').forEach(function (b) { b.replaceWith(termino(b.dataset.ayuda, b.textContent)); });
})();
