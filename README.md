# Catálogo Peanuts

Página estática con todos los juegos de [peanuts-kits](https://github.com/davdxpx/peanuts-kits): de qué tipo son, qué nota tienen y si funcionan en Android con Peanuts Native.

- `index.html`: catálogo con buscador y filtros.
- `game.html?id=<Title ID>`: ficha de cada juego.

La página está en inglés; el código y esta guía, en español. Se puede abrir con doble clic en `index.html`; no hay que compilar ni instalar nada.

## Actualizar los datos

```
node scripts/actualizar.mjs            # descarga todo (unos 300 MB) y refresca notas de más de 30 días
node scripts/actualizar.mjs --rapido   # reutiliza lo descargado, para probar cambios
```

Hace falta Node 22 o posterior.

## Publicar en GitHub Pages

La dirección depende del nombre del repositorio:

| Repositorio | Dirección |
|---|---|
| `NOMBRE/NOMBRE.github.io`, con NOMBRE = una organización gratuita | `https://NOMBRE.github.io` |
| `tu-usuario/catalogo` | `https://tu-usuario.github.io/catalogo` |

1. Crea el repositorio, público, y sube la carpeta a la rama `main`.
2. En **Settings › Pages › Source**, elige **GitHub Actions**.

`.github/workflows/actualizar.yml` hace el resto:

- **Cada día a las 07:17 UTC** (GitHub puede retrasarlo) descarga los datos, los comprueba, los guarda en el repositorio y publica. También se puede lanzar a mano en **Actions › Actualizar y publicar › Run workflow**.
- **Con cada push** a `main` publica la página con los datos que ya hay.
- **Si una fuente no responde**, usa lo último descargado de ella.
- **Si los datos nuevos pierden más de un 10 %** de juegos, portadas, notas o reportes (`scripts/comprobar.mjs`), no guarda ni publica nada: sigue en línea la versión anterior. Si la bajada es correcta, lánzalo a mano marcando la casilla.

Como el flujo guarda datos en el repositorio, haz `git pull` antes de subir cambios tuyos.

`config/sitio.json` dice qué diseño de `propuestas/` se publica. `node scripts/sitio.mjs` lo prepara en `_site/`, para verlo antes de subirlo.

## Corregir un juego

Edita `config/correcciones.json` si un juego sale con la nota de otro, o para clasificar uno que no está en Steam. La clave es el nombre tal como aparece en el README de peanuts-kits.

`config/procesadores.json` dice qué procesador lleva cada GPU y qué dispositivos poner de ejemplo. Si sale un procesador nuevo, añádelo ahí. `p` es su potencia gráfica: los de gama alta salen de la mediana de 3DMark (UL) y el resto de la lista de Notebookcheck, igualadas en la Adreno 750.

`config/sin-fallo.json` es una lista revisada a mano de reportes que peanuts-kits marca como `ingame` (con un fallo serio) aunque su nota no cuenta ninguno. La página los muestra como «Played, no fault described». Si la nota cambia, la entrada deja de aplicarse y el generador lo avisa.

`config/fallo-inicio.json` hace lo contrario con `boots` y `menus`, que solo dicen que la prueba cubrió el arranque. La página los muestra como «Only the start tested», salvo los de esta lista, cuya nota ya cuenta un fallo: «Problems at the start».

La propuesta C tiene un grupo propio, «Works for players»: juegos oficialmente Experimental que funcionan (Perfect o Playable) a más de la mitad de los jugadores de peanuts-native.dev. Con un procesador elegido, solo cuentan los jugadores que lo tienen. La ficha sigue mostrando el estado oficial. La regla está en `funciona()` de `propuestas/senales/pruebas.js`.

## Fuentes

Lista, compatibilidad y pruebas de cada kit (`tests.toml`): peanuts-kits. Valoraciones de jugadores: [peanuts-native.dev](https://peanuts-native.dev/games), con enlace a cada reporte y sin copiar los nombres de usuario. Descripciones y capturas: titledb y Nintendo Europa. Etiquetas y reseñas: Steam. Notas: páginas públicas de Metacritic, una petición por juego como mucho cada 30 días. Popularidad: estimación propia con el número de reseñas de Steam y de votos en Metacritic. Imágenes y textos pertenecen a sus dueños y se enlazan desde los servidores originales.

## Diseño

Las decisiones están en `.better-web-ui.md`. Se usaron las skills de [jakubkrehel/skills](https://github.com/jakubkrehel/skills) y [aladicf/better-web-ui](https://github.com/aladicf/better-web-ui), que no se incluyen en el repositorio. No forman parte de la página publicada.
