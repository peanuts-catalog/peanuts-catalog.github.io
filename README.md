# Peanuts Catalog

**https://peanuts-catalog.github.io**

A static site with every game in [peanuts-kits](https://github.com/davdxpx/peanuts-kits): what kind of game it is, how it scores, and whether it runs on Android with [Peanuts Native](https://peanuts-native.dev/).

- `index.html`: the catalog, as a list or as cards, with search, sorting and filters. Visitors can look up their device to see what was tested on it or on its processor.
- `game.html?id=<Title ID>`: one page per game.

Both follow the light or dark mode of the device, and a button switches between them.

This is an unofficial fan project. It is not affiliated with Peanuts Native or Nintendo, and there are no games, keys or firmware here.

## How it works

There is no framework and no server. A Node script collects the data once a day and saves it as plain files, and the browser does the rest. When it opens, the site also checks the live list in peanuts-kits, so status changes show up before the next daily update.

| Data | Source |
|---|---|
| Games, status and kit tests | [peanuts-kits](https://github.com/davdxpx/peanuts-kits) |
| Player reports | [peanuts-native.dev](https://peanuts-native.dev/games) |
| Size of the game version each kit needs | [titledb](https://github.com/blawar/titledb), matched by the build ID in each kit |
| Descriptions, covers and screenshots | [titledb](https://github.com/blawar/titledb) and Nintendo |
| Tags and reviews | Steam |
| Scores | Metacritic |
| Popularity (sort order only) | Our own estimate, from the number of Steam reviews and Metacritic votes |

Player reports link to the original, and user names are not copied. Metacritic is asked for each game once every 30 days at most. Screenshots load from their original servers; covers are small copies.

Code comments, script names and the workflow are in Spanish. Everything visitors see is in English.

## Run it locally

You need Node 22 or later.

```
npm install        # only for the cover thumbnails
npm run update     # downloads everything (about 300 MB) and refreshes scores older than 30 days
npm run build      # puts the site in _site/, exactly as it is published
```

To try a code change without downloading everything again, run `node scripts/actualizar.mjs --rapido`.

The styles and scripts of the site are in `assets/`. You can also open `index.html` with a double click, without building.

## Updates and publishing

`.github/workflows/actualizar.yml` publishes to GitHub Pages:

- **Every day at 07:17 UTC** (GitHub may delay it), it downloads the data, checks it, commits it and publishes. You can also start it by hand from **Actions › Actualizar y publicar › Run workflow**.
- **On every push** to `main`, it publishes the site with the data already in the repository.
- **If a source is down**, it uses the last data downloaded from it.
- **If the new data loses more than 10%** of the games, covers, scores or reports (`scripts/comprobar.mjs`), it stops and the previous version stays online. If the drop is correct, run it by hand and tick the box.

The workflow commits data, so run `git pull --rebase` before you push.

To publish your own copy, create a public repository, push to `main`, and choose **GitHub Actions** in **Settings › Pages › Source**.

## Speed

- Covers are WebP copies made by `scripts/miniaturas.mjs`: 168 px for the list and the game page (about 7 KB instead of 95 KB), and up to 360 px for the cards. They load only as you scroll near them.
- Fonts are served from the site itself, with a fallback of the same width, so the text does not move when they arrive.
- The first rows are drawn at once, and the rest as you get near them or while the browser is idle.
- `scripts/sitio.mjs` removes comments and indentation from the published code, and gives each game its own page with only the data it needs.

## Correcting a game

These files are edited by hand:

| File | What it is for |
|---|---|
| `config/correcciones.json` | A game that shows another game's score, or that is not on Steam and needs a type. The key is the name as written in the peanuts-kits README. |
| `config/procesadores.json` | Which processor each GPU belongs to, example devices, and `p`, its graphics power. High-end values are the 3DMark (UL) median, and the rest come from Notebookcheck, matched at the Adreno 750. Add new processors here. |
| `assets/dispositivos.js` | The devices of each processor, for the device search. `scripts/probados.mjs` matches them with the device names written in the reports and lists the ones it does not recognize. |
| `config/sin-fallo.json` | `ingame` reports whose note describes no fault. The site shows them as “Played, no fault described”. |
| `config/fallo-inicio.json` | `boots` and `menus` reports whose note does describe a fault. The site shows them as “Problems at the start”, and all others as “Only the start tested”. |

Entries in the last two files stop applying if the note changes, and the script says so.

## “Works for players”

This group belongs to this site, not to peanuts-kits. It holds games that are officially Experimental but work (Perfect or Playable) for more than half of their players on peanuts-native.dev. When a processor is chosen, only players with that processor count. The game page still shows the official status. The rule is `funciona()` in `assets/pruebas.js`.

## Credits

- Fonts: [Barlow](https://github.com/jpt/barlow), under the SIL Open Font License (`assets/letras/OFL.txt`).
- Design guidance: [jakubkrehel/skills](https://github.com/jakubkrehel/skills) and [aladicf/better-web-ui](https://github.com/aladicf/better-web-ui).
- Game names, images, descriptions and scores belong to their owners.
