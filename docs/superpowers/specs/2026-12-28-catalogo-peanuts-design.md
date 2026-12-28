# Catálogo de juegos para Peanuts Native — diseño

**Objetivo:** que cualquiera sepa exactamente a qué tipo de juego se va a enfrentar, y si funciona en su móvil, antes de instalarlo.

## Páginas
- `index.html`: catálogo completo con buscador, filtros (género, compatibilidad, jugadores, nota) y orden. Los filtros viven en la URL.
- `game.html?id=<Title ID>`: ficha con capturas, descripción, perfil del juego, notas y compatibilidad.

HTML, CSS y JS sin frameworks ni compilación. Los datos son archivos `.js` (no JSON) para que funcione también abriendo `index.html` con doble clic.

## Datos
`scripts/actualizar.mjs` (Node, sin dependencias) une:

| Fuente | Aporta |
|---|---|
| README y `catalog/game-features.tsv` de peanuts-kits | lista, compatibilidad, versiones, GPUs (los nombres de personas no se guardan) |
| `kits/<ID>/tests.toml` de peanuts-kits | reportes de prueba, de los que sale el estado |
| Publicaciones de peanuts-native y peanuts-kits | cuándo llegó cada juego a los jugadores |
| Reseñas de Steam y votos de Metacritic | popularidad estimada: el mayor de reseñas en Steam o votos × 27 |
| peanuts-native.dev/games | valoraciones de jugadores, enlazadas una a una |
| titledb (datos públicos de la eShop) | descripción, capturas, idiomas, tamaño |
| Buscador de Nintendo Europa | portada ligera, categorías, PEGI, jugadores |
| Steam | etiquetas de jugadores, % de reseñas positivas |
| Metacritic (página pública de cada juego) | Metascore, nota de usuarios, género |

`config/correcciones.json` corrige emparejamientos a mano y clasifica juegos que no están en Steam.

## Actualización
- GitHub Actions ejecuta el script a diario y publica en GitHub Pages.
- Al abrirse, la página lee además el README en vivo y añade juegos o estados nuevos.

## Reglas
- Un dato que falta se muestra como «sin datos». Nunca se rellena con una suposición.
- Si la nota es de otra edición o de otras plataformas, la ficha lo dice.
- Si fallan Steam, Metacritic o los reportes, se conserva lo último guardado en `data/cache/`. Si fallan la lista, titledb o Nintendo, el script aborta sin tocar las páginas ya generadas.

## Publicación

GitHub Pages, desde `.github/workflows/actualizar.yml`: una actualización diaria y una publicación con cada push. `scripts/comprobar.mjs` detiene la publicación si los datos nuevos pierden más de un 10 %. `scripts/sitio.mjs` publica el diseño indicado en `config/sitio.json`. Netlify se descartó porque su plan gratuito (300 créditos al mes, 15 por publicación) no cubre una publicación diaria.
